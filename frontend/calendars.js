/* Linked calendars, .ics files, reminders and planning preferences */
const localApp=()=>{if(typeof backend==='undefined'||session.demo)throw Error('Lịch liên kết cần không gian cá nhân trong ứng dụng Planora.');return backend}
function calendarsDialog(){
 dialog('Lịch liên kết',`<p>Xem lịch Google, Outlook hoặc Apple ngay trong Planora. Lịch liên kết chỉ để xem, không thay đổi lịch gốc.</p>
 <div class="feedList">${data.feeds.map(f=>`<div class="feedRow" style="--hue:${f.color||'#5b7cc9'}"><i></i><div><b>${clean(f.name)}</b><small>${f.items.length} mục · ${f.synced?'Cập nhật '+clean(f.synced):'Chưa cập nhật'}</small></div>${ib('feedHide:'+f.id,f.hidden?'EyeOff':'Eye',f.hidden?'Hiện lịch':'Ẩn lịch','flat')}${ib('feedSync:'+f.id,'RefreshCw','Cập nhật','flat')}${ib('delete:feeds:'+f.id,'Trash2','Bỏ liên kết','flat')}</div>`).join('')||nothing('CalendarRange','Chưa có lịch nào được liên kết')}</div>
 <div class="actionGrid">${button('feedAdd','Liên kết bằng địa chỉ','Link','btn primary')}${button('icsImport','Nhập tệp .ics','Upload')}${button('icsExport','Xuất lịch của tôi','Download')}</div>`)
}
function feedForm(){
 localApp()
 dialog('Liên kết lịch',input('url','Địa chỉ iCal (https:// hoặc webcal://)','','url','required maxlength="2000" placeholder="https://calendar.google.com/calendar/ical/…/basic.ics"')+grid(input('name','Tên hiển thị','','text','maxlength="120" placeholder="Lấy theo lịch gốc"'),input('color','Màu',habitHues[(data.feeds.length+2)%habitHues.length],'color'))+
 `<details><summary>Lấy địa chỉ ở đâu?</summary><p><b>Google Lịch:</b> Cài đặt → chọn lịch → Tích hợp lịch → Địa chỉ bí mật ở định dạng iCal.<br><b>Outlook:</b> Cài đặt → Lịch → Lịch dùng chung → Phát hành lịch → liên kết ICS.<br><b>Apple:</b> Lịch → bấm giữ phím Control vào lịch → Chia sẻ → Lịch công khai.</p><p>Ai có địa chỉ này đều xem được lịch. Planora mã hóa địa chỉ cùng dữ liệu của bạn.</p></details>`,'Liên kết',async f=>{
  const url=f.url.trim().replace(/^webcals?:/i,'https:')
  if(!/^https:\/\//i.test(url))throw Error('Địa chỉ phải bắt đầu bằng https:// hoặc webcal://.')
  if(data.feeds.some(x=>x.url===url))throw Error('Lịch này đã được liên kết.')
  const s=session,r=fromICS((await localApp().calendar(url)).text)
  if(session!==s)return
  await update(d=>d.feeds.push({id:uid(),name:f.name.trim()||r.name||'Lịch liên kết',url,color:f.color,date:today(),synced:syncStamp(),items:r.items}),'Đã liên kết '+r.items.length+' mục'+(r.skipped?', bỏ qua '+r.skipped+' mục chưa hỗ trợ':''))
 })
}
const syncStamp=()=>vnClock.format(new Date()).slice(0,5)+' '+vnDate(today())
let feedsAt=0,feedsBusy=false
async function syncFeeds(ids,quietly=false){
 if(feedsBusy)return
 feedsBusy=true
 const s=session,found=new Map()
 let failed=0
 try{
  for(const f of data.feeds.filter(f=>!ids||ids.includes(f.id)))try{found.set(f.id,fromICS((await localApp().calendar(f.url)).text).items)}catch(e){failed++;if(!quietly)throw e}
  if(session!==s||!found.size)return
  // Avoid touching the vault, and the undo state, when nothing changed upstream.
  const changed=data.feeds.some(f=>found.has(f.id)&&JSON.stringify(f.items)!==JSON.stringify(found.get(f.id)))
  if(quietly&&(!changed||busy||liveNote?.dirty))return
  await update(d=>{for(const f of d.feeds)if(found.has(f.id)){f.items=found.get(f.id);f.synced=syncStamp()}},'Đã cập nhật lịch liên kết',{},quietly)
  if(quietly&&session===s&&!modal.open&&!liveNote)render()
 }finally{feedsBusy=false}
}
setInterval(()=>{
 if(!session||session.demo||!data.feeds.length||Date.now()-feedsAt<3*36e5||typeof backend==='undefined')return
 feedsAt=Date.now();syncFeeds(null,true).catch(()=>{})
},30000)
function feedEvent(key){
 const [ref,date]=key.split('@'),[id,i]=ref.split(':'),f=data.feeds.find(f=>f.id===id),e=f?.items[+i]
 if(!e)return
 dialog(clean(e.name),`<p class="feedInfo"><b>${dateLong(date)}/${date.slice(0,4)}</b><br>${e.time?e.time+(e.until?' – '+e.until:''):'Cả ngày'}${e.repeat?'<br>'+repeatText(e):''}</p>${e.note?`<p class="feedNote">${clean(e.note)}</p>`:''}<small>Từ lịch ${clean(f.name)}. Sửa ở ứng dụng gốc để thay đổi.</small><div class="row">${button('feedCopy:'+id+':'+i+'@'+date,'Chép vào lịch của tôi','CopyPlus')}</div>`)
}
const ownEvent=(e,date=e.date)=>({id:uid(),name:e.name,date,time:e.time,until:e.until||'',type:'work',priority:'normal',done:false,note:e.note||'',src:e.src})
function importICS(){
 const el=document.createElement('input')
 el.type='file';el.accept='.ics,text/calendar'
 el.onchange=async()=>{
  try{
   const file=el.files[0]
   if(file.size>5*1024*1024)throw Error('Tệp lịch tối đa 5 MiB.')
   const r=fromICS(await file.text()),known=new Set(data.events.map(e=>e.src).filter(Boolean)),list=r.items.filter(e=>!known.has(e.src))
   if(!list.length)throw Error(r.items.length?'Các lịch trong tệp đã có trong Planora.':'Tệp chưa có lịch nào đọc được.')
   dialog('Nhập lịch từ tệp',`<p><b>${list.length}</b> mục mới${r.items.length-list.length?', '+(r.items.length-list.length)+' mục đã có':''}${r.skipped?', '+r.skipped+' mục có quy tắc lặp chưa hỗ trợ chỉ lấy lần đầu hoặc bị bỏ qua':''}.</p><div class="statementList">${list.slice(0,30).map(e=>`<div><small>${compactDate(e.date)}</small><span>${clean(e.name)}<small>${e.repeat?repeatText(e):e.time||'Cả ngày'}</small></span></div>`).join('')}</div>`+select('type','Nhập thành','work',kinds),'Nhập '+list.length+' mục',f=>update(d=>d.events.push(...list.map(e=>({...ownEvent(e),type:f.type,...(e.repeat?{repeat:e.repeat}:{}),...(e.skip?{skip:e.skip}:{})}))),'Đã nhập '+list.length+' lịch'),button('close','Hủy'))
  }catch(e){error(e)}
 }
 el.click()
}
const calendarOps=new Set('calendars feedAdd feedSync feedHide feedEvent feedCopy icsImport icsExport prefs'.split(' '))
async function calendarAct(op,id,ref,action){
 switch(op){
 case 'calendars':calendarsDialog();return
 case 'feedAdd':feedForm();return
 case 'feedSync':await syncFeeds([id]);return
 case 'feedHide':await update(d=>{const f=d.feeds.find(f=>f.id===id);f.hidden=!f.hidden},'Đã cập nhật lịch liên kết');calendarsDialog();return
 case 'feedEvent':feedEvent(action.slice(10));return
 case 'feedCopy':{const [k,date]=action.slice(9).split('@'),[f,i]=k.split(':');await update(d=>d.events.push({...ownEvent(d.feeds.find(x=>x.id===f).items[+i],date),src:undefined}),'Đã chép vào lịch của bạn');return}
 case 'icsImport':importICS();return
 case 'icsExport':download(new Blob([toICS(data.events)],{type:'text/calendar'}),'Planora-'+today()+'.ics');return
 case 'prefs':await prefsForm();return
 }
}
async function prefsForm(){
 const p=data.prefs,desk=globalThis.planora,s=session,app=desk?.options?await desk.options():null
 if(session!==s)return
 dialog('Nhắc việc và lịch',`<section class="configGroup"><h3>Nhắc việc</h3>${check('remind','Hiện thông báo khi đến giờ',p.remind!==false)}${grid(select('lead','Nhắc trước',String('m'+(p.lead??10)),Object.fromEntries(Object.entries(remindChoices).filter(([k])=>k.startsWith('m')))),input('morning','Giờ nhắc việc cả ngày',p.morning||'08:00','time'))}<small>Lịch thi luôn được nhắc trước 1 ngày và 1 giờ. ${desk?'Khi khóa ứng dụng, thông báo chỉ ghi “Bạn có lịch sắp tới” và không lộ nội dung.':'Giữ Planora mở để nhận nhắc việc.'}</small></section>
 <section class="configGroup"><h3>Lịch Việt Nam</h3>${check('lunar','Hiện ngày âm lịch',p.lunar!==false)}${check('holidays','Hiện ngày lễ, Tết',p.holidays!==false)}</section>
 <section class="configGroup"><h3>Hiện và nhắc trên lịch</h3>${check('classes','Buổi học trong thời khóa biểu',p.classes!==false)}${check('dues','Hạn thanh toán chi phí và khoản nợ',p.dues!==false)}${check('moments','Ngày đặc biệt: sinh nhật, ngày giỗ, kỷ niệm',p.moments!==false)}</section>
 <section class="configGroup"><h3>Tập trung</h3><div class="three">${input('focus','Mỗi phiên (phút)',p.focus||25,'number','required min="1" max="240"')}${input('rest','Nghỉ (phút)',p.rest||5,'number','required min="1" max="120"')}${input('daily','Mục tiêu ngày (phút)',p.daily??120,'number','required min="0" max="1440"')}</div></section>
 ${app?`<section class="configGroup"><h3>Ứng dụng</h3>${check('shortcut','Ghi nhanh từ mọi nơi bằng '+(desk.windows?'Ctrl+Shift+Space':'⌘⇧Space'),app.shortcut)}${check('startup','Tự mở Planora khi bật máy',app.startup)}</section>`:''}`,'Lưu cài đặt',async f=>{
  if(app)await desk.options({shortcut:!!f.shortcut,startup:!!f.startup})
  focusLength=0
  await update(d=>{d.prefs={...d.prefs,remind:!!f.remind,lead:remindValue(f.lead),morning:f.morning,lunar:!!f.lunar,holidays:!!f.holidays,classes:!!f.classes,dues:!!f.dues,moments:!!f.moments,focus:+f.focus,rest:+f.rest,daily:+f.daily}},'Đã lưu cài đặt')
 },'','newSettings')
}

/* Reminder queue. The desktop process owns the timers, so they fire while the window is hidden. */
let alertTimer,alertList=[],alertSeen=new Set()
function queueAlerts(soon=false){
 clearTimeout(alertTimer)
 alertTimer=setTimeout(sendAlerts,soon?0:400)
}
function sendAlerts(){
 if(!session)return
 alertList=reminders(data,Date.now()-1000)
 if(focusRun&&focusRun.paused==null&&data.prefs.remind!==false)alertList.push({id:'focus/'+focusRun.end,at:focusRun.end,title:focusRun.rest?'Hết giờ nghỉ':'Hoàn thành phiên tập trung',body:focusRun.rest?'Sẵn sàng cho phiên tiếp theo':focusRun.name+' · '+minutesText(focusRun.minutes),open:'growTab:focus'})
 globalThis.planora?.alerts?.(alertList).catch(()=>{})
}
function clearAlerts(){clearTimeout(alertTimer);alertList=[];alertSeen.clear();globalThis.planora?.alerts?.([]).catch(()=>{})}
setInterval(()=>{
 if(!session)return
 if(!globalThis.planora?.alerts)for(const a of alertList)if(a.at<=Date.now()&&!alertSeen.has(a.id)){alertSeen.add(a.id);if(Date.now()-a.at<36e5)toast(a.title+' · '+a.body)}
},10000)
setInterval(()=>queueAlerts(),30*6e4)
globalThis.planora?.onOpen?.(action=>{
 if(!session||modal.open||document.querySelector('.studio[open]'))return
 act(action).catch(error)
})
globalThis.planora?.onCapture?.(()=>{
 if(!session){if(!modal.open)act('login').catch(error);return}
 if(modal.open||document.querySelector('.studio[open]'))return
 act('assistantEntry').catch(error)
})
