const kinds={work:'Làm việc',study:'Học tập',exam:'Lịch thi',task:'Việc cần làm'}
const order=(a,b)=>(a.date+(a.time||'')).localeCompare(b.date+(b.time||''))
const byFilter=e=>filter==='all'||filter===e.type
const feedEvents=(from,to)=>data.feeds.flatMap(f=>f.hidden?[]:occurrencesIn(f.items,from,to).map(e=>({...e,feed:f.id,color:f.color,done:false,type:'work',label:f.name,go:'feedEvent:'+f.id+':'+f.items.findIndex(x=>x.src===e.src)+'@'+e.date})))
// Classes and payment dates. They link to their own page instead of the event form.
const planned=(from,to)=>[...(data.prefs.classes===false?[]:classEvents(data,from,to)),...(data.prefs.dues===false?[]:dueEvents(data,from,to)),...(data.prefs.moments===false?[]:momentEvents(data,from,to))]
// Calendar views include subscribed calendars. Work lists only contain the user's own items.
const getEvents=(from,to)=>[...occurrencesIn(data.events,from,to).filter(byFilter),...planned(from,to).filter(byFilter),...(filter==='all'?feedEvents(from,to):[])].sort(order)
const myWork=()=>workItems(data.events,today()).sort(order)
const evRef=e=>e.id+(e.origin?':'+e.date:'')
const chipRank=e=>e.special?0:e.go&&!e.due?2:1
const evAct=e=>e.go||'event:'+evRef(e),evLabel=e=>e.label?clean(e.label):kinds[e.type]
const filtered=()=>`<div class="filters">${Object.entries({all:'Tất cả',...kinds}).map(([k,n])=>button('filter:'+k,`${k==='all'?'':`<i class="dot ${k}"></i>`}${n}`,'',filter===k?'active':'')).join('')}</div>`
function evRow(e,showDate=false){
 let overdue=e.date<today()&&!e.done
 return `<div class="evrow ${e.done?'done':''}"><button class="tick" aria-label="${e.done?'Mở lại':'Hoàn thành'} ${clean(e.name)}" data-do="tick:${evRef(e)}">${e.done?I('Check',15):''}</button>
 <button class="evtitle" data-do="event:${evRef(e)}"><b>${clean(e.name)}</b><small class="${overdue?'bad':''}">${showDate?compactDate(e.date)+' · ':''}${e.time||'Cả ngày'} · ${kinds[e.type]}${e.priority==='high'?' · Ưu tiên':''}${overdue?' · Quá hạn':''}</small></button>
 ${ib('event:'+evRef(e),'Pencil','Sửa lịch','flat')}</div>`
}
const dayNames=['Thứ Hai','Thứ Ba','Thứ Tư','Thứ Năm','Thứ Sáu','Thứ Bảy','Chủ nhật']
const clockMinutes=t=>t?+t.slice(0,2)*60+Number(t.slice(3)):0
const stampMinutes=t=>String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0')
const periodEnd=e=>e.until?clockMinutes(e.until):Math.min(1440,clockMinutes(e.time)+60)
const kindIcons={exam:'GraduationCap',study:'BookOpen',work:'BriefcaseBusiness',task:'ListChecks'}
const kindTint={exam:'#d5604b',study:'#9163cf',work:'#377de2',task:'#159670'}
const tintAttr=(type,color)=>`style="--marker:${color||kindTint[type]||'#788ba2'}"`
const dateLong=d=>dayNames[dow(d)]+', '+day(d)+' tháng '+Number(d.slice(5,7))
function plannerChip(e,week=false){
 const when=e.time?e.time+(week?' – '+stampMinutes(periodEnd(e)):''):''
 return `<button ${e.go?'':`draggable="true" data-ev="${evRef(e)}"`} data-do="${evAct(e)}" class="evchip ${e.done?'checked':''} ${e.go?'fromFeed':''}" aria-label="${clean(e.name)} · ${when||'Cả ngày'}" ${tintAttr(e.type,e.color)} title="${clean(e.name)} · ${when||'Cả ngày'}${e.repeat?' · '+repeatText({...e,date:e.origin||e.date}):''}">${e.repeat?I('Repeat',11):''}<span>${clean(e.name)}</span>${when?'<time>'+when+'</time>':''}</button>`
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
 return `<div class="weekwrap"><div class="weekrows"><div class="weekHead"><div>GMT+7</div>${dates.map((d,i)=>`<button data-do="select:${d}" class="${d===t?'toDay':''} ${d===selected?'onDay':''}">${dow(d)===6?'CN':'T'+(dow(d)+2)}<b>${day(d)}</b>${showLunar()?`<em>${lunarShort(d)}</em>`:''}</button>`).join('')}</div>
 <div class="allSlots"><small>Cả ngày</small>${dates.map((d,i)=>`<div data-dropday="${d}" class="dropday" data-do="slot:${d}">${holidayTag(d)}${days[i].filter(e=>!e.time).map(e=>plannerChip(e)).join('')}</div>`).join('')}</div>
 <div class="timegrid" style="height:${minutes}px"><div class="hours">${ticks.map(k=>`<span>${k}</span>`).join('')}</div>${dates.map((d,i)=>`<div class="timecol dropday ${selected===d?'onDay':''}" data-dropday="${d}" data-do="timecol:${d}">${layout(days[i])}${t===d?`<i class="clockline" style="top:${now}px"></i>`:''}</div>`).join('')}</div></div></div>`
}
let weekScroll=0
const showLunar=()=>data.prefs.lunar!==false
const lunarShort=d=>{const l=lunarOf(d);return l.day===1?'1/'+l.month+(l.leap?'n':''):String(l.day)}
const holidayTag=d=>{const h=data.prefs.holidays===false?'':holidayOf(d);return h?`<span class="holiday ${restDays.has(h)?'rest':''}" title="${h}">${h}</span>`:''}
function calendar(){
 const t=today(),isMonth=mode==='month',weekStart=plus(selected,-dow(selected))
 const start=isMonth?plus(first(selected),-dow(first(selected))):weekStart
 const dates=Array.from({length:isMonth?Math.ceil((dow(first(selected))+day(end(selected)))/7)*7:7},(_,i)=>plus(start,i))
 const ev=getEvents(dates[0]<selected?dates[0]:selected,dates.at(-1)>plus(selected,31)?dates.at(-1):plus(selected,31))
 const active=ev.filter(x=>x.date===selected),next=ev.filter(x=>x.date>selected&&!x.done).slice(0,3),ticks=active.filter(e=>!e.go),done=ticks.filter(e=>e.done).length
 const label=mode==='day'?dayNames[dow(selected)]+' <span>'+vnDate(selected)+'</span>':isMonth?`Tháng ${Number(selected.slice(5,7))} <span>${selected.slice(0,4)}</span>`:compactDate(start)+' – '+compactDate(dates[6])+' <span>'+dates[6].slice(0,4)+'</span>'
 const toolbar=`<div class="calbar"><div class="row"><h3>${button("gotoDate",label+I("ChevronDown",15),"","pickDate","title=\"Đến ngày cụ thể\"")}</h3><div class="row navpair">${ib('jump:-1','ChevronLeft','Trước','flat') }${ib('jump:1','ChevronRight','Sau','flat')}</div>${button('today','Hôm nay')}</div><div class="row">${button('calendars','Lịch liên kết','CalendarRange')}${tabs('mode',{month:'Tháng',week:'Tuần',day:'Ngày'},mode)}</div></div>`
 const monthgrid=`<div class="monthboard">${dayNames.map((d,i)=>`<div class="dowbar"><span>${d}</span><b>${i===6?'CN':'T'+(i+2)}</b></div>`).join('')}
 ${dates.map(d=>{
  // Two chips fit in a month cell, so classes give way to the user's own plans.
  const items=ev.filter(x=>x.date===d).sort((a,b)=>chipRank(a)-chipRank(b))
  return `<div class="datecell dropday ${d===t?'toDay':''} ${d===selected?'onDay':''} ${month(d)!==month(selected)?'dim':''}" data-dropday="${d}"><button class="daynum" aria-label="Xem ngày ${vnDate(d)}${showLunar()?', âm lịch '+lunarText(d):''}" data-do="select:${d}"><b>${day(d)}</b>${showLunar()?`<em class="${/^(1\/|15$)/.test(lunarShort(d))?'full':''}">${lunarShort(d)}</em>`:''}</button>
   ${ib('slot:'+d,'Plus','Thêm lịch '+vnDate(d),'flat celladd')}<div class="dateev">${holidayTag(d)}${items.slice(0,2).map(e=>plannerChip(e)).join('')}${items.length>2?button('select:'+d,'+'+(items.length-2)+' mục','','evmore'):''}</div></div>`
 }).join('')}</div>`
 const count=mode==='day'?active.length:ev.filter(e=>dates.includes(e.date)&&(!isMonth||month(e.date)===month(selected))).length
 const agenda=`<section class="panel rightDay"><div class="dateVisual">${panorama()}<div class="spread daytitle"><div><small>${selected===t?'Hôm nay':dayNames[dow(selected)]}</small><h3>${day(selected)} tháng ${+selected.slice(5,7)}</h3>${showLunar()?`<small class="lunarLine">${I('Moon',13)} Âm lịch ${lunarText(selected,true)}${holidayOf(selected)?' · '+holidayOf(selected):''}</small>`:''}</div>${ib('event','Plus','Thêm lịch ngày này')}</div></div>
 ${active.length?`<div class="spread"><small>${active.length} hoạt động</small>${ticks.length?`<small>${done}/${ticks.length} đã xong</small>`:''}</div>${ticks.length?meter(done*100/ticks.length):''}`:''}
 <div class="timeline">${active.map(e=>`<div class="appointment ${e.done?'checked':''}" ${tintAttr(e.type,e.color)}><span>${I(kindIcons[e.type],15)}</span>
 <button data-do="${evAct(e)}" class="aptText"><time>${e.time?e.time+(e.until?' – '+e.until:''):'Cả ngày'}</time><b>${clean(e.name)}</b><small>${evLabel(e)}${e.priority==='high'?' · Ưu tiên':''}${e.repeat?' · '+repeatText({...e,date:e.origin}):''}</small>${e.note?'<small>'+clean(e.note.slice(0,400))+'</small>':''}${stepList(e)}</button>
 ${e.go?'':`<button class="tick" aria-label="${e.done?'Mở lại':'Hoàn thành'} ${clean(e.name)}" data-do="tick:${evRef(e)}">${e.done?I('Check',13):''}</button>`}</div>`).join('')||`<div class="aptFree">${I('CloudSun',31)}<b>Ngày trống</b>${button('event','Thêm vào lịch','Plus','textbtn')}</div>`}</div></section>`
 const upcoming=card(glyphHead('CalendarClock','Sắp tới','var(--accent)'),next.map(e=>`<button class="nextRow" data-do="${evAct(e)}" ${tintAttr(e.type,e.color)}><span>${compactDate(e.date)}</span><div><b>${clean(e.name)}</b><small>${e.time||'Cả ngày'} · ${evLabel(e)}</small></div></button>`).join('')||'<p class="sub">Chưa có lịch tiếp theo.</p>','','nextpanel')
 return `<div class="planner ${wideAgenda?'wider':''}"><div class="mainCal panel">${toolbar}<div class="spread calfilter">${filtered()}<small>${count} hoạt động</small></div>
 ${mode==='month'?monthgrid:weekView(mode==='day'?[selected]:dates,ev)}
 <div class="calfoot">${I('Move',14)} Kéo để đổi lịch <span>·</span> ${isMonth?'Nhấp đúp vào ngày để thêm lịch':'Chọn khung giờ để thêm lịch'}</div></div>
 <div class="stack daystack">${agenda}${upcoming}</div></div>`
}
function restorePlanner(old){
 const el=$('.weekwrap')
 if(!el)return
 let timed=getEvents(selected,selected).filter(x=>x.time)
 let target=timed[0]?clockMinutes(timed[0].time)-80:400
 el.scrollTop=old?.top??Math.max(0,Math.floor(target/60)*60-10)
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
 const cell=e.target.closest('[data-dropday]'),[moveId,moveDate]=movingId.split(':'),o=data.events.find(x=>x.id===moveId)
 clearMoving();movingId=''
 if(!cell||!o)return
 const ev={...o,date:cell.dataset.dropday}
 if(cell.classList.contains('timecol')){
  let m=snapped(e,cell),dur=o.time?periodEnd(o)-clockMinutes(o.time):60
  if(m+dur>1440){toast('Không đủ thời gian trước nửa đêm.');return}
  ev.time=stampMinutes(m);ev.until=stampMinutes(Math.min(m+dur,1439))
 }else if(cell.closest('.allSlots'))ev.time=ev.until=''
 selected=ev.date
 if(moveDate)splitSeries(o.id,moveDate,ev,'Đã dời riêng lần này · '+vnDate(ev.date)).catch(error)
 else updateOne('events',ev,'Đã đổi lịch · '+vnDate(ev.date)).catch(error)
})
document.addEventListener('dblclick',e=>{let b=e.target.closest('.daynum');if(b)planSlot(b.closest('.datecell').dataset.dropday)})

