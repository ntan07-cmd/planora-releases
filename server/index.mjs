import {attachDevice} from './device.mjs'
import {createServer} from 'node:http'
import {randomBytes,createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {resolve,join} from 'node:path'
import {homedir} from 'node:os'
import {once} from 'node:events'
import {Vault} from './vault.mjs'
import {Problem,check,revision,isObj,MAX_JSON,MAX_TOTAL,MiB,groups} from './validation.mjs'
import {json,unpack,matchFiles} from './format.mjs'
import {stats,plan,today,first} from './shared.mjs'
import {fetchCalendar} from './calendar.mjs'
import {configure,disconnect,recommend,quick} from './ai.mjs'
import {createSync} from './sync.mjs'
import {validClient,readClient} from './google.mjs'
import {createRecovery,openRecovery,rekey,cloudRecovery,cleanCode} from './account.mjs'

export const defaultDir=()=>resolve(process.env.NT_DATA_DIR||join(homedir(),'Library','Application Support','Planora'))
const html=readFileSync(new URL('../public/index.html',import.meta.url),'utf8')
const script=html.slice(html.indexOf('<script>')+8,html.lastIndexOf('</script>')).replace(/\r\n?/g,'\n')
const hash=createHash('sha256').update(script).digest('base64')
const headers={
 'Content-Security-Policy':"default-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'; script-src 'sha256-"+hash+"' blob:; worker-src blob:; style-src 'unsafe-inline'; img-src data: blob:; font-src data: blob:; connect-src 'self' blob:; media-src blob:; frame-src blob:",
 'X-Frame-Options':'DENY','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer',
 'Cross-Origin-Resource-Policy':'same-origin','Cache-Control':'no-store','Permissions-Policy':'camera=(), microphone=(), geolocation=()'
}
function send(res,obj,status=200){
 if(res.destroyed)return
 res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(obj))
}
async function download(res,parts){
 const size=parts.reduce((a,b)=>a+b.length,0)
 res.writeHead(200,{'Content-Type':'application/octet-stream','Content-Length':size,'Content-Disposition':'attachment'})
 for(let i=0;i<parts.length;i++){
  if(res.destroyed)return
  if(i===parts.length-1){res.end(parts[i]);return}
  if(!res.write(parts[i]))await new Promise(resolve=>{
   const onReady=()=>{res.off('drain',onReady);res.off('close',onReady);resolve()}
   res.once('drain',onReady);res.once('close',onReady)
  })
 }
 res.end()
}
async function body(req,limit){
 const length=Number(req.headers['content-length'])
 check(Number.isSafeInteger(length)&&length>0,'Thiếu độ dài yêu cầu.',411)
 check(length<=limit,'Dữ liệu tải lên vượt giới hạn.',413)
 const buf=Buffer.allocUnsafe(length)
 let i=0
 for await(const part of req){check(i+part.length<=length,'Dữ liệu quá lớn.',413);part.copy(buf,i);i+=part.length}
 check(i===length,'Dữ liệu chưa truyền xong.',400)
 return buf
}
const failAuth='Phiên đã hết hạn. Tải lại trang và đăng nhập lại.'
export function createApp({dir=defaultDir(),clock=Date.now,fetcher=fetch,device,customURL=process.env.NT_AI_URL,google,pause}={}){
 const vault=new Vault(dir),sessions=new Map()
 function revoke(token){
  const s=sessions.get(token)
  if(s){disconnect(s);s.key?.fill(0);sessions.delete(token)}
 }
 function sweep(){
  if(device)return
  const now=clock()
  for(const [t,s] of sessions)if(now-s.seen>=1800000||now-s.start>=43200000)revoke(t)
 }
 function grant(account={}){
  sweep()
  const token=randomBytes(32).toString('base64url')
  const {key,rev,data}=account
  check(sessions.size<64,'Đã mở quá nhiều phiên. Đóng các tab cũ và thử lại.',429)
  const saved=key&&profile?.loadAI(),ai=saved&&(saved.provider!=='custom'||saved.url===customURL)?saved:null
  sessions.set(token,{key,demo:!key,start:clock(),seen:clock(),active:new Set(),ai,calls:[]})
  const {key:hidden,...safe}=ai||{}
  return {token,rev,data,...(ai?{ai:{...safe,hasKey:!!hidden}}:{}),username:account.username,canReset:account.canReset}
 }
 const profile=device?attachDevice(vault,device):null
 // Built into released apps. The file is only for trying a new Google project before a release.
 const clientFile=join(dir,'google.json')
 let client=validClient(google)?google:null
 if(device?.open&&!client)try{const c=JSON.parse(readFileSync(clientFile,'utf8'));if(validClient(c))client=c}catch{}
 const cloud=createSync({vault,client:()=>device?.open?client:null,open:url=>device.open(url),fetcher,clock,pause})
 // One step at a time. A second window or a double click must not run two passes together.
 let turn=Promise.resolve()
 const alone=fn=>{const run=turn.then(fn,fn);turn=run.catch(()=>{});return run}
 async function connect(key,b){
  const st=vault.getSealed(key,'sync')
  if(!st){
   // New cloud data is protected by the password of this vault, so check it before using it.
   if(!cloud.pending()?.found){const again=await vault.login(b.password);again.key.fill(0)}
   return cloud.open({password:b.password,recovery:cloudRecovery(vault,key)})
  }
  return cloud.reconnect(st)
 }
 const gc=setInterval(sweep,30000);gc.unref()
 let pending=0,attempts=[],usingLargeBody=false
 function throttle(){
  attempts=attempts.filter(t=>clock()-t<60000)
  check(attempts.length<10&&pending<2,'Thử lại sau một phút.',429)
  attempts.push(clock())
 }
 async function handle(req,res){
  for(const [k,v] of Object.entries(headers))res.setHeader(k,v)
  const host='127.0.0.1:'+req.socket.localPort
  check(req.headers.host===host,'Địa chỉ không được chấp nhận.',403)
  const {method,url,headers:h}=req
  if(device)check(device.secret&&h['x-planora-app']===device.secret,'Hãy mở bằng ứng dụng Planora.',403)
  if(method==='GET'&&(url==='/'||url==='/index.html')){
   res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(html);return
  }
  if(url==='/favicon.ico'){res.writeHead(204);res.end();return}
  check(/^\/api\/[a-z0-9/-]+$/.test(url),'Không có đường dẫn này.',404)
  const path=url.slice(5)
  check(h['x-nt-client']==='5'&&(!h.origin||h.origin==='http://'+host)&&(!h['sec-fetch-site']||h['sec-fetch-site']==='same-origin'||h['sec-fetch-site']==='none'),'Chỉ nhận yêu cầu từ web trên máy này.',403)
  check(['GET','POST'].includes(method),'Sai phương thức.',405)
  if(method==='GET'&&path==='status')return send(res,{exists:!!vault.rev,...profile?.status(),google:!!(device?.open&&client),recovery:!!vault.recovery})
  const token=h.authorization?.match(/^Bearer ([A-Za-z0-9_-]{43})$/)?.[1]
  sweep()
  const session=sessions.get(token)
  const live=(personal=true)=>{
   sweep()
   check(session&&session===sessions.get(token),failAuth,401)
   check(!personal||!session.demo,'Bản dùng thử không có quyền truy cập dữ liệu cá nhân.',403)
   session.seen=clock()
  }
  const auth=['setup','login','restore','recover','join'].includes(path)||!!profile&&path==='reset'
  // Signing in to Google comes first on a new machine, before there is anything local to protect.
  const fresh=['google/start','google/cancel'].includes(path)&&!vault.rev
  const open=auth||path==='demo'||fresh
  const shared=['logout','quick','ai/config','ai/plan','ai/disconnect'].includes(path)
  if(!open)live(!shared)
  if(path==='restore'&&vault.rev)live()
  if(method==='GET'){
   live()
   if(/^files\/[a-f0-9]{24}$/.test(path))return download(res,[vault.file(session.key,path.slice(6))])
   const d=vault.load(session.key),rev=vault.rev
   if(path==='workspace')return send(res,{rev,data:d})
   const match=path.match(/^records\/([a-z]+)(?:\/([a-z0-9]+))?$/)
   if(match&&groups.includes(match[1])){
    const rows=d[match[1]],data=match[2]?rows.find(o=>o.id===match[2]):rows
    check(data,'Không tìm thấy bản ghi.',404);return send(res,{rev,data})
   }
   throw new Problem(404,'Không có đường dẫn này.')
  }
  check(h.origin==='http://'+host,'Sai nguồn yêu cầu.',403)
  const mime=h['content-type']?.split(';')[0],binary=mime==='application/octet-stream'
  check(binary?['restore','changes'].includes(path):mime==='application/json'&&path!=='restore','Sai định dạng yêu cầu.',415)
  if(auth||path==='demo')throttle()
  if(binary){check(!usingLargeBody,'Đang nhận tệp khác. Vui lòng thử lại.',429);usingLargeBody=true}
  try{
   const bytes=await body(req,binary?MAX_TOTAL+3*MAX_JSON:path==='changes'?MAX_JSON+4*MiB:MiB)
   const [b,tail]=binary?unpack(bytes,MAX_JSON+4*MiB):[json(bytes),Buffer.alloc(0)]
   check(isObj(b))
   if(!open)live(!shared)
   if(path==='demo'){
    check([...sessions.values()].filter(x=>x.demo).length<16,'Có quá nhiều bản dùng thử đang mở.',429)
    return send(res,grant())
   }
   if(auth){
    check(pending<2,'Hãy đợi đăng nhập hoàn tất.',429)
    pending++
    try{
     const username=profile?.name(b.username)
     if(path==='reset'){
      const result=await profile.reset(b.password,cloud.wrap)
      for(const [t,s] of sessions)if(!s.demo)revoke(t)
      return send(res,grant(result))
     }
     if(path==='restore'){
      if(device&&vault.rev)await device.snapshot()
      const validateOwner=()=>{if(vault.rev)live()}
      validateOwner()
      const result=await vault.restore(b.rev,b.password,tail,validateOwner)
      for(const [t,s] of sessions)if(!s.demo)revoke(t)
      return send(res,grant(profile?profile.enroll(result,username):result))
     }
     if(path==='recover'){
      const old=await openRecovery(vault,b.code)
      let result
      try{result=await rekey(vault,old,b.password,{snapshot:device?.snapshot,wrap:cloud.wrap})}finally{old.fill(0)}
      for(const [t,s] of sessions)if(!s.demo)revoke(t)
      return send(res,grant(profile?profile.enroll(result,username):result))
     }
     if(path==='join'){
      check(!vault.rev,'Máy này đã có tài khoản. Hãy đăng nhập rồi bật đồng bộ.',409)
      const st=await cloud.open({password:b.password,code:b.code?cleanCode(b.code):''}),account=await vault.setup(b.password)
      cloud.save(account.key,st)
      return send(res,grant(profile?profile.enroll(account,username):account))
     }
     const account=path==='setup'?await vault.setup(b.password):await vault.login(b.password)
     return send(res,grant(profile?profile.enroll(account,username):account))
    }finally{pending--}
   }
   if(path==='session')return send(res,{rev:vault.rev})
   if(path==='google/start')return send(res,await cloud.google())
   if(path==='google/cancel'){cloud.cancel();return send(res,{ok:true})}
   if(path==='recovery')return send(res,{code:await createRecovery(vault,session.key,live)})
   if(path==='sync/client'){
    check(device?.open,'Chỉ dùng trong ứng dụng.',409)
    client=readClient(b.file);writeFileSync(clientFile,JSON.stringify(client),{mode:0o600})
    return send(res,cloud.view(session.key))
   }
   if(path==='sync')return send(res,{...cloud.view(session.key),recovery:!!vault.recovery})
   if(path==='sync/join'){const st=await alone(()=>connect(session.key,b));live();cloud.save(session.key,st);return send(res,cloud.view(session.key))}
   if(path==='sync/fetch')return send(res,await alone(()=>{live();return cloud.fetch(session.key,live)}))
   if(path==='sync/apply')return send(res,await alone(()=>{live();return cloud.apply(session.key,b.rev)}))
   if(path==='sync/push')return send(res,await alone(()=>{live();return cloud.push(session.key,live)}))
   if(path==='sync/resolve')return send(res,await alone(()=>{live();return cloud.resolve(session.key,b.rev,String(b.id),b.use===true,live)}))
   if(path==='sync/off')return send(res,await alone(()=>{live();return cloud.off(session.key,b.erase===true)}))
   if(path==='logout'){revoke(token);return send(res,{ok:true})}
   if(path==='changes')return send(res,vault.commit(session.key,b.rev,b.changes,matchFiles(b,tail)))
   if(path==='backup')return download(res,vault.backup(session.key,b.rev))
   if(path==='ai/config'){const config=configure(session,b,customURL);if(profile&&!session.demo)profile.saveAI(b.remember===true?{...session.ai,remember:true}:null);return send(res,{...config,remember:!!profile&&b.remember===true})}
   if(path==='calendar'){
    const text=await fetchCalendar(b.url,fetcher)
    live()
    return send(res,{text})
   }
   if(path==='ai/disconnect'){disconnect(session);if(!session.demo)profile?.saveAI(null);return send(res,{ok:true})}
   if(path==='summary'){
    const date=b.date||today()
    check(typeof date==='string'&&/^\d{4}-(0[1-9]|1[012])-\d\d$/.test(date)&&date<=today()&&Number.isFinite(Date.parse(date+'T12:00:00Z'))&&new Date(date+'T12:00:00Z').toISOString().slice(0,10)===date,'Chọn ngày hợp lệ trước hoặc trong hôm nay.')
    const d=vault.load(session.key),s=stats(d,first(date))
    return send(res,{rev:vault.rev,stats:s,plan:plan(s,d.budget.ratio)})
   }
   if(path==='ai/plan'||path==='quick'){
    if(!session.demo)revision(vault.rev,b.rev)
    const d=session.demo?null:vault.load(session.key)
    const answer=path==='quick'?await quick(session,d,b.text,fetcher,b.workspace===true):await recommend(session,d,b,fetcher)
    live(false)
    return send(res,answer)
   }
   throw new Problem(404,'Không có đường dẫn này.')
  }finally{if(binary)usingLargeBody=false}
 }
 const server=createServer({requestTimeout:180000,headersTimeout:15000},(req,res)=>{
  handle(req,res).catch(e=>{
   if(res.headersSent){res.destroy();return}
   if(e instanceof Problem)send(res,{error:e.message},e.status)
   else send(res,{error:'Không thể xử lý yêu cầu. Kiểm tra ổ đĩa và kho dữ liệu.'},500)
  })
 })
 server.lock=()=>{cloud.forget();for(const t of sessions.keys())revoke(t)}
 server.on('close',()=>{clearInterval(gc);for(const t of sessions.keys())revoke(t);vault.close()})
 return server
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 process.umask(0o077)
 const port=Number(process.env.NT_PORT||4317)
 if(!Number.isInteger(port)||port<1024||port>65535)throw Error('NT_PORT phải từ 1024 đến 65535.')
 const app=createApp()
 app.listen(port,'127.0.0.1')
 try{await once(app,'listening')}
 catch(e){console.error(e.code==='EADDRINUSE'?'Cổng đang bận. Đóng phiên cũ hoặc dùng NT_PORT khác.':'Không thể khởi động máy chủ.');process.exit(1)}
 console.log('Planora • http://127.0.0.1:'+port+'\nThư mục dữ liệu • '+defaultDir()+'\nDừng máy chủ bằng Control + C.')
 if(process.platform==='darwin'&&process.argv.includes('--open')){
  const {execFile}=await import('node:child_process')
  execFile('/usr/bin/open',['http://127.0.0.1:'+port+'/'],e=>{if(e)console.log('Hãy mở địa chỉ trên trong trình duyệt.')})
 }
 for(const signal of ['SIGTERM','SIGINT'])process.once(signal,()=>app.close())
}
