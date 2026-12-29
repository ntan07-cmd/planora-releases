/* Personal home pages. One layout renders everywhere: the overview, the editor preview and the screen before sign-in. */
const partOfDay=(h=+vnClock.format(new Date()).slice(0,2))=>h<11?'am':h<18?'pm':'eve'
const greetNow=l=>l.greets?.[partOfDay()]||l.hello||'Chào'
const wishNow=(l,t=today())=>l.wishes?.find(w=>w.day===t.slice(5)||w.day==='02-29'&&t.slice(5)==='02-28'&&new Date(t.slice(0,4),1,29).getMonth()!==1)?.text||''
// A new line each day, in order, so nothing repeats until the list runs out.
const lineNow=(l,t=today())=>l.lines?.length?l.lines[Math.floor(Date.parse(t+'T00:00:00Z')/864e5)%l.lines.length]:l.line||''
const homePhotos=l=>l.photos?.length?l.photos:l.cover?[l.cover]:[]
const motionMarks={petals:['❀',14],hearts:['♥',12],stars:['✦',22],snow:['•',26],leaves:['❧',12],bubbles:['',12]}
function motionLayer(kind){
 if(!kind||!motionMarks[kind])return ''
 const [mark,n]=motionMarks[kind];let seed=kind.length*97+7
 const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647
 return `<div class="haMotion ${kind}" aria-hidden="true">${Array.from({length:n},()=>`<i style="--x:${Math.round(rnd()*100)}%;--y:${Math.round(rnd()*100)}%;--s:${(.6+rnd()).toFixed(2)};--d:${(9+rnd()*12).toFixed(1)}s;--w:-${(rnd()*20).toFixed(1)}s;--k:${Math.round(rnd()*70-35)}px">${mark}</i>`).join('')}</div>`
}
function homeCount(moments){
 const t=today(),list=moments.map(m=>({m,f:momentFacts(m,t)})),pick=list.find(x=>x.m.kind==='since'&&x.m.date<=t)||list.filter(x=>x.f.left!=null).sort((a,b)=>a.f.left-b.f.left)[0]
 if(!pick)return ''
 const {m,f}=pick,since=m.kind==='since'&&m.date<=t,[n,u]=since?[f.passed.toLocaleString('vi-VN'),'ngày']:f.left===0?['♥','hôm nay']:[f.left.toLocaleString('vi-VN'),'ngày nữa']
 return `<div class="haCount"><span>${I(m.icon,22)}</span><strong>${n}</strong><b>${u}</b><small>${clean(m.name)}${since?' · từ '+vnDate(m.date):''}</small></div>`
}
function homePlan(){
 const t=today(),rows=[]
 for(let i=0;i<14&&rows.length<4;i++)for(const e of allOn(plus(t,i)))if(!e.done&&rows.length<4&&(e.type==='exam'||e.type==='study'||i<2))rows.push(`<div><time>${i===0?'Hôm nay':i===1?'Ngày mai':compactDate(plus(t,i))}</time><b>${clean(e.name)}</b><small>${e.time||'Cả ngày'}</small></div>`)
 const spent=sum(data.sessions.filter(s=>s.date===t),s=>s.minutes)
 return `<div class="haPlan"><h4>Việc học sắp tới</h4>${rows.join('')||'<p>Chưa có lịch nào. Nghỉ ngơi một chút nhé.</p>'}<div class="haFoot">${I('Clock',15)}<span>Đã tập trung ${minutesText(spent)} hôm nay</span></div></div>`
}
/* o: name, desc, actions, moments, live (real data may be shown), tag */
function homeArt(l,o){
 const photos=homePhotos(l),k=l.layout,t=today(),wish=wishNow(l,t),line=wish||lineNow(l,t),many=photos.length>1
 const scene=photos.length?photos.map((p,i)=>`<img src="${p}" alt="" class="${i?'':'on'}" draggable="false">`).join(''):`<div class="haScene">${panorama()}</div>`
 const day=dayNames[dow(t)]+', '+vnDate(t)
 const side=k==='count'?homeCount(o.moments||[]):k==='study'&&o.live?homePlan():k==='letter'?`<div class="haStack">${(photos.length?photos.slice(0,4):[]).map((p,i)=>`<figure style="--i:${i}"><img src="${p}" alt="" draggable="false"></figure>`).join('')}</div>`:''
 return `<div class="homeArt ${k==='letter'?'post':k} ${photos.length?'withPhoto':'noPhoto'} ${wish?'feast':''}" data-font="${l.font||''}" ${l.accent?`style="--tone:${safeTone(l.accent)}"`:''}>
 ${k==='letter'?'':`<div class="haPhotos ${many?'haSlides':''}" aria-hidden="true">${scene}</div>`}${motionLayer(wish?'hearts':l.motion)}
 <div class="haText">${k==='calm'?`<div class="haClock">${vnClock.format(new Date()).slice(0,5)}</div>`:''}<small class="haDay">${day}${o.live&&showLunar()?' · '+lunarText(t)+' âm lịch':''}</small>
 <h1 class="${(greetNow(l)+o.name).length>16?'long':''}">${clean(greetNow(l))} ${clean(o.name)}<span>.</span></h1>${line?`<p class="haLine">${clean(line)}</p>`:''}${o.desc?`<p class="haDesc">${o.desc}</p>`:''}${o.actions?`<div class="row haActs">${o.actions}</div>`:''}</div>
 ${side}${many&&k!=='letter'?`<div class="haDots" aria-hidden="true">${photos.map((_,i)=>`<i class="${i?'':'on'}"></i>`).join('')}</div>`:''}${o.tag||''}</div>`
}
setInterval(()=>{
 if(document.hidden||quiet)return
 for(const box of $$('.haSlides')){
  const list=[...box.children],i=list.findIndex(x=>x.classList.contains('on')),next=(i+1)%list.length
  list.forEach((x,j)=>x.classList.toggle('on',j===next))
  box.parentElement.querySelectorAll('.haDots i').forEach((x,j)=>x.classList.toggle('on',j===next))
 }
},7000)
setInterval(()=>{for(const c of $$('.haClock'))c.textContent=vnClock.format(new Date()).slice(0,5)},5000)

