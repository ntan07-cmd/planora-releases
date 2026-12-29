// Reminder timers live in the main process, so they fire while the window is hidden or locked.
const GRACE=60*60000,STEP=30*60000
const text=(v,n)=>typeof v==='string'?v.replace(/[\x00-\x1f]+/g,' ').trim().slice(0,n):''
export function createAlerts({notify,now=Date.now,setTimer=setTimeout,clearTimer=clearTimeout}){
 let list=[],locked=false,timer
 const seen=new Set()
 function plan(){
  clearTimer(timer);timer=undefined
  if(!list.length)return
  // Wake at least every half hour. Long timers drift when the computer sleeps.
  timer=setTimer(run,Math.min(STEP,Math.max(0,list[0].at-now())))
  timer?.unref?.()
 }
 function flush(){
  const t=now(),due=list.filter(a=>a.at<=t)
  list=list.filter(a=>a.at>t)
  for(const a of due){
   if(seen.has(a.id))continue
   seen.add(a.id)
   if(t-a.at<=GRACE)notify(locked?{title:'Planora',body:'Bạn có lịch sắp tới. Mở khóa để xem.',open:''}:a)
  }
 }
 const run=()=>{flush();plan()}
 return {
  // The renderer replaces the whole queue after every change. Show items that came due while asleep first.
  set(items){
   if(!Array.isArray(items)||items.length>500)throw Error('Danh sách nhắc việc không hợp lệ.')
   flush()
   locked=false
   list=items.filter(a=>a&&Number.isFinite(a.at)&&typeof a.id==='string'&&a.id.length<=120&&!seen.has(a.id))
    .map(a=>({id:a.id,at:a.at,title:text(a.title,130)||'Planora',body:text(a.body,200),open:text(a.open,200)})).sort((a,b)=>a.at-b.at)
   plan()
  },
  lock(){locked=true},
  wake:run,
  stop(){clearTimer(timer);list=[]}
 }
}
