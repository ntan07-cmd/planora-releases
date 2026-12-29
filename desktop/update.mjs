import {createHash} from 'node:crypto'
import {execFile} from 'node:child_process'
import {setTimeout as pause} from 'node:timers/promises'
import {promisify} from 'node:util'
import {basename,dirname,join,resolve} from 'node:path'
import {mkdir,mkdtemp,readFile,rm,open,lstat,rmdir,writeFile,statfs} from 'node:fs/promises'
import {newer,release} from './releases.mjs'

const execute=promisify(execFile)
const origin='https://github.com/ntan07-cmd/planora-releases/releases/'
const redirected=new Set(['release-assets.githubusercontent.com','objects.githubusercontent.com'])
const hashPattern=/^sha256:[a-f0-9]{64}$/
const requireValid=(yes,msg='Thông tin bản cập nhật không hợp lệ.')=>{if(!yes)throw Error(msg)}
const mismatch='Không thể xác minh bộ cài. Hãy kiểm tra cập nhật lại.'
const checks='SHA256SUMS.txt'

// Use the fixed project and tag, never an arbitrary link in release notes.
export function plan(update,current,platform,arch){
 const {version,asset,digest,size,manifest,official}=update
 const mac=platform==='darwin'
 requireValid(mac?arch==='arm64':platform==='win32'&&['arm64','x64'].includes(arch))
 const name=mac?'Planora-Mac-arm64.dmg':'Planora-Windows-'+arch+'.exe'
 requireValid(newer(version,current)&&asset===name&&official&&hashPattern.test(digest)&&
  hashPattern.test(manifest?.digest)&&Number.isSafeInteger(size)&&size>0&&size<=512*1024*1024&&
  Number.isSafeInteger(manifest.size)&&manifest.size>0&&manifest.size<=16384,mismatch)
 return origin+'download/v'+version+'/'
}

async function download(url,expected,write,signal,fetcher){
 let response
 for(let i=0;i<4;i++){
  response=await fetcher(url,{redirect:'manual',signal,headers:{'User-Agent':'Planora-desktop','Accept-Encoding':'identity'}})
  if(response.status===200)break
  await response.body?.cancel()
  if([502,503,504].includes(response.status)&&i<2){
   await pause(900*(i+1),undefined,{signal})
   continue
  }
  requireValid([301,302,303,307,308].includes(response.status),'Không tải được tệp từ GitHub.')
  const next=new URL(response.headers.get('location'),url)
  requireValid(next.protocol==='https:'&&!next.username&&!next.password&&!next.port&&redirected.has(next.hostname),mismatch)
  url=next.href
 }
 requireValid(response.status===200&&response.body,mismatch)
 const length=response.headers.get('content-length')
 if(length!==null&&Number(length)!==expected.size){await response.body.cancel();throw Error(mismatch)}
 const hash=createHash('sha256')
 let size=0
 for await(const chunk of response.body){
  signal.throwIfAborted()
  size+=chunk.length
  requireValid(size<=expected.size,mismatch)
  hash.update(chunk)
  await write(chunk,size)
 }
 requireValid(size===expected.size&&'sha256:'+hash.digest('hex')===expected.digest,mismatch)
}

export async function fetchPackage({update,current,platform,arch,folder,signal,progress,fetcher=fetch}){
 const base=plan(update,current,platform,arch)
 let text=''
 await download(base+checks,update.manifest,chunk=>{text+=Buffer.from(chunk).toString('ascii')},signal,fetcher)
 const lines=text.trimEnd().split(/\r?\n/).filter(s=>s.endsWith('  '+update.asset))
 requireValid(lines.length===1&&lines[0]===update.digest.slice(7)+'  '+update.asset,mismatch)
 const file=join(folder,update.asset)
 const fd=await open(file,'wx',0o600)
 try{
  await download(base+update.asset,update,async(chunk,n)=>{
   await fd.writeFile(chunk)
   progress(n/update.size)
  },signal,fetcher)
  await fd.sync()
 }finally{await fd.close()}
 return file
}

