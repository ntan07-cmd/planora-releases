/* Pure planning, lunar, habit, card and money rules. The build shares this file with the local server. */
const isDay=v=>typeof v==='string'&&/^\d{4}-\d\d-\d\d$/.test(v)&&Number.isFinite(dateObj(v).valueOf())&&iso(dateObj(v))===v
const isClock=v=>typeof v==='string'&&/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(v)
const daysBetween=(a,b)=>Math.round((dateObj(b)-dateObj(a))/864e5)
const monthGap=(a,b)=>(+b.slice(0,4)-+a.slice(0,4))*12+Number(b.slice(5,7))-Number(a.slice(5,7))

// Vietnamese lunisolar calendar for UTC+7, after the astronomical algorithm published by Hồ Ngọc Đức.
const lunarJulian=d=>Math.floor(dateObj(d)/864e5)+2440588
const newMoon=(()=>{
 const seen=new Map()
 return k=>{
  if(seen.has(k))return seen.get(k)
  const T=k/1236.85,T2=T*T,T3=T2*T,r=Math.PI/180
  const j=2415020.75933+29.53058868*k+.0001178*T2-.000000155*T3+.00033*Math.sin((166.56+132.87*T-.009173*T2)*r)
  const M=(359.2242+29.10535608*k-.0000333*T2-.00000347*T3)*r,P=(306.0253+385.81691806*k+.0107306*T2+.00001236*T3)*r,F=(21.2964+390.67050646*k-.0016528*T2-.00000239*T3)*r
  const c=(.1734-.000393*T)*Math.sin(M)+.0021*Math.sin(2*M)-.4068*Math.sin(P)+.0161*Math.sin(2*P)-.0004*Math.sin(3*P)+.0104*Math.sin(2*F)-.0051*Math.sin(M+P)-.0074*Math.sin(M-P)+.0004*Math.sin(2*F+M)-.0004*Math.sin(2*F-M)-.0006*Math.sin(2*F+P)+.001*Math.sin(2*F-P)+.0005*Math.sin(2*P+M)
  const drift=T<-11?.001+.000839*T+.0002261*T2-.00000845*T3-.000000081*T*T3:-.000278+.000265*T+.000262*T2
  const n=Math.floor(j+c-drift+.5+7/24)
  seen.set(k,n);return n
 }
})()
function sunSector(j){
 const T=(j-2451545.5-7/24)/36525,T2=T*T,r=Math.PI/180,M=(357.5291+35999.0503*T-.0001559*T2-.00000048*T*T2)*r
 const L=(280.46645+36000.76983*T+.0003032*T2+(1.9146-.004817*T-.000014*T2)*Math.sin(M)+(.019993-.000101*T)*Math.sin(2*M)+.00029*Math.sin(3*M))*r
 return Math.floor((L/Math.PI/2-Math.floor(L/Math.PI/2))*12)
}
function eleventhMoon(y){
 const k=Math.floor((lunarJulian(y+'-12-31')-2415021)/29.530588853),n=newMoon(k)
 return sunSector(n)>=9?newMoon(k-1):n
}
function leapOffset(a){
 const k=Math.floor((a-2415021.076998695)/29.530588853+.5)
 let i=1,last,arc=sunSector(newMoon(k+1))
 do{last=arc;i++;arc=sunSector(newMoon(k+i))}while(arc!==last&&i<14)
 return i-1
}
const lunarCache=new Map()
function lunarOf(date){
 if(lunarCache.has(date))return lunarCache.get(date)
 const n=lunarJulian(date),y=+date.slice(0,4),k=Math.floor((n-2415021.076998695)/29.530588853)
 let start=newMoon(k+1)
 if(start>n)start=newMoon(k)
 let a=eleventhMoon(y),b=a,lunarYear
 if(a>=start){lunarYear=y;a=eleventhMoon(y-1)}else{lunarYear=y+1;b=eleventhMoon(y+1)}
 const diff=Math.floor((start-a)/29)
 let m=diff+11,leap=false
 if(b-a>365){const gap=leapOffset(a);if(diff>=gap){m=diff+10;leap=diff===gap}}
 if(m>12)m-=12
 if(m>=11&&diff<4)lunarYear--
 const result={day:n-start+1,month:m,year:lunarYear,leap}
 if(lunarCache.size>9000)lunarCache.clear()
 lunarCache.set(date,result)
 return result
}
// First solar day on or after "from" with this lunar day. A 30th falls back to the 29th in short months.
function nextLunar(d,m,from){
 for(let i=0,date=from;i<800;i++,date=plus(date,1)){
  const l=lunarOf(date)
  if((!m||l.month===m)&&!l.leap&&(l.day===d||d===30&&l.day===29&&lunarOf(plus(date,1)).day===1))return date
 }
 return from
}
const lunarStems=['Canh','Tân','Nhâm','Quý','Giáp','Ất','Bính','Đinh','Mậu','Kỷ'],lunarBranches=['Thân','Dậu','Tuất','Hợi','Tý','Sửu','Dần','Mão','Thìn','Tỵ','Ngọ','Mùi']
const lunarYearName=y=>lunarStems[y%10]+' '+lunarBranches[y%12]
const lunarText=(date,year=false)=>{const l=lunarOf(date);return l.day+'/'+l.month+(l.leap?' nhuận':'')+(year?' '+lunarYearName(l.year):'')}
const solarHolidays={'01-01':'Tết Dương lịch','02-14':'Valentine','03-08':'Quốc tế Phụ nữ','04-30':'Giải phóng miền Nam','05-01':'Quốc tế Lao động','06-01':'Quốc tế Thiếu nhi','09-02':'Quốc khánh','10-20':'Phụ nữ Việt Nam','11-20':'Nhà giáo Việt Nam','12-24':'Đêm Giáng sinh'}
const lunarHolidays={'1/1':'Mùng 1 Tết','2/1':'Mùng 2 Tết','3/1':'Mùng 3 Tết','15/1':'Rằm tháng Giêng','10/3':'Giỗ Tổ Hùng Vương','15/4':'Phật Đản','5/5':'Tết Đoan Ngọ','15/7':'Vu Lan','15/8':'Tết Trung Thu','23/12':'Ông Công Ông Táo'}
const restDays=new Set(['Tết Dương lịch','Mùng 1 Tết','Mùng 2 Tết','Mùng 3 Tết','Giao thừa','Giỗ Tổ Hùng Vương','Giải phóng miền Nam','Quốc tế Lao động','Quốc khánh'])
function holidayOf(date){
 const l=lunarOf(date)
 if(!l.leap&&lunarHolidays[l.day+'/'+l.month])return lunarHolidays[l.day+'/'+l.month]
 if(l.month===12&&l.day>=29){const n=lunarOf(plus(date,1));if(n.day===1&&n.month===1)return 'Giao thừa'}
 return solarHolidays[date.slice(5)]||''
}

