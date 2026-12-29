/* Habits, focus sessions, spaced repetition and the weekly review */
let growTab='habits',focusRun=null,studyQueue=null,reviewStart='',deckOpen='',focusLength=0
const growTabs=[['habits','Thói quen','Flame'],['focus','Tập trung','Timer'],['cards','Thẻ ôn','GalleryHorizontalEnd'],['courses','Môn học','GraduationCap'],['journal','Nhật ký','BookHeart'],['review','Tổng kết tuần','ChartColumn']]
const habitHues=['#d9603b','#1b9a79','#3f83d0','#8a6ccb','#c9902d','#cf4d7c','#2f9aa0','#5b7a3a']
const minutesText=n=>n<60?n+' phút':Math.floor(n/60)+' giờ'+(n%60?' '+n%60+' phút':'')
const dueCards=(t=today())=>data.cards.filter(c=>c.due<=t)
const focusOf=d=>sum(data.sessions.filter(s=>s.date===d),s=>s.minutes)
const weekStartOf=d=>plus(d,-dow(d))
function resetGrowth(){growTab='habits';focusRun=null;studyQueue=null;reviewStart='';deckOpen='';focusLength=0}
function growthHeading(){
 const t=today(),due=data.habits.filter(h=>!h.paused&&habitDue(h,t)),done=due.filter(h=>(h.log[t]||0)>=h.goal).length
 if(growTab==='focus')return ['Hôm nay '+minutesText(focusOf(t)),button('sessionAdd','Ghi phiên đã làm','Plus')]
 if(growTab==='cards')return [dueCards().length+' thẻ cần ôn hôm nay',button('cardsAdd','Thêm nhiều thẻ','ClipboardPaste')+primary('card','Thêm thẻ')]
 if(growTab==='courses')return ['Điểm số, tín chỉ và thời khóa biểu',primary('course','Thêm môn học')]
 if(growTab==='journal')return [moodStreak(data,today())?'Đã ghi '+moodStreak(data,today())+' ngày liên tiếp':'Ghi lại một ngày trong vài giây',primary('journal:'+today(),'Viết hôm nay','PenLine')]
 if(growTab==='review')return ['Nhìn lại để lên kế hoạch tốt hơn',primary('reviewNote','Lưu thành ghi chú','NotebookPen')]
 return [due.length?'Đã xong '+done+'/'+due.length+' thói quen hôm nay':'Giữ nhịp mỗi ngày một chút',primary('habit','Thêm thói quen')]
}
function growth(){
 const nav=`<div class="finNav growNav">${growTabs.map(([k,n,i])=>button('growTab:'+k,n+(k==='cards'&&dueCards().length?`<b>${dueCards().length}</b>`:''),i,k===growTab?'picked':'',`aria-pressed="${k===growTab}"`)).join('')}</div>`
 return nav+({habits:habitsPage,focus:focusPage,cards:cardsPage,courses:coursesPage,journal:journalPage,review:reviewPage})[growTab]()
}

