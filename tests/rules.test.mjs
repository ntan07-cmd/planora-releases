import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,mkdtempSync,rmSync,mkdirSync,writeFileSync,readdirSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {emptyData,sample,lunarOf,nextLunar,holidayOf,occurrencesIn,workItems,reminders,habitStats,gradeCard,cardLines,guessCat,categories,catOf,spendByCat,wallets,people,goalPercent,statementColumns,statementItems,toICS,fromICS,weekReview,stats,today} from '../server/shared.mjs'
import {validate} from '../server/validation.mjs'
import {calendarURL,fetchCalendar} from '../server/calendar.mjs'
import {createAlerts} from '../desktop/alerts.mjs'
import {storage} from '../desktop/data.mjs'
let n=0
const id=()=>(++n).toString(16).padStart(24,'0')
const event=(date,extra={})=>({id:id(),name:'Việc',date,time:'09:00',until:'',type:'task',priority:'normal',done:false,note:'',...extra})
const lunar=d=>{const x=lunarOf(d);return [x.day,x.month,x.leap].join()}
const txn=(type,amount,extra={})=>({id:id(),name:'Khoản',type,amount,date:today(),...extra})

test('Lunar calendar matches known new years, leap months and holidays',()=>{
 for(const [d,want] of [['1985-01-21','1,1,false'],['2007-02-17','1,1,false'],['2024-02-10','1,1,false'],['2025-01-29','1,1,false'],['2026-02-17','1,1,false'],['2027-02-06','1,1,false'],['2030-02-02','1,1,false'],['2023-03-22','1,2,true'],['2025-07-25','1,6,true']])assert.equal(lunar(d),want,d)
 assert.equal(nextLunar(1,1,'2026-02-18'),'2027-02-06')
 assert.equal(lunar(nextLunar(15,0,'2026-06-01')).split(',')[0],'15')
 assert.match(holidayOf('2026-02-17'),/Tết|Mùng/)
 assert.match(holidayOf('2026-09-02'),/Quốc khánh/)
})
test('Repeat rules cover weekdays, month ends, leap days, lunar months, skips and end dates',()=>{
 const dates=(e,a,b)=>occurrencesIn([e],a,b).map(x=>x.date)
 assert.deepEqual(dates(event('2026-06-01',{repeat:{unit:'week',every:1,days:[0,2,4]},skip:['2026-06-03']}),'2026-06-01','2026-06-09'),['2026-06-01','2026-06-05','2026-06-08'])
 assert.deepEqual(dates(event('2026-06-01',{repeat:{unit:'week',every:2}}),'2026-06-01','2026-06-30'),['2026-06-01','2026-06-15','2026-06-29'])
 const monthly=dates(event('2026-01-31',{repeat:{unit:'month',every:1}}),'2026-01-01','2026-04-30')
 assert.equal(new Set(monthly.map(d=>d.slice(0,7))).size,monthly.length)
 assert(monthly.includes('2026-03-31'))
 assert.deepEqual(dates(event('2026-06-01',{repeat:{unit:'day',every:3,until:'2026-06-08'}}),'2026-05-01','2026-07-01'),['2026-06-01','2026-06-04','2026-06-07'])
 const moon=dates(event(nextLunar(15,0,'2026-01-01'),{repeat:{unit:'lunarMonth',every:1}}),'2026-01-01','2026-12-31')
 assert(moon.length>=12&&moon.every(d=>lunarOf(d).day===15))
 assert.deepEqual(dates(event('2026-06-01'),'2026-06-01','2026-06-02'),['2026-06-01'])
 const e=event('2026-06-01',{repeat:{unit:'day',every:1},doneOn:['2026-06-02']})
 assert.deepEqual(occurrencesIn([e],'2026-06-01','2026-06-03').map(x=>x.done),[false,true,false])
 // A long unticked series must not flood the task list.
 assert(workItems([e],'2026-12-31').length<10)
})
test('Reminders use the chosen lead, exam defaults, habits and Vietnam time',()=>{
 const d=emptyData(),from=Date.parse('2026-06-01T00:00:00+07:00')
 d.events=[event('2026-06-01',{name:'Họp'}),event('2026-06-02',{name:'Thi',type:'exam'}),event('2026-06-01',{name:'Tắt',remind:-1}),event('2026-06-01',{name:'Xong',done:true}),event('2026-06-01',{name:'Đúng giờ',time:'10:00',remind:0})]
 const list=reminders(d,from).map(a=>[a.title,new Date(a.at+7*36e5).toISOString().slice(5,16)])
 assert.deepEqual(list,[['Họp','06-01T08:50'],['Thi','06-01T09:00'],['Đúng giờ','06-01T10:00'],['Thi','06-02T08:00']])
 d.habits=[{id:id(),name:'Đọc',date:'2026-05-01',goal:1,unit:'',days:[],time:'21:00',log:{'2026-06-01':1}}]
 assert.equal(reminders(d,from).filter(a=>a.title==='Đọc').length,1)
 d.prefs.remind=false
 assert.deepEqual(reminders(d,from),[])
})
test('Desktop reminder queue fires once, hides text when locked and drops stale items',()=>{
 let now=0,timer,wait,out=[]
 const q=createAlerts({now:()=>now,notify:a=>out.push(a.title),setTimer:(fn,ms)=>{timer=fn;wait=ms;return 1},clearTimer:()=>{timer=null}})
 const at=(id,at)=>({id,at,title:'T'+id,body:'',open:'event:x'})
 q.set([at('b',7200000),at('a',1000)])
 assert.equal(wait,1000)
 now=1000;timer()
 assert.deepEqual(out,['Ta'])
 q.set([at('a',1000),at('b',7200000)])
 assert.deepEqual(out,['Ta'])
 q.lock();now=7200000;q.wake()
 assert.deepEqual(out,['Ta','Planora'])
 q.set([at('c',7300000)]);now+=9*3600000;q.wake()
 assert.equal(out.length,2)
 assert.throws(()=>q.set('x'))
})
test('Habit streaks skip rest days and flashcards space out by grade',()=>{
 const h={date:'2026-06-01',goal:1,days:[0,1,2,3,4],log:{'2026-06-04':1,'2026-06-05':1,'2026-06-08':1}}
 assert.equal(habitStats(h,'2026-06-09').streak,3)
 assert.equal(habitStats(h,'2026-06-10').streak,0)
 let c={id:id(),name:'Q',back:'A',deck:'D',date:'2026-06-01',due:'2026-06-01'},t='2026-06-01',gaps=[]
 for(let i=0;i<4;i++){c=gradeCard(c,2,t);gaps.push(c.gap);t=c.due}
 assert(gaps.every((g,i)=>!i||g>gaps[i-1]),gaps.join())
 const again=gradeCard(c,0,t)
 assert(again.gap<=1&&again.due<=t.slice(0,8)+'31')
 assert.deepEqual(cardLines('apple :: quả táo\nkhông có gì\nA\tB\n :: x').map(c=>[c.name,c.back]),[['apple','quả táo'],['A','B']])
})
test('Categories, wallets, lending and saving goals never change the cash total twice',()=>{
 const d=emptyData(),bank=id(),goal=id(),name=x=>categories(d).find(c=>c.id===x).name
 assert.equal(name(guessCat('Đổ xăng xe')),'Đi lại')
 assert.equal(name(guessCat('Đóng học phí')),'Học tập')
 assert.equal(name(guessCat('Siêu thị cuối tuần')),'Đi chợ')
 d.wallets=[{id:bank,name:'NH',kind:'bank',date:today()}]
 d.goals=[{id:goal,name:'Mua máy',group:'Cá nhân',date:today(),percent:0,note:'',target:1000}]
 d.transactions=[txn('income',10000),txn('transfer',4000,{to:bank}),txn('expense',500,{wallet:bank,name:'Ăn trưa'}),txn('lend',2000,{who:'Hùng'}),txn('collect',500,{who:'hùng'}),txn('borrow',300,{who:'Nam'}),txn('save',250,{goal})]
 validate(d)
 const s=stats(d,today()),w=wallets(d)
 assert.equal(s.cash,8050)
 assert.equal(w.reduce((a,x)=>a+x.balance,0),s.cash)
 assert.equal(w.find(x=>x.id===bank).balance,3500)
 assert.equal(s.spent,500);assert.equal(s.income,10000)
 const who=people(d)
 assert.equal(who.length,2)
 assert.equal(who.find(p=>/hùng/i.test(p.name)).owed,1500)
 assert.equal(who.find(p=>p.name==='Nam').owe,300)
 assert.equal(goalPercent(d,d.goals[0]),25)
 assert.equal(spendByCat(d,d.transactions).reduce((a,c)=>a+c.spent,0),500)
 assert.equal(name(catOf(d.transactions[2])),'Ăn uống')
 assert.throws(()=>validate({...d,transactions:[txn('transfer',1)]}))
})
test('Bank statements in Vietnamese and English formats become transactions',()=>{
 const a=[['SAO KÊ TÀI KHOẢN','','',''],['Ngày giao dịch','Diễn giải','Ghi nợ','Ghi có','Số dư'],['05/06/2026','GRAB *TRIP','45.000','','955.000'],['06/06/2026','Luong thang 6','','12.500.000','13.455.000'],['Tổng','','45.000','12.500.000','']]
 let rows=statementItems(a,statementColumns(a))
 assert.deepEqual(rows.map(r=>[r.date,r.type,r.amount]),[['2026-06-05','expense',45000],['2026-06-06','income',12500000]])
 const b=[['Transaction Date','Description','Amount'],['2026-06-05 10:22:01','SHOPEE','-120,000.00'],['2026-06-07','Refund','20,000']]
 rows=statementItems(b,statementColumns(b))
 assert.deepEqual(rows.map(r=>[r.date,r.type,r.amount]),[['2026-06-05','expense',120000],['2026-06-07','income',20000]])
})
test('iCalendar round trip keeps repeats, exceptions and special characters',()=>{
 const list=[event('2026-06-01',{name:'Họp; nhóm, A',until:'10:30',note:'Dòng 1\nDòng 2',repeat:{unit:'week',every:2,days:[0,2],until:'2026-08-31'},skip:['2026-06-03']}),event('2026-07-01',{name:'Cả ngày '+'dài '.repeat(25),time:'',until:''})]
 const text=toICS(list)
 assert(text.split('\r\n').every(l=>Buffer.byteLength(l)<=75))
 const back=fromICS(text)
 assert.equal(back.items.length,2)
 const e=back.items.find(x=>x.name==='Họp; nhóm, A')
 assert.deepEqual([e.date,e.time,e.until,e.note],['2026-06-01','09:00','10:30','Dòng 1\nDòng 2'])
 const span=x=>occurrencesIn([x],'2026-06-01','2026-09-30').map(o=>o.date)
 assert.deepEqual(span(e),span(list[0]))
 const utc=fromICS('BEGIN:VCALENDAR\r\nX-WR-CALNAME:Trường\r\nBEGIN:VEVENT\r\nUID:1\r\nSUMMARY:Lớp\r\nDTSTART:20260601T020000Z\r\nDTEND:20260601T040000Z\r\nEND:VEVENT\r\nEND:VCALENDAR')
 assert.equal(utc.name,'Trường')
 assert.deepEqual([utc.items[0].date,utc.items[0].time,utc.items[0].until],['2026-06-01','09:00','11:00'])
})
test('Linked calendars accept only public HTTPS addresses, also after a redirect',async()=>{
 for(const bad of ['http://a.com/x.ics','https://localhost/x','https://127.0.0.1/x','https://[::1]/x','https://u:p@a.com/x','https://a.com:8443/x','https://nas.local/x','https://router/x','file:///etc/passwd','abc'])assert.throws(()=>calendarURL(bad),undefined,bad)
 const seen=[],body='BEGIN:VCALENDAR\r\nEND:VCALENDAR'
 const web=async url=>{seen.push(url);return url.endsWith('/a')?new Response(null,{status:302,headers:{location:'/b'}}):url.endsWith('/evil')?new Response(null,{status:302,headers:{location:'https://192.168.1.1/'}}):new Response(url.endsWith('/html')?'<html>':body)}
 assert.equal(await fetchCalendar('https://x.example.com/a',web),body)
 await assert.rejects(fetchCalendar('https://x.example.com/evil',web))
 await assert.rejects(fetchCalendar('https://x.example.com/html',web),/iCal/)
 assert(!seen.some(u=>u.includes('192.168')))
 await assert.rejects(fetchCalendar('https://x.example.com/big',async()=>new Response('BEGIN:VCALENDAR'+'x'.repeat(6*1024*1024))),/5 MiB/)
})
test('Weekly review, sample data and old workspaces stay valid',()=>{
 const d=sample()
 validate(d)
 const r=weekReview(d,'2026-06-01','2026-06-07')
 assert.equal(r.byDay.length,7)
 const old=emptyData()
 for(const k of ['habits','sessions','cards','feeds','wallets','cats','prefs'])delete old[k]
 assert.doesNotThrow(()=>reminders({...old,events:[event(today())]},Date.now()))
 for(const [k,bad] of [['habits',{goal:0}],['cards',{back:''}],['sessions',{minutes:5000}],['events',{repeat:{unit:'x',every:1}}],['events',{steps:[{text:'a'}]}]]){
  const x=sample();Object.assign(x[k][0],bad)
  assert.throws(()=>validate(x),undefined,k)
 }
})
test('Automatic backup runs once a day and keeps seven copies',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'planora-auto-'));t.after(()=>rmSync(dir,{recursive:true,force:true}))
 const store=storage(dir)
 assert.equal(await store.daily(),undefined)
 const {DatabaseSync}=await import('node:sqlite')
 const db=new DatabaseSync(store.file);db.exec('CREATE TABLE workspace(rev INTEGER);INSERT INTO workspace VALUES(1)');db.close()
 mkdirSync(join(dir,'snapshots','auto','ghi-chu-rieng'),{recursive:true})
 for(let i=1;i<=9;i++){await store.daily(new Date(2026,5,i,12));await store.daily(new Date(2026,5,i,18))}
 const names=readdirSync(join(dir,'snapshots','auto')).sort()
 assert.deepEqual(names,['2026-06-03','2026-06-04','2026-06-05','2026-06-06','2026-06-07','2026-06-08','2026-06-09','ghi-chu-rieng'])
})