/* Repeating schedules keep one record. Occurrences are derived for the visible range. */
const repeatUnits={day:'ngày',week:'tuần',month:'tháng',year:'năm',lunarMonth:'tháng âm',lunarYear:'năm âm'}
function fallsOn(e,date){
 const r=e.repeat
 if(!r)return e.date===date
 if(date<e.date||r.until&&date>r.until||e.skip?.includes(date))return false
 const every=r.every||1
 if(r.unit==='day')return daysBetween(e.date,date)%every===0
 if(r.unit==='week'){
  const days=r.days?.length?r.days:[dow(e.date)]
  return days.includes(dow(date))&&daysBetween(plus(e.date,-dow(e.date)),plus(date,-dow(date)))/7%every===0
 }
 if(r.unit==='month')return monthGap(e.date,date)%every===0&&day(date)===Math.min(day(e.date),day(end(date)))
 if(r.unit==='year')return date.slice(5,7)===e.date.slice(5,7)&&(+date.slice(0,4)-+e.date.slice(0,4))%every===0&&day(date)===Math.min(day(e.date),day(end(date)))
 const a=lunarOf(e.date),b=lunarOf(date)
 if(b.leap)return r.unit==='lunarMonth'&&a.day===b.day
 const same=a.day===b.day||a.day===30&&b.day===29&&lunarOf(plus(date,1)).day===1
 return same&&(r.unit==='lunarMonth'||a.month===b.month)
}
const occurrence=(e,date)=>e.repeat?{...e,date,done:!!e.doneOn?.includes(date),origin:e.date}:e
function occurrencesIn(events,from,to){
 const out=[]
 for(const e of events){
  if(!e.repeat){if(e.date>=from&&e.date<=to)out.push(e);continue}
  for(let d=e.date>from?e.date:from,last=e.repeat.until&&e.repeat.until<to?e.repeat.until:to;d<=last;d=plus(d,1))if(fallsOn(e,d))out.push(occurrence(e,d))
 }
 return out
}
function nextOccurrence(e,from,limit=800){
 if(!e.repeat)return e.date>=from?e.date:null
 for(let i=0,d=from>e.date?from:e.date;i<limit;i++,d=plus(d,1)){
  if(e.repeat.until&&d>e.repeat.until)return null
  if(fallsOn(e,d))return d
 }
 return null
}
// A work list needs one actionable row per series, not every future copy.
function workItems(events,t){
 const out=[]
 for(const e of events){
  if(!e.repeat){out.push(e);continue}
  const past=occurrencesIn([e],plus(t,-7),plus(t,-1))
  const missed=past.filter(x=>!x.done).at(-1)
  if(missed&&!fallsOn(e,t))out.push(missed)
  out.push(...past.filter(x=>x.done))
  if(fallsOn(e,t))out.push(occurrence(e,t))
  const next=nextOccurrence(e,plus(t,1),420)
  if(next)out.push(occurrence(e,next))
 }
 return out
}
const shortDays=['T2','T3','T4','T5','T6','T7','CN']
function repeatText(e){
 const r=e.repeat
 if(!r)return ''
 const n=r.every||1,l=['lunarMonth','lunarYear'].includes(r.unit)?lunarOf(e.date):null
 const days=[...(r.days||[])].sort((a,b)=>a-b)
 let text=r.unit==='week'&&days.join()==='0,1,2,3,4'&&n===1?'Thứ 2 đến thứ 6':
  l?(r.unit==='lunarMonth'?'Ngày '+l.day+' âm hằng tháng':'Ngày '+l.day+'/'+l.month+' âm hằng năm'):
  n===1?'Hằng '+repeatUnits[r.unit]:'Mỗi '+n+' '+repeatUnits[r.unit]
 if(r.unit==='week'&&days.length&&days.join()!=='0,1,2,3,4')text+=' · '+days.map(d=>shortDays[d]).join(', ')
 return text+(r.until?' · đến '+vnDate(r.until):'')
}

/* Reminders */
const remindChoices={'':'Theo mặc định',off:'Không nhắc',m0:'Đúng giờ',m5:'Trước 5 phút',m10:'Trước 10 phút',m15:'Trước 15 phút',m30:'Trước 30 phút',m60:'Trước 1 giờ',m120:'Trước 2 giờ',m1440:'Trước 1 ngày'}
const remindKey=n=>n==null?'':n<0?'off':'m'+n,remindValue=k=>k==='off'?-1:+k.slice(1)
const stampOf=(date,time)=>Date.parse(date+'T'+time+':00+07:00')
function leadsOf(e,prefs={}){
 if(e.remind!=null)return e.remind<0?[]:[e.remind]
 return e.type==='exam'?[1440,60]:[prefs.lead??10]
}
const leadText=n=>!n?'Đến giờ':n%1440===0?'Còn '+n/1440+' ngày':n%60===0?'Còn '+n/60+' giờ':'Còn '+n+' phút'
function reminders(d,from,hours=48){
 const prefs=d.prefs||{},to=from+hours*36e5,out=[]
 if(prefs.remind===false)return out
 const dayOf=ms=>ymd.format(new Date(ms)),t=dayOf(from),last=dayOf(to)
 const add=(id,at,title,body,open)=>{if(at>from&&at<=to)out.push({id,at,title,body,open})}
 const morning=prefs.morning||'08:00'
 for(const e of occurrencesIn(d.events,t,plus(last,1)))if(!e.done){
  const open='event:'+e.id+(e.origin?':'+e.date:'')
  for(const lead of leadsOf(e,prefs)){
   const at=stampOf(e.date,e.time||morning)-lead*6e4
   add(e.id+'/'+e.date+'/'+lead,at,e.name,(e.time?leadText(lead)+' · '+e.time:'Hôm nay')+(e.time?'':lead>=1440?' · '+vnDate(e.date):'')+' · '+kinds[e.type],open)
  }
 }
 if(prefs.classes!==false)for(const e of classEvents(d,t,plus(last,1))){const lead=prefs.lead??10;add('class/'+e.id+'/'+e.date+'/'+e.time,stampOf(e.date,e.time)-lead*6e4,e.name,leadText(lead)+' · '+e.time+' · '+e.label,e.go)}
 for(const h of d.habits||[])if(h.time&&!h.paused)for(let x=t;x<=last;x=plus(x,1))
  if(habitDue(h,x)&&(h.log[x]||0)<h.goal)add(h.id+'/'+x,stampOf(x,h.time),h.name,'Đến giờ thực hiện thói quen','nav:growth')
 if(prefs.dues!==false)for(const e of dueEvents(d,t,plus(last,1),t))if(!e.done)for(const [when,text] of [[plus(e.date,-1),'Ngày mai đến hạn'],[e.date,'Hôm nay đến hạn']])add(e.id+'/'+e.date+'/'+when,stampOf(when,'09:00'),e.name,text+e.label.slice(7),e.go)
 if(prefs.moments!==false)for(const e of momentEvents(d,t,plus(last,1)))for(const [when,text] of [[plus(e.date,-1),'Ngày mai'],[e.date,'Hôm nay']])add('moment/'+e.id+'/'+e.date+'/'+when,stampOf(when,morning),e.name,text+' · '+e.label,e.go)
 return out.sort((a,b)=>a.at-b.at).slice(0,200)
}

/* Habits */
const habitDue=(h,date)=>date>=h.date&&(!h.days?.length||h.days.includes(dow(date)))
function habitStats(h,t){
 const hit=d=>(h.log[d]||0)>=h.goal
 let streak=0,best=0,run=0,due=0,done=0
 for(let d=h.date;d<=t;d=plus(d,1)){
  if(!habitDue(h,d))continue
  due++
  if(hit(d)){done++;run++;best=Math.max(best,run)}else if(d!==t)run=0
 }
 streak=run
 let recent=0,recentDue=0
 for(let i=0;i<30;i++){const d=plus(t,-i);if(habitDue(h,d)){recentDue++;if(hit(d))recent++}}
 return {streak,best,total:done,rate:recentDue?Math.round(100*recent/recentDue):0,today:h.log[t]||0,due}
}

/* Spaced repetition, a compact SM-2 schedule. grade: 0 again, 1 hard, 2 good, 3 easy */
function gradeCard(c,grade,t){
 let {ease=2.5,gap=0,reps=0,lapses=0}=c
 if(grade===0){lapses++;reps=0;gap=0;ease=Math.max(1.3,ease-.2)}
 else{
  ease=Math.min(3,Math.max(1.3,ease+[0,-.15,0,.12][grade]))
  gap=reps===0?[0,1,1,3][grade]:reps===1?[0,2,4,6][grade]:Math.max(gap+1,Math.round(gap*[0,1.2,ease,ease*1.3][grade]))
  gap=Math.min(gap,730);reps++
 }
 return {...c,ease:Math.round(ease*100)/100,gap,reps,lapses,due:plus(t,gap),last:t}
}
const cardLines=text=>text.split(/\r?\n/).map(s=>s.split(/\s*(?:::|\t)\s*/)).filter(p=>p.length>=2&&p[0].trim()&&p.slice(1).join(' ').trim()).map(p=>({name:p[0].trim().slice(0,1000),back:p.slice(1).join(' :: ').trim().slice(0,3000)}))