/* Habits */
const habitLevel=(h,d)=>Math.min(1,(h.log[d]||0)/h.goal)
function habitHeat(h,t){
 const start=plus(weekStartOf(t),-7*17)
 return `<div class="heat" role="img" aria-label="18 tuần gần đây">${Array.from({length:126},(_,i)=>{
  const d=plus(start,i),on=habitDue(h,d)&&d<=t,v=on?habitLevel(h,d):0
  return `<i class="${on?'':'off'}" style="--v:${Math.round(v*100)}%" title="${vnDate(d)}${on?' · '+(h.log[d]||0)+'/'+h.goal:''}"></i>`
 }).join('')}</div>`
}
function habitsPage(){
 const t=today(),week=Array.from({length:7},(_,i)=>plus(t,i-6)),live=data.habits.filter(h=>!h.paused),paused=data.habits.filter(h=>h.paused)
 const card=h=>{
  const s=habitStats(h,t)
  return `<section class="panel habitCard" style="--hue:${h.color}">
  <div class="spread"><button class="habitName" data-do="habit:${h.id}"><span>${I('Flame',18)}</span><div><b>${clean(h.name)}</b><small>${h.goal>1||h.unit?h.goal+' '+clean(h.unit||'lần')+' · ':''}${h.days.length&&h.days.length<7?h.days.map(d=>shortDays[d]).join(', '):'Mỗi ngày'}${h.time?' · '+h.time:''}</small></div></button>
  <div class="streak"><strong>${s.streak}</strong><small>ngày liên tiếp</small></div></div>
  <div class="habitWeek">${week.map(d=>{const v=habitLevel(h,d),on=habitDue(h,d);return `<button data-do="habitTick:${h.id}:${d}" class="${v>=1?'full':v>0?'part':''} ${on?'':'off'} ${d===t?'now':''}" ${on?'':'disabled'} aria-label="${clean(h.name)}, ${dateLong(d)}, ${h.log[d]||0} trên ${h.goal}" title="${vnDate(d)} · ${h.log[d]||0}/${h.goal}"><small>${shortDays[dow(d)]}</small><i style="--v:${v*100}%">${v>=1?I('Check',14):h.log[d]||''}</i></button>`}).join('')}</div>
  ${habitHeat(h,t)}
  <div class="spread habitFoot"><small>30 ngày: <b>${s.rate}%</b> · Kỷ lục <b>${s.best}</b></small>${h.goal>1&&habitDue(h,t)?`<div class="row">${ib('habitAdd:'+h.id+':-1','Minus','Giảm một','flat')}<b>${s.today}/${h.goal}</b>${ib('habitAdd:'+h.id+':1','Plus','Thêm một','flat')}</div>`:''}</div></section>`
 }
 return `<div class="habitGrid">${live.map(card).join('')||`<section class="panel habitStart">${nothing('Flame','Bắt đầu bằng một thói quen nhỏ','Chọn một gợi ý hoặc tự đặt mục tiêu của bạn.')}<div class="suggest">${[['Uống nước',8,'ly'],['Đọc sách',20,'phút'],['Tập thể dục',1,''],['Học từ vựng',10,'từ'],['Ngủ trước 23 giờ',1,'']].map(([n,g,u])=>button('habitSeed:'+n+':'+g+'/'+u,n,'Plus')).join('')}</div></section>`}</div>
 ${paused.length?`<h3 class="subhead">Đang tạm dừng</h3><div class="pausedList">${paused.map(h=>button('habit:'+h.id,clean(h.name),'Pause')).join('')}</div>`:''}`
}
function habitForm(id,seed){
 const h=data.habits.find(x=>x.id===id)||{goal:1,unit:'',days:[],color:habitHues[data.habits.length%habitHues.length],date:today(),...seed}
 dialog(id?'Sửa thói quen':'Thói quen mới',titleInput(h.name,'Tên thói quen')+grid(input('goal','Mục tiêu mỗi ngày',h.goal,'number','required min="1" max="999"'),input('unit','Đơn vị (ly, trang, phút…)',h.unit,'text','maxlength="24"'))+
 `<div class="field"><span>Các ngày thực hiện</span><div class="dayPick">${shortDays.map((n,i)=>`<label><input type="checkbox" name="d${i}" ${!h.days.length||h.days.includes(i)?'checked':''}><span>${n}</span></label>`).join('')}</div></div>`+
 grid(input('time','Giờ nhắc',h.time||'','time',''),input('date','Bắt đầu từ',h.date,'date','required max="'+today()+'"'))+
 `<div class="field"><span>Màu</span><div class="huePick">${habitHues.map(c=>`<label style="--hue:${c}"><input type="radio" name="color" value="${c}" aria-label="Màu ${c}" ${c===h.color?'checked':''}><i></i></label>`).join('')}</div></div>`+(id?check('paused','Tạm dừng thói quen này',h.paused):''),'Lưu',f=>{
  const days=shortDays.map((_,i)=>i).filter(i=>f['d'+i])
  if(!days.length)throw Error('Chọn ít nhất một ngày.')
  growTab='habits'
  if(view!=='homebase')view='growth'
  return updateOne('habits',{id:id||uid(),name:f.name.trim(),goal:+f.goal,unit:f.unit.trim(),days:days.length===7?[]:days,time:f.time,date:f.date,color:f.color||habitHues[0],paused:!!f.paused,log:h.log||{}},'Đã lưu thói quen')
 },deleteBtn('habits',id))
}
const setHabit=(id,d,value)=>update(x=>{const h=x.habits.find(h=>h.id===id),n=Math.max(0,Math.min(9999,value(h.log[d]||0,h.goal)));if(n)h.log[d]=n;else delete h.log[d]},'Đã cập nhật thói quen')

