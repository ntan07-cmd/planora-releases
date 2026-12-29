const tz='Asia/Ho_Chi_Minh',ymd=new Intl.DateTimeFormat('sv-SE',{timeZone:tz,year:'numeric',month:'2-digit',day:'2-digit'})
const today=()=>ymd.format(new Date()), dateObj=d=>new Date(d+'T12:00:00Z'), iso=d=>d.toISOString().slice(0,10)
const plus=(d,n)=>{let x=dateObj(d);x.setUTCDate(x.getUTCDate()+n);return iso(x)}
const month=d=>d.slice(0,7), day=d=>+d.slice(-2), first=d=>month(d)+'-01'
const shift=(d,n)=>{let x=dateObj(first(d));x.setUTCMonth(x.getUTCMonth()+n);return iso(x)}
const end=d=>plus(shift(d,1),-1), dow=d=>(dateObj(d).getUTCDay()+6)%7
const vnDate=d=>d.split('-').reverse().join('/'),compactDate=d=>vnDate(d).slice(0,5),monthTitle=d=>'Tháng '+Number(d.slice(5,7))+' / '+d.slice(0,4)
const uid=()=>Array.from(crypto.getRandomValues(new Uint8Array(12)),v=>v.toString(16).padStart(2,'0')).join('')
const sum=(a,f=o=>o.amount)=>a.reduce((n,x)=>n+f(x),0)
const money=v=>Math.round(v).toLocaleString('vi-VN')+' ₫'
const roots=[['company','Công ty','Building2'],['personal','Cá nhân','UserRound'],['code','Code','FileCode'],['study','Học tập','GraduationCap']]
function emptyData(){return {habits:[],sessions:[],cards:[],feeds:[],wallets:[],cats:[],courses:[],moods:[],moments:[],gifts:[],look:{},prefs:{},notes:[],events:[],goals:[],transactions:[],bills:[],debts:[],docs:[],budget:{day:0,ratio:50},start:today(),folders:roots.map(([id,name])=>({id,name,parent:''}))}}
function sample(){
 const t=today(),data=emptyData()
 data.events=[[-8,'Nộp bài thực hành','study','09:00'],[-6,'Lên ý tưởng portfolio','work','14:00'],[-2,'Đọc tài liệu React','task','10:00'],[-1,'Hoàn thiện bản thiết kế','work','15:00'],[0,'Họp nhóm dự án','work','08:30'],[0,'Ôn tập Cơ sở dữ liệu','study','14:00'],[0,'Cập nhật portfolio','task','19:30'],[1,'Thi Mạng máy tính','exam','07:30'],[2,'Kiểm thử giao diện','work','15:00'],[4,'Tổng kết tuần','task','17:00'],[6,'Thi Lập trình web','exam','09:00'],[9,'Gửi báo cáo dự án','work','10:30']].map(([offset,name,type,time],i)=>({id:uid(),date:plus(t,offset),name,type,time,done:i<5,priority:type==='exam'?'high':'normal',note:type==='exam'?'Mang thẻ sinh viên và bút.':''}))
 data.goals=[['Hoàn thiện portfolio','Công việc',72],['Đạt chứng chỉ tiếng Anh','Học tập',45],['Đọc 12 cuốn sách','Cá nhân',75],['Học CSS Grid','Học tập',100]].map(([name,group,percent])=>({name,group,percent,date:t.slice(0,4)+'-12-31',id:uid(),note:''}))
 data.budget={day:150000,ratio:50}
 data.debts=[['Thẻ tín dụng',8300000,1100000,26,26],['Vay học phí',14500000,1400000,28,8],['Mua máy tính',5800000,900000,23,0]].map(([name,amount,min,due,rate])=>({name,amount,min,due,rate,id:uid(),date:first(t)}))
 data.bills=[['Tiền nhà',3500000,5],['Internet',210000,25],['Điện nước',650000,27]].map(([name,amount,due])=>({name,amount,due,id:uid(),date:first(t),repeat:true}))
 data.transactions=[['Thiết kế website','income',12400000,first(t)],['Phát triển giao diện','income',3200000,t],['Máy chủ dự án','dev',1200000,first(t)],['Ăn trưa','expense',65000,t],['Di chuyển','expense',35000,t],['Tiền nhà','bill',3500000,first(t),data.bills[0].id]].map(([name,type,amount,date,ref])=>({name,type,amount,date,ref,id:uid()}))
 const bank=uid()
 data.wallets=[{id:bank,name:'Tài khoản ngân hàng',kind:'bank',color:'#3f83d0',date:first(t)}]
 data.transactions.push({name:'Gửi vào tài khoản',type:'transfer',amount:5000000,date:first(t),to:bank,id:uid()})
 data.cats=categories(data).filter(c=>['Ăn uống','Đi lại','Mua sắm'].includes(c.name)).map(({id,name,icon,color},i)=>({id,name,icon,color,limit:[2500000,600000,1500000][i],date:first(t)}))
 data.events.push({id:uid(),name:'Tập thể dục',type:'task',date:plus(t,-dow(t)-14),time:'06:00',until:'06:45',priority:'normal',done:false,note:'',repeat:{unit:'week',every:1,days:[0,2,4]},doneOn:Array.from({length:14},(_,i)=>plus(t,-i-1)).filter(d=>[0,2,4].includes(dow(d))).slice(0,-1)},
  {id:uid(),name:'Đi lễ rằm',type:'task',date:nextLunar(15,0,plus(t,-20)),time:'',until:'',priority:'normal',done:false,note:'',repeat:{unit:'lunarMonth',every:1},doneOn:[nextLunar(15,0,plus(t,-20))].filter(d=>d<t)},
  {id:uid(),name:'Chuẩn bị buổi thuyết trình',type:'work',date:plus(t,1),time:'14:00',until:'15:30',priority:'high',done:false,note:'',steps:[{text:'Chốt dàn ý',done:true},{text:'Làm slide',done:false},{text:'Tập nói một lần',done:false}]})
 data.moments=[['Sinh nhật mẹ',plus(t,12-365*52),'yearly',true,'#cf4d7c','Cake'],['Ngày bắt đầu làm nghề',plus(t,-988),'since',false,'#3f83d0','Star'],['Thi chứng chỉ tiếng Anh',plus(t,46),'once',false,'#c9902d','GraduationCap']].map(([name,date,kind,lunar,color,icon])=>({id:uid(),name,date,kind,lunar,color,icon,note:''}))
 data.goals[0].steps=[['Chọn ba dự án',true],['Viết mô tả',true],['Thiết kế giao diện',true],['Đưa lên mạng',false]].map(([text,done])=>({text,done}))
 const logs=(goal,miss,days)=>Object.fromEntries(Array.from({length:120},(_,i)=>[plus(t,-i-1),(i*7+miss)%miss===3?0:goal]).filter(([d,n])=>n&&(!days.length||days.includes(dow(d)))))
 data.habits=[['Uống nước',8,'ly','#2f9aa0',[],17,5],['Đọc sách',20,'trang','#8a6ccb',[],9,0],['Học từ vựng',10,'từ','#d9603b',[0,1,2,3,4],19,10]].map(([name,goal,unit,color,days,miss,now])=>({id:uid(),name,goal,unit,color,days,time:'',date:plus(t,-120),log:{...logs(goal,miss,days),...(now?{[t]:now}:{})}}))
 data.sessions=[[-3,50,'Lên ý tưởng portfolio','09:00'],[-2,75,'Đọc tài liệu React','10:00'],[-1,100,'Hoàn thiện bản thiết kế','15:00'],[0,25,'Ôn tập Cơ sở dữ liệu','08:00'],[0,45,'Cập nhật portfolio','09:30']].map(([n,minutes,name,time])=>({id:uid(),name,minutes,time,date:plus(t,n)}))
 data.cards=[['Khóa chính là gì?','Cột (hoặc nhóm cột) định danh duy nhất mỗi hàng trong bảng.','Cơ sở dữ liệu',0,0],['LEFT JOIN khác INNER JOIN thế nào?','LEFT JOIN giữ mọi hàng của bảng bên trái, kể cả khi không có hàng khớp.','Cơ sở dữ liệu',0,3],['Chuẩn 3NF yêu cầu gì?','Đạt 2NF và không có phụ thuộc bắc cầu vào khóa chính.','Cơ sở dữ liệu',5,8],['resilient','kiên cường, mau phục hồi','Từ vựng',0,0],['to figure out','tìm ra, hiểu ra','Từ vựng',-1,6],['thorough','kỹ lưỡng, triệt để','Từ vựng',12,30]].map(([name,back,deck,due,gap])=>({id:uid(),name,back,deck,date:plus(t,-20),due:plus(t,due),...(gap?{gap,ease:2.5,reps:3,lapses:0,last:plus(t,due-gap)}:{})}))
 const term=(n,name,credits,color,teacher,slots,parts,target,from=-70,to=45)=>({id:uid(),name,credits,color,teacher,term:'Học kỳ '+n,date:plus(t,from),until:plus(t,to),target,slots:slots.map(([day,time,until,room])=>({day,time,until,room})),parts:parts.map(([name,weight,score])=>({name,weight,score}))})
 data.courses=[term(2,'Cơ sở dữ liệu',3,'#8a6ccb','ThS. Lê Minh',[[1,'13:00','15:00','B204']],[['Chuyên cần',10,9],['Giữa kỳ',30,8],['Cuối kỳ',60,null]],8.5),term(2,'Mạng máy tính',3,'#3f83d0','TS. Trần Hà',[[3,'08:00','10:00','A105']],[['Bài tập',20,8.5],['Giữa kỳ',30,7],['Cuối kỳ',50,null]],8),term(2,'Lập trình web',4,'#1b9a79','ThS. Phạm Quân',[[4,'13:30','16:30','Lab 2']],[['Đồ án',50,null],['Thực hành',50,9]],8.5),
  term(1,'Cấu trúc dữ liệu',4,'#c9902d','TS. Vũ Lan',[],[['Giữa kỳ',40,8],['Cuối kỳ',60,8.8]],8.5,-250,-120),term(1,'Xác suất thống kê',3,'#cf4d7c','TS. Đỗ Nam',[],[['Giữa kỳ',30,6.5],['Cuối kỳ',70,7.2]],7,-250,-120)]
 data.moods=Array.from({length:75},(_,i)=>i).filter(i=>i&&i%11!==6).map(i=>{const date=plus(t,-i),read=(data.habits[1].log[date]||0)>0,score=Math.max(1,Math.min(5,(read?4:2)+[0,1,0,-1,0,1,0][i%7]));return {id:uid(),date,name:moodNames[score],score,note:i===1?'Hoàn thiện xong bản thiết kế, tối đi bộ một vòng quanh hồ.':i===4?'Học nhóm vui, còn phần chuẩn hóa chưa chắc.':''}})
 data.folders.push({name:'Cơ sở dữ liệu',id:uid(),parent:'study'},{name:'Lập trình web',id:uid(),parent:'study'},{name:'dự án',id:uid(),parent:'company'})
 return data
}
const enc=new TextEncoder(),dec=new TextDecoder(),random=n=>crypto.getRandomValues(new Uint8Array(n))
let dbPromise
function connect(){
 return dbPromise??=new Promise((ok,fail)=>{
   let req=indexedDB.open('Planora-local-v1',1)
   req.onupgradeneeded=()=>req.result.createObjectStore('data')
   req.onsuccess=()=>ok(req.result);req.onerror=()=>fail(req.error)
 })
}
async function read(key){
 const db=await connect()
 return new Promise((ok,fail)=>{let req=db.transaction('data').objectStore('data').get(key);req.onsuccess=()=>ok(req.result);req.onerror=()=>fail(req.error)})
}
async function putAll(expected,head,items={}){
 const db=await connect()
 return new Promise((ok,fail)=>{
   const tx=db.transaction('data','readwrite'),store=tx.objectStore('data'),check=store.get('head')
   let conflict=false
   check.onsuccess=()=>{
    if((check.result?.rev||0)!==expected){conflict=true;tx.abort();return}
    store.put(head,'head')
    for(const [k,v] of Object.entries(items))v===null?store.delete(k):store.put(v,k)
   }
   tx.oncomplete=ok;tx.onabort=()=>fail(Error(conflict?'Dữ liệu đã thay đổi ở cửa sổ khác. Hãy tải lại trang.':'Không lưu được. Hãy kiểm tra dung lượng còn trống.'))
 })
}
async function derive(pwd,salt){
 let secret=await crypto.subtle.importKey('raw',enc.encode(pwd),'PBKDF2',false,['deriveKey'])
 return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',iterations:600000,salt},secret,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])
}
async function seal(key,bytes,label){
 let iv=random(12),data=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc.encode(label)},key,bytes)
 return new Blob([iv,data])
}
async function unseal(key,blob,label){
 let iv=await blob.slice(0,12).arrayBuffer()
 return crypto.subtle.decrypt({name:'AES-GCM',iv,additionalData:enc.encode(label)},key,await blob.slice(12).arrayBuffer())
}
let data=null,lastChange=null,session=null,busy=false,view='',selected,mode,filter,status,year,folder,query,finDate,finTab
async function update(change,message='Đã lưu',items={},silentNote=false){
 if(busy)throw Error('Đang lưu, vui lòng thử lại sau.')
 busy=true
 try{
  const next=structuredClone(data),s=session
  change(next)
  if(!s.demo){
   const payload=await seal(s.key,enc.encode(JSON.stringify(next)),'workspace')
   await putAll(s.rev,{rev:s.rev+1,salt:s.salt,payload},items)
   s.rev++
  }else for(const [id,b] of Object.entries(items))b?s.files.set(id,b):s.files.delete(id)
  if(session!==s)return
  // Only the latest change can be undone. File contents are not kept in memory for this.
  const undoable=!silentNote&&!Object.keys(items).length
  lastChange=undoable?{before:data,after:next}:null
  data=next
  if(silentNote)return
  if(JSON.stringify(financialInput(data))!==lastInput)invalidateAI()
  closeModal();render();toast(message,undoable)
  if(ai?.auto&&!aiResult&&!aiBusy&&lastInput!==JSON.stringify(financialInput(data)))queueAI()
 }finally{busy=false}
}
async function undoLast(){
 const c=lastChange
 if(!c||c.after!==data)throw Error('Không còn thay đổi nào có thể hoàn tác.')
 await flushNote()
 if(c.after!==data)throw Error('Ghi chú vừa được lưu thêm. Hãy sửa trực tiếp.')
 await update(d=>Object.assign(d,structuredClone(c.before)),'Đã hoàn tác')
 lastChange=null;$('#toast .toastUndo')?.remove();matchHome().catch(()=>{})
}
async function updateOne(key,item,msg){
 await update(d=>{let i=d[key].findIndex(x=>x.id===item.id);if(i<0)d[key].push(item);else d[key][i]=item},msg)
}
function download(b,name){
 const url=URL.createObjectURL(b),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),60000)
}
async function exportData(){
 const s=session,head=await read('head')
 if(head.rev!==s.rev)throw Error('Tải lại trang trước khi sao lưu.')
 const parts=[head.payload]
 for(const doc of data.docs){const part=await read(doc.id);if(!part)throw Error('Không tìm thấy tệp đã lưu.');parts.push(part)}
 const meta=enc.encode(JSON.stringify({format:1,salt:[...head.salt],sizes:parts.map(p=>p.size)}))
 const len=new DataView(new ArrayBuffer(4));len.setUint32(0,meta.length)
 download(new Blob([len,meta,...parts]),'Planora-'+today()+'.ntvault')
}
async function importData(file,pwd){
 const len=new DataView(await file.slice(0,4).arrayBuffer()).getUint32(0)
 if(len>10000000)throw Error('Tệp sao lưu không đúng định dạng.')
 const meta=JSON.parse(await file.slice(4,len+4).text()),salt=new Uint8Array(meta.salt)
 let start=len+4
 if(meta.format!==1||salt.length!==16||meta.sizes.some(x=>!Number.isSafeInteger(x)||x<28)||sum(meta.sizes,x=>x)+start!==file.size)throw Error('Tệp sao lưu không hợp lệ.')
 const chunks=meta.sizes.map(len=>{let b=file.slice(start,start+len);start+=len;return b})
 const key=await derive(pwd,salt),payload=chunks.shift(),d=JSON.parse(dec.decode(await unseal(key,payload,'workspace')))
 checkedWorkspace(d)
 if(d.docs.length!==chunks.length)throw Error('Bản sao thiếu tệp.')
 const files=Object.fromEntries((data?.docs||[]).map(x=>[x.id,null]))
 for(let doc of d.docs){
  if(!/^[a-f0-9]{24}$/.test(doc.id))throw Error('Mã tệp không hợp lệ.')
  const b=chunks.shift();await unseal(key,b,doc.id);files[doc.id]=b
 }
 let rev=(session?.rev||0)+1
 await putAll(rev-1,{rev,salt,payload},files)
 enter(d,{key,salt,rev})
}
function checkedWorkspace(d){
 const invalid=()=>{throw Error('Cấu trúc bản sao lưu không hợp lệ.')}
 const isDate=v=>typeof v==='string'&&/^\d{4}-\d\d-\d\d$/.test(v)&&Number.isFinite(dateObj(v).valueOf())&&iso(dateObj(v))===v
 const num=v=>Number.isSafeInteger(v)&&v>=0&&v<=999999999999
 if(!d||!num(d.budget?.ratio)||d.budget.ratio>100||!num(d.budget.day))invalid()
 const ids=new Set()
 if(d.notes===undefined)d.notes=[]
 upgradeWorkspace(d)
 checkPrefs(d.prefs,v=>v||invalid())
 if(!lookOk(d.look)||d.gifts.length>60)invalid()
 for(const field of ['notes','folders','docs','transactions','debts','bills','goals','events',...extraGroups]){
  if(!Array.isArray(d[field]))invalid()
  for(const x of d[field]){
   if(!x||typeof x.name!=='string'||typeof x.id!=='string'||ids.has(x.id)||!(/^[a-f0-9]{24}$/.test(x.id)||field==='folders'&&roots.some(r=>r[0]===x.id)))invalid()
   ids.add(x.id)
   if(field!=='folders'&&!isDate(x.date))invalid()
   if(['transactions','bills','debts'].includes(field)&&!num(x.amount))invalid()
   if(['bills','debts'].includes(field)&&(!num(x.due)||x.due<1||x.due>31||!x.amount))invalid()
   if(field==='transactions'&&!Object.hasOwn(txnKinds,x.type))invalid()
   if(field==='debts'&&(!num(x.min)||!Number.isFinite(x.rate)))invalid()
   if(field==='goals'&&(!num(x.percent)||x.percent>100))invalid()
   if(field==='events'&&((x.until!=null&&x.until!==''&&!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(x.until))||!Object.hasOwn(kinds,x.type)||!/^(?:(?:[01]\d|2[0-3]):[0-5]\d)?$/.test(x.time)||(x.until&&(!x.time||x.until<=x.time))))invalid()
   if(field==='notes'){
    const id=v=>typeof v==='string'&&/^[a-f0-9]{24}$/.test(v), files=a=>Array.isArray(a)&&a.every(id)
    if((x.tag!=null&&typeof x.tag!=='string')||(x.summary!=null&&typeof x.summary!=='string')||typeof x.html!=='string'||!Array.isArray(x.graphs))invalid()
    for(const g of x.graphs){
     if(!g||!id(g.id)||!Array.isArray(g.nodes)||!Array.isArray(g.edges)||!files(g.files))invalid()
     for(const n of g.nodes)if(!n||!id(n.id)||!['box','decision','circle','store','label'].includes(n.type)||typeof n.text!=='string'||![n.x,n.y,n.w,n.h].every(Number.isFinite)||n.w<=0||n.h<=0||typeof n.color!=='string'||!/^#[a-f0-9]{6}$/i.test(n.color)||!files(n.files))invalid()
     for(const e of g.edges)if(!e||!id(e.id)||!id(e.from)||!id(e.to)||typeof e.text!=='string')invalid()
    }
   }
   checkExtras(field,x,v=>v||invalid())
   if(field==='docs'&&(!num(x.size)||typeof x.type!=='string'))invalid()
  }
 }
 return d
}