/* Money categories and wallets. Built-in rows are stored only after the user changes them. */
const baseCats=[
 ['01','Ăn uống','Coffee','#e07a4b','an|uong|com|pho|bun|banh|cafe|ca phe|tra sua|nuoc|nhau|lau|bua|sang|trua|do an|foody|shopeefood|grabfood|befood|highlands|starbucks|quan'],
 ['02','Đi chợ','ShoppingBasket','#4d9d62','cho|sieu thi|rau|thit|ca|gao|sua|winmart|bach hoa xanh|coopmart|lotte|aeon|go!|tap hoa'],
 ['03','Đi lại','Bike','#3f83d0','di chuyen|xang|grab|be|xanh sm|taxi|xe|gui xe|bus|metro|ve xe|may bay|ve may bay|tau|rua xe|sua xe|cau duong|phi cau'],
 ['04','Nhà cửa','House','#8a6ccb','nha|tien nha|thue nha|dien|nuoc sinh hoat|internet|wifi|gas|rac|chung cu|noi that|do gia dung'],
 ['05','Mua sắm','ShoppingBag','#d2578c','mua|shopee|lazada|tiki|tiktok|quan ao|giay|dep|my pham|son|do dung|dien thoai|laptop'],
 ['06','Sức khỏe','HeartPulse','#cf4d4d','thuoc|kham|benh vien|nha thuoc|bac si|rang|gym|tap|yoga|bao hiem y te|spa'],
 ['07','Học tập','GraduationCap','#2f9aa0','hoc|hoc phi|sach|khoa hoc|tai lieu|in an|photo|but|vo|thi'],
 ['08','Giải trí','Gamepad2','#a5852b','phim|game|netflix|spotify|du lich|karaoke|ve xem|choi|nap|youtube|tro choi'],
 ['09','Gia đình','Users','#c06a35','me|bo|con|bieu|gia dinh|ong|ba|em|chi hai|bim|sua bot'],
 ['0a','Hiếu hỉ','Gift','#b94f8f','cuoi|dam|phung|vieng|qua|mung|li xi|sinh nhat|tang|cung|le|chua'],
 ['0b','Dịch vụ','Smartphone','#5d7fa3','dien thoai|4g|5g|the cao|cuoc|phi|dang ky|thue bao|icloud|google one|ngan hang'],
 ['0c','Khác','Shapes','#7c8a88','']
]
const baseId=n=>'0'.repeat(20)+'ca'+n,mainWallet='0'.repeat(20)+'aa01'
const catRules=baseCats.map(([n,,,,words])=>[baseId(n),words?new RegExp('(?:^|[^a-z0-9])('+words.split('|').sort((a,b)=>b.length-a.length).join('|')+')(?![a-z0-9])','g'):null])
const plainText=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replaceAll('đ','d')
function categories(d){
 const own=new Map((d.cats||[]).map(c=>[c.id,c]))
 const base=baseCats.map(([n,name,icon,color])=>({id:baseId(n),name,icon,color,limit:0,...own.get(baseId(n))}))
 return [...base,...(d.cats||[]).filter(c=>!base.some(b=>b.id===c.id))].filter(c=>!c.hidden)
}
function guessCat(text){
 const t=plainText(text)
 // "Đi siêu thị" should not match the exam or food rules before groceries.
 let best='',at=Infinity,size=0
 for(const [id,rule] of catRules)if(rule)for(const m of t.matchAll(rule)){
  const n=m[1].length
  if(n>size||n===size&&m.index<at){best=id;at=m.index;size=n}
 }
 return best||baseId('0c')
}
const catOf=x=>x.cat||(x.type==='bill'?baseId('04'):guessCat(x.name))
const isSpend=x=>['expense','bill'].includes(x.type)
function spendByCat(d,items){
 const list=categories(d),rows=new Map(list.map(c=>[c.id,{...c,spent:0,count:0}])),other=rows.get(baseId('0c'))||{...list.at(-1),spent:0,count:0}
 for(const x of items)if(isSpend(x)){const r=rows.get(catOf(x))||other;r.spent+=x.amount;r.count++}
 return [...rows.values()]
}
function wallets(d,t=today()){
 const own=d.wallets||[],rows=[own.find(w=>w.id===mainWallet)||{id:mainWallet,name:'Ví chính',kind:'cash',color:'#15916a'},...own.filter(w=>w.id!==mainWallet)].map(w=>({...w,balance:0}))
 const by=new Map(rows.map(w=>[w.id,w]))
 for(const x of d.transactions)if(x.date<=t){
  const w=by.get(x.wallet)||rows[0]
  if(x.type==='transfer'){w.balance-=x.amount;(by.get(x.to)||rows[0]).balance+=x.amount}
  else w.balance+=flow(x)
 }
 return rows
}
// Personal lending is grouped by a normalized name so "Nam" and "nam" stay together.
function people(d){
 const map=new Map()
 for(const x of [...d.transactions].sort((a,b)=>a.date.localeCompare(b.date)))if(loanKinds.includes(x.type)){
  const key=plainText(x.who||x.name).trim(),row=map.get(key)||{key,name:x.who||x.name,owed:0,owe:0,items:[],date:x.date}
  if(x.type==='lend')row.owed+=x.amount
  if(x.type==='collect')row.owed-=x.amount
  if(x.type==='borrow')row.owe+=x.amount
  if(x.type==='giveback')row.owe-=x.amount
  row.items.push(x);row.date=x.date;map.set(key,row)
 }
 return [...map.values()].sort((a,b)=>Math.abs(b.owed)+Math.abs(b.owe)-Math.abs(a.owed)-Math.abs(a.owe))
}
const goalSaved=(d,id)=>sum(d.transactions.filter(x=>x.type==='save'&&x.goal===id))
function goalPercent(d,g){
 if(g.target)return Math.min(100,Math.floor(100*goalSaved(d,g.id)/g.target))
 if(g.steps?.length)return Math.round(100*g.steps.filter(s=>s.done).length/g.steps.length)
 return g.percent
}

