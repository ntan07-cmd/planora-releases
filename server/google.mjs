import {createServer} from 'node:http'
import {createHash,randomBytes} from 'node:crypto'
import {once} from 'node:events'
import {Problem,check} from './validation.mjs'

const scope='https://www.googleapis.com/auth/drive.appdata'
const api='https://www.googleapis.com/drive/v3/',upload='https://www.googleapis.com/upload/drive/v3/files'
const tokenURL='https://oauth2.googleapis.com/token'
const page=(title,text)=>`<!DOCTYPE html><html lang="vi"><meta charset="utf-8"><title>Planora</title><style>body{font:17px/1.6 system-ui;display:grid;place-items:center;min-height:90vh;margin:0;background:#f3faf6;color:#143c31}main{text-align:center;padding:24px}h1{font-size:30px;margin:0 0 8px}</style><main><h1>${title}</h1><p>${text}</p></main></html>`

export const validClient=c=>!!c&&typeof c.id==='string'&&/^[\w-]+\.apps\.googleusercontent\.com$/.test(c.id)&&(c.secret==null||typeof c.secret==='string'&&/^[\w-]{0,100}$/.test(c.secret))
// The file downloaded from Google Cloud for a "Desktop app" client.
export function readClient(json){
 const o=json?.installed,c={id:o?.client_id,secret:o?.client_secret||''}
 check(validClient(c),'Đây không phải tệp OAuth của loại “Desktop app”. Hãy tải lại từ Google Cloud.')
 return c
}
async function call(fetcher,url,options={},wait=60000){
 try{return await fetcher(url,{redirect:'error',...options,signal:AbortSignal.timeout(wait)})}
 catch{throw new Problem(503,'Chưa kết nối được với Google. Kiểm tra mạng rồi thử lại.')}
}
async function exchange(fetcher,client,fields){
 const body=new URLSearchParams({client_id:client.id,...(client.secret?{client_secret:client.secret}:{}),...fields}).toString()
 const r=await call(fetcher,tokenURL,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body}),j=await r.json().catch(()=>({}))
 if(r.ok&&typeof j.access_token==='string')return j
 if(j.error==='invalid_grant')throw Object.assign(new Problem(409,'Google đã ngắt quyền truy cập. Hãy đăng nhập Google lại.'),{signedOut:true})
 throw new Problem(502,j.error==='invalid_client'?'Mã ứng dụng Google chưa đúng hoặc đã bị xóa.':'Google chưa chấp nhận đăng nhập. Hãy thử lại.')
}
/* Sign in through the user's own browser. Google returns to a one-time address on this machine (PKCE). */
export async function signIn({client,open,fetcher,signal,minutes=5}){
 const verifier=randomBytes(48).toString('base64url'),state=randomBytes(24).toString('base64url')
 const server=createServer()
 server.listen(0,'127.0.0.1');await once(server,'listening')
 const redirect='http://127.0.0.1:'+server.address().port
 let timer,stop
 try{
  const code=await new Promise((ok,fail)=>{
   stop=()=>fail(new Problem(409,'Đã hủy đăng nhập Google.'))
   if(signal?.aborted)return stop()
   signal?.addEventListener('abort',stop,{once:true})
   timer=setTimeout(()=>fail(new Problem(408,'Hết thời gian đăng nhập Google. Hãy thử lại.')),minutes*60000)
   server.on('request',(req,res)=>{
    const say=(status,...t)=>{res.writeHead(status,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'",Connection:'close'});res.end(page(...t))}
    const url=new URL(req.url,redirect),q=url.searchParams
    if(req.method!=='GET'||url.pathname!=='/'||'http://'+req.headers.host!==redirect||q.get('state')!==state)return say(404,'Không có trang này','Hãy quay lại Planora.')
    if(q.get('code')){say(200,'Đã đăng nhập Google','Bạn có thể đóng trang này và quay lại Planora.');ok(q.get('code'))}
    else{say(200,'Chưa đăng nhập','Bạn đã từ chối quyền. Hãy quay lại Planora để thử lại.');fail(new Problem(409,'Bạn chưa cho phép Planora dùng Google Drive.'))}
   })
   const url='https://accounts.google.com/o/oauth2/v2/auth?'+new URLSearchParams({client_id:client.id,redirect_uri:redirect,response_type:'code',scope,state,code_challenge:createHash('sha256').update(verifier).digest('base64url'),code_challenge_method:'S256',access_type:'offline',prompt:'consent select_account'})
   Promise.resolve(open(url)).catch(()=>fail(new Problem(500,'Không mở được trình duyệt.')))
  })
  const t=await exchange(fetcher,client,{code,code_verifier:verifier,grant_type:'authorization_code',redirect_uri:redirect})
  check(String(t.scope||'').split(' ').includes(scope),'Hãy đánh dấu ô cho phép Planora lưu dữ liệu của app trong Google Drive rồi thử lại.',403)
  check(typeof t.refresh_token==='string','Google chưa cấp quyền lâu dài. Hãy thử đăng nhập lại.',502)
  return {refresh:t.refresh_token,access:t.access_token}
 }finally{clearTimeout(timer);signal?.removeEventListener('abort',stop);server.close();server.closeIdleConnections?.()}
}
/* Only the hidden folder that belongs to Planora can be reached with this permission. */
export class Drive{
 constructor({client,refresh,access='',fetcher,pause=ms=>new Promise(r=>setTimeout(r,ms))}){Object.assign(this,{client,refresh,access,fetcher,pause})}
 async request(url,options={},wait){
  let renewed=false
  for(let i=0;;i++){
   if(!this.access){this.access=(await exchange(this.fetcher,this.client,{refresh_token:this.refresh,grant_type:'refresh_token'})).access_token;renewed=true}
   const r=await call(this.fetcher,url,{...options,headers:{...options.headers,Authorization:'Bearer '+this.access}},wait)
   if(r.ok)return r
   if(r.status===401&&!renewed){this.access='';continue}
   const why=(await r.json().catch(()=>({}))).error,reason=why?.errors?.[0]?.reason||''
   if(i<3&&(r.status===429||r.status>=500||/rateLimit/i.test(reason))){await this.pause(700*2**i);continue}
   if(reason==='storageQuotaExceeded')throw new Problem(507,'Google Drive của bạn đã hết dung lượng.')
   if(reason==='accessNotConfigured')throw new Problem(502,'Dự án Google chưa bật Google Drive API.')
   if(r.status===404)throw Object.assign(new Problem(404,'Không tìm thấy dữ liệu trên Google Drive.'),{missing:true})
   throw new Problem(502,'Google Drive báo lỗi '+r.status+'. Hãy thử lại sau.')
  }
 }
 async email(){return String((await (await this.request(api+'about?fields=user(emailAddress)')).json()).user?.emailAddress||'').slice(0,200)}
 async list(){
  const out=[];let next=''
  do{
   const j=await (await this.request(api+'files?'+new URLSearchParams({spaces:'appDataFolder',pageSize:'1000',fields:'nextPageToken,files(id,name,size,md5Checksum,createdTime)',...(next?{pageToken:next}:{})}))).json()
   out.push(...(j.files||[]));next=j.nextPageToken
  }while(next)
  return out
 }
 async read(file,limit){
  check(Number(file.size)<=limit,'Dữ liệu trên Google Drive quá lớn.',413)
  return Buffer.from(await (await this.request(api+'files/'+encodeURIComponent(file.id)+'?alt=media',{},600000)).arrayBuffer())
 }
 // Resumable upload, so a file only appears once all of it has arrived.
 async write(name,bytes,id){
  const r=await this.request(upload+(id?'/'+encodeURIComponent(id):'')+'?uploadType=resumable&fields=id,name,size,md5Checksum,createdTime',{method:id?'PATCH':'POST',
   headers:{'Content-Type':'application/json; charset=UTF-8','X-Upload-Content-Type':'application/octet-stream','X-Upload-Content-Length':String(bytes.length)},body:JSON.stringify(id?{}:{name,parents:['appDataFolder']})})
  const to=r.headers.get('location')
  check(to&&/^https:\/\/www\.googleapis\.com\//.test(to),'Google chưa nhận tệp. Hãy thử lại.',502)
  return (await this.request(to,{method:'PUT',headers:{'Content-Type':'application/octet-stream'},body:bytes},600000)).json()
 }
 async remove(id){try{await this.request(api+'files/'+encodeURIComponent(id),{method:'DELETE'})}catch(e){if(!e.missing)throw e}}
 async revoke(){await call(this.fetcher,'https://oauth2.googleapis.com/revoke',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({token:this.refresh}).toString()}).catch(()=>{})}
}
