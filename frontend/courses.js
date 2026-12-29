/* Courses with marks and timetables, and the daily journal */
const markText=n=>n==null?'–':n.toLocaleString('vi-VN',{maximumFractionDigits:2})
const letterHue={A:'#1b8a6e','B+':'#2f8f9f',B:'#3f83d0','C+':'#8a6ccb',C:'#8a6ccb','D+':'#c9762f',D:'#c9762f',F:'#cc4b42'}
const slotText=s=>shortDays[s.day]+' '+s.time+' – '+s.until+(s.room?' · '+s.room:'')
const markTargets={'':'Chưa đặt','8.5':'A · từ 8,5','8':'B+ · từ 8,0','7':'B · từ 7,0','6.5':'C+ · từ 6,5','5.5':'C · từ 5,5','4':'Qua môn · từ 4,0'}
function targetLine(c,m){
 if(m.done||!m.all)return ''
 const goals=c.target?[c.target]:[8.5,7,4],left=c.parts.filter(p=>p.score==null).map(p=>clean(p.name)).join(', ')
 const row=g=>{const n=markNeeded(c,g),l=letterOf(g)[1];return n==null?'':n>10?`<span class="bad">Không còn đủ để đạt ${l}</span>`:n===0?`<span>Đã chắc chắn đạt ${l}</span>`:`<span>Cần <b>${markText(n)}</b> để đạt ${l}</span>`}
 return `<div class="needs"><small>Phần còn lại: ${left}</small><div>${goals.map(row).join('')}</div></div>`
}
function coursesPage(){
 const t=today(),list=data.courses,all=gradeSummary(list),terms=[...new Set(list.map(c=>c.term))].map(term=>{const rows=list.filter(c=>c.term===term);return {term,rows,last:rows.map(c=>c.until||'9999').sort().at(-1),sum:gradeSummary(rows)}}).sort((a,b)=>b.last.localeCompare(a.last))
 const active=list.filter(c=>c.date<=t&&(!c.until||c.until>=t)),lessons=classEvents(data,t,plus(t,6)).sort(order)
 if(!list.length)return `<section class="panel">${nothing('School','Theo dõi điểm và lịch học ở một nơi','Thêm môn học để xem thời khóa biểu trên lịch, tính điểm trung bình và biết cần bao nhiêu điểm ở bài thi cuối.')}<div class="suggest">${primary('course','Thêm môn học')}</div></section>`
 const tile=(icon,label,value,sub,color)=>`<section class="panel statTile">${circleIcon(icon,color)}<small>${label}</small><strong>${value}</strong><small>${sub}</small></section>`
 const box=c=>{
  const m=courseMark(c),decks=dueCards().filter(x=>docSearch(x.deck)===docSearch(c.name)).length,hue=m.letter?letterHue[m.letter[1]]:'var(--muted)'
  return `<section class="panel courseCard" style="--hue:${c.color}"><div class="spread"><button class="habitName" data-do="course:${c.id}"><span>${I('GraduationCap',18)}</span><div><b>${clean(c.name)}</b><small>${c.credits} tín chỉ${c.teacher?' · '+clean(c.teacher):''}</small></div></button>
  <div class="markBig" style="--mark:${hue}"><strong>${markText(m.done?m.final:m.average)}</strong><small>${m.letter?(m.done?'Điểm ':'Tạm tính ')+m.letter[1]:'Chưa có điểm'}</small></div></div>
  ${c.parts.length?`<div class="partRows">${c.parts.map(p=>`<div><span>${clean(p.name)}</span><small>${markText(100*p.weight/m.all)}%</small><i><i style="width:${(p.score??0)*10}%"></i></i><b>${markText(p.score)}</b></div>`).join('')}</div>`:''}${targetLine(c,m)}
  ${c.slots.length?`<div class="slotRows">${c.slots.map(s=>`<span>${I('Clock',14)} ${clean(slotText(s))}</span>`).join('')}</div>`:''}
  <div class="row courseActs">${button('courseMarks:'+c.id,'Nhập điểm','PenLine')}${decks?button('study:'+encodeURIComponent(data.cards.find(x=>docSearch(x.deck)===docSearch(c.name)).deck),'Ôn '+decks+' thẻ','Play'):''}</div></section>`
 }
 return `<div class="statTiles">${tile('GraduationCap','Điểm trung bình hệ 4',markText(all.four),all.count?all.count+' môn đã có điểm':'Chưa có môn nào đủ điểm','#1b8a6e')}${tile('ChartColumn','Điểm trung bình hệ 10',markText(all.ten),all.count?'Theo số tín chỉ':'Nhập đủ điểm để tính','#3f83d0')}
 ${tile('CircleCheck','Tín chỉ đã đạt',all.passed,'Trong '+sum(list,c=>c.credits)+' tín chỉ','#8a6ccb')}${tile('CalendarClock','Buổi học 7 ngày tới',lessons.length,lessons[0]?clean(lessons[0].name)+' · '+shortDays[dow(lessons[0].date)]+' '+lessons[0].time:active.length+' môn đang học','#c9762f')}</div>
 ${terms.map(x=>`<div class="spread termHead"><h3>${clean(x.term||'Chưa xếp học kỳ')}</h3><small>${x.sum.count?`Hệ 4 <b>${markText(x.sum.four)}</b> · Hệ 10 <b>${markText(x.sum.ten)}</b>`:x.rows.length+' môn'}</small></div><div class="habitGrid">${x.rows.map(box).join('')}</div>`).join('')}`
}