function tasks(){
 const rows=myWork().filter(byFilter),t=today(),remaining=rows.filter(e=>!e.done),finished=rows.length-remaining.length,late=remaining.filter(e=>e.date<t)
 const buckets=status==='late'?[['Quá hạn','TriangleAlert',late,'#c55342']]:status==='done'?[['Đã hoàn thành','CircleCheck',rows.filter(e=>e.done).reverse(),'#22916b']]:[
  ['Cần xử lý','Clock',remaining.filter(e=>e.date<=t),'#dd7f36'],
  ['Sắp tới','CalendarDays',remaining.filter(e=>e.date>t),'#417ede'],
  ...(status==='open'?[]:[['Hoàn thành','CircleCheck',rows.filter(e=>e.done).reverse(),'#22916b']])]

 return `<div class="boardBar panel"><div class="toolrow">${tabs('status',{all:'Tất cả',open:'Chưa xong',late:'Quá hạn · '+late.length,done:'Đã xong'},status)}<div class="switchView">${[['board','Columns3','Bảng'],['rows','List','Danh sách']].map(([k,i,l])=>button('taskLayout:'+k,l,i,k===taskLayout?'picked':'',`aria-pressed="${k===taskLayout}"`)).join('')}</div></div>
 <div class="spread taskhead">${filtered()}<div class="row"><small>Đã xong ${finished}/${rows.length}</small>${meter(rows.length?finished/rows.length*100:0)}</div></div></div>
 <div class="taskBoard ${taskLayout}" style="--cols:${buckets.length}">${buckets.map(([title,icon,arr,color])=>`<section style="--bucket:${color}"><h3>${I(icon,18)}${title} <span>${arr.length}</span></h3><div class="bucket">${arr.map(e=>`<article class="taskCard panel ${e.done?'done':''}" ${tintAttr(e.type)}>
 <div class="spread"><div class="row"><span class="kindPill">${I(kindIcons[e.type],15)} ${kinds[e.type]}</span>${e.priority==='high'?'<small class="highFlag">Ưu tiên cao</small>':''}</div><div class="row">${e.done||e.date>t?'':ib('focusOn:'+e.id,'Timer','Tập trung vào việc này','flat')}${ib('event:'+evRef(e),'Ellipsis','Sửa công việc','flat')}</div></div>
 <div class="row"><button class="tick" data-do="tick:${evRef(e)}" aria-label="${e.done?'Mở lại':'Hoàn thành'} ${clean(e.name)}">${e.done?I('Check',14):''}</button><button class="evtitle" data-do="event:${evRef(e)}"><b>${clean(e.name)}</b></button></div>
 ${e.note?`<p>${clean(e.note)}</p>`:''}${stepButtons(e,'stepTick')}
 <button data-do="event:${evRef(e)}" class="row taskDate ${e.date<t&&!e.done?'bad':''}">${I('CalendarDays',15)}${e.date===t?'Hôm nay':e.date===plus(t,1)?'Ngày mai':vnDate(e.date)}${e.time?' · '+e.time+(e.until?' – '+e.until:''):''}${e.date<t&&!e.done?' · Quá hạn':''}${e.repeat?`<span class="cycle">${I('Repeat',13)} ${repeatText({...e,date:e.origin})}</span>`:''}</button></article>`).join('')||nothing(icon,'Chưa có công việc')}</div></section>`).join('')}</div>`
}
const stepList=e=>e.steps?.length?`<small class="stepCount">${I('ListChecks',13)} ${e.steps.filter(s=>s.done).length}/${e.steps.length} việc con</small>`:''
const stepButtons=(x,action)=>x.steps?.length?`<div class="steps">${x.steps.map((s,i)=>`<button data-do="${action}:${x.id}:${i}" class="${s.done?'done':''}" aria-pressed="${s.done}"><i>${s.done?I('Check',11):''}</i><span>${clean(s.text)}</span></button>`).join('')}</div>`:''
const stepsArea=(steps,label='Việc con, mỗi dòng một mục')=>`<label>${label}<textarea name="steps" rows="3" maxlength="9000" placeholder="Chuẩn bị tài liệu&#10;Gửi trước cho nhóm">${clean((steps||[]).map(s=>s.text).join('\n'))}</textarea></label>`
function readSteps(text,old=[]){
 const left=[...old]
 return text.split('\n').map(s=>s.replace(/^\s*(?:[-*•]|\[[ x]?\])\s*/i,'').trim()).filter(Boolean).slice(0,100).map(v=>{
  const i=left.findIndex(s=>s.text===v.slice(0,300))
  return {text:v.slice(0,300),done:i>=0&&left.splice(i,1)[0].done}
 })
}
const repeatNames={'':'Không lặp lại',day:'Hằng ngày',work:'Thứ 2 đến thứ 6',week:'Hằng tuần',month:'Hằng tháng',year:'Hằng năm',lunarMonth:'Hằng tháng theo âm lịch',lunarYear:'Hằng năm theo âm lịch'}
function repeatFields(e){
 const r=e.repeat,workday=r?.unit==='week'&&r.every===1&&[...(r.days||[])].sort().join()==='0,1,2,3,4',on=r?.days?.length?r.days:[dow(e.date)]
 return grid(select('repeat','Lặp lại',r?(workday?'work':r.unit):'',repeatNames),select('remind','Nhắc trước',remindKey(e.remind),remindChoices))+
 `<div class="repeatMore" hidden><div class="dayPick" role="group" aria-label="Các ngày trong tuần">${shortDays.map((n,i)=>`<label><input type="checkbox" name="d${i}" ${on.includes(i)?'checked':''}><span>${n}</span></label>`).join('')}</div>${grid(input('every','Mỗi (số kỳ)',r?.every||1,'number','min="1" max="99" required'),input('stopAt','Lặp đến ngày',r?.until||'','date',''))}<small id="repeatHint"></small></div>`
}
function readRepeat(f){
 if(!f.repeat)return null
 if(f.stopAt&&f.stopAt<f.date)throw Error('Ngày kết thúc lặp phải từ ngày bắt đầu trở đi.')
 const rule={unit:f.repeat==='work'?'week':f.repeat,every:f.repeat==='work'||f.repeat.startsWith('lunar')?1:+f.every||1}
 if(f.repeat==='work')rule.days=[0,1,2,3,4]
 if(f.repeat==='week'){rule.days=shortDays.map((_,i)=>i).filter(i=>f['d'+i]);if(!rule.days.length)throw Error('Chọn ít nhất một ngày trong tuần.')}
 if(f.stopAt)rule.until=f.stopAt
 return rule
}
function watchRepeat(){
 const form=$('#form'),field=n=>form.elements[n]
 let auto=dow(field('date').value||today())
 const sync=()=>{
  const v=field('repeat').value,date=field('date').value
  $('.repeatMore').hidden=!v
  $('.dayPick').hidden=v!=='week'
  field('every').closest('label').hidden=v==='work'||v.startsWith('lunar')
  $('#repeatHint').textContent=v.startsWith('lunar')&&isDay(date)?'Ngày đang chọn là '+lunarText(date,true)+' âm lịch.':''
 }
 field('repeat').onchange=sync
 field('date').onchange=()=>{
  const date=field('date').value
  if(isDay(date)&&field('d'+auto).checked&&shortDays.filter((_,i)=>field('d'+i).checked).length===1){field('d'+auto).checked=false;auto=dow(date);field('d'+auto).checked=true}
  sync()
 }
 sync()
}
// Detach one occurrence from its series without changing the other dates.
function splitSeries(id,date,item,msg){
 return update(d=>{
  const e=d.events.find(x=>x.id===id),{repeat,skip,doneOn,origin,...rest}=item
  e.skip=[...new Set([...(e.skip||[]),date])]
  d.events.push({...rest,id:uid(),done:!!item.done})
 },msg)
}
function eventForm(id,at='',chosenDate=selected,forceKind='',seriesDate=''){
 const saved=data.events.find(x=>x.id===id),old=saved&&seriesDate?occurrence(saved,seriesDate):saved,e=old||{time:at,until:at&&clockMinutes(at)<1380?stampMinutes(clockMinutes(at)+60):'',date:forceKind||view==='cal'?chosenDate:today(),type:forceKind||(filter==='all'?(view==='cal'?'work':'task'):filter),priority:'normal'}
 dialog(old?'Chi tiết công việc':(forceKind?forceKind==='work':view==='cal')?'Thêm lịch':'Thêm việc',titleInput(e.name,'Tên công việc hoặc môn thi')+`<div class="three">${input('date','Ngày',e.date,'date')}${input('time','Bắt đầu',e.time,'time','')}${input('until','Kết thúc',e.until,'time','')}</div>`+grid(select('type','Loại',e.type,kinds),select('priority','Mức ưu tiên',e.priority,{normal:'Bình thường',high:'Cao'}))+repeatFields(e)+grid(stepsArea(e.steps),area(e.note,'Ghi chú, địa điểm'))+check('done',seriesDate?'Đã xong lần này':'Đã hoàn thành',e.done)+(seriesDate?select('scope','Áp dụng thay đổi cho','all',{all:'Cả chuỗi',one:'Chỉ lần này',after:'Từ lần này trở đi'}):''),'Lưu',async f=>{
  if(f.until&&(!f.time||f.time>=f.until))throw Error('Kiểm tra thời gian bắt đầu và kết thúc trong ngày.')
  const repeat=readRepeat(f),scope=f.scope||'',steps=readSteps(f.steps,saved?.steps)
  const item={...saved,name:f.name.trim(),date:f.date,time:f.time,until:f.until,type:f.type,priority:f.priority,note:f.note,done:!!f.done,id:id||uid()}
  delete item.steps;delete item.remind;delete item.repeat
  if(steps.length)item.steps=steps
  if(f.remind!=='')item.remind=remindValue(f.remind)
  selected=item.date;if(filter!=='all'&&filter!==item.type)filter='all'
  if(view==='list'&&status!=='all')status=item.done?'done':'open'
  if(scope==='one')return splitSeries(id,seriesDate,item,'Đã đổi riêng lần này')
  if(!repeat){
   delete item.skip;delete item.doneOn
   return updateOne('events',item,'Đã cập nhật lịch')
  }
  item.repeat=repeat;item.done=false
  // Anchor the rule on its first real occurrence so every view agrees on the start date.
  const mark=(x,date,on)=>{x.doneOn=[...new Set([...(x.doneOn||[]).filter(d=>d!==date),...(on?[date]:[])])]}
  if(scope==='after'&&seriesDate>saved.date){
   const next={...item,id:uid(),skip:(saved.skip||[]).filter(d=>d>=f.date),doneOn:(saved.doneOn||[]).filter(d=>d>=f.date)}
   next.date=nextOccurrence(next,f.date)||f.date;mark(next,next.date,!!f.done)
   return update(d=>{
    const o=d.events.find(x=>x.id===id)
    o.repeat={...o.repeat,until:plus(seriesDate,-1)};d.events.push(next)
   },'Đã đổi từ '+vnDate(seriesDate))
  }
  if(seriesDate)item.date=plus(saved.date,daysBetween(seriesDate,f.date))
  item.date=nextOccurrence({...item,skip:[]},item.date)||item.date
  if(seriesDate)mark(item,f.date,!!f.done)
  else if(!saved?.repeat)mark(item,item.date,!!f.done)
  await updateOne('events',item,'Đã lưu lịch lặp · '+repeatText(item))
 },id?(seriesDate?button('dropEvent:'+id+':'+seriesDate,'Xóa','Trash2','btn danger'):deleteBtn('events',id)):'','wideForm')
 watchRepeat()
}
function dropEvent(id,date){
 const e=data.events.find(x=>x.id===id)
 dialog('Xóa lịch lặp',`<p><strong>${clean(e.name)}</strong><br><small>${repeatText(e)}</small></p>${select('scope','Phạm vi','one',{one:'Chỉ '+vnDate(date),after:'Từ '+vnDate(date)+' trở đi',all:'Cả chuỗi'})}`,'Xác nhận xóa',f=>update(d=>{
  const o=d.events.find(x=>x.id===id)
  if(f.scope==='all'||f.scope==='after'&&date<=o.date)d.events=d.events.filter(x=>x.id!==id)
  else if(f.scope==='after')o.repeat={...o.repeat,until:plus(date,-1)}
  else o.skip=[...new Set([...(o.skip||[]),date])]
 },'Đã xóa'),button('close','Hủy'))
}
function tickEvent(id,date){
 return update(d=>{
  const e=d.events.find(e=>e.id===id)
  if(!e.repeat)e.done=!e.done
  else if(e.doneOn?.includes(date))e.doneOn=e.doneOn.filter(x=>x!==date)
  else{
   e.doneOn=[...(e.doneOn||[]),date]
   // A checklist belongs to the current run, so start it fresh for the next one.
   for(const s of e.steps||[])s.done=false
  }
 },'Đã cập nhật trạng thái')
}
function goals(){
 const list=data.goals.filter(x=>+x.date.slice(0,4)===year).map(g=>({...g,percent:goalPercent(data,g)})).sort(order),average=list.length?Math.round(sum(list,x=>x.percent)/list.length):0,completed=list.filter(x=>x.percent===100).length
 const scopes={all:['Tất cả',x=>true],doing:['Đang làm',x=>x.percent>0&&x.percent<100],pending:['Chưa bắt đầu',x=>!x.percent],complete:['Hoàn thành',x=>x.percent===100],late:['Quá hạn',x=>x.date<today()&&x.percent<100]}
 const shown=list.filter(scopes[goalSlice][1])
 return `<section class="seasonGoals panel">${panorama()}<div class="annualRing" style="--goal:${average}%"><b>${average}%</b></div><div><h3>Tiến độ cả năm</h3><p>Đã hoàn thành ${completed} trong ${list.length} mục tiêu</p></div><div class="goalPeaks">${peakArt()}</div></section>
 <div class="slices">${Object.entries(scopes).map(([k,[text,pred]])=>button('goalSlice:'+k,text+'<b>'+list.filter(pred).length+'</b>','',goalSlice===k?'active':'',`aria-pressed="${k===goalSlice}"`)).join('')}</div>
 <div class="goalgrid">${shown.map((g,i)=>`<section class="panel" style="--g:${g.percent===100?'#139774':['#8964cf','#3e8ac7','#e2914a'][i%3]}">
 <div class="spread"><span class="kindPill" style="--marker:var(--g)">${I(g.percent===100?'CircleCheck':'Target',16)} ${clean(g.group)}</span>${ib('goal:'+g.id,'Pencil','Sửa mục tiêu','flat')}</div>
 <button data-do="goal:${g.id}" class="goalname">${clean(g.name)}</button><small class="${g.date<today()&&g.percent<100?'bad':''}">${I('CalendarDays',15)} Hạn ${vnDate(g.date)}</small>
 ${g.note||!g.steps?.length?`<p>${clean(g.note)}</p>`:''}${stepButtons(g,'goalStep')}${g.target?`<div class="spread goalMoney"><span>Đã góp <b>${money(goalSaved(data,g.id))}</b> / ${money(g.target)}</span>${button('saveFor:'+g.id,'Góp tiền','PiggyBank','textbtn')}</div>`:''}<div class="spread"><strong>${g.percent}%</strong><div class="row">${g.target||g.steps?.length?`<small>${g.target?'Tính theo tiền đã góp':g.steps.filter(s=>s.done).length+'/'+g.steps.length+' bước'}</small>`:[-5,5].map(n=>button('step:'+g.id+':'+n,(n===5?'+':'−')+'5%','','stepGoal',g.percent+n< -4||g.percent+n>104?'disabled':'')).join('')}</div></div>${meter(g.percent)}</section>`).join('')||(goalSlice==='all'?nothing('Target','Chọn một mục tiêu cho năm '+year,'Thêm hạn hoàn thành và theo dõi tiến độ.'):nothing('Target','Không có mục tiêu trong nhóm này'))}</div>`
}
function goalForm(id){
 let g=data.goals.find(x=>x.id===id)||{date:year+'-12-31',percent:0,group:'Cá nhân'}
 dialog(id?'Cập nhật mục tiêu':'Mục tiêu mới',titleInput(g.name,'Tên mục tiêu')+grid(input('group','Nhóm',g.group),input('date','Hạn hoàn thành',g.date,'date'))+input('percent','Tiến độ · <output>'+g.percent+'%</output>',g.percent,'range','min=0 max=100 step=1')+stepsArea(g.steps,'Các bước, mỗi dòng một mục. Tiến độ tự tính theo bước đã xong')+cashInput('target','Số tiền cần để dành, nhập 0 nếu không có',g.target||0,0)+area(g.note,'Ghi chú'),'Lưu',f=>{
  goalSlice='all';year=+f.date.slice(0,4)
  const {steps,target,...rest}=f,item={...rest,percent:+f.percent,id:id||uid()},list=readSteps(steps,g.steps)
  if(list.length)item.steps=list
  if(+target)item.target=+target
  return updateOne('goals',item,'Đã lưu mục tiêu')
 },deleteBtn('goals',id))
}
