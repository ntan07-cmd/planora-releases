const kinds={work:'Làm việc',study:'Học tập',exam:'Lịch thi',task:'Việc cần làm'}
const order=(a,b)=>(a.date+(a.time||'')).localeCompare(b.date+(b.time||''))
const getEvents=()=>data.events.filter(e=>filter==='all'||filter===e.type).sort(order)
const filtered=()=>`<div class="filters">${Object.entries({all:'Tất cả',...kinds}).map(([k,n])=>button('filter:'+k,`${k==='all'?'':`<i class="dot ${k}"></i>`}${n}`,'',filter===k?'active':'')).join('')}</div>`
function evRow(e,showDate=false){
 let overdue=e.date<today()&&!e.done
 return `<div class="evrow ${e.done?'done':''}"><button class="tick" aria-label="${e.done?'Mở lại':'Hoàn thành'} ${clean(e.name)}" data-do="tick:${e.id}">${e.done?I('Check',15):''}</button>
 <button class="evtitle" data-do="event:${e.id}"><b>${clean(e.name)}</b><small class="${overdue?'bad':''}">${showDate?compactDate(e.date)+' · ':''}${e.time||'Cả ngày'} · ${kinds[e.type]}${e.priority==='high'?' · Ưu tiên':''}${overdue?' · Quá hạn':''}</small></button>
 ${ib('event:'+e.id,'Pencil','Sửa lịch','flat')}</div>`
}
const dayNames=['Thứ Hai','Thứ Ba','Thứ Tư','Thứ Năm','Thứ Sáu','Thứ Bảy','Chủ nhật']
const clockMinutes=t=>t?+t.slice(0,2)*60+Number(t.slice(3)):0
const stampMinutes=t=>String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0')
const periodEnd=e=>e.until?clockMinutes(e.until):Math.min(1440,clockMinutes(e.time)+60)
const kindIcons={exam:'GraduationCap',study:'BookOpen',work:'BriefcaseBusiness',task:'ListChecks'}
const kindTint={exam:'#d5604b',study:'#9163cf',work:'#377de2',task:'#159670'}
const tintAttr=type=>`style="--marker:${kindTint[type]||'#788ba2'}"`
const dateLong=d=>dayNames[dow(d)]+', '+day(d)+' tháng '+Number(d.slice(5,7))
function plannerChip(e,week=false){
 const when=e.time?e.time+(week?' – '+stampMinutes(periodEnd(e)):''):''
 return `<button draggable="true" data-ev="${e.id}" data-do="event:${e.id}" class="evchip ${e.done?'checked':''}" aria-label="${clean(e.name)} · ${when||'Cả ngày'}" ${tintAttr(e.type)} title="${clean(e.name)} · ${when||'Cả ngày'}"><span>${clean(e.name)}</span>${when?'<time>'+when+'</time>':''}</button>`
}
function weekView(dates,ev){
 const slot=60,minutes=24*slot,t=today(),days=dates.map(d=>ev.filter(e=>e.date===d))
 const ticks=Array.from({length:24},(_,i)=>String(i).padStart(2,'0')+':00')
 function layout(items){
  let groups=[],group
  for(let e of items.filter(e=>e.time)){
   const from=clockMinutes(e.time),to=Math.max(from+32,periodEnd(e))
   if(!group||from>=group.end){group={end:to,cols:[],rows:[]};groups.push(group)}
   let i=group.cols.findIndex(a=>a<=from)
   if(i<0)i=group.cols.length
   group.end=Math.max(group.end,to);group.cols[i]=to;group.rows.push({e,i,from,to})
  }
  return groups.map(group=>group.rows.map(({e,i,from,to})=>`<div class="spanSlot ${to-from<47?'brief':''}" style="left:${100*i/group.cols.length}%;width:${100/group.cols.length}%;top:${from}px;height:${to-from}px">${plannerChip(e,true)}</div>`).join('')).join('')
 }
 const now=clockMinutes(vnClock.format(new Date()))
 return `<div class="weekwrap"><div class="weekrows"><div class="weekHead"><div>GMT+7</div>${dates.map((d,i)=>`<button data-do="select:${d}" class="${d===t?'toDay':''} ${d===selected?'onDay':''}">${dow(d)===6?'CN':'T'+(dow(d)+2)}<b>${day(d)}</b></button>`).join('')}</div>
 <div class="allSlots"><small>Cả ngày</small>${dates.map((d,i)=>`<div data-dropday="${d}" class="dropday" data-do="slot:${d}">${days[i].filter(e=>!e.time).map(e=>plannerChip(e)).join('')}</div>`).join('')}</div>
 <div class="timegrid" style="height:${minutes}px"><div class="hours">${ticks.map(k=>`<span>${k}</span>`).join('')}</div>${dates.map((d,i)=>`<div class="timecol dropday ${selected===d?'onDay':''}" data-dropday="${d}" data-do="timecol:${d}">${layout(days[i])}${t===d?`<i class="clockline" style="top:${now}px"></i>`:''}</div>`).join('')}</div></div></div>`
}
let weekScroll=0
function calendar(){
 const t=today(),ev=getEvents(),isMonth=mode==='month',weekStart=plus(selected,-dow(selected))
 const start=isMonth?plus(first(selected),-dow(first(selected))):weekStart
 const dates=Array.from({length:isMonth?Math.ceil((dow(first(selected))+day(end(selected)))/7)*7:7},(_,i)=>plus(start,i))
 const active=ev.filter(x=>x.date===selected),next=ev.filter(x=>x.date>selected&&!x.done).slice(0,3),done=active.filter(e=>e.done).length
 const label=mode==='day'?dayNames[dow(selected)]+' <span>'+vnDate(selected)+'</span>':isMonth?`Tháng ${Number(selected.slice(5,7))} <span>${selected.slice(0,4)}</span>`:compactDate(start)+' – '+compactDate(dates[6])+' <span>'+dates[6].slice(0,4)+'</span>'
 const toolbar=`<div class="calbar"><div class="row"><h3>${button("gotoDate",label+I("ChevronDown",15),"","pickDate","title=\"Đến ngày cụ thể\"")}</h3><div class="row navpair">${ib('jump:-1','ChevronLeft','Trước','flat') }${ib('jump:1','ChevronRight','Sau','flat')}</div>${button('today','Hôm nay')}</div><div class="row">${tabs('mode',{month:'Tháng',week:'Tuần',day:'Ngày'},mode)}</div></div>`
 const monthgrid=`<div class="monthboard">${dayNames.map((d,i)=>`<div class="dowbar"><span>${d}</span><b>${i===6?'CN':'T'+(i+2)}</b></div>`).join('')}
 ${dates.map(d=>{
  const items=ev.filter(x=>x.date===d)
  return `<div class="datecell dropday ${d===t?'toDay':''} ${d===selected?'onDay':''} ${month(d)!==month(selected)?'dim':''}" data-dropday="${d}"><button class="daynum" aria-label="Xem ngày ${vnDate(d)}" data-do="select:${d}"><b>${day(d)}</b></button>
   ${ib('slot:'+d,'Plus','Thêm lịch '+vnDate(d),'flat celladd')}<div class="dateev">${items.slice(0,2).map(e=>plannerChip(e)).join('')}${items.length>2?button('select:'+d,'+'+(items.length-2)+' mục','','evmore'):''}</div></div>`
 }).join('')}</div>`
 const count=mode==='day'?active.length:ev.filter(e=>dates.includes(e.date)&&(!isMonth||month(e.date)===month(selected))).length
 const agenda=`<section class="panel rightDay"><div class="dateVisual">${panorama()}<div class="spread daytitle"><div><small>${selected===t?'Hôm nay':dayNames[dow(selected)]}</small><h3>${day(selected)} tháng ${+selected.slice(5,7)}</h3></div>${ib('event','Plus','Thêm lịch ngày này')}</div></div>
 ${active.length?`<div class="spread"><small>${active.length} hoạt động</small><small>${done}/${active.length} đã xong</small></div>${meter(done*100/active.length)}`:''}
 <div class="timeline">${active.map(e=>`<div class="appointment ${e.done?'checked':''}" ${tintAttr(e.type)}><span>${I(kindIcons[e.type],15)}</span>
 <button data-do="event:${e.id}" class="aptText"><time>${e.time?e.time+(e.until?' – '+e.until:''):'Cả ngày'}</time><b>${clean(e.name)}</b><small>${kinds[e.type]}${e.priority==='high'?' · Ưu tiên':''}</small>${e.note?'<small>'+clean(e.note)+'</small>':''}</button>
 <button class="tick" aria-label="${e.done?'Mở lại':'Hoàn thành'} ${clean(e.name)}" data-do="tick:${e.id}">${e.done?I('Check',13):''}</button></div>`).join('')||`<div class="aptFree">${I('CloudSun',31)}<b>Ngày trống</b>${button('event','Thêm vào lịch','Plus','textbtn')}</div>`}</div></section>`
 const upcoming=card(glyphHead('CalendarClock','Sắp tới','var(--accent)'),next.map(e=>`<button class="nextRow" data-do="event:${e.id}" ${tintAttr(e.type)}><span>${compactDate(e.date)}</span><div><b>${clean(e.name)}</b><small>${e.time||'Cả ngày'} · ${kinds[e.type]}</small></div></button>`).join('')||'<p class="sub">Chưa có lịch tiếp theo.</p>','','nextpanel')
 return `<div class="planner ${wideAgenda?'wider':''}"><div class="mainCal panel">${toolbar}<div class="spread calfilter">${filtered()}<small>${count} hoạt động</small></div>
 ${mode==='month'?monthgrid:weekView(mode==='day'?[selected]:dates,ev)}
 <div class="calfoot">${I('Move',14)} Kéo để đổi lịch <span>·</span> ${isMonth?'Nhấp đúp vào ngày để thêm lịch':'Chọn khung giờ để thêm lịch'}</div></div>
 <div class="stack daystack">${agenda}${upcoming}</div></div>`
}
function restorePlanner(old){
 const el=$('.weekwrap')
 if(!el)return
 let timed=getEvents().filter(x=>x.date===selected&&x.time)
 let target=timed[0]?clockMinutes(timed[0].time)-80:400
 el.scrollTop=old?.top??Math.max(0,target)
 el.scrollLeft=old?.left??Math.max(0,el.querySelector('.onDay')?.offsetLeft-180)
}
function snapped(e,el){return Math.max(0,Math.min(1425,Math.round((e.clientY-el.getBoundingClientRect().top)/15)*15))}
function planSlot(d,m){
 eventForm(undefined,m==null?'':stampMinutes(m),d)
}
let movingId=''
function clearMoving(){
 for(const el of $$('.dropday.over'))el.classList.remove('over')
 $('.hoverTime')?.remove()
}
document.addEventListener('dragstart',e=>{
 let b=e.target.closest('[data-ev]')
 if(!b)return
 movingId=b.dataset.ev;e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',b.innerText)
})
document.addEventListener('dragend',()=>{clearMoving();movingId=''})
document.addEventListener('dragover',e=>{
 if(!movingId)return
 const cell=e.target.closest('[data-dropday]');clearMoving()
 if(!cell)return
 e.preventDefault();cell.classList.add('over')
 if(cell.classList.contains('timecol')){
  const m=snapped(e,cell);cell.insertAdjacentHTML('beforeend',`<span class="hoverTime" style="top:${m}px">${stampMinutes(m)}</span>`)
 }
})
document.addEventListener('drop',e=>{
 if(!movingId)return
 e.preventDefault()
 const cell=e.target.closest('[data-dropday]'),o=data.events.find(x=>x.id===movingId)
 clearMoving();movingId=''
 if(!cell||!o)return
 const ev={...o,date:cell.dataset.dropday}
 if(cell.classList.contains('timecol')){
  let m=snapped(e,cell),dur=o.time?periodEnd(o)-clockMinutes(o.time):60
  if(m+dur>1440){toast('Không đủ thời gian trước nửa đêm.');return}
  ev.time=stampMinutes(m);ev.until=stampMinutes(Math.min(m+dur,1439))
 }else if(cell.closest('.allSlots'))ev.time=ev.until=''
 selected=ev.date;updateOne('events',ev,'Đã đổi lịch · '+vnDate(ev.date)).catch(error)
})
document.addEventListener('dblclick',e=>{let b=e.target.closest('.daynum');if(b)planSlot(b.closest('.datecell').dataset.dropday)})