/* Editable rows inside a dialog. Each row keeps the inputs of one item. */
const slotRow=s=>`<div class="rowLine slotLine"><select aria-label="Thứ">${dayNames.map((n,i)=>`<option value="${i}" ${s.day===i?'selected':''}>${n}</option>`).join('')}</select><input type="time" aria-label="Bắt đầu" value="${s.time}" required><input type="time" aria-label="Kết thúc" value="${s.until}" required><input aria-label="Phòng" placeholder="Phòng" maxlength="80" value="${clean(s.room)}"><button type="button" class="ib flat" aria-label="Xóa buổi học" title="Xóa buổi học">${I('X',16)}</button></div>`
const partRow=p=>`<div class="rowLine partLine"><input aria-label="Tên phần điểm" placeholder="Giữa kỳ" maxlength="80" value="${clean(p.name)}" required><input type="number" aria-label="Trọng số phần trăm" placeholder="%" min="0.1" max="1000" step="0.1" value="${p.weight}" required><input type="number" aria-label="Điểm" placeholder="Điểm" min="0" max="10" step="0.01" value="${p.score??''}"><button type="button" class="ib flat" aria-label="Xóa phần điểm" title="Xóa phần điểm">${I('X',16)}</button></div>`
function rowList(id,rows,make,blank,heads){
 const box=$('#'+id),body=box.querySelector('.rowBody')
 const sync=()=>{box.querySelector('.rowHeads').hidden=!body.children.length}
 body.innerHTML=rows.map(make).join('')
 box.querySelector('.rowHeads').innerHTML=heads.map(h=>`<span>${h}</span>`).join('')
 body.onclick=e=>{const b=e.target.closest('button');if(b){b.parentElement.remove();sync()}}
 box.querySelector('.addRow').onclick=()=>{body.insertAdjacentHTML('beforeend',make(blank()));sync();body.lastElementChild.querySelector('input,select').focus()}
 sync()
}
const rowBox=(id,title,add)=>`<div class="field rowBox" id="${id}"><span>${title}</span><div class="rowHeads"></div><div class="rowBody"></div><button type="button" class="textbtn addRow">${I('Plus',16)} ${add}</button></div>`
const readRows=(id,pick)=>[...$('#'+id+' .rowBody').children].map(r=>pick([...r.querySelectorAll('input,select')].map(x=>x.value.trim())))
const readParts=()=>readRows('partRows',([name,weight,score])=>({name,weight:+weight,score:score===''?null:+score}))
const partList=parts=>rowList('partRows',parts,partRow,()=>({name:'',weight:'',score:null}),['Phần điểm','Trọng số %','Điểm'])
function courseForm(id){
 const known=data.courses.at(-1),c=data.courses.find(x=>x.id===id)||{credits:3,teacher:'',term:known?.term||'',date:known&&(!known.until||known.until>=today())?known.date:weekStartOf(today()),until:known?.until>=today()?known.until:plus(weekStartOf(today()),15*7-1),color:habitHues[(data.courses.length+3)%habitHues.length],slots:[],parts:[{name:'Giữa kỳ',weight:40,score:null},{name:'Cuối kỳ',weight:60,score:null}]}
 dialog(id?'Sửa môn học':'Môn học mới',titleInput(c.name,'Tên môn')+`<div class="three">${input('credits','Số tín chỉ',c.credits,'number','required min="0" max="60"')}${input('term','Học kỳ',c.term,'text','maxlength="60" list="termNames" placeholder="Học kỳ 1"')}${select('target','Điểm mong muốn',String(c.target??''),markTargets)}</div><datalist id="termNames">${[...new Set(data.courses.map(x=>x.term))].filter(Boolean).map(x=>`<option value="${clean(x)}">`).join('')}</datalist>`+
 `<div class="three">${input('teacher','Giảng viên',c.teacher,'text','maxlength="130"')}${input('date','Bắt đầu',c.date,'date')}${input('until','Kết thúc',c.until,'date','')}</div>`+
 rowBox('slotRows','Lịch học hằng tuần','Thêm buổi học')+rowBox('partRows','Cách tính điểm','Thêm phần điểm')+
 `<div class="field"><span>Màu</span><div class="huePick">${habitHues.map(h=>`<label style="--hue:${h}"><input type="radio" name="color" value="${h}" aria-label="Màu ${h}" ${h===c.color?'checked':''}><i></i></label>`).join('')}</div></div>`,'Lưu môn học',f=>{
  if(f.until&&f.until<f.date)throw Error('Ngày kết thúc phải sau ngày bắt đầu.')
  const slots=readRows('slotRows',([day,time,until,room])=>({day:+day,time,until,room})),parts=readParts()
  if(slots.some(s=>s.until<=s.time))throw Error('Giờ kết thúc buổi học phải sau giờ bắt đầu.')
  slots.sort((a,b)=>a.day-b.day||a.time.localeCompare(b.time))
  if(view!=='cal'){view='growth';growTab='courses'}
  const item={id:id||uid(),name:f.name.trim(),credits:+f.credits,term:f.term.trim(),teacher:f.teacher.trim(),date:f.date,until:f.until,color:f.color||c.color,slots,parts}
  if(f.target)item.target=+f.target
  return updateOne('courses',item,'Đã lưu môn học')
 },id?deleteBtn('courses',id):'','wideForm')
 rowList('slotRows',c.slots,slotRow,()=>({day:0,time:'07:30',until:'09:30',room:''}),['Thứ','Bắt đầu','Kết thúc','Phòng']);partList(c.parts)
}
function marksForm(id){
 const c=data.courses.find(x=>x.id===id)
 dialog('Điểm môn '+clean(c.name),`<p>Để trống phần chưa có điểm. Trọng số không cần cộng đủ 100, Planora tự quy đổi.</p>`+rowBox('partRows','Các phần điểm, thang 10','Thêm phần điểm')+'<div class="markPreview" id="markPreview" aria-live="polite"></div>','Lưu điểm',()=>{const parts=readParts();return update(d=>{d.courses.find(x=>x.id===id).parts=parts},'Đã lưu điểm')})
 partList(c.parts)
 const show=()=>{const parts=readParts().filter(p=>p.weight>0),m=courseMark({parts});$('#markPreview').innerHTML=m.average==null?'<span>Nhập điểm đầu tiên để xem tạm tính.</span>':`<span>${m.done?'Tổng kết':'Tạm tính'} <b>${markText(m.done?m.final:m.average)} · ${m.letter[1]}</b></span>${targetLine({...c,parts},m)}`}
 $('#partRows').addEventListener('input',show);$('#partRows').addEventListener('click',show);show()
}

