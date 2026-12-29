import {check,Problem} from './validation.mjs'
const LIMIT=5*1024*1024
// Linked calendars are read only. Only public HTTPS hosts are allowed, and each redirect is checked again.
export function calendarURL(value,base){
 let u
 try{u=new URL(value,base)}catch{throw new Problem(400,'Địa chỉ lịch không hợp lệ.')}
 const host=u.hostname.replace(/\.$/,'')
 check(u.protocol==='https:'&&!u.username&&!u.password&&(!u.port||u.port==='443'),'Địa chỉ lịch phải là liên kết https:// công khai.')
 check(host.includes('.')&&!/^[\d.]+$/.test(host)&&!host.startsWith('[')&&!/(?:^|\.)(?:localhost|local|internal|lan|home|arpa)$/i.test(host),'Địa chỉ lịch phải là liên kết https:// công khai.')
 u.hash=''
 return u
}
async function readText(r){
 const parts=[]
 let size=0
 for await(const part of r.body){
  size+=part.length
  check(size<=LIMIT,'Lịch này lớn hơn 5 MiB.')
  parts.push(part)
 }
 return Buffer.concat(parts).toString('utf8')
}
export async function fetchCalendar(value,fetcher=fetch){
 check(typeof value==='string'&&value.length<=2000,'Địa chỉ lịch không hợp lệ.')
 const signal=AbortSignal.timeout(20000)
 let url=calendarURL(value)
 try{
  for(let hop=0;hop<5;hop++){
   const r=await fetcher(url.href,{redirect:'manual',signal,credentials:'omit',headers:{Accept:'text/calendar, text/plain;q=0.8'}})
   if([301,302,303,307,308].includes(r.status)&&r.headers.get('location')){
    await r.body?.cancel()
    url=calendarURL(r.headers.get('location'),url)
    continue
   }
   check(r.ok,r.status===404||r.status===403||r.status===401?'Lịch không còn được chia sẻ ở địa chỉ này.':'Máy chủ lịch báo lỗi '+r.status+'.',502)
   const text=await readText(r)
   check(/^\uFEFF?\s*BEGIN:VCALENDAR/i.test(text),'Địa chỉ này không trả về lịch iCal. Hãy dùng địa chỉ kết thúc bằng .ics.')
   return text
  }
 }catch(e){
  if(e instanceof Problem)throw e
  throw new Problem(502,signal.aborted?'Máy chủ lịch phản hồi quá lâu.':'Không tải được lịch. Kiểm tra kết nối mạng.')
 }
 throw new Problem(400,'Địa chỉ lịch chuyển hướng quá nhiều lần.')
}
