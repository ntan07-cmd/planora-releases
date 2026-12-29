import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,mkdir,readFile,writeFile,rm,readdir} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join,dirname} from 'node:path'
import {createHash} from 'node:crypto'
import {release} from '../desktop/releases.mjs'
import {applyUpdate,installMac,plan} from '../desktop/update.mjs'

const digest=b=>'sha256:'+createHash('sha256').update(b).digest('hex')
const bytes=Buffer.alloc(512,7),asset='Planora-Windows-x64.exe'
const sums=digest(bytes).slice(7)+'  '+asset+'\n'
const bot={login:'github-actions[bot]'}
const record=(name,raw)=>({state:'uploaded',name,size:raw.length,digest:digest(raw),uploader:bot})
const feed=()=>({tag_name:'v6.2.1',prerelease:false,draft:false,author:bot,
 assets:[record(asset,bytes),record('SHA256SUMS.txt',sums)]})
async function fixture(t){
 const root=await mkdtemp(join(tmpdir(),'planora test '))
 t.after(()=>rm(root,{recursive:true,force:true}))
 return root
}
async function makeApp(dir,edition){
 const root=join(dir,edition==='win32'?'resources':'Contents/Resources','app')
 const exe=join(dir,edition==='win32'?'Planora.exe':'Contents/MacOS/Planora')
 await mkdir(join(root,'desktop'),{recursive:true})
 await mkdir(dirname(exe),{recursive:true})
 await writeFile(exe,'test')
 await writeFile(join(root,'desktop/main.mjs'),'')
 await writeFile(join(root,'package.json'),JSON.stringify({version:'6.2.1',channel:'stable',productName:'Planora',appId:'app.planora.desktop',edition,main:'desktop/main.mjs'}))
 return exe
}
async function setup(t){
 const root=await fixture(t),events=[],controller=new AbortController()
 const profile=join(root,'profile')
 await mkdir(profile)
 const opts={appDir:root,local:root,profile,platform:'win32',arch:'x64',current:'6.2.0',
  signal:controller.signal,onInstall:()=>events.push('install'),snapshot:()=>events.push('snapshot'),
  progress:n=>events.push(n),run:async(helper,[file])=>{
   assert.equal(helper,join(root,'native/update.exe'))
   assert.deepEqual(await readFile(file),bytes)
   assert.match(await readFile(file+':Zone.Identifier','utf8'),/ZoneId=3/)
   events.push('helper')
   await makeApp(join(root,'Programs/Planora/6.2.1-x64'),'win32')
  }}
 const data=feed()
 opts.update=await release(opts.current,opts.platform,opts.arch,async()=>Response.json(data))
 opts.fetcher=async(url,args)=>{
  if(url.endsWith('/latest'))return Response.json(data)
  assert.equal(args.redirect,'manual')
  if(url.endsWith('/SHA256SUMS.txt'))return new Response(sums)
  if(url.endsWith('/'+asset))return Response.redirect('https://release-assets.githubusercontent.com/data')
  assert.equal(url,'https://release-assets.githubusercontent.com/data')
  return new Response(bytes)
 }
 return {opts,data,controller,root,events}
}
test('Stable verifies both hashes, checks Latest again, snapshots and returns new Windows executable',async t=>{
 const {root,opts,events}=await setup(t)
 assert.equal(await applyUpdate(opts),join(root,'Programs/Planora/6.2.1-x64/Planora.exe'))
 assert.deepEqual(events,[1,'install','snapshot','helper'])
})
test('Reject wrong OS, arch, old versions, missing digest, manual/replaced assets',async t=>{
 const {opts:{update},data}=await setup(t)
 for(const [os,arch] of [['win32','arm64'],['darwin','arm64'],['linux','x64']])
  assert.throws(()=>plan(update,'6.2.0',os,arch))
 for(const patch of [{digest:''},{asset:'../x.exe'},{size:9e9},{official:false},{manifest:null},{version:'6.2.0'}])
  assert.throws(()=>plan({...update,...patch},'6.2.0','win32','x64'))
 data.assets[0].uploader={login:'other'}
 assert.equal((await release('6.2.0','win32','x64',async()=>Response.json(data))).official,false)
})
test('Reject altered, incomplete, oversized or redirected packages and withdrawn releases',async t=>{
 for(const bad of [Buffer.alloc(512),Buffer.alloc(10),Buffer.alloc(513),'redirect','withdrawn','manifest','cancel']){
  const {opts,events,data,controller}=await setup(t)
  const original=opts.fetcher
  opts.fetcher=async(url,init)=>{
   if(url.endsWith('/data')){
    if(bad==='redirect')return Response.redirect('https://example.org/file')
    if(bad==='withdrawn')data.draft=true
    if(bad==='cancel')controller.abort()
    if(Buffer.isBuffer(bad))return new Response(bad)
   }
   if(bad==='manifest'&&url.endsWith('.txt'))return new Response('bad')
   return original(url,init)
  }
  await assert.rejects(applyUpdate(opts))
  assert(!events.includes('snapshot')&&!events.includes('helper'))
  assert.deepEqual(await readdir(opts.profile),[])
 }
})
test('Snapshot failure prevents installer launch',async t=>{
 const {opts,events}=await setup(t)
 opts.snapshot=()=>{throw Error('disk full')}
 await assert.rejects(applyUpdate(opts),/disk full/)
 assert(!events.includes('helper'))
})
test('Mac verifies the staged app before swapping, keeps current app on signature error',async t=>{
 for(const fail of [true,false]){
  const root=await fixture(t),bundle=join(root,'Planora.app'),calls=[]
  await mkdir(bundle)
  const run=async(file,args)=>{
   calls.push(file)
   if(args[0]==='attach')await mkdir(join(args.at(-1),'Planora.app'))
   if(file.endsWith('ditto'))await makeApp(args[1],'darwin')
   if(file.endsWith('codesign')&&fail)throw Error('invalid signature')
   if(file==='swap')assert.equal(args[0],bundle)
  }
  const install=installMac({file:'demo.dmg',version:'6.2.1',helper:'swap',bundle,folder:root,run})
  if(fail)await assert.rejects(install,/invalid signature/)
  else assert.equal(await install,join(bundle,'Contents/MacOS/Planora'))
  assert.deepEqual(calls,['/usr/bin/hdiutil','/usr/bin/ditto','/usr/bin/hdiutil','/usr/bin/codesign',...fail?[]:['swap']])
 }
})
test('Windows shell helper forwards /S, waits and reports installer failure',{skip:process.platform!=='win32'},async t=>{
 const {execFileSync}=await import('node:child_process')
 const root=await fixture(t)
 const helper=join(root,'update.exe'),target=join(root,'fixture.exe')
 const stub=join(root,'fixture.c')
 const run=(cmd,args)=>execFileSync(cmd,args,{timeout:45000})
 await writeFile(stub,'#include <string.h>\n#include <stdlib.h>\nint main(int n,char** v){return n!=2 || strcmp(v[1],"/S") || getenv("PLANORA_STUB_FAIL")!=0;}')
 run('gcc',['native/update-win.c','-mwindows','-lshell32','-lole32','-o',helper])
 run('gcc',[stub,'-o',target])
 run(helper,[target])
 assert.throws(()=>execFileSync(helper,[target],{timeout:45000,env:{...process.env,PLANORA_STUB_FAIL:'1'}}))
})