async function checkApp(root,platform,version){
 const app=join(root,platform==='darwin'?'Contents/Resources/app':'resources/app')
 const meta=JSON.parse(await readFile(join(app,'package.json'),'utf8'))
 requireValid(meta.version===version&&meta.edition===platform&&meta.channel==='stable'&&meta.appId==='app.planora.desktop'&&
  meta.productName==='Planora'&&meta.main==='desktop/main.mjs'&&(await lstat(join(app,meta.main))).isFile(),mismatch)
 const exe=join(root,platform==='darwin'?'Contents/MacOS/Planora':'Planora.exe')
 requireValid((await lstat(exe)).isFile(),mismatch)
 return exe
}
export async function installWindows({file,arch,version,helper,local,run=execute}){
 const root=join(local,'Programs','Planora',version+'-'+arch)
 // Preserve Internet origin. The shell can display Windows security prompts.
 await writeFile(file+':Zone.Identifier','[ZoneTransfer]\r\nZoneId=3\r\n')
 await run(helper,[file],{cwd:dirname(file),windowsHide:true})
 return checkApp(root,'win32',version)
}

export async function installMac({file,version,helper,bundle,folder,run=execute}){
 requireValid(basename(bundle)==='Planora.app'&&!bundle.startsWith('/Volumes/')&&!bundle.includes('/AppTranslocation/')&&
  (await lstat(bundle)).isDirectory(),'Hãy đặt Planora.app trong Applications hoặc ~/Applications rồi mở lại.')
 const mount=join(folder,'volume')
 await mkdir(mount,{mode:0o700})
 let stage
 try{
  stage=await mkdtemp(join(dirname(bundle),'.planora-'))
 }catch{throw Error('Không thể ghi vào thư mục cài đặt. Hãy đặt Planora.app trong ~/Applications rồi mở lại.')}
 const staged=join(stage,'Planora.app')
 let swapped=false
 try{
  await run('/usr/bin/hdiutil',['attach',file,'-readonly','-nobrowse','-noautoopen','-mountpoint',mount],{timeout:120000})
  try{
   const src=join(mount,'Planora.app')
   requireValid((await lstat(src)).isDirectory(),mismatch)
   await run('/usr/bin/ditto',[src,staged],{timeout:180000})
  }finally{await run('/usr/bin/hdiutil',['detach',mount],{timeout:60000})}
  await checkApp(staged,'darwin',version)
  await run('/usr/bin/codesign',['--verify','--deep','--strict',staged],{timeout:60000})
  await run(helper,[bundle,staged])
  swapped=true
  return join(bundle,'Contents/MacOS/Planora')
 }finally{
  if(!swapped)await rm(stage,{recursive:true,force:true})
 }
}

// Never recursively remove the download directory. A failed detach can leave a mounted volume.
export async function applyUpdate(opts){
 const {update,current,platform,arch,profile,appDir,signal,snapshot,onInstall,fetcher=fetch}=opts
 plan(update,current,platform,arch)
 const folder=await mkdtemp(join(profile,'update-'))
 const file=join(folder,update.asset)
 const mac=platform==='darwin'
 const helper=join(appDir,'native',mac?'update':'update.exe')
 const bundle=resolve(appDir,'../../..')
 const local=opts.local
 try{
  for(const path of [profile,mac?dirname(bundle):local]){
   const stat=await statfs(path)
   requireValid(stat.bavail*stat.bsize>=update.size*6,'Cần thêm dung lượng trống để cập nhật.')
  }
  await fetchPackage({...opts,folder,signal:AbortSignal.any([signal,AbortSignal.timeout(600000)])})
  const latest=await release(current,platform,arch,fetcher)
  requireValid(latest?.version===update.version&&latest.digest===update.digest&&latest.official&&
   latest.manifest.digest===update.manifest.digest,'Bản phát hành đã thay đổi. Hãy kiểm tra lại.')
  signal.throwIfAborted()
  onInstall()
  await snapshot()
  if(mac)return await installMac({file,version:update.version,helper,bundle,folder,run:opts.run})
  return await installWindows({file,version:update.version,helper,local,arch,run:opts.run})
 }finally{
  await rm(file,{force:true}).catch(()=>{})
  await rmdir(join(folder,'volume')).catch(()=>{})
  await rmdir(folder).catch(()=>{})
 }
}