/* Bank statement rows. Column order differs between banks, so guess it from headings, then content. */
const statementHeads={date:/ngay|date|thoi gian|time/,name:/noi dung|dien giai|mo ta|chi tiet|description|remark|detail|ghi chu/,debit:/ghi no|\bno\b|debit|rut|chi|withdraw|tien ra|phat sinh no/,credit:/ghi co|\bco\b|credit|gui vao|thu|deposit|tien vao|phat sinh co/,amount:/so tien|amount|gia tri|phat sinh/,skip:/so du|balance|stt|\bma\b|so but toan|so tai khoan|account|^no\.$|(?:transaction|reference|ref|trace)\.? no\b/}
function readAmount(raw){
 let s=String(raw??'').replace(/[^\d.,()+-]/g,'')
 if(!/\d/.test(s))return null
 const negative=/^\(|-/.test(s)
 s=s.replace(/[()+-]/g,'')
 const tail=s.match(/[.,](\d{1,2})$/)
 if(tail)s=s.slice(0,-tail[0].length)
 const n=Number(s.replace(/\D/g,''))
 return Number.isSafeInteger(n)&&n?(negative?-n:n):null
}
function readDay(raw){
 const s=String(raw??'').trim()
 let m=s.match(/(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/),out
 if(m)out=[m[1],m[2],m[3]]
 else if((m=s.match(/(\d{1,2})[-/.](\d{1,2})[-/.](\d{4}|\d{2})/)))out=[m[3].length===2?'20'+m[3]:m[3],m[2],m[1]]
 else if(/^\d{5}(\.\d+)?$/.test(s))return plus('1899-12-30',Math.floor(+s))
 if(!out)return null
 const date=out.map((v,i)=>i?v.padStart(2,'0'):v).join('-')
 return isDay(date)?date:null
}
/* The shop or person behind a bank line, without codes, dates and transfer phrases. */
const bankNoise=new Set('chuyen tien thanh toan giao dich mua hang tai qua the cho den tu cua ngay luc so ma ref trace pos qr ibft napas mbvcb ck gd tt ct nap rut phi dich vu cong ty tnhh tmcp cp online payment transfer the visa vnd nhan'.split(' '))
function merchant(name){
 const words=plainText(name).split(/[^a-z0-9]+/).filter(w=>w.length>1&&!/\d/.test(w)),kept=words.filter(w=>!bankNoise.has(w))
 return (kept.length?kept:words).slice(0,4).join(' ')
}
// How the user filed the same shop before. The latest choice wins.
function learnedCats(d){
 const out=new Map(),known=new Set(categories(d).map(c=>c.id))
 for(const x of [...d.transactions].sort((a,b)=>a.date.localeCompare(b.date))){const k=merchant(x.name);if(x.cat&&k&&known.has(x.cat)&&x.type==='expense')out.set(k,x.cat)}
 return out
}
/* Expenses that came back three months in a row, about the same amount, and are not a bill yet. */
function monthlyHabits(d,t=today()){
 const skip=new Set([...(d.prefs.notBills||[]),...d.bills.map(b=>merchant(b.name))]),by=new Map()
 for(const x of d.transactions)if(x.type==='expense'&&x.date>=shift(first(t),-6)){const k=merchant(x.name);if(k&&!skip.has(k)){if(!by.has(k))by.set(k,[]);by.get(k).push(x)}}
 const out=[],mid=a=>[...a].sort((x,y)=>x-y)[Math.floor(a.length/2)]
 for(const [key,rows] of by){
  const months=[...new Set(rows.map(x=>month(x.date)))].sort().reverse()
  if(rows.length!==months.length||months.length<3||months[0]<month(shift(first(t),-1)))continue
  let run=1;while(run<months.length&&months[run]===month(shift(months[run-1]+'-01',-1)))run++
  const recent=rows.sort((a,b)=>b.date.localeCompare(a.date)).slice(0,run),amount=mid(recent.map(x=>x.amount))
  if(run<3||recent.some(x=>Math.abs(x.amount-amount)>amount*.2))continue
  out.push({key,name:recent[0].name,amount,due:mid(recent.map(x=>+x.date.slice(8))),count:run,last:recent[0]})
 }
 return out.sort((a,b)=>b.amount-a.amount).slice(0,5)
}
function statementColumns(rows){
 let best=-1,map={},score=0
 for(let i=0;i<Math.min(rows.length,40);i++){
  const found={}
  rows[i].forEach((cell,c)=>{
   const t=plainText(String(cell)).trim()
   if(!t||t.length>60||/\d{4,}/.test(t))return
   // Specific money columns win over the generic amount heading.
   for(const k of ['skip','date','name','debit','credit','amount'])if(statementHeads[k].test(t)){if(found[k]===undefined)found[k]=c;return}
  })
  const n=['date','name','debit','credit','amount'].filter(k=>found[k]!==undefined).length
  if(found.date!==undefined&&n>score){score=n;best=i;map=found}
 }
 return {header:best,date:map.date??-1,name:map.name??-1,debit:map.debit??-1,credit:map.credit??-1,amount:map.amount??-1}
}
function statementItems(rows,map){
 const out=[]
 for(const row of rows.slice(map.header+1)){
  const date=readDay(row[map.date])
  if(!date)continue
  const debit=map.debit<0?null:readAmount(row[map.debit]),credit=map.credit<0?null:readAmount(row[map.credit])
  const n=map.debit>=0||map.credit>=0?(credit?Math.abs(credit):debit?-Math.abs(debit):null):readAmount(row[map.amount])
  if(!n||Math.abs(n)>999999999999)continue
  const name=String(row[map.name]??'').replace(/\s+/g,' ').trim().slice(0,130)||(n>0?'Tiền vào':'Tiền ra')
  out.push({date,name,amount:Math.abs(n),type:n>0?'income':'expense'})
 }
 return out
}

/* iCalendar. Supports the recurrence rules used by common calendar apps and reports the rest. */
const icsDays=['MO','TU','WE','TH','FR','SA','SU']
const icsText=s=>String(s).replace(/\\/g,'\\\\').replace(/\n/g,'\\n').replace(/([,;])/g,'\\$1')
const icsPlain=s=>s.replace(/\\n/gi,'\n').replace(/\\([,;\\])/g,'$1')
function icsFold(line){
 const out=[];let part=''
 for(const ch of line){
  if(enc.encode(part+ch).length>(out.length?73:74)){out.push(part);part=''}
  part+=ch
 }
 out.push(part)
 return out.join('\r\n ')
}
function toICS(events,t=today()){
 const flat=d=>d.replaceAll('-',''),utc=(d,time)=>new Date(stampOf(d,time)).toISOString().replace(/[-:]|\.\d+/g,'')
 const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Planora//Desktop//VI','CALSCALE:GREGORIAN','X-WR-CALNAME:Planora','X-WR-TIMEZONE:'+tz,'BEGIN:VTIMEZONE','TZID:'+tz,'BEGIN:STANDARD','DTSTART:19750613T000000','TZOFFSETFROM:+0700','TZOFFSETTO:+0700','TZNAME:+07','END:STANDARD','END:VTIMEZONE']
 const put=(e,uid,r)=>{
  const at=(d,time)=>flat(d)+'T'+time.replace(':','')+'00'
  lines.push('BEGIN:VEVENT','UID:'+uid+'@planora','DTSTAMP:'+utc(t,'00:00'),'SUMMARY:'+icsText(e.name))
  if(e.time){
   lines.push('DTSTART;TZID='+tz+':'+at(e.date,e.time))
   const m=e.until?0:clockMinutes(e.time)+60
   lines.push('DTEND;TZID='+tz+':'+(e.until?at(e.date,e.until):m<1440?at(e.date,stampMinutes(m)):at(plus(e.date,1),stampMinutes(m-1440))))
  }else lines.push('DTSTART;VALUE=DATE:'+flat(e.date),'DTEND;VALUE=DATE:'+flat(plus(e.date,1)))
  if(r){
   const d=day(e.date),until=r.until?';UNTIL='+(e.time?utc(r.until,'23:59'):flat(r.until)):'',every=r.every>1?';INTERVAL='+r.every:''
   const tail=d>28?';BYMONTHDAY='+Array.from({length:d-27},(_,i)=>28+i).join()+';BYSETPOS=-1':''
   lines.push('RRULE:'+({day:'FREQ=DAILY',week:'FREQ=WEEKLY',month:'FREQ=MONTHLY',year:'FREQ=YEARLY'})[r.unit]+every+(r.unit==='week'?';BYDAY='+(r.days?.length?r.days:[dow(e.date)]).map(i=>icsDays[i]).join()+';WKST=MO':r.unit==='month'?tail:r.unit==='year'&&tail?';BYMONTH='+Number(e.date.slice(5,7))+tail:'')+until)
   for(const x of e.skip||[])lines.push(e.time?'EXDATE;TZID='+tz+':'+at(x,e.time):'EXDATE;VALUE=DATE:'+flat(x))
  }
  if(e.note)lines.push('DESCRIPTION:'+icsText(e.note))
  if(e.priority==='high')lines.push('PRIORITY:1')
  lines.push('CATEGORIES:'+kinds[e.type].toUpperCase())
  const lead=leadsOf(e)
  if(e.time&&lead.length)lines.push('BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+icsText(e.name),'TRIGGER:-PT'+lead.at(-1)+'M','END:VALARM')
  lines.push('END:VEVENT')
 }
 for(const e of events){
  // Other apps have no Vietnamese lunar rule, so export dated copies for two years.
  if(['lunarMonth','lunarYear'].includes(e.repeat?.unit)){for(const x of occurrencesIn([e],t<e.date?e.date:t,plus(t,760)))put(x,x.id+'-'+x.date.replaceAll('-',''))}
  else put(e,e.id,e.repeat)
 }
 lines.push('END:VCALENDAR','')
 return lines.map(icsFold).join('\r\n')
}
function zoneDate(y,mo,d,h,mi,zone){
 const wanted=Date.UTC(y,mo-1,d,h,mi)
 let guess=wanted
 try{
  const f=new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'})
  for(let i=0;i<2;i++){
   const p=Object.fromEntries(f.formatToParts(new Date(guess)).map(x=>[x.type,+x.value]))
   guess+=wanted-Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute)
  }
 }catch{return null}
 return guess
}
function icsMoment(value,params){
 const m=value.match(/^(\d{4})(\d\d)(\d\d)(?:T(\d\d)(\d\d)\d{0,2}(Z?))?$/)
 if(!m)return null
 const [,y,mo,d,h,mi,z]=m,date=[y,mo,d].join('-')
 if(!isDay(date))return null
 if(h===undefined)return {date,time:''}
 const zone=params.match(/TZID="?([^";:]+)/i)?.[1]
 const at=z?Date.UTC(+y,mo-1,+d,+h,+mi):zone&&zone!==tz?zoneDate(+y,+mo,+d,+h,+mi,zone):null
 if(at==null)return {date,time:h+':'+mi}
 const local=new Date(at+7*36e5).toISOString()
 return {date:local.slice(0,10),time:local.slice(11,16)}
}
function fromICS(text,limit=3000){
 const rows=text.replace(/\r\n?/g,'\n').replace(/\n[ \t]/g,'').split('\n'),raw=[]
 if(!rows.some(l=>l.trim()==='BEGIN:VCALENDAR'))throw Error('Tệp không phải lịch iCalendar (.ics).')
 let cur=null,depth=0,name=''
 for(const line of rows){
  if(line==='BEGIN:VEVENT'){cur={};continue}
  if(line==='END:VEVENT'){if(cur)raw.push(cur);cur=null;depth=0;continue}
  const m=line.match(/^([A-Za-z-]+)((?:;(?:[^":;]|"[^"]*")*)*):([\s\S]*)$/)
  if(!m)continue
  const key=m[1].toUpperCase()
  if(key==='X-WR-CALNAME')name=icsPlain(m[3])
  if(!cur)continue
  if(key==='BEGIN'){depth++;continue}
  if(key==='END'){depth--;continue}
  if(depth)continue
  if(key==='EXDATE')(cur.EXDATE??=[]).push(...m[3].split(',').map(v=>icsMoment(v,m[2])?.date).filter(Boolean))
  else cur[key]={value:m[3],params:m[2]}
 }
 const items=[],overrides=new Map()
 let skipped=0
 for(const r of raw){
  const start=r.DTSTART&&icsMoment(r.DTSTART.value,r.DTSTART.params)
  if(!start||items.length>=limit){skipped++;continue}
  if(r.STATUS?.value==='CANCELLED'&&!r['RECURRENCE-ID'])continue
  const stop=r.DTEND&&icsMoment(r.DTEND.value,r.DTEND.params)
  const uid=(r.UID?.value||r.DTSTART.value+(r.SUMMARY?.value||'')).slice(0,300),original=r['RECURRENCE-ID']&&icsMoment(r['RECURRENCE-ID'].value,r['RECURRENCE-ID'].params)?.date
  if(original){overrides.set(uid,[...(overrides.get(uid)||[]),original]);if(r.STATUS?.value==='CANCELLED')continue}
  const e={src:original?uid+'#'+original:uid,name:(icsPlain(r.SUMMARY?.value||'').replace(/\s+/g,' ').trim()||'Không có tiêu đề').slice(0,130),date:start.date,time:start.time,until:'',note:[icsPlain(r.LOCATION?.value||''),icsPlain(r.DESCRIPTION?.value||'').replace(/<[^>]*>/g,'')].filter(Boolean).join('\n').slice(0,2000)}
  if(start.time&&stop?.time)e.until=stop.date===start.date?(stop.time>start.time?stop.time:''):start.time<'23:59'?'23:59':''
  if(!start.time&&stop&&daysBetween(start.date,stop.date)>1)e.repeat={unit:'day',every:1,until:plus(stop.date,-1)}
  if(r.RRULE&&!original){
   const rule=Object.fromEntries(r.RRULE.value.split(';').map(p=>p.split('='))),unit={DAILY:'day',WEEKLY:'week',MONTHLY:'month',YEARLY:'year'}[rule.FREQ]
   const by=(rule.BYDAY||'').split(',').filter(Boolean),days=by.map(x=>icsDays.indexOf(x)),dayRule=unit==='week'||unit==='day'&&(+rule.INTERVAL||1)===1
   const own=day(start.date),monthDays=(rule.BYMONTHDAY||'').split(',').filter(Boolean).map(Number),clamp=rule.BYSETPOS==='-1'&&Math.max(...monthDays)===own
   const complex=!unit||e.repeat||by.length&&(!dayRule||days.includes(-1))||monthDays.length&&!clamp&&!(monthDays.length===1&&monthDays[0]===own)||rule.BYSETPOS&&!clamp||rule.BYWEEKNO||rule.BYYEARDAY||rule.BYMONTH&&!(unit==='year'&&+rule.BYMONTH===Number(start.date.slice(5,7)))
   if(complex)skipped++
   else{
    e.repeat={unit:by.length?'week':unit,every:Math.min(99,Math.max(1,+rule.INTERVAL||1)),...(by.length?{days}:{})}
    const until=rule.UNTIL&&icsMoment(rule.UNTIL,'')
    if(until)e.repeat.until=until.date<start.date?start.date:until.date
    else if(+rule.COUNT){
     let last=start.date,n=1
     for(let d=plus(start.date,1),i=0;n<+rule.COUNT&&i<8000;i++,d=plus(d,1))if(fallsOn(e,d)){last=d;n++}
     e.repeat.until=last
    }
    if(r.EXDATE)e.skip=[...new Set(r.EXDATE)].slice(0,1000)
   }
  }
  items.push(e)
 }
 for(const e of items)if(e.repeat&&overrides.has(e.src))e.skip=[...new Set([...(e.skip||[]),...overrides.get(e.src)])].slice(0,1000)
 return {name:name.slice(0,120),items,skipped}
}

/* Weekly review */
function weekReview(d,start,t){
 const last=plus(start,6),cut=last<t?last:t,ev=occurrencesIn(d.events,start,last),range=x=>x.date>=start&&x.date<=last,tx=d.transactions.filter(range),prior=d.transactions.filter(x=>x.date>=plus(start,-7)&&x.date<=plus(cut,-7))
 const spent=sum(tx.filter(isSpend)),habits=(d.habits||[]).filter(h=>!h.paused).map(h=>{
  let due=0,done=0
  for(let x=start;x<=cut;x=plus(x,1))if(habitDue(h,x)){due++;if((h.log[x]||0)>=h.goal)done++}
  return {name:h.name,color:h.color,due,done}
 }).filter(h=>h.due)
 const focus=(d.sessions||[]).filter(range),byDay=Array.from({length:7},(_,i)=>{const x=plus(start,i);return {date:x,done:ev.filter(e=>e.date===x&&e.done).length,total:ev.filter(e=>e.date===x).length,focus:sum(focus.filter(f=>f.date===x),f=>f.minutes),spent:sum(tx.filter(o=>o.date===x&&isSpend(o)))}})
 const moods=(d.moods||[]).filter(range)
 return {start,last,mood:moods.length?sum(moods,m=>m.score)/moods.length:null,done:ev.filter(e=>e.done).length,total:ev.length,open:ev.filter(e=>!e.done&&e.date<=cut),spent,before:sum(prior.filter(isSpend)),income:sum(tx.filter(x=>x.type==='income')),cats:spendByCat(d,tx).filter(c=>c.spent).sort((a,b)=>b.spent-a.spent).slice(0,4),habits,focus:sum(focus,f=>f.minutes),byDay,next:occurrencesIn(d.events,plus(last,1),plus(last,7)).filter(e=>!e.done).sort((a,b)=>(a.date+(a.time||'')).localeCompare(b.date+(b.time||''))),cards:(d.cards||[]).filter(c=>c.last>=start&&c.last<=last).length}
}

/* Courses. Marks use the Vietnamese 10 point scale and the common 4 point conversion. */
const gradeScale=[[8.5,'A',4],[8,'B+',3.5],[7,'B',3],[6.5,'C+',2.5],[5.5,'C',2],[5,'D+',1.5],[4,'D',1],[0,'F',0]]
const letterOf=mark=>gradeScale.find(([min])=>mark>=min)
const oneDecimal=n=>Math.round((n+1e-9)*10)/10
function courseMark(c){
 const parts=c.parts||[],known=parts.filter(p=>p.score!=null),all=sum(parts,p=>p.weight),weight=sum(known,p=>p.weight),points=sum(known,p=>p.weight*p.score)
 const done=all>0&&weight===all,average=weight?points/weight:null,final=done?oneDecimal(average):null
 return {all,weight,left:all-weight,done,average,final,letter:average==null?null:letterOf(done?final:oneDecimal(average))}
}
// Average still needed on the remaining parts. null when nothing is left, above 10 when out of reach.
function markNeeded(c,target){
 const parts=c.parts||[],left=sum(parts.filter(p=>p.score==null),p=>p.weight)
 if(!left)return null
 const need=(target*sum(parts,p=>p.weight)-sum(parts.filter(p=>p.score!=null),p=>p.weight*p.score))/left
 return Math.max(0,Math.ceil((need-1e-9)*10)/10)
}
function gradeSummary(courses){
 const rows=courses.map(c=>({c,m:courseMark(c)})).filter(x=>x.m.done&&x.c.credits),credits=sum(rows,x=>x.c.credits)
 return {count:rows.length,credits,passed:sum(rows.filter(x=>x.m.final>=4),x=>x.c.credits),ten:credits?sum(rows,x=>x.c.credits*x.m.final)/credits:null,four:credits?sum(rows,x=>x.c.credits*x.m.letter[2])/credits:null}
}
// Classes and payment dates are derived for the calendar and never stored as events.
function classEvents(d,from,to){
 const out=[]
 for(const c of d.courses||[]){
  const start=from>c.date?from:c.date,last=c.until&&c.until<to?c.until:to
  for(let x=start;x<=last;x=plus(x,1))for(const s of c.slots||[])if(s.day===dow(x))out.push({id:c.id,date:x,name:c.name,time:s.time,until:s.until,note:s.room?'Phòng '+s.room:'',type:'study',color:c.color,done:false,priority:'normal',label:s.room?'Lịch học · '+s.room:'Lịch học',go:'course:'+c.id})
 }
 return out
}
function dueEvents(d,from,to,t=today()){
 const out=[]
 for(let m=first(from);m<=to;m=shift(m,1)){
  const now=month(m)===month(t),future=month(m)>month(t),s=stats(d,now?t:future?t:end(m))
  for(const [kind,list] of [['bill',d.bills],['debt',d.debts]])for(const b of list){
   if(month(b.date)>month(m)||kind==='bill'&&!b.repeat&&month(b.date)!==month(m))continue
   const date=month(m)+'-'+String(Math.min(b.due,day(end(m)))).padStart(2,'0')
   if(date<from||date>to)continue
   const row=(kind==='bill'?s.bills:s.debts).find(r=>r.id===b.id)
   if(kind==='debt'&&!row?.balance&&!row?.paidNow)continue
   const left=future?(kind==='bill'?b.amount:Math.min(b.min,row.balance)):kind==='bill'?row?.left:row?.required
   if(future&&!left)continue
   out.push({id:b.id,date,name:b.name,time:'',until:'',note:'',type:'task',color:'#c9762f',done:!left,priority:'normal',label:left?'Đến hạn · '+money(left):'Đã trả',go:(kind==='bill'?'fintab:fixed':'fintab:debt'),due:kind})
  }
 }
 return out
}

/* Journal. One entry a day with a mood from 1 to 5. */
const moodNames=['','Rất tệ','Không vui','Bình thường','Vui','Tuyệt vời']
function moodLinks(d,t,span=90){
 const scores=new Map((d.moods||[]).filter(m=>m.date>plus(t,-span)&&m.date<=t).map(m=>[m.date,m.score])),out=[]
 const compare=(id,name,hit)=>{
  const yes=[],no=[]
  for(const [date,score] of scores){const v=hit(date);if(v!=null)(v?yes:no).push(score)}
  if(yes.length<4||no.length<4)return
  const a=sum(yes,x=>x)/yes.length,b=sum(no,x=>x)/no.length
  if(Math.abs(a-b)>=.3)out.push({id,name,yes:a,no:b,days:yes.length+no.length})
 }
 for(const h of d.habits||[])if(!h.paused)compare(h.id,'hoàn thành “'+h.name+'”',x=>habitDue(h,x)?(h.log[x]||0)>=h.goal:null)
 const goal=(d.prefs||{}).daily??120,focus=new Map()
 for(const s of d.sessions||[])focus.set(s.date,(focus.get(s.date)||0)+s.minutes)
 if(goal&&focus.size)compare('focus','đạt mục tiêu tập trung',x=>(focus.get(x)||0)>=goal)
 return out.sort((a,b)=>Math.abs(b.yes-b.no)-Math.abs(a.yes-a.no))
}
function moodStreak(d,t){
 const days=new Set((d.moods||[]).map(m=>m.date))
 let n=0
 for(let x=days.has(t)?t:plus(t,-1);days.has(x);x=plus(x,-1))n++
 return n
}

/* Yearly money report */
const isCost=x=>isSpend(x)||x.type==='dev'
function yearReport(d,year,t=today()){
 const y=String(year),tx=d.transactions.filter(x=>x.date.slice(0,4)===y),before=d.transactions.filter(x=>x.date.slice(0,4)===String(year-1))
 const months=Array.from({length:12},(_,i)=>{
  const m=y+'-'+String(i+1).padStart(2,'0'),list=tx.filter(x=>month(x.date)===m),income=sum(list.filter(x=>x.type==='income')),spend=sum(list.filter(isCost))
  return {month:m,income,spend,kept:income-spend,future:m>month(t)}
 })
 const income=sum(months,m=>m.income),spend=sum(months,m=>m.spend),lived=months.filter(m=>m.income||m.spend).length
 const cats=categories(d).map(c=>{const list=tx.filter(x=>isSpend(x)&&catOf(x)===c.id);return {...c,spent:sum(list),byMonth:months.map(m=>sum(list.filter(x=>month(x.date)===m.month)))}}).filter(c=>c.spent)
 const dev=tx.filter(x=>x.type==='dev')
 if(dev.length)cats.push({id:'dev',name:'Dự án',icon:'CodeXml',color:'#8a6ccb',spent:sum(dev),byMonth:months.map(m=>sum(dev.filter(x=>month(x.date)===m.month)))})
 cats.sort((a,b)=>b.spent-a.spent)
 return {year,months,income,spend,kept:income-spend,rate:income?Math.round(100*(income-spend)/income):null,average:lived?spend/lived:0,cats,top:tx.filter(isCost).sort((a,b)=>b.amount-a.amount).slice(0,5),previous:{income:sum(before.filter(x=>x.type==='income')),spend:sum(before.filter(isCost))},repaid:sum(tx.filter(x=>x.type==='repay')),saved:sum(tx.filter(x=>x.type==='save')),count:tx.length}
}

/* A shared bill becomes the user's own expense plus lending rows. */
function splitBill({name,amount,date,people,payer='',cat,wallet}){
 const list=[...new Set(people.map(p=>p.trim()).filter(Boolean))],share=Math.floor(amount/(list.length+1))
 if(!list.length)throw Error('Nhập ít nhất một người cùng chia.')
 if(!share)throw Error('Số tiền quá nhỏ để chia.')
 const base={date,...(wallet?{wallet}:{})},mine={...base,type:'expense',name,...(cat?{cat}:{})}
 if(!payer)return [{...mine,amount:amount-share*list.length},...list.map(who=>({...base,type:'lend',name:name+' · '+who,who,amount:share}))]
 if(!list.includes(payer))throw Error('Người trả phải có trong danh sách.')
 return [{...base,type:'borrow',name:name+' · '+payer,who:payer,amount:share},{...mine,amount:share}]
}

/* Checks for fields introduced after the first vault format */
/* Personal look, gift packs and special days. Shared with the server and the desktop process. */
const sectionIds=['cal','list','goals','growth','finance','notes','docs'],homeCards={assistant:'Trợ lý AI',day:'Lịch trình',money:'Tài chính',goals:'Mục tiêu',notes:'Ghi chú gần đây',moments:'Ngày đặc biệt',growth:'Rèn luyện hôm nay',next:'Sắp tới'}
const appStyles={classic:'Planora',desk:'Bàn làm việc',paper:'Sổ tay',bento:'Ô màu',calm:'Tĩnh lặng',board:'Bảng số liệu'}
const homeLayouts={album:'Album ảnh',count:'Đếm ngày',study:'Góc học tập',calm:'Tối giản',letter:'Ảnh và thư tay',magazine:'Tạp chí'}
const motions={petals:'Cánh hoa',hearts:'Trái tim',stars:'Sao đêm',snow:'Tuyết rơi',leaves:'Lá thu',bubbles:'Bong bóng'}
const isPlain=x=>!!x&&typeof x==='object'&&!Array.isArray(x)
const shortText=(v,n)=>typeof v==='string'&&v.length<=n
const isPicture=(v,max)=>typeof v==='string'&&v.length<=max&&/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(v)
/* The page before sign-in is separate from the signed-in look. Gifts only change this page. */
const homeKeys=['accent','scene','cover','name','hello','line','corner','layout','font','motion','photos','greets','lines','wishes']
const homePart=l=>Object.fromEntries(homeKeys.filter(k=>l[k]!=null).map(k=>[k,l[k]]))
const homeOf=p=>({layout:'album',...homePart(p.look),name:p.look.name||p.to,...(p.moments.length?{days:p.moments}:{}),...(p.letter?{letter:p.letter,from:p.from}:{})})
function homeOk(h){
 if(!isPlain(h))return false
 const {days=[],...l}=h
 return Object.keys(l).every(k=>homeKeys.includes(k)||k==='letter'||k==='from')&&lookOk(l)&&daysOk(days)
}
const daysOk=v=>Array.isArray(v)&&v.length<=20&&new Set(v.map(m=>m?.id)).size===v.length&&v.every(m=>momentOk(m)&&isDay(m.date)&&/^[a-f0-9]{24}$/.test(m.id)&&shortText(m.name,130)&&!!m.name.trim()&&Object.keys(m).every(k=>['id','name','date','kind','lunar','color','icon','note'].includes(k)))
function lookOk(l){
 if(!isPlain(l))return false
 const rules={
  accent:v=>/^#[a-f0-9]{6}$/i.test(v),scene:v=>['island','cover','plain'].includes(v),corner:v=>['sharp','round'].includes(v),text:v=>['small','large'].includes(v),
  cover:v=>isPicture(v,640000),avatar:v=>isPicture(v,90000),
  name:v=>shortText(v,48),hello:v=>shortText(v,24),line:v=>shortText(v,160),from:v=>shortText(v,48),letter:v=>shortText(v,3000),
  nav:v=>Array.isArray(v)&&v.length>0&&new Set(v).size===v.length&&v.every(k=>sectionIds.includes(k)),
  cards:v=>Array.isArray(v)&&new Set(v).size===v.length&&v.every(k=>Object.hasOwn(homeCards,k)),
  style:v=>v!=='classic'&&Object.hasOwn(appStyles,v),home:homeOk,
  layout:v=>Object.hasOwn(homeLayouts,v),font:v=>['serif','hand','round'].includes(v),motion:v=>Object.hasOwn(motions,v),
  photos:v=>Array.isArray(v)&&v.length>0&&v.length<=6&&v.every(p=>isPicture(p,260000)),
  greets:v=>isPlain(v)&&Object.keys(v).length>0&&Object.entries(v).every(([k,t])=>['am','pm','eve'].includes(k)&&shortText(t,24)&&t.trim()),
  lines:v=>Array.isArray(v)&&v.length>0&&v.length<=31&&v.every(t=>shortText(t,160)&&t.trim()),
  wishes:v=>Array.isArray(v)&&v.length>0&&v.length<=12&&v.every(w=>isPlain(w)&&Object.keys(w).length===2&&typeof w.day==='string'&&/^\d\d-\d\d$/.test(w.day)&&isDay('2024-'+w.day)&&shortText(w.text,200)&&w.text.trim())
 }
 return Object.keys(l).every(k=>Object.hasOwn(rules,k)&&rules[k](l[k]))&&(l.scene!=='cover'||!!l.cover)
}
// White text sits on this colour, so darken any pick until it reads clearly (4.5:1).
function safeTone(hex){
 const lum=c=>c.map(v=>v/255).map(v=>v<=.03928?v/12.92:((v+.055)/1.055)**2.4).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0)
 let c=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16))
 while(1.05/(lum(c)+.05)<4.5)c=c.map(v=>Math.floor(v*.96))
 return '#'+c.map(v=>v.toString(16).padStart(2,'0')).join('')
}
const momentKinds={yearly:'Lặp lại hằng năm',since:'Đếm số ngày đã qua',once:'Đếm ngược một lần'}
const momentOk=m=>isPlain(m)&&Object.hasOwn(momentKinds,m.kind)&&typeof m.lunar==='boolean'&&(!m.lunar||m.kind==='yearly')&&/^#[a-f0-9]{6}$/i.test(m.color)&&shortText(m.icon,24)&&shortText(m.note,500)
const lunarSeen=new Map()
function lunarAfter(date,from){
 const key=date+from
 if(!lunarSeen.has(key)){if(lunarSeen.size>500)lunarSeen.clear();const l=lunarOf(date);lunarSeen.set(key,nextLunar(l.day,l.month,from))}
 return lunarSeen.get(key)
}
function momentDates(m,from,to){
 const out=[],add=(date,text)=>{if(date>=from&&date<=to&&!out.some(x=>x.date===date))out.push({date,text})}
 if(m.kind==='once'){add(m.date,'');return out}
 if(m.lunar){
  const born=lunarOf(m.date).year
  for(let d=lunarAfter(m.date,from>m.date?from:m.date);d<=to;d=lunarAfter(m.date,plus(d,1))){const n=lunarOf(d).year-born;add(d,n>0?n+' năm':'')}
  return out
 }
 for(let y=+from.slice(0,4);y<=+to.slice(0,4);y++){
  const leap=y%4===0&&y%100!==0||y%400===0,date=y+(m.date.slice(5)==='02-29'&&!leap?'-02-28':m.date.slice(4)),n=y-m.date.slice(0,4)
  if(date>=m.date)add(date,n?n+' năm':'')
 }
 if(m.kind==='since')for(let k=Math.max(100,Math.ceil(daysBetween(m.date,from)/100)*100);plus(m.date,k)<=to;k+=100)if(k<=1000||k%1000===0)add(plus(m.date,k),k.toLocaleString('vi-VN')+' ngày')
 return out.sort((a,b)=>a.date<b.date?-1:1)
}
function momentFacts(m,t){
 const next=momentDates(m,t,plus(t,400))[0]||(m.date>=t?{date:m.date,text:''}:null)
 return {next,left:next?daysBetween(t,next.date):null,passed:Math.max(0,daysBetween(m.date,t))}
}
const momentEvents=(d,from,to)=>(d.moments||[]).flatMap(m=>momentDates(m,from,to).map(({date,text})=>({id:m.id,date,name:m.name,time:'',until:'',note:'',type:'task',color:m.color,done:false,priority:'normal',label:text||'Ngày đặc biệt',go:'moment:'+m.id,special:true})))
// A pack is data only: colours, words, small pictures and dates. Nothing in it can run.
function readPack(p){
 const bad=()=>{throw Error('Gói giao diện không đúng định dạng hoặc đã bị sửa.')}
 if(!isPlain(p)||p.planora!=='look'||p.v!==1||!Object.keys(p).every(k=>['planora','v','to','from','letter','look','moments'].includes(k)))bad()
 if(!shortText(p.to,48)||!shortText(p.from,48)||!shortText(p.letter,3000)||!lookOk(p.look)||p.look.style!=null||p.look.home!=null||!daysOk(p.moments))bad()
 return p
}
/* Only the Planora administrator can make a gift. The private key stays with them; this public half checks the signature. */
const adminKey='FVI65k1EK_h1fBR_9w978PA8Cx9dT_RVtqmhJASYpRs.Ll7XoUjHLm7RL_OcQH4yvn4nSha-b_QitFE-wCggLHU'
const signRule={name:'ECDSA',hash:'SHA-256'},signCurve={name:'ECDSA',namedCurve:'P-256'}
const ecKey=(text,use)=>{const [d,x,y]=use==='sign'?text.split('.'):['',...text.split('.')];return crypto.subtle.importKey('jwk',{kty:'EC',crv:'P-256',x,y,...(d?{d}:{}),ext:true},signCurve,false,[use])}
const hex=b=>Array.from(new Uint8Array(b),n=>n.toString(16).padStart(2,'0')).join('')
const adminOk=v=>typeof v==='string'&&/^[\w-]{43}\.[\w-]{43}\.[\w-]{43}$/.test(v)
const signPack=async(pack,key)=>{const text=JSON.stringify(pack);return {planora:'look',v:2,pack:text,sign:hex(await crypto.subtle.sign(signRule,await ecKey(key,'sign'),enc.encode(text)))}}
async function openSigned(box,pub=adminKey){
 if(!isPlain(box)||box.planora!=='look')throw Error('Tệp này không phải giao diện Planora.')
 if(box.v===1)throw Error('Tệp này được tạo bằng bản Planora cũ. Hãy nhờ người gửi tạo lại.')
 const good=box.v===2&&typeof box.pack==='string'&&typeof box.sign==='string'&&/^[a-f0-9]{128}$/.test(box.sign)&&await crypto.subtle.verify(signRule,await ecKey(pub,'verify'),Uint8Array.from(box.sign.match(/../g),h=>parseInt(h,16)),enc.encode(box.pack))
 if(!good)throw Error('Tệp này không do quản trị Planora tạo hoặc đã bị sửa.')
 return readPack(JSON.parse(box.pack))
}
// The administrator's key file must match the public key built into the app.
async function openAdmin(box,pub=adminKey){
 const key=box?.key
 if(!adminOk(key)||key.split('.').slice(1).join('.')!==pub)throw Error('Tệp khóa quản trị không đúng.')
 try{await openSigned(await signPack({planora:'look',v:1,to:'',from:'',letter:'',look:{},moments:[]},key),pub)}catch{throw Error('Tệp khóa quản trị không đúng.')}
 return key
}
// Nothing inside the signed-in app changes: only the page before sign-in.
function mergePack(d,p){d.look={...d.look,home:homeOf(p)};return d}
const extraGroups=['habits','sessions','cards','feeds','wallets','cats','courses','moods','moments','gifts']
function upgradeWorkspace(d){
 for(const k of extraGroups)d[k]??=[]
 d.prefs??={}
 d.look??={}
 return d
}
function checkRepeat(r){
 return r==null||typeof r==='object'&&!Array.isArray(r)&&Object.hasOwn(repeatUnits,r.unit)&&Number.isInteger(r.every)&&r.every>=1&&r.every<=99&&(r.until==null||r.until===''||isDay(r.until))&&(r.days==null||Array.isArray(r.days)&&r.days.length<=7&&r.days.every(x=>Number.isInteger(x)&&x>=0&&x<=6))
}
function checkExtras(field,x,ok){
 const days=(a,max=5000)=>a==null||Array.isArray(a)&&a.length<=max&&a.every(isDay),str=(v,n)=>typeof v==='string'&&v.length<=n,int=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b
 const steps=a=>a==null||Array.isArray(a)&&a.length<=100&&a.every(s=>s&&str(s.text,300)&&s.text.trim()&&typeof s.done==='boolean')
 const hue=v=>v==null||/^#[a-f0-9]{6}$/i.test(v),ref=v=>v==null||/^[a-f0-9]{24}$/.test(v)
 const rules={
  events:()=>checkRepeat(x.repeat)&&days(x.skip)&&days(x.doneOn,20000)&&steps(x.steps)&&(x.remind==null||int(x.remind,-1,20160))&&(x.src==null||str(x.src,400)),
  goals:()=>steps(x.steps)&&(x.target==null||int(x.target,0,999999999999)),
  transactions:()=>ref(x.cat)&&ref(x.wallet)&&ref(x.to)&&ref(x.goal)&&(x.who==null||str(x.who,130))&&(x.type!=='transfer'||x.to&&x.to!==(x.wallet||mainWallet)),
  habits:()=>int(x.goal,1,999)&&str(x.unit,24)&&hue(x.color)&&Array.isArray(x.days)&&x.days.every(d=>int(d,0,6))&&(!x.time||isClock(x.time))&&x.log&&typeof x.log==='object'&&!Array.isArray(x.log)&&Object.entries(x.log).every(([d,n])=>isDay(d)&&int(n,0,9999)),
  sessions:()=>int(x.minutes,1,1440)&&(!x.time||isClock(x.time))&&ref(x.ref),
  cards:()=>str(x.back,3000)&&x.back.trim()&&str(x.deck,80)&&x.deck.trim()&&isDay(x.due)&&(x.last==null||x.last===''||isDay(x.last))&&(x.gap==null||int(x.gap,0,3650))&&(x.ease==null||x.ease>=1&&x.ease<=5),
  feeds:()=>str(x.url,2000)&&hue(x.color)&&Array.isArray(x.items)&&x.items.length<=3000&&x.items.every(e=>e&&str(e.name,130)&&isDay(e.date)&&(e.time===''||isClock(e.time))&&(!e.until||isClock(e.until)&&e.until>e.time)&&str(e.note||'',2000)&&checkRepeat(e.repeat)&&days(e.skip)),
  wallets:()=>str(x.kind,20)&&hue(x.color),
  cats:()=>hue(x.color)&&str(x.icon,40)&&int(x.limit??0,0,999999999999),
  courses:()=>hue(x.color)&&str(x.term,60)&&str(x.teacher,130)&&int(x.credits,0,60)&&(x.until===''||isDay(x.until)&&x.until>=x.date)&&(x.target==null||x.target>=0&&x.target<=10)&&
   Array.isArray(x.slots)&&x.slots.length<=30&&x.slots.every(s=>s&&int(s.day,0,6)&&isClock(s.time)&&isClock(s.until)&&s.until>s.time&&str(s.room,80))&&
   Array.isArray(x.parts)&&x.parts.length<=30&&x.parts.every(p=>p&&str(p.name,80)&&p.name.trim()&&typeof p.weight==='number'&&p.weight>0&&p.weight<=1000&&(p.score===null||typeof p.score==='number'&&p.score>=0&&p.score<=10)),
  moods:()=>int(x.score,1,5),
  moments:()=>momentOk(x),
  gifts:()=>lookOk(x.look)&&str(x.from,48)&&str(x.letter,3000)&&x.name.length<=48&&Array.isArray(x.moments)&&x.moments.length<=20&&x.moments.every(v=>ref(v)&&v)
 }
 ok(rules[field]?!!rules[field]():true)
}
const bankOk=b=>isPlain(b)&&shortText(b.head,600)&&/^(main|[a-f0-9]{24})$/.test(b.wallet)&&Array.isArray(b.cols)&&b.cols.length===5&&b.cols.every(n=>Number.isInteger(n)&&n>=-1&&n<200)
function checkPrefs(p,ok){
 ok(p&&typeof p==='object'&&!Array.isArray(p)&&Object.keys(p).every(k=>['remind','lead','morning','lunar','holidays','focus','rest','daily','routine','dues','classes','moments','started','admin','notBills','banks'].includes(k))&&(p.notBills==null||Array.isArray(p.notBills)&&p.notBills.length<=300&&p.notBills.every(v=>typeof v==='string'&&v.length<=130))&&(p.banks==null||Array.isArray(p.banks)&&p.banks.length<=20&&p.banks.every(bankOk))&&(p.admin==null||adminOk(p.admin)))
 for(const k of ['remind','lunar','holidays','dues','classes','moments','started'])ok(p[k]==null||typeof p[k]==='boolean')
 for(const [k,max] of [['lead',1440],['focus',240],['rest',120],['daily',1440]])ok(p[k]==null||Number.isInteger(p[k])&&p[k]>=0&&p[k]<=max)
 ok(p.morning==null||isClock(p.morning))
}
