import {localActions,needsWorkspace,planWorkspace} from './workspace.mjs'
import {assistant,providers,stats,plan,financialInput,today} from './shared.mjs'
import {Problem,check,isObj} from './validation.mjs'
export function configure(s,b,customURL){
 const {provider,model,auto,parse}=b
 check(Object.hasOwn(providers,provider)&&typeof model==='string'&&model.trim()&&model.length<=256,'Kiểm tra nhà cung cấp và model.')
 let url=providers[provider][0]
 if(provider==='custom'){
  check(customURL&&b.url===customURL,'Đặt NT_AI_URL đúng với URL tùy chỉnh trên máy chủ trước khi kết nối.')
  let target
  try{target=new URL(customURL)}catch{throw new Problem(422,'URL không hợp lệ.')}
  check(!target.username&&!target.password&&!target.hash&&!target.search&&
   (target.protocol==='https:'||(target.protocol==='http:'&&['127.0.0.1','localhost','[::1]'].includes(target.hostname))),'Cần HTTPS hoặc localhost, không kèm thông tin đăng nhập hay chuỗi truy vấn.')
  url=customURL
 }
 check(typeof b.key==='string'&&typeof auto==='boolean'&&typeof parse==='boolean')
 const key=b.key.trim()||(s.ai?.url===url?s.ai.key:'')
 check((key||provider==='custom')&&key.length<=8192&&!/[\r\n]/.test(key),'Vui lòng nhập khóa API hợp lệ.')
 s.ai={provider,model:model.trim(),url,auto,parse,key}
 const {key:ignored,...safe}=s.ai
 return {...safe,hasKey:!!key}
}
// Restrict outgoing requests to the configured endpoint. Never accept a
// caller-supplied prompt, HTTP headers or another destination for a request.
function transport(s,fetcher,timeout=16500){
 const cfg=s.ai
 return async(url,init)=>{
  check(cfg&&url===cfg.url&&cfg===s.ai,'Cấu hình đã thay đổi.',409)
  const ac=new AbortController()
  s.active.add(ac)
  const timer=setTimeout(()=>ac.abort(),timeout)
  try{
   const r=await fetcher(url,{...init,signal:ac.signal,redirect:'error',credentials:'omit'})
   if(!r.ok){await r.body?.cancel();throw new Problem(502,'HTTP '+r.status)}
   const chunks=[]
   let len=0
   for await(const part of r.body){
    len+=part.byteLength
    check(len<=1024*1024,'Dữ liệu trả về quá lớn.',502)
    chunks.push(part)
   }
   const obj=JSON.parse(Buffer.concat(chunks).toString())
   return {ok:true,json:async()=>obj}
  }catch(e){
   if(e instanceof Problem)throw e
   throw new Problem(ac.signal.aborted?504:502,ac.signal.aborted?'Đã hết thời gian chờ.':'Không kết nối được với API.')
  }finally{clearTimeout(timer);s.active.delete(ac)}
 }
}
export function disconnect(s){for(const a of s.active)a.abort();s.ai=null}
function allowAI(s){
 const now=Date.now()
 s.calls=s.calls.filter(t=>t>now-60000)
 check(!s.active.size||s.active.size<2,'Vui lòng đợi phản hồi AI.',429)
 check(s.calls.length<20,'HTTP 429',429)
 s.calls.push(now)
}
export async function recommend(s,d,body,fetcher){
 check(s.ai,'Chưa cấu hình AI.',409)
 allowAI(s)
 const input=s.demo?body.input:financialInput(d)
 check(isObj(input)&&Array.isArray(input.no),'Thiếu dữ liệu.')
 const api=assistant(d,transport(s,fetcher))
 try{
  const result=await api.requestAI(s.ai,input,new AbortController().signal)
  if(!s.demo)result.allocation=plan(stats(d,today()),result.ratio,result.sequence)
  return result
 }catch(e){
  if(e instanceof Problem)throw e
  throw new Problem(502,'Phản hồi AI không hợp lệ.')
 }
}
export async function quick(s,d,text,fetcher,workspace=false){
 check(typeof text==='string'&&text.trim()&&text.length<=5000,'Nhập từ 1 đến 5.000 ký tự.')
 const api=assistant(d,transport(s,fetcher))
 const extended=needsWorkspace(text)
 if(workspace&&s.ai?.parse){
  const config=s.ai
  try{
   allowAI(s)
   const actions=await planWorkspace(text,config,transport(s,fetcher,45000))
   check(config===s.ai,'Kết nối đã thay đổi.',409)
   return {actions,how:'AI · '}
  }catch(e){
   // Never turn a failed document or edit request into an unrelated task.
   if(extended||config!==s.ai||e.status===422)throw e
   try{
    if(api.quickPolicy(text))throw e
    return {items:s.demo?null:api.validQuick(api.quickLocal(text),true),how:'Xử lý trên máy · '}
   }catch{throw e}
  }
 }
 if(workspace&&extended)return {actions:localActions(text),how:'Trên máy · '}
 let how='',remote
 try{remote=api.quickPolicy(text)}catch(e){throw new Problem(422,e.message)}
 if(s.ai?.parse&&remote){
  try{
   allowAI(s)
   return {items:await api.parseQuickAI(text,s.ai),how:'AI · '}
  }catch{how='Dùng bộ nhận diện trên máy · '}
 }
 if(s.demo)return {how}
 try{return {items:api.validQuick(api.quickLocal(text),true),how}}
 catch(e){throw new Problem(422,e.message)}
}