/* Editor for these pages. Shown only on the administrator's account. */
const isAdmin=()=>adminOk(data?.prefs?.admin)
const wishDay=d=>d.slice(3)+'/'+d.slice(0,2)
function homeEditor(l){
 const photos=l.photos||[]
 return card(glyphHead('LayoutDashboard','Trang chủ riêng','#8055ce'),
 `<div class="field"><span>Bố cục</span><div class="layoutPick">${[['','Mặc định'],...Object.entries(homeLayouts)].map(([k,n])=>`<button data-do="lookSet:layout:${k}" class="${(l.layout||'')===k?'on':''}" aria-pressed="${(l.layout||'')===k}"><i class="mini ${k||'base'}" aria-hidden="true"><u></u><u></u><u></u></i>${n}</button>`).join('')}</div></div>
 ${l.layout==='count'&&!(giftDraft?giftDraft.moments:data.moments).length?'<p class="warning">Bố cục này cần một ngày để đếm. '+(giftDraft?'Chọn ngày ở phần Người nhận.':'Thêm ngày đặc biệt ở Tổng quan.')+'</p>':''}
 ${l.layout?`<div class="field"><span>Ảnh (${photos.length}/6)</span><div class="photoRow">${photos.map((p,i)=>`<figure><img src="${p}" alt="Ảnh ${i+1}">${ib('photoDrop:'+i,'X','Bỏ ảnh '+(i+1),'flat')}</figure>`).join('')}${photos.length<6?button('photoAdd','Thêm ảnh','Plus','photoAdd'):''}</div><small>Nhiều ảnh sẽ tự đổi. Chưa có ảnh thì dùng khung cảnh núi.</small></div>
 <div class="lookPair"><div class="field"><span>Chữ tiêu đề</span>${choice('font',[['','Gọn'],['serif','Trang nhã'],['hand','Viết tay'],['round','Tròn']],l.font)}</div><label>Chuyển động<select data-home="motion">${Object.entries({'':'Không có',...motions}).map(([k,n])=>`<option value="${k}" ${k===(l.motion||'')?'selected':''}>${n}</option>`).join('')}</select></label></div>
 <div class="field"><span>Lời chào theo buổi</span><div class="three">${[['am','Sáng','Chào buổi sáng'],['pm','Chiều','Chiều vui nhé'],['eve','Tối','Tối an lành']].map(([k,n,p])=>`<input data-home="greet:${k}" maxlength="24" aria-label="Lời chào buổi ${n.toLowerCase()}" value="${clean(l.greets?.[k]||'')}" placeholder="${p}">`).join('')}</div></div>
 <label>Câu nhắn mỗi ngày<textarea data-home="lines" rows="4" placeholder="Mỗi dòng là một câu, mỗi ngày hiện một câu. Tối đa 31 câu.">${clean((l.lines||[]).join('\n'))}</textarea></label>
 <div class="field"><span>Lời chúc đúng ngày</span>${(l.wishes||[]).map((w,i)=>`<div class="wishRow"><b>${wishDay(w.day)}</b><span>${clean(w.text)}</span>${ib('wishDrop:'+i,'X','Bỏ lời chúc','flat')}</div>`).join('')}${(l.wishes?.length||0)<12?button('wishAdd','Thêm ngày và lời chúc','Cake'):''}<small>Đến ngày đó, lời chúc thay cho câu nhắn và trái tim bay khắp trang chủ.</small></div>`:'<p class="sideNote">Chọn một bố cục để thêm album ảnh, câu nhắn mỗi ngày và lời chúc.</p>'}`)
}
document.addEventListener('input',e=>{
 const key=e.target.dataset?.home;if(!session||view!=='look'||!key)return
 const l=draftLook(),v=e.target.value,put=(k,x)=>{if(x&&(!Array.isArray(x)||x.length))l[k]=x;else delete l[k]}
 if(key==='motion')put('motion',v)
 if(key==='lines')put('lines',v.split('\n').map(x=>x.trim().slice(0,160)).filter(Boolean).slice(0,31))
 if(key.startsWith('greet:')){const g={...l.greets};if(v.trim())g[key.slice(6)]=v;else delete g[key.slice(6)];put('greets',Object.keys(g).length?g:null)}
 showLookPreview()
})
function wishForm(){
 dialog('Lời chúc đúng ngày',`${grid(input('d','Ngày','','number','required min="1" max="31" data-first'),input('m','Tháng','','number','required min="1" max="12"'))}<label>Lời chúc<textarea name="text" rows="3" maxlength="200" required placeholder="Chúc mừng sinh nhật em!"></textarea></label>`,'Thêm',async f=>{
  const day=f.m.padStart(2,'0').slice(-2)+'-'+f.d.padStart(2,'0').slice(-2),text=f.text.trim(),l=draftLook()
  if(!isDay('2024-'+day)||!text)throw Error('Nhập ngày và lời chúc hợp lệ.')
  l.wishes=[...(l.wishes||[]).filter(w=>w.day!==day),{day,text}].sort((a,b)=>a.day.localeCompare(b.day));closeModal();render()
 },button('close','Hủy'))
}
