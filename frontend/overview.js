
/* Offline vector scenery uses the same season as the public island. */
const landscapeCache={}
function panorama(){
 if(landscapeCache.hills)return landscapeCache.hills
 let seed=23014
 const rnd=()=>{seed=Math.imul(seed,1664525)+1013904223|0;return (seed>>>0)/4294967296}
 const mountains=[249,273,301,350,378].map((base,i)=>{
  const profile=x=>base-97*Math.pow(Math.abs((x-440)/560),2.6)-28*Math.sin(x/96+i*1.48)-14*Math.cos(x/45-i*.7)-6*Math.sin(x/21+i*.6)
  const line=Array.from({length:241},(_,k)=>{let x=k*5;return x+','+Math.round(profile(x)-rnd()*6)}).join(' ')
  let trees=''
  if(i>=2)for(let j=0;j<230;j++){
   const x=Math.floor(rnd()*1200),y=Math.floor(profile(x))+4,h=Math.round(5+rnd()*(i*2+(x>960||x<160?i*4:0))),w=Math.max(1,Math.floor(h*.19))
   trees+=`M${x-w} ${y}l${w} -${h} ${w} ${h}Z`
  }
  return `<path d="M0 430L${line}L1200 430Z${trees}" opacity="${[.10,.14,.16,.19,.25][i]}"/>`
 }).join('')
 const birds=[[596,85,1],[564,69,.64],[635,61,.79],[1093,115,.64],[1067,100,.92]].map(([x,y,k])=>`<path transform="translate(${x},${y}) scale(${k})" d="M-11 -3Q-4 -5 0 0Q5 -6 12 -5Q4 -3 0 3Q-5 -2 -11 -3Z"/>`).join('')
 return landscapeCache.hills=`<svg class="hills" viewBox="0 0 1200 410" preserveAspectRatio="none" aria-hidden="true" fill="currentColor">${mountains}<g opacity=".71">${birds}</g></svg>`
}
function assistantOrb(){
 return `<span class="orbAI" aria-hidden="true"><svg viewBox="0 0 52 52" fill="none">${Array.from({length:10},(_,i)=>`<ellipse cx="26" cy="26" rx="23" ry="14" transform="rotate(${i*18} 26 26)" stroke="currentColor" stroke-width="1.2" opacity=".8"/>`).join('')}<path fill="currentColor" d="M26 16 Q27 25 36 26 Q27 27 26 36 Q25 27 16 26 Q25 25 26 16"/></svg></span>`
}
const allOn=d=>[...occurrencesIn(data.events,d,d),...planned(d,d),...feedEvents(d,d)].sort(order)
function homeAgenda(){
 const t=today(),d=dayFocus||t,items=allOn(d)
 const start=plus(d,-dow(d))
 const week=Array.from({length:7},(_,i)=>{
  const date=plus(start,i),ev=allOn(date)
  return button('focusDay:'+date,`<small>${i===6?'CN':'T'+(i+2)}</small><b>${day(date)}</b><span>${ev.slice(0,3).map(e=>`<i style="--blip:${e.color||kindTint[e.type]}"></i>`).join('')}</span>`,'',(d===date?'chosen ':'')+(t===date?'present':''),`aria-label="${dateLong(date)}, ${ev.length} hoạt động" aria-pressed="${date===d}"`)
 }).join('')
 const rows=items.map(e=>`<div class="runItem ${e.done?'done':''}" ${tintAttr(e.type,e.color)}>
 <time>${e.time||'Cả ngày'}</time><i></i>
 <button data-do="${evAct(e)}"><b>${clean(e.name)}</b><small>${evLabel(e)}${e.until?' · đến '+e.until:''}${e.priority==='high'?' · Ưu tiên':''}</small></button>
 ${e.go?'':`<button class="tick" aria-label="${e.done?'Mở lại':'Hoàn thành'} ${clean(e.name)}" data-do="tick:${evRef(e)}">${e.done?I('Check',13):''}</button>`}
 </div>`).join('')
 return `<div class="rowHead"><h3>${glyphHead('CalendarDays','Lịch trình','#3273e0')}</h3>${ib('snapday:'+d,'ArrowUpRight','Mở lịch trình','viewMore')}</div>
 <div class="spread weekNav"><b>${d===t?'Hôm nay':dayNames[dow(d)]}, ${compactDate(d)}</b><div class="row">${d===t?'':button('focusDay:'+t,'Hôm nay','','textbtn') }${ib('focusDay:'+plus(d,-7),'ChevronLeft','Tuần trước','flat') }${ib('focusDay:'+plus(d,7),'ChevronRight','Tuần sau','flat')}</div></div>
 <div class="dayRibbon">${week}</div><div class="dayStream">${rows||nothing('Coffee','Ngày trống','Bạn chưa có lịch cho ngày này.')}</div>
 <button class="plusLine" data-do="newslot:${d}">${I('Plus',16)} Thêm lịch</button>`
}
function moneyArc(s,p){
 const vault=[Math.min(s.fixed,Math.max(0,s.cash)),p.repay,s.living,p.save],total=sum(vault,v=>v)
 let at=0
 return `<svg class="moneyArc" viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="49" stroke="var(--line)" stroke-width="12" fill="none"/>
 ${vault.map((k,i)=>{
 let pct=total?k/total*100:0,from=at;at+=pct
 return pct?`<circle cx="60" cy="60" r="49" pathLength="100" fill="none" stroke="${['#7aa8ee','#f3ad67','#a58ad9','#18aa82'][i]}" stroke-width="13" stroke-dasharray="${Math.max(.1,pct-(pct===100?0:.95))} 100" stroke-dashoffset="-${from}" transform="rotate(-90 60 60)"/>`:''
 }).join('')}</svg>`
}
function overviewMoney(s,p){
 const sumShown=v=>showCash?money(v):'••••••'
 return `<div class="rowHead"><h3>${glyphHead('Wallet','Tài chính','#15916a')}</h3><div class="row"><small>Tháng ${Number(s.m.slice(-2))}</small>${cornerLink('finance','Mở tài chính')}</div></div>
 <div class="overviewCash"><div class="row">Số dư khả dụng ${ib('showCash',showCash?'Eye':'EyeOff',showCash?'Ẩn số tiền':'Hiện số tiền','flat')}</div>
 <strong>${sumShown(s.cash)}</strong></div>
 <div class="incomeSummary">${[[s.income,'Thu nhập','ArrowDownLeft'],[s.spent,'Chi tiêu','ArrowUpRight']].map(([v,n,i])=>`<div><small>${I(i,14)}${n}</small><b>${sumShown(v)}</b></div>`).join('')}</div>
 <div class="budgetBox"><b>Dự kiến phân bổ</b><div class="spendGrid"><span>${moneyArc(s,p)}${I('ChartPie',22)}</span><div>
 ${[['Phải chi',s.fixed,'#7aa8ee'],['Trả nợ',p.repay,'#f3ad67'],['Sinh hoạt',s.living,'#a58ad9'],['Tiết kiệm',p.save,'#18aa82']].map(([n,v,c])=>`<div style="--swatch:${c}"><span>${n}</span><b>${sumShown(v)}</b></div>`).join('')}
 </div></div></div>
 ${s.short?`<p class="bad">Thiếu ${sumShown(s.short)} cho chi phí và mức trả nợ tối thiểu.</p>`:''}
 <div class="spread spendingTip"><span>${I('Lightbulb',16)} Gợi ý chi ngày mai</span><b>${sumShown(s.tomorrow)}</b></div>
 <div class="moneyAdd">${button('txn:income','Ghi thu','Plus') }${button('txn:expense','Ghi chi','Minus')}</div>`
}
function overviewGoals(gs){
 return `<div class="rowHead"><h3>${glyphHead('Target','Mục tiêu '+today().slice(0,4),'#935dd3')}</h3>${cornerLink('goals','Mở mục tiêu')}</div>
 <div class="smallGoals">${gs.slice().sort((a,b)=>(a.percent===100)-(b.percent===100)).slice(0,3).map((g,i)=>`<button class="peekGoal" data-do="goal:${g.id}" style="--goalHue:${['#9469d5','#4e96dc','#25b18b'][i]}">
 <span>${clean(g.name)}</span><b>${g.percent}%</b>${meter(g.percent)}</button>`).join('')||button('goal','Thêm mục tiêu đầu tiên','Plus','plusLine')}</div>`
}
function recentNotes(){
 return `<div class="rowHead"><h3>${glyphHead('NotebookPen','Ghi chú gần đây','#c7812b')}</h3>${cornerLink('notes','Mở sổ ghi chú')}</div>
 ${data.notes.slice(0,3).map(n=>`<button class="peekNote" data-do="note:${n.id}">${I(n.graphs.length?'Workflow':'FileText',17)}<span>${clean(n.name)}</span><small>${n.date===today()?'Hôm nay':compactDate(n.date)}</small></button>`).join('')||button('note','Viết ghi chú đầu tiên','Plus','plusLine')}`
}
function dashboard(){
 const t=today(),list=myWork(),events=list.filter(x=>x.date===t&&!x.done),gs=data.goals.map(g=>({...g,percent:goalPercent(data,g)})).filter(g=>g.date.slice(0,4)===t.slice(0,4)).sort(order)
 const s=stats(data,t),p=plan(s,aiResult?.ratio??data.budget.ratio,aiResult?.sequence)
 const future=list.filter(x=>!x.done&&x.date>t).slice(0,3)
 const desc=events.length?`Bạn còn <b>${events.length} việc</b> cần hoàn thành hôm nay.`:list.some(x=>x.date===t)?'Bạn đã hoàn thành mọi việc hôm nay.':'Hôm nay bạn chưa có lịch.'
 const quickStatus=ai?.parse?'Câu nhập gửi tới '+clean(ai.provider):'Nhận diện trên máy'
 const l=myLook(),side=[cardOn('goals')&&`<section class="panel goalCard">${overviewGoals(gs)}</section>`,cardOn('notes')&&`<section class="panel recentCard">${recentNotes()}</section>`].filter(Boolean)
 const middle=[cardOn('day')&&`<section class="panel dayCard">${homeAgenda()}</section>`,cardOn('money')&&`<section class="panel monthCard">${overviewMoney(s,p)}</section>`,side.length&&`<div class="rightDeck">${side.join('')}</div>`].filter(Boolean)
const pilot=cardOn('assistant')?`<section class="pilot panel">
  <div class="rowHead"><div class="row">${assistantOrb()}<div><h3>Trợ lý AI</h3><small class="providerTag">${ai?clean(ai.model):'Trên máy'}</small></div></div>${ib('ai','SlidersHorizontal','Cài đặt trợ lý','viewMore')}</div>
  <div class="askWell"><textarea id="quick" ${quickBusy?'readonly':''} maxlength="5000" rows="2" placeholder="Tạo lịch, viết ghi chú, tạo thư mục và tệp, ghi thu chi…" aria-label="Yêu cầu trợ lý Planora">${clean(quickDraft)}</textarea>
  <div class="spread">${button('example','Dùng câu mẫu','Lightbulb','sampleText') }${button('quick',quickBusy?'Đang xử lý':'Thực hiện','ArrowUp','submitTask',quickBusy?'disabled':'')}</div></div>
  <div class="aiFoot">${I('ShieldCheck',14)}<span>${quickStatus} · Enter để gửi</span></div>
  ${quickFeedback?`<div class="feedback" role="status">${clean(quickFeedback)} ${quickBatch?button('quickundo','Hoàn tác','Undo2','textbtn'):''}</div>`:''}
 </section>`:''
 const next=cardOn('next')&&future.length?`<section class="panel nextDeck"><div class="rowHead"><h3>${glyphHead('CalendarClock','Sắp tới','#357dc7')}</h3>${button('nav:list','Tất cả công việc','ArrowRight','seeMore')}</div>
 <div class="comingGroup">${future.map(e=>`<button data-do="event:${evRef(e)}" ${tintAttr(e.type)}><span>${I(kindIcons[e.type],18)}</span><div><b>${clean(e.name)}</b><small>${dateLong(e.date)} · ${e.time||'Cả ngày'}</small></div>${I('ChevronRight',15)}</button>`).join('')}</div></section>`:''
 if(styleOf()!=='classic'){
  const box=(c,h)=>`<section class="panel ${c}">${h}</section>`
  return styledHome(styleOf(),{desc,pilot,next,start:startCard(),figures:figures(s,gs),day:cardOn('day')?box('dayCard',homeAgenda()):'',money:cardOn('money')?box('monthCard',overviewMoney(s,p)):'',goals:cardOn('goals')?box('goalCard',overviewGoals(gs)):'',notes:cardOn('notes')?box('recentCard',recentNotes()):'',moments:cardOn('moments')?momentsCard():'',growth:cardOn('growth')?growthToday():''})
 }
 return `<div class="mainDeck">
 <section class="meadow ${heroClass(l)} ${cardOn('assistant')?'':'wide'}" data-scene="${season}" data-bloom="${flower}" ${coverStyle(l)}>
  ${heroClass(l)?(heroClass(l)==='covered'?'':panorama()):`${panorama()}<div class="solar"></div><canvas id="miniIsland" width="820" height="762" aria-hidden="true"></canvas>`}
  <div class="morning"><div class="skyDate">${I('CalendarDays',16)}${dateLong(t)}, ${t.slice(0,4)}${showLunar()?`<span class="moonDate">${I('Moon',13)} ${lunarText(t)} âm lịch${holidayOf(t)?' · '+holidayOf(t):''}</span>`:''}</div>
  <h1 class="${(helloWord(l)+shortName()).length>14?'long':''}">${clean(helloWord(l))} ${clean(shortName())}<span>.</span></h1>
  ${l.line?`<p class="ownLine">${clean(l.line)}</p>`:''}<p>${desc}</p><div class="row">${button('newtodo','Thêm việc','Plus','btn inkBtn') }${button('note','Ghi chú mới','SquarePen','btn frostBtn')}</div></div>
  ${session.demo?button('settings','Dùng thử','','isDemo'):''}
 </section>
 ${pilot}
 ${startCard()}
 ${middle.length?`<div class="midDeck n${middle.length}">${middle.join('')}</div>`:''}
 ${cardOn('moments')?momentsCard():''}
 ${cardOn('growth')?growthToday():''}
 ${next}
 </div>`
}