/* Journal */
const moodIcons=['','Annoyed','Frown','Meh','Smile','Laugh'],moodHues=['','#c2543a','#e0a184','#aab5b1','#74b8a5','#1b8a6e']
const moodOn=d=>data.moods.find(m=>m.date===d)
const moodPicker=(current,date)=>`<div class="moodPick" role="group" aria-label="Tâm trạng">${[1,2,3,4,5].map(n=>`<button data-do="mood:${date}:${n}" class="${n===current?'picked':''}" style="--hue:${moodHues[n]}" aria-pressed="${n===current}" title="${moodNames[n]}">${I(moodIcons[n],26)}<small>${moodNames[n]}</small></button>`).join('')}</div>`
function journalPage(){
 const t=today(),now=moodOn(t),byDay=new Map(data.moods.map(m=>[m.date,m])),recent=data.moods.filter(m=>m.date>plus(t,-30)&&m.date<=t),links=moodLinks(data,t).slice(0,4),year=+t.slice(0,4)
 const months=Array.from({length:12},(_,i)=>year+'-'+String(i+1).padStart(2,'0'))
 const entries=data.moods.filter(m=>m.note?.trim()).sort((a,b)=>b.date.localeCompare(a.date)).slice(0,20)
 return `<div class="journalTop"><section class="panel todayMood"><div class="cardhd spread"><h3>${glyphHead('BookHeart','Hôm nay bạn thấy thế nào?','#cf4d7c')}</h3><small>${dateLong(t)}</small></div>${moodPicker(now?.score,t)}
 ${now?.note?`<p class="moodNote">${clean(now.note)}</p>`:''}${button('journal:'+t,now?.note?'Sửa nhật ký':'Viết vài dòng','PenLine')}</section>
 <section class="panel moodStats"><div><strong>${recent.length?markText(sum(recent,m=>m.score)/recent.length):'–'}</strong><small>Trung bình 30 ngày, thang 5</small></div><div><strong>${moodStreak(data,t)}</strong><small>Ngày ghi liên tiếp</small></div><div><strong>${data.moods.filter(m=>m.date.startsWith(String(year))).length}</strong><small>Ngày đã ghi năm ${year}</small></div></section></div>
 ${card(glyphHead('Palette',year+' theo màu','#8a6ccb'),`<div class="yearMood" role="img" aria-label="Tâm trạng từng ngày trong năm ${year}">${months.map((m,i)=>`<b>Th ${i+1}</b>${Array.from({length:31},(_,k)=>{const d=m+'-'+String(k+1).padStart(2,'0');if(k+1>day(end(m+'-01')))return '<i class="none"></i>';const x=byDay.get(d);return d>t?`<i class="next"></i>`:`<button data-do="journal:${d}" class="${d===t?'now':''}" style="${x?'--hue:'+moodHues[x.score]:''}" title="${vnDate(d)}${x?' · '+moodNames[x.score]:' · Chưa ghi'}" aria-label="${vnDate(d)}${x?', '+moodNames[x.score]:', chưa ghi'}"></button>`}).join('')}`).join('')}</div>
 <div class="moodLegend">${[1,2,3,4,5].map(n=>`<span style="--dot:${moodHues[n]}">${I(moodIcons[n],15)} ${moodNames[n]}</span>`).join('')}</div>`)}
 <div class="reviewGrid journalGrid">${card(glyphHead('ChartNoAxesColumn','Điều đi cùng ngày vui','#1b8a6e'),links.map(l=>`<div class="moodLink"><p>Những ngày ${clean(l.name)}, tâm trạng ${l.yes>l.no?'cao':'thấp'} hơn <b>${markText(Math.abs(l.yes-l.no))}</b> điểm.</p><div><span>Có</span><i><i style="width:${l.yes*20}%"></i></i><b>${markText(l.yes)}</b></div><div class="without"><span>Không</span><i><i style="width:${l.no*20}%"></i></i><b>${markText(l.no)}</b></div></div>`).join('')+(links.length?'<small class="sub">Tính trong 90 ngày gần đây. Đây là hai điều thường đi cùng nhau, chưa chắc điều này gây ra điều kia.</small>':nothing('Smile','Cần thêm vài ngày ghi','Ghi tâm trạng đều đặn, Planora sẽ so sánh với thói quen và thời gian tập trung của bạn.')))}
 ${card(glyphHead('NotebookPen','Những dòng gần đây','#c9762f'),entries.map(m=>`<button class="journalRow" data-do="journal:${m.date}" style="--hue:${moodHues[m.score]}"><span>${I(moodIcons[m.score],20)}</span><div><b>${dateLong(m.date)}</b><p>${clean(m.note)}</p></div></button>`).join('')||nothing('NotebookPen','Chưa có dòng nhật ký nào','Một hai câu mỗi tối là đủ.'))}</div>`
}
const moodPrompts=['Điều gì khiến hôm nay đáng nhớ?','Bạn biết ơn điều gì hôm nay?','Việc nào hôm nay làm bạn tự hào?','Điều gì lấy mất năng lượng của bạn?','Ngày mai bạn muốn làm khác điều gì?']
function journalForm(date){
 if(!isDay(date)||date>today())throw Error('Chỉ ghi nhật ký cho hôm nay hoặc ngày đã qua.')
 const m=moodOn(date)
 dialog('Nhật ký · '+dateLong(date),`<div class="field"><span>Tâm trạng</span><div class="moodPick inForm">${[1,2,3,4,5].map(n=>`<label style="--hue:${moodHues[n]}"><input type="radio" name="score" value="${n}" required aria-label="${moodNames[n]}" ${m?.score===n?'checked':''}><i>${I(moodIcons[n],26)}<small>${moodNames[n]}</small></i></label>`).join('')}</div></div><label>Vài dòng cho hôm nay<textarea name="note" rows="6" maxlength="5000" data-first placeholder="${moodPrompts[day(date)%moodPrompts.length]}">${clean(m?.note||'')}</textarea></label>`,'Lưu nhật ký',f=>saveMood(date,+f.score,f.note.trim()),m?deleteBtn('moods',m.id):'')
}
const saveMood=(date,score,note)=>{const m=moodOn(date);return updateOne('moods',{id:m?.id||uid(),date,name:moodNames[score],score,note:note??m?.note??''},'Đã lưu nhật ký')}
const studyOps=new Set('course courseMarks mood journal'.split(' '))
async function studyAct(op,id,ref){
 switch(op){
 case 'course':return courseForm(id)
 case 'courseMarks':return marksForm(id)
 case 'mood':return saveMood(id,+ref)
 case 'journal':return journalForm(id||today())
 }
}
