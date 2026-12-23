import {test} from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,mkdtempSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {storage} from '../desktop/data.mjs'
import {channelInfo,paths} from '../desktop/channels.mjs'
import {release} from '../desktop/releases.mjs'
const channels=['dev','beta','stable']
test('All channels have separate identities, Chromium state, home, database and snapshots',async t=>{
 const tmp=mkdtempSync(join(tmpdir(),'planora-'))
 t.after(()=>rmSync(tmp,{recursive:true,force:true}))
 const infos=channels.map(c=>channelInfo(c,'6.1.1',5))
 for(const key of ['name','appId','productName','assetPrefix','versionLabel'])assert.equal(new Set(infos.map(i=>i[key])).size,3)
 for(const local of [tmp,join(tmp,'Local')]){
  const dirs=infos.map(i=>paths(i,tmp,local))
  assert.equal(new Set(dirs.map(d=>d.profile)).size,3)
  const stores=dirs.map(d=>storage(d.dir))
  assert.equal(stores[2].file,join(local,'Planora','Data','workspace.sqlite'))
  for(let i=0;i<3;i++)stores[i].install('<html>'+channels[i]+'</html>')
  for(let i=0;i<3;i++){
   const snap=await stores[i].snapshot()
   assert.equal(storage(snap).readHome().toString(),'<html>'+channels[i]+'</html>')
   assert(snap.startsWith(join(dirs[i].dir,'snapshots')))
  }
 }
 assert.throws(()=>channelInfo('','6.1.1'))
 assert.throws(()=>channelInfo('release','6.1.1'))
})
test('Dev never requests a release. Beta ignores Stable and drafts and uses numeric precedence',async()=>{
 let calls=0
 for(const [os,arch,suffix] of [['darwin','arm64','Mac-arm64.dmg'],['win32','x64','Windows-x64.exe'],['win32','arm64','Windows-arm64.exe']]){
  const make=(tag,pre=true)=>({tag_name:'v'+tag,prerelease:pre,assets:[{name:'Planora-Beta-'+suffix},{name:'Planora-'+suffix}]})
  const feed=[make('6.1.2',false),make('6.1.1-beta.12'),make('6.1.1-beta.9'),{...make('6.2.0-beta.1'),draft:true},make('6.2.0-beta.2',false),make('7.0.0-dev.1')]
  const get=(channel,serial,items=feed)=>release('6.1.1',os,arch,async url=>{
   calls++
   assert.equal(url.endsWith('/latest'),channel==='stable')
   return Response.json(items)
  },channel,serial)
  const before=calls
  assert.equal(await get('dev',0),null)
  assert.equal(calls,before)
  const beta=await get('beta',9)
  assert.equal(beta.asset,'Planora-Beta-'+suffix)
  assert.equal(beta.version,'6.1.1-beta.12')
  assert.equal(await get('beta',12),null)
  assert.equal(await get('stable',0,feed[1]),null)
  assert.equal((await get('stable',0,feed[0])).asset,'Planora-'+suffix)
 }
})
test('Staged version, name, build and platform match the selected channel',()=>{
 for(const os of ['darwin','win32']){
  const meta=JSON.parse(readFileSync('stage/'+os+'/app/package.json'))
  const expected=channelInfo(process.env.PLANORA_CHANNEL||'dev',JSON.parse(readFileSync('package.json')).version,Number(process.env.PLANORA_BUILD||0))
  for(const key in expected)assert.equal(meta[key],expected[key])
  assert.equal(meta.edition,os)
  assert.equal(existsSync('stage/'+os+'/app/demo.html'),expected.channel==='dev')
 }
})