function tasks(){
 const rows=getEvents(),t=today(),remaining=rows.filter(e=>!e.done),finished=rows.length-remaining.length,late=remaining.filter(e=>e.date<t)
 const buckets=status==='late'?[['Quá hạn','TriangleAlert',late,'#c55342']]:status==='done'?[['Đã hoàn thành','CircleCheck',rows.filter(e=>e.done).reverse(),'#22916b']]:[
  ['Cần xử lý','Clock',remaining.filter(e=>e.date<=t),'#dd7f36'],
  ['Sắp tới','CalendarDays',remaining.filter(e=>e.date>t),'#417ede'],
  ...(status==='open'?[]:[['Hoàn thành','CircleCheck',rows.filter(e=>e.done).reverse(),'#22916b']])]

 return `<div class="boardBar panel"><div class="toolrow">${tabs('status',{all:'Tất cả',open:'Chưa xong',late:'Quá hạn · '+late.length,done:'Đã xong'},status)}<div class="switchView">${[['board','Columns3','Bảng'],['rows','List','Danh sách']].map(([k,i,l])=>button('taskLayout:'+k,l,i,k===taskLayout?'picked':'',`aria-pressed="${k===taskLayout}"`)).join('')}</div></div>
 <div class="spread taskhead">${filtered()}<div class="row"><small>Đã xong ${finished}/${rows.length}</small>${meter(rows.length?finished/rows.length*100:0)}</div></div></div>
 <div class="taskBoard ${taskLayout}" style="--cols:${buckets.length}">${buckets.map(([title,icon,arr,color])=>`<section style="--bucket:${color}"><h3>${I(icon,18)}${title} <span>${arr.length}</span></h3><div class="bucket">${arr.map(e=>`<article class="taskCard panel ${e.done?'done':''}" ${tintAttr(e.type)}>
 <div class="spread"><div class="row"><span class="kindPill">${I(kindIcons[e.type],15)} ${kinds[e.type]}</span>${e.priority==='high'?'<small class="highFlag">Ưu tiên cao</small>':''}</div>${ib('event:'+e.id,'Ellipsis','Sửa công việc','flat')}</div>
 <div class="row"><button class="tick" data-do="tick:${e.id}" aria-label="${e.done?'Mở lại':'Hoàn thành'} ${clean(e.name)}">${e.done?I('Check',14):''}</button><button class="evtitle" data-do="event:${e.id}"><b>${clean(e.name)}</b></button></div>
 ${e.note?`<p>${clean(e.note)}</p>`:''}
 <button data-do="event:${e.id}" class="row taskDate ${e.date<t&&!e.done?'bad':''}">${I('CalendarDays',15)}${e.date===t?'Hôm nay':e.date===plus(t,1)?'Ngày mai':vnDate(e.date)}${e.time?' · '+e.time+(e.until?' – '+e.until:''):''}${e.date<t&&!e.done?' · Quá hạn':''}</button></article>`).join('')||nothing(icon,'Chưa có công việc')}</div></section>`).join('')}</div>`
}
function eventForm(id,at='',chosenDate=selected,forceKind=''){
 let old=data.events.find(x=>x.id===id),e=old||{time:at,until:at&&clockMinutes(at)<1380?stampMinutes(clockMinutes(at)+60):'',date:forceKind||view==='cal'?chosenDate:today(),type:forceKind||(filter==='all'?(view==='cal'?'work':'task'):filter),priority:'normal'}
 dialog(old?'Chi tiết công việc':(forceKind?forceKind==='work':view==='cal')?'Thêm lịch':'Thêm việc',titleInput(e.name,'Tên công việc hoặc môn thi')+grid(input('date','Ngày',e.date,'date'),input('time','Bắt đầu',e.time,'time',''))+grid(input('until','Kết thúc',e.until,'time',''),select('type','Loại',e.type,kinds))+select('priority','Mức ưu tiên',e.priority,{normal:'Bình thường',high:'Cao'})+area(e.note,'Ghi chú, địa điểm')+check('done','Đã hoàn thành',e.done),'Lưu',async f=>{
  if(f.until&&(!f.time||f.time>=f.until))throw Error('Kiểm tra thời gian bắt đầu và kết thúc trong ngày.')
  let item={...old,...f,id:id||uid(),name:f.name.trim(),done:!!f.done}
  selected=item.date;if(filter!=='all'&&filter!==item.type)filter='all'
  if(view==='list'&&status!=='all')status=item.done?'done':'open'
  await updateOne('events',item,'Đã cập nhật lịch')
 },deleteBtn('events',id))
}
function goals(){
 const list=data.goals.filter(x=>+x.date.slice(0,4)===year).sort(order),average=list.length?Math.round(sum(list,x=>x.percent)/list.length):0,completed=list.filter(x=>x.percent===100).length
 const scopes={all:['Tất cả',x=>true],doing:['Đang làm',x=>x.percent>0&&x.percent<100],pending:['Chưa bắt đầu',x=>!x.percent],complete:['Hoàn thành',x=>x.percent===100],late:['Quá hạn',x=>x.date<today()&&x.percent<100]}
 const shown=list.filter(scopes[goalSlice][1])
 return `<section class="seasonGoals panel">${panorama()}<div class="annualRing" style="--goal:${average}%"><b>${average}%</b></div><div><h3>Tiến độ cả năm</h3><p>Đã hoàn thành ${completed} trong ${list.length} mục tiêu</p></div><div class="goalPeaks">${peakArt()}</div></section>
 <div class="slices">${Object.entries(scopes).map(([k,[text,pred]])=>button('goalSlice:'+k,text+'<b>'+list.filter(pred).length+'</b>','',goalSlice===k?'active':'',`aria-pressed="${k===goalSlice}"`)).join('')}</div>
 <div class="goalgrid">${shown.map((g,i)=>`<section class="panel" style="--g:${g.percent===100?'#139774':['#8964cf','#3e8ac7','#e2914a'][i%3]}">
 <div class="spread"><span class="kindPill" style="--marker:var(--g)">${I(g.percent===100?'CircleCheck':'Target',16)} ${clean(g.group)}</span>${ib('goal:'+g.id,'Pencil','Sửa mục tiêu','flat')}</div>
 <button data-do="goal:${g.id}" class="goalname">${clean(g.name)}</button><small class="${g.date<today()&&g.percent<100?'bad':''}">${I('CalendarDays',15)} Hạn ${vnDate(g.date)}</small>
 <p>${clean(g.note)}</p><div class="spread"><strong>${g.percent}%</strong><div class="row">${[-5,5].map(n=>button('step:'+g.id+':'+n,(n===5?'+':'−')+'5%','','stepGoal',g.percent+n< -4||g.percent+n>104?'disabled':'')).join('')}</div></div>${meter(g.percent)}</section>`).join('')||(goalSlice==='all'?nothing('Target','Chọn một mục tiêu cho năm '+year,'Thêm hạn hoàn thành và theo dõi tiến độ.'):nothing('Target','Không có mục tiêu trong nhóm này'))}</div>`
}
function goalForm(id){
 let g=data.goals.find(x=>x.id===id)||{date:year+'-12-31',percent:0,group:'Cá nhân'}
 dialog(id?'Cập nhật mục tiêu':'Mục tiêu mới',titleInput(g.name,'Tên mục tiêu')+grid(input('group','Nhóm',g.group),input('date','Hạn hoàn thành',g.date,'date'))+input('percent','Tiến độ · <output>'+g.percent+'%</output>',g.percent,'range','min=0 max=100 step=1')+area(g.note,'Các bước thực hiện'),'Lưu',f=>{
  goalSlice='all';year=+f.date.slice(0,4)
  return updateOne('goals',{...f,percent:+f.percent,id:id||uid()},'Đã lưu mục tiêu')
 },deleteBtn('goals',id))
}