/* Focus timer. The deadline is an absolute time so a sleeping window cannot slow it down. */
const focusLeft=()=>focusRun?Math.max(0,(focusRun.paused??focusRun.end-Date.now())):0
const clockText=ms=>{const s=Math.ceil(ms/1000);return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')}
const focusMinutes=()=>focusLength||data.prefs.focus||25
function focusPill(){return focusRun?button('growTab:focus',`<span class="focusTime">${clockText(focusLeft())}</span>`,focusRun.rest?'Coffee':'Timer','focusPill'+(focusRun.paused!=null?' held':''),`title="${focusRun.rest?'Đang nghỉ':clean(focusRun.name)}"`):''}
function focusPage(){
 const t=today(),run=focusRun,total=run?run.minutes*6e4:focusMinutes()*6e4,left=run?focusLeft():total,open=myWork().filter(e=>!e.done&&e.date<=t)
 const goal=data.prefs.daily??120,now=focusOf(t),week=Array.from({length:7},(_,i)=>plus(weekStartOf(t),i)),most=Math.max(goal,...week.map(focusOf),1)
 const today_=data.sessions.filter(s=>s.date===t).slice().reverse()
 return `<div class="focusGrid"><section class="panel focusBox ${run?.rest?'resting':''}">
  <div class="focusRing" style="--p:${100*(1-left/total)}%"><svg viewBox="0 0 240 240" aria-hidden="true"><circle cx="120" cy="120" r="108"/><circle class="arc" cx="120" cy="120" r="108" pathLength="100" stroke-dasharray="${100*left/total} 100" transform="rotate(-90 120 120)"/></svg>
  <div><small>${run?(run.rest?'Nghỉ một chút':run.paused!=null?'Đang tạm dừng':'Đang tập trung'):'Sẵn sàng'}</small><strong class="focusTime" role="timer">${clockText(left)}</strong><small class="focusWhat">${run?clean(run.rest?'Đứng dậy, uống nước':run.name):minutesText(focusMinutes())}</small></div></div>
  ${run?`<div class="row focusActs">${button('focusHold',run.paused!=null?'Tiếp tục':'Tạm dừng',run.paused!=null?'Play':'Pause')}${button('focusStop',run.rest?'Bỏ qua nghỉ':'Kết thúc và ghi','CircleCheck','btn primary')}</div>${run.rest?'':button('focusDrop','Bỏ phiên này','','textbtn')}`:
  `<div class="segments focusLengths">${[15,25,45,60,90].map(n=>button('focusLen:'+n,n+' phút','',n===focusMinutes()?'active':'',`aria-pressed="${n===focusMinutes()}"`)).join('')}</div>
  <div class="focusFor">${select('focusRef','Bạn sẽ làm gì?','',{'':'Tập trung tự do',...Object.fromEntries(open.map(e=>[e.id,e.name]))})}</div>${primary('focusGo','Bắt đầu tập trung','Play','focusGo')}`}
 </section><div class="stack">
 ${card(glyphHead('Target','Hôm nay','#d9603b'),`<div class="spread"><strong class="bigNum">${minutesText(now)}</strong><small>Mục tiêu ${minutesText(goal)}</small></div>${meter(goal?100*now/goal:0)}
 <div class="weekBars" role="img" aria-label="Phút tập trung trong tuần">${week.map(d=>{const v=focusOf(d);return `<div class="${d===t?'now':''}" title="${dateLong(d)} · ${minutesText(v)}"><b>${v||''}</b><i style="height:${Math.max(v?4:1,100*v/most)}%"></i><small>${shortDays[dow(d)]}</small></div>`}).join('')}</div>`,ib('prefs','Settings2','Đổi mục tiêu tập trung','flat'))}
 ${card(glyphHead('ListChecks','Các phiên hôm nay','#1b9a79'),today_.map(s=>`<div class="fileline sessionRow"><span class="tile">${I('Timer')}</span><div><b>${clean(s.name)}</b><small>${s.time?s.time+' · ':''}${minutesText(s.minutes)}</small></div>${ib('delete:sessions:'+s.id,'Trash2','Xóa phiên','flat')}</div>`).join('')||nothing('Timer','Chưa có phiên nào hôm nay','Mỗi phiên hoàn tất sẽ hiện ở đây.'))}</div></div>`
}
function startFocus(ref,minutes=focusMinutes(),rest=false){
 const e=data.events.find(x=>x.id===ref)
 focusRun={start:Date.now(),end:Date.now()+minutes*6e4,minutes,ref:e?.id||'',name:e?.name||'Tập trung',rest}
 queueAlerts(true)
}
async function finishFocus(early=false){
 const run=focusRun
 if(!run)return
 const spent=Math.min(run.minutes,Math.round((run.minutes*6e4-focusLeft())/6e4))
 focusRun=null
 if(run.rest||spent<1){queueAlerts(true);if(!modal.open&&!liveNote)render();return}
 const item={id:uid(),name:run.name,date:ymd.format(new Date(run.start)),time:vnClock.format(new Date(run.start)).slice(0,5),minutes:spent,...(run.ref?{ref:run.ref}:{})}
 // A finished timer must not close a form or note that the user is editing.
 const editing=modal.open||liveNote?.dirty||document.querySelector('.studio[open]')
 try{
  if(liveNote)await flushNote()
  await update(d=>d.sessions.push(item),'Đã ghi '+minutesText(spent)+' tập trung',{},editing||view==='notes')
 }catch(e){focusRun={...run,paused:run.minutes*6e4-spent*6e4};throw e}
 if(!early){
  startFocus('',spent>=45?(data.prefs.rest||5)*2:data.prefs.rest||5,true)
  if(editing||view==='notes')toast('Hoàn thành '+minutesText(spent)+' tập trung. Nghỉ một chút nhé.')
  else render()
 }
}
let focusEnding=false
setInterval(()=>{
 if(!focusRun||!session)return
 const left=focusLeft()
 for(const el of $$('.focusTime'))el.textContent=clockText(left)
 const arc=$('.focusRing .arc')
 if(arc)arc.setAttribute('stroke-dasharray',100*left/(focusRun.minutes*6e4)+' 100')
 if(left||focusRun.paused!=null||focusEnding||busy)return
 focusEnding=true
 finishFocus().catch(error).finally(()=>focusEnding=false)
},1000)
function sessionForm(){
 dialog('Ghi phiên đã làm',titleInput('','Bạn đã làm gì?')+grid(input('date','Ngày',today(),'date','required max="'+today()+'"'),input('minutes','Số phút',25,'number','required min="1" max="1440"')),'Lưu',f=>updateOne('sessions',{id:uid(),name:f.name.trim(),date:f.date,minutes:+f.minutes},'Đã ghi phiên tập trung'))
}

/* Flashcards */
function cardsPage(){
 if(studyQueue)return studyPage()
 const t=today(),decks=new Map()
 for(const c of data.cards)decks.set(c.deck,[...(decks.get(c.deck)||[]),c])
 if(deckOpen&&decks.has(deckOpen)){
  const list=decks.get(deckOpen)
  return card(`<span class="row">${ib('deck:','ChevronLeft','Tất cả bộ thẻ','flat')}${clean(deckOpen)}</span>`,`<div class="cardTable">${list.map(c=>`<button data-do="card:${c.id}"><b>${clean(c.name)}</b><span>${clean(c.back)}</span><small class="${c.due<=t?'good':''}">${c.due<=t?'Cần ôn':compactDate(c.due)}</small></button>`).join('')}</div>`,button('study:'+encodeURIComponent(deckOpen),'Ôn bộ này','Play','btn primary'))
 }
 const due=dueCards().length,learned=data.cards.filter(c=>c.gap>=21).length,fresh=data.cards.filter(c=>!c.reps&&!c.last).length
 return `<section class="panel studyHero"><div><h3>${due?due+' thẻ đang chờ bạn':data.cards.length?'Hôm nay đã ôn xong':'Ghi nhớ lâu hơn với thẻ ôn'}</h3><p>${data.cards.length?'Planora hẹn ngày ôn lại theo mức độ bạn nhớ từng thẻ.':'Tạo thẻ hai mặt, hoặc viết “câu hỏi :: trả lời” trong ghi chú rồi tạo thẻ từ đó.'}</p>${due?button('study','Bắt đầu ôn','Play','btn primary'):data.cards.length?'':button('cardsAdd','Dán danh sách thẻ','ClipboardPaste','btn primary')}</div>
 <div class="studyStats">${[[data.cards.length,'Tổng số thẻ'],[fresh,'Thẻ mới'],[learned,'Đã nhớ lâu']].map(([n,l])=>`<div><strong>${n}</strong><small>${l}</small></div>`).join('')}</div></section>
 <div class="deckGrid">${[...decks].sort((a,b)=>a[0].localeCompare(b[0],'vi')).map(([name,list],i)=>{const n=list.filter(c=>c.due<=t).length,known=list.filter(c=>c.gap>=21).length,key=encodeURIComponent(name);return `<section class="panel deckCard" style="--hue:${habitHues[(i+3)%habitHues.length]}"><button data-do="deck:${key}"><b>${clean(name)}</b><small>${list.length} thẻ · ${known} đã nhớ lâu</small></button>${meter(100*known/list.length)}<div class="spread"><small class="${n?'good':''}">${n?n+' cần ôn':'Chưa đến hạn'}</small>${n?button('study:'+key,'Ôn','Play'):''}</div></section>`}).join('')}</div>`
}
function studyPage(){
 const c=data.cards.find(x=>x.id===studyQueue.ids[0])
 if(!c){
  const n=studyQueue.done
  return `<section class="panel studyDone">${I('Trophy',44)}<h3>Hoàn thành ${n} lượt ôn</h3><p>Quay lại vào ngày mai để tiếp tục.</p>${button('studyEnd','Xong','Check','btn primary')}</section>`
 }
 const gaps=[0,1,2,3].map(g=>gradeCard(c,g,today()).gap),names=['Quên','Khó','Nhớ','Dễ']
 return `<div class="studyBar"><small>${clean(c.deck)} · Còn ${studyQueue.ids.length} thẻ</small>${meter(100*studyQueue.done/(studyQueue.done+studyQueue.ids.length))}${button('studyEnd','Dừng ôn','X','textbtn')}</div>
 <section class="panel flash ${studyQueue.shown?'shown':''}"><small>Câu hỏi</small><div class="flashFront">${clean(c.name)}</div>${studyQueue.shown?`<hr><small>Trả lời</small><div class="flashBack">${clean(c.back)}</div>`:''}</section>
 ${studyQueue.shown?`<div class="grades">${names.map((n,i)=>button('grade:'+i,`${n}<small>${gaps[i]?gaps[i]+' ngày':'Ôn lại ngay'}</small>`,'','g'+i,`title="Phím ${i+1}"`)).join('')}</div>`:`<div class="grades one">${button('showBack','Hiện đáp án','Eye','btn primary','title="Phím cách"')}</div>`}`
}
function startStudy(deck=''){
 const ids=dueCards().filter(c=>!deck||c.deck===deck).sort((a,b)=>a.due.localeCompare(b.due)).slice(0,200).map(c=>c.id)
 if(!ids.length)throw Error('Bộ này chưa có thẻ đến hạn.')
 view='growth';growTab='cards';studyQueue={ids,done:0,shown:false}
}
async function gradeNow(g){
 if(!studyQueue?.shown||busy)return
 const id=studyQueue.ids[0]
 await update(d=>{const i=d.cards.findIndex(c=>c.id===id);d.cards[i]=gradeCard(d.cards[i],g,today())},'',{},true)
 studyQueue.ids.shift();studyQueue.done++;studyQueue.shown=false
 if(!g)studyQueue.ids.splice(Math.min(4,studyQueue.ids.length),0,id)
 render()
}
document.addEventListener('keydown',e=>{
 if(!studyQueue||view!=='growth'||growTab!=='cards'||modal.open||e.metaKey||e.ctrlKey||e.altKey||e.repeat||e.target.closest('input,textarea,select'))return
 if(e.key===' '&&!studyQueue.shown){e.preventDefault();act('showBack').catch(error)}
 else if(/^[1-4]$/.test(e.key)&&studyQueue.shown){e.preventDefault();gradeNow(+e.key-1).catch(error)}
})
const deckInput=v=>input('deck','Bộ thẻ',v,'text','required maxlength="80" list="deckNames"')+`<datalist id="deckNames">${[...new Set(data.cards.map(c=>c.deck))].map(n=>`<option value="${clean(n)}">`).join('')}</datalist>`
function cardForm(id){
 const c=data.cards.find(x=>x.id===id)||{deck:deckOpen||data.cards.at(-1)?.deck||'Từ vựng'}
 dialog(id?'Sửa thẻ':'Thẻ mới',`<label>Mặt trước<textarea name="name" rows="2" required maxlength="1000">${clean(c.name||'')}</textarea></label><label>Mặt sau<textarea name="back" rows="3" required maxlength="3000">${clean(c.back||'')}</textarea></label>`+deckInput(c.deck),'Lưu thẻ',f=>{
  if(!f.name.trim()||!f.back.trim()||!f.deck.trim())throw Error('Nhập đủ hai mặt và tên bộ thẻ.')
  return updateOne('cards',{date:today(),due:today(),...c,id:id||uid(),name:f.name.trim(),back:f.back.trim(),deck:f.deck.trim()},'Đã lưu thẻ')
 },deleteBtn('cards',id))
}
function cardsImport(text='',deck=''){
 dialog('Thêm nhiều thẻ',`<label>Mỗi dòng một thẻ, ngăn hai mặt bằng ::<textarea name="note" rows="9" maxlength="200000" placeholder="apple :: quả táo&#10;SELECT DISTINCT :: Lấy các giá trị không trùng">${clean(text)}</textarea></label>`+deckInput(deck||deckOpen||'Từ vựng')+'<small>Có thể dán hai cột từ Excel hoặc Google Sheets.</small>','Thêm thẻ',f=>{
  const seen=new Set(data.cards.filter(c=>c.deck===f.deck.trim()).map(c=>c.name)),rows=cardLines(f.note).filter(c=>!seen.has(c.name)&&seen.add(c.name))
  if(!rows.length)throw Error('Chưa có thẻ mới. Hãy viết theo mẫu “mặt trước :: mặt sau”.')
  if(rows.length>1000)throw Error('Thêm tối đa 1.000 thẻ mỗi lần.')
  growTab='cards';if(view!=='notes')view='growth'
  return update(d=>d.cards.push(...rows.map(c=>({id:uid(),...c,deck:f.deck.trim(),date:today(),due:today()}))),'Đã thêm '+rows.length+' thẻ')
 })
}

/* Weekly review */
function reviewPage(){
 const t=today(),start=reviewStart||weekStartOf(t),r=weekReview(data,start,t),current=start===weekStartOf(t),busiest=Math.max(1,...r.byDay.map(d=>Math.max(d.total,1))),delta=r.before?Math.round(100*(r.spent-r.before)/r.before):null
 const tile=(icon,label,value,sub,color)=>`<section class="panel statTile">${circleIcon(icon,color)}<small>${label}</small><strong>${value}</strong><small>${sub}</small></section>`
 return `<div class="toolrow reviewBar"><div class="row pages">${ib('reviewWeek:-7','ChevronLeft','Tuần trước')}<b>${compactDate(start)} – ${compactDate(r.last)}/${r.last.slice(0,4)}</b>${current?'':ib('reviewWeek:7','ChevronRight','Tuần sau')}</div>${current?'':button('reviewWeek:0','Tuần này')}</div>
 <div class="statTiles">${tile('CircleCheck','Việc hoàn thành',r.done+'/'+r.total,r.total?Math.round(100*r.done/r.total)+'% kế hoạch tuần':'Chưa có việc trong tuần','#1b9a79')}
 ${tile('Timer','Thời gian tập trung',minutesText(r.focus),r.focus?'Trung bình '+minutesText(Math.round(r.focus/7))+' mỗi ngày':'Chưa có phiên nào','#d9603b')}
 ${tile('Wallet','Đã chi tiêu',money(r.spent),delta==null?'Chưa có tuần trước để so sánh':(delta>0?'Tăng ':'Giảm ')+Math.abs(delta)+'% so với tuần trước','#3f83d0')}
 ${tile('Flame','Thói quen',r.habits.length?Math.round(100*sum(r.habits,h=>h.done)/sum(r.habits,h=>h.due))+'%':'–',r.habits.length?sum(r.habits,h=>h.done)+'/'+sum(r.habits,h=>h.due)+' lượt':'Chưa theo dõi thói quen','#8a6ccb')}</div>
 <div class="reviewGrid">${card(glyphHead('ChartColumn','Việc theo ngày','#1b9a79'),`<div class="weekBars tall" role="img" aria-label="Số việc hoàn thành trong từng ngày">${r.byDay.map(d=>`<div class="${d.date===t?'now':''}" title="${dateLong(d.date)} · ${d.done}/${d.total} việc"><b>${d.total?d.done+'/'+d.total:''}</b><i class="ghost" style="height:${100*d.total/busiest}%"><i style="height:${d.total?100*d.done/d.total:0}%"></i></i><small>${shortDays[dow(d.date)]}</small></div>`).join('')}</div>`)}
 ${card(glyphHead('ChartPie','Chi nhiều nhất','#3f83d0'),r.cats.map(c=>`<div class="catLine" style="--hue:${c.color}"><span>${I(c.icon,16)} ${clean(c.name)}</span><b>${money(c.spent)}</b>${meter(100*c.spent/r.cats[0].spent)}</div>`).join('')||nothing('Wallet','Chưa có khoản chi trong tuần'))}
 ${card(glyphHead('Clock','Còn dang dở','#c9902d'),r.open.slice(0,8).map(e=>evRow(e,true)).join('')||nothing('CircleCheck','Không còn việc tồn đọng'),r.open.some(e=>!e.repeat)&&current?button('carryOver','Dời sang thứ Hai','CalendarFold','textbtn'):'')}
 ${card(glyphHead('CalendarClock','Tuần tới','#8a6ccb'),r.next.slice(0,8).map(e=>evRow(e,true)).join('')||nothing('CalendarDays','Chưa có lịch tuần tới'))}</div>`
}
function reviewText(){
 const r=weekReview(data,reviewStart||weekStartOf(today()),today()),li=a=>'<ul>'+a.map(x=>'<li>'+x+'</li>').join('')+'</ul>'
 return {name:'Tổng kết tuần '+compactDate(r.start)+' – '+compactDate(r.last),tag:'Tổng kết',html:`<h2>Kết quả</h2>${li(['Hoàn thành '+r.done+'/'+r.total+' việc',...(r.mood?['Tâm trạng trung bình '+markText(r.mood)+'/5']:[]),'Tập trung '+minutesText(r.focus),'Chi '+money(r.spent)+', thu '+money(r.income),...r.habits.map(h=>clean(h.name)+': '+h.done+'/'+h.due)])}<h2>Điều làm tốt</h2><p><br></p><h2>Điều cần thay đổi</h2><p><br></p>${r.open.length?'<h2>Còn dang dở</h2>'+li(r.open.slice(0,20).map(e=>clean(e.name))):''}<h2>Trọng tâm tuần tới</h2>${li(r.next.length?r.next.slice(0,10).map(e=>compactDate(e.date)+' · '+clean(e.name)):['…'])}`}
}

/* Overview strip */
function growthToday(){
 const t=today(),due=data.habits.filter(h=>!h.paused&&habitDue(h,t)),cards=dueCards().length,focus=focusOf(t),goal=data.prefs.daily??120
 return `<section class="panel growDeck"><div class="rowHead"><h3>${glyphHead('Flame','Rèn luyện hôm nay','#d9603b')}</h3>${moodOn(t)?'':`<div class="homeMood"><span>Hôm nay bạn thấy thế nào?</span>${[1,2,3,4,5].map(n=>`<button data-do="mood:${t}:${n}" style="--hue:${moodHues[n]}" title="${moodNames[n]}" aria-label="${moodNames[n]}">${I(moodIcons[n],20)}</button>`).join('')}</div>`}${button('nav:growth','Mở rèn luyện','ArrowRight','seeMore')}</div><div class="growLine">
 <div class="habitChips">${due.slice(0,8).map(h=>{const n=h.log[t]||0,ok=n>=h.goal;return `<button data-do="${ok?'habitTick:'+h.id+':'+t:'habitAdd:'+h.id+':1'}" class="${ok?'full':''}" style="--hue:${h.color};--v:${Math.min(100,100*n/h.goal)}%" aria-pressed="${ok}"><i>${ok?I('Check',13):I('Plus',13)}</i><span>${clean(h.name)}</span>${h.goal>1?`<small>${n}/${h.goal}</small>`:''}</button>`}).join('')||button('habit','Thêm thói quen đầu tiên','Plus','plusLine')}</div>
 <button class="growStat" data-do="growTab:focus">${circleIcon('Timer','#d9603b')}<div><b>${minutesText(focus)}</b><small>Tập trung · mục tiêu ${minutesText(goal)}</small></div></button>
 <button class="growStat" data-do="growTab:cards">${circleIcon('GalleryHorizontalEnd','#7a68c9')}<div><b>${cards} thẻ</b><small>${cards?'Cần ôn hôm nay':'Đã ôn xong'}</small></div></button></div></section>`
}
const growOps=new Set('growTab habit habitSeed habitTick habitAdd focusOn focusLen focusGo focusHold focusStop focusDrop sessionAdd cards card cardsAdd deck study studyEnd showBack grade reviewWeek reviewNote carryOver'.split(' '))
async function growAct(op,id,ref){
 const t=today()
 switch(op){
 case 'growTab':view='growth';growTab=id;studyQueue=null;window.scrollTo({top:0,behavior:'instant'});break
 case 'habit':habitForm(id);return
 case 'habitSeed':{const [goal,unit]=ref.split('/');habitForm('',{name:id,goal:+goal,unit});return}
 case 'habitTick':await setHabit(id,ref,(n,goal)=>n>=goal?0:goal);return
 case 'habitAdd':await setHabit(id,t,n=>n+Number(ref));return
 case 'focusOn':view='growth';growTab='focus';if(focusRun&&!focusRun.rest)throw Error('Hãy kết thúc phiên đang chạy trước.');startFocus(id);break
 case 'focusLen':focusLength=+id;break
 case 'focusGo':startFocus($('[name=focusRef]').value);break
 case 'focusHold':if(focusRun.paused!=null){focusRun.end=Date.now()+focusRun.paused;delete focusRun.paused}else focusRun.paused=focusLeft();queueAlerts(true);break
 case 'focusStop':await finishFocus(true);return
 case 'focusDrop':focusRun=null;queueAlerts(true);break
 case 'sessionAdd':sessionForm();return
 case 'cards':view='growth';growTab='cards';studyQueue=null;break
 case 'card':cardForm(id);return
 case 'cardsAdd':cardsImport();return
 case 'deck':deckOpen=decodeURIComponent(id||'');break
 case 'study':startStudy(decodeURIComponent(id||''));break
 case 'studyEnd':studyQueue=null;break
 case 'showBack':studyQueue.shown=true;break
 case 'grade':await gradeNow(+id);return
 case 'reviewWeek':reviewStart=id==='0'?'':plus(reviewStart||weekStartOf(t),+id);break
 case 'reviewNote':chooseNote(undefined,false,reviewText());return
 case 'carryOver':{
  const next=plus(weekStartOf(t),7),ids=new Set(weekReview(data,weekStartOf(t),t).open.filter(e=>!e.repeat).map(e=>e.id))
  await update(d=>{for(const e of d.events)if(ids.has(e.id))e.date=next},'Đã dời '+ids.size+' việc sang thứ Hai');return
 }
 }
 render()
}
