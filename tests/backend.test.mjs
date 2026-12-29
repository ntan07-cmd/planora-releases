import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,mkdtempSync,rmSync,readdirSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {once} from 'node:events'
import {randomBytes,createHash} from 'node:crypto'
import {createApp} from '../server/index.mjs'
import {today,first} from '../server/shared.mjs'
const id=()=>randomBytes(12).toString('hex')
const read=p=>readFileSync(p,'utf8')
const frame=(o,...blobs)=>{
 const meta=Buffer.from(JSON.stringify(o)),len=Buffer.alloc(4)
 len.writeUInt32BE(meta.length)
 return Buffer.concat([len,meta,...blobs])
}
const add=(...rows)=>({put:rows,order:rows.map(x=>x.id),remove:[]})
const record=(name,extra={})=>({id:id(),date:today(),name,...extra})
async function fixture(t,options={}){
 const dir=mkdtempSync(join(tmpdir(),'nt-test-'))
 let server,url,token
 async function start(){
  server=createApp({dir,...options});server.listen(0,'127.0.0.1')
  await once(server,'listening')
  url='http://127.0.0.1:'+server.address().port
 }
 async function stop(){
  if(server.listening){const done=once(server,'close');server.close();await done}
 }
 async function call(path,b,code=200,key=token,custom={}){
  const headers={'x-nt-client':'5',origin:url,...custom}
  if(key)headers.authorization='Bearer '+key
  if(b!==undefined)headers['content-type']=Buffer.isBuffer(b)?'application/octet-stream':'application/json'
  const r=await fetch(url+'/api/'+path,{method:b===undefined?'GET':'POST',headers,body:Buffer.isBuffer(b)?b:JSON.stringify(b)})
  const result=r.headers.get('content-type')?.includes('json')?await r.json():Buffer.from(await r.arrayBuffer())
  assert([].concat(code).includes(r.status),path+' • '+r.status+' • '+(result.error||'cần '+code))
  if(Array.isArray(code))return r.status
  return result
 }
 const password=id()
 await start()
 t.after(async()=>{await stop();rmSync(dir,{recursive:true,force:true})})
 return {dir,get url(){return url},call,password,get token(){return token},restart:async()=>{await stop();await start()},stop,
  setup:async()=>{let a=await call('setup',{password});token=a.token;return a}}
}
test('HTML, CSP, protected API and isolated demo',async t=>{
 const f=await fixture(t),{call}=f
 const r=await fetch(f.url),source=await r.text()
 const hash=createHash('sha256').update(source.split('<script>')[1].split('</script>')[0].replace(/\r\n?/g,'\n')).digest('base64')
 assert(r.headers.get('content-security-policy').includes(hash))
 assert.equal(source,read('public/index.html'))
 assert(!source.includes('indexedDB.open('))
 assert.equal((await call('status')).exists,false)
 await call('workspace',undefined,401)
 await call('setup',{password:id()},403,'',{origin:'https://other.invalid'})
 const dem=await call('demo',{})
 await call('workspace',undefined,403,dem.token)
 await call('changes',{},403,dem.token)
 await call('backup',{},403,dem.token)
 assert.equal((await call('status')).exists,false)
 await call('setup',{password:'short'},422)
 await f.setup()
 await call('setup',{password:id()},409)
 await call('login',{password:id()},401)
 await call('logout',{})
 await call('workspace',undefined,401)
})
test('Calendar, goals, loans, bills, transactions, notes, diagram and raw attachments survive restart',async t=>{
 const f=await fixture(t),{call}=f
 const {data}=await f.setup()
 const event=record('Kỳ thi riêng '+id(),{time:'09:00',until:'10:30',done:false,type:'exam',priority:'high',note:'P12'})
 const goal=record('Kỹ năng',{group:'Học',percent:60})
 const loan=record('Nguồn A',{date:first(today()),amount:7500000,min:500000,rate:18,due:17})
 const bill=record('Internet',{date:first(today()),amount:180000,repeat:true,due:10})
 const income=record('Doanh thu',{type:'income',amount:5000000})
 const dev=record('dự án',{type:'dev',amount:700000})
 const pay=record('Trả',{type:'repay',amount:250000,ref:loan.id})
 const fixed=record('Mạng',{type:'bill',amount:80000,ref:bill.id})
 const folder={id:id(),name:'Tin học',parent:'study'}
 const bytes=randomBytes(8193)
 const file=record('Hồ sơ 01.dat',{parent:folder.id,type:'application/octet-stream',size:bytes.length})
 const node=()=>({id:id(),type:'box',x:0,y:50,w:80,h:60,color:'#112233',text:'Mô tả',files:[file.id]})
 const nodes=[node(),node()],edges=[{id:id(),from:nodes[0].id,to:nodes[1].id,text:'Duyệt'}]
 const note=record('Quy trình',{html:'<p>Kiểm tra</p>',graphs:[{id:id(),nodes,edges,files:[file.id]}]})
 const changes={events:add(event),goals:add(goal),budget:{day:100000,ratio:60},bills:add(bill),debts:add(loan),transactions:add(income,dev,pay,fixed),notes:add(note),folders:add(...data.folders,folder),docs:add(file)}
 const b={rev:1,files:[{id:file.id,size:bytes.length}],changes}
 await call('changes',frame(b,bytes.subarray(1)),422)
 assert.equal((await call('workspace')).rev,1)
 const requests=await Promise.all([1,2].map(()=>call('changes',frame(b,bytes),[200,409])))
 assert.deepEqual(requests.sort(),[200,409])
 assert.equal((await call('workspace')).rev,2)
 const x=await call('summary',{})
 assert.equal(x.stats.cash,3970000);assert.equal(x.stats.fixed,100000);assert.equal(x.stats.minimum,250000)
 assert.equal(x.stats.spent,780000)
 assert.equal(x.plan.save+x.plan.extra,x.stats.pool)
 assert.deepEqual(await call('files/'+file.id),bytes)
 const bad=changes=>call('changes',{changes,files:[],rev:2},422)
 await bad({events:add({...event,until:'05:00'})})
 await bad({goals:add({...goal,percent:108})})
 await bad({debts:{put:[],remove:[loan.id],order:[]}})
 await bad({transactions:add(income,dev,{...pay,amount:7800000},fixed)})
 await bad({folders:add(...data.folders,{...folder,parent:folder.id})})
 const wrong=structuredClone(note);wrong.graphs[0].edges[0].from=id()
 await bad({events:add({...event,done:true}),notes:add(wrong)})
 assert.equal((await call('workspace')).data.events[0].done,false)
 const edited=Buffer.from('bản sửa mới'),old={...file,id:id()},version={...file,name:'Sửa.dat',size:edited.length}
 const edit={rev:2,changes:{docs:add(old,version)},files:[{id:version.id,size:edited.length},{id:old.id,size:bytes.length}]}
 await call('changes',frame(edit,edited,bytes))
 await f.restart()
 await call('workspace',undefined,401)
 const a=await call('login',{password:f.password})
 assert.equal(a.rev,3);assert.deepEqual(a.data.notes,[note])
 assert.deepEqual(await call('files/'+file.id,undefined,200,a.token),edited)
 assert.deepEqual(await call('files/'+old.id,undefined,200,a.token),bytes)
 const readEvent=await call('records/events/'+event.id,undefined,200,a.token)
 assert.deepEqual(readEvent.data,event)
 await call('changes',{rev:3,files:[],changes:{events:add({...event,done:true}),docs:{remove:[old.id],put:[],order:[file.id]}}},200,a.token)
 await call('files/'+old.id,undefined,404,a.token)
 assert.equal((await call('workspace',undefined,200,a.token)).data.events[0].done,true)
 for(const name of readdirSync(f.dir)){
  const b=readFileSync(join(f.dir,name))
  assert(!b.includes(f.password)&&!b.includes(event.name)&&!b.includes(bytes)&&!b.includes(edited))
 }
})
test('Session expiry and failed login throttling',async t=>{
 let now=Date.now()
 const f=await fixture(t,{clock:()=>now})
 await f.setup()
 now+=31*60000
 await f.call('workspace',undefined,401)
 for(let i=0;i<10;i++)await f.call('login',{password:''},422)
 await f.call('login',{password:f.password},429)
 now+=61000;await f.call('login',{password:f.password})
})
test('V4 WebCrypto to server and back, restore rollback, stale sessions',async t=>{
 const f=await fixture(t),{call}=f
 const lib=['model','rules','schedule','finance'].map(k=>read('frontend/'+k+'.js')).join('\n')
 const old=new Function('const document={addEventListener(){}};'+lib+`
 let down
 const parts={}
 read=async name=>parts[name]
 putAll=async (rev,head,files)=>Object.assign(parts,{head},files)
 download=b=>{down=b}
 const enter=(d,s)=>{data=d;session=s}
 return {
  async make(password){
   data=emptyData()
   const salt=random(16),key=await derive(password,salt),id=uid(),raw=random(255)
   data.docs.push({id,name:'Tệp thử.bin',size:raw.length,type:'',parent:'personal',date:today()})
   parts[id]=await seal(key,raw,id)
   parts.head={rev:1,salt,payload:await seal(key,enc.encode(JSON.stringify(data)),'workspace')}
   session={key,rev:1};await exportData()
   return {raw,down,id}
  },
  async open(file,password,id){await importData(file,password);return new Uint8Array(await unseal(session.key,parts[id],id))}
 }`)()
 const {raw,down,id:doc}=await old.make(f.password),bytes=Buffer.from(await down.arrayBuffer())
 const restore=(rev,p,b)=>frame({password:p,rev},b)
 await call('restore',restore(0,id(),bytes),422)
 const a=await call('restore',restore(0,f.password,bytes))
 assert.deepEqual(await call('files/'+doc,undefined,200,a.token),Buffer.from(raw))
 const b=await call('backup',{rev:1},200,a.token)
 const decoded=await old.open(new Blob([b]),f.password,doc)
 assert.deepEqual(decoded,raw)
 const broken=Buffer.from(b);broken[broken.length-1]^=1
 await call('restore',restore(1,f.password,broken),422,a.token)
 assert.equal((await call('workspace',undefined,200,a.token)).rev,1)
 await call('restore',restore(1,f.password,b),401)
 const next=await call('restore',restore(1,f.password,b),200,a.token)
 await call('workspace',undefined,401,a.token)
 assert.equal((await call('workspace',undefined,200,next.token)).rev,2)
})
test('AI providers, redacted allocation, opt-in quick parse, invalid JSON and fallback',async t=>{
 let calls=[],reply,mode='ok'
 const f=await fixture(t,{fetcher:async(url,o)=>{
  calls.push({url,o})
  if(mode==='fail')return new Response('error',{status:429})
  const text=mode==='invalid'?'???':JSON.stringify(reply)
  return Response.json(url.endsWith('responses')?{output:[{content:[{type:'output_text',text}]}]}:{choices:[{message:{content:text}}]})
 }})
 const {call}=f
 await f.setup()
 const loan=record('PRIVATE_LOAN',{date:first(today()),amount:7500000,min:500000,rate:18,due:17})
 await call('changes',{rev:1,files:[],changes:{debts:add(loan)}})
 const msg={rev:2,text:'Thu 3 triệu, ăn 90k, mai thi lúc 8 giờ'}
 const a=await call('quick',msg);assert.deepEqual(a.items.map(x=>x.type),['income','expense','exam'])
 const key=id(),cfg={key,model:'test',auto:true,parse:false}
 await call('ai/config',{...cfg,provider:'custom',url:'http://127.0.0.1:9000/chat/completions'},422)
 for(const provider of ['OpenAI','Gemini','OpenRouter']){
  const info=await call('ai/config',{...cfg,provider})
  assert(!JSON.stringify(info).includes(key))
  const before=calls.length
  await call('quick',msg);assert.equal(calls.length,before)
  reply={savePercent:32,order:['D1'],reason:'Kiểm thử'}
  const answer=await call('ai/plan',{rev:2})
  assert.equal(answer.ratio,32);assert.equal(answer.allocation.repay,0)
  assert(!calls.at(-1).o.body.includes(loan.name))
  assert.equal(calls.at(-1).o.headers.Authorization,'Bearer '+key)
 }
 reply.order=['D2']
 await call('ai/plan',{rev:2},502)
 await call('ai/config',{...cfg,parse:true,provider:'Gemini',key:''},422)
 await call('ai/config',{...cfg,parse:true,provider:'OpenRouter',key:''})
 reply=[{name:'Thi',date:today(),type:'exam',time:'08:00'}]
 assert.equal((await call('quick',{rev:2,text:'8h thi'})).items.length,1)
 mode='invalid'
 assert.equal((await call('quick',msg)).items.length,3)
 mode='fail'
 await call('ai/plan',{rev:2},502)
 assert.equal((await call('quick',msg)).items.length,3)
 await call('ai/disconnect',{})
 await call('ai/plan',{rev:2},409)
 assert.equal((await call('workspace')).rev,2)
})


test('Adapter in the served bundle, delta order, multiple files, logout, SQLite snapshot',async t=>{
 const f=await fixture(t)
 const src=read('server/browser-adapter.js')
 assert(read('public/index.html').includes(src))
 const harness=new Function('fetch','addEventListener','setInterval',`
 const enc=new TextEncoder()
 let session,data,downloaded,busy=false
 function enter(d,s){data=d;session=s}
 function download(b){downloaded=b}
 let queued=0
 const syncSoon=()=>{queued++}
 function today(){return "2026-01-01"}
 ${src}
 return {api:backend,session:()=>session,get:()=>data,backup:()=>downloaded,queued:()=>queued}`)
 const browser=harness((url,init)=>fetch(f.url+url,{...init,headers:{...init.headers,origin:f.url}}),()=>{},()=>{})
 const api=browser.api
 assert.equal(await api.status(),false)
 await api.open(f.password,false)
 const current=browser.get(),s=browser.session()
 const next=structuredClone(current)
 const entries=await api.quick('Thu 550k, ăn trưa 60k, mai thi lúc 9 giờ')
 for(const e of entries.items)next[e.amount?'transactions':'events'].push(e)
 const docs=[new Blob(['Sổ tay']),new Blob([])]
 next.docs=docs.map((blob,i)=>record(i+'.txt',{size:blob.size,parent:'personal',type:'text/plain'}))
 await api.commit(s,current,next,Object.fromEntries(next.docs.map((x,i)=>[x.id,docs[i]])))
 assert.equal(s.rev,2);assert.equal(browser.queued(),1,'a save asks for a sync')
 assert.equal(await (await api.file(next.docs[0])).text(),'Sổ tay')
 const later=structuredClone(next)
 later.transactions.reverse()
 later.events=[]
 await api.commit(s,next,later,{})
 await api.export()
 const snapshot=browser.backup()
 assert(snapshot.size>100)
 await api.logout()
 await api.open(f.password,true)
 assert.deepEqual(later,browser.get())
 await api.restore(snapshot,f.password)
 assert.deepEqual(later,browser.get())
 const {execFileSync}=await import('node:child_process')
 const p=execFileSync(process.execPath,['tools/snapshot.mjs'],{env:{...process.env,NT_DATA_DIR:f.dir},encoding:'utf8'}).trim()
 const {DatabaseSync}=await import('node:sqlite')
 const db=new DatabaseSync(p,{readOnly:true})
 assert.equal(db.prepare('SELECT rev FROM workspace').get().rev,4)
 assert.equal(db.prepare('SELECT count(*) n FROM files').get().n,2)
 db.close()
 await api.logout()
})
test('V4 visual contract • identical CSS, original SVG slot and no other standalone edits',()=>{
 const hash=s=>createHash('sha256').update(s).digest('hex')
 const server=read('public/index.html')
 const css=s=>s.split('<style>')[1].split('</style>')[0]
 assert.equal(hash(css(server)),'6eef89b8077d12086bc5410a026b1cb07ef5aef0a1243e139c9358896c79cfa4')
 const before=read('frontend/public.js').match(/^const logo=.*$/m)[0]
 assert(server.includes(before))
})


test('Served form handlers create the vault, save records and files, undo, then sign in again',async t=>{
 const f=await fixture(t)
 const html=await (await fetch(f.url)).text()
 const slice=(a,b)=>{
  const i=html.indexOf(a),j=html.indexOf(b,i+1)
  assert(i>=0&&j>i,a)
  return html.slice(i,j)
 }
 // Use the real compiled form callbacks and state transitions, replacing only
 // browser DOM operations. This catches stale references to IndexedDB and keys.
 const form=new Function('fetch','addEventListener','setInterval',`"use strict";
 let onsend,goalSlice='all',vaultType='all'
 const field={value:'',checked:false,closest:()=>field,elements:new Proxy({},{get:()=>field})},$=()=>field,document={addEventListener}
 const noop=()=>'',I=noop,button=noop,clean=String,toast=noop,closeModal=noop,render=noop,syncSoon=noop
 function dialog(title,contents,label,callback){onsend=callback}
 function enter(d,s){
  data=d;session=s;view='homebase';filter='all';year=+today().slice(0,4)
  selected=today();finDate=first(today());folder='personal';resetQuick()
 }
 ${slice("const tz='Asia/Ho_Chi_Minh'","const $=s=>document")}
 ${slice('const input=(name,label','function enter(d,s)')}
 ${slice('const kinds={work:',"const txnKinds=")}
 ${slice('const txnKinds=',"function aiForm()")}
 ${slice('const cashInput=',"function txnForm(")}
 ${slice("let docLayout='list'",'async function showFile(')}
 ${slice("const quickExample=","document.addEventListener('keydown',e=>{if(e.target.id==='quick'")}
 ${slice("async function readBlob(f)","async function openFile(id)")}
 return {
  async signin(password){await auth();await onsend({pwd:password,confirm:password})},
  async forms(){
   eventForm();await onsend({name:'Gặp nhóm',date:today(),time:'11:00',until:'',priority:'normal',type:'work',note:'',steps:'Đọc trước',repeat:'',remind:'m30'})
   goalForm();await onsend({name:'Học tiếp',group:'Cá nhân',date:today(),percent:'23',note:'',steps:'',target:'0'})
   moneySource('debts');await onsend({name:'Khoản học',amount:'6000000',rate:'5',date:month(today()),min:'100000',due:'9'})
   field.value='Thu 2 triệu, trả Khoản học 300k, mai thi lúc 8 giờ'
   await quickAdd()
   if(!quickBatch)throw Error(quickFeedback)
   view='docs'
   await upload([new File(['Ghi chú cá nhân'],'noi-dung.txt',{type:'text/plain'})])
  },
  get:()=>data, logout:()=>backend.logout(),undo:undoQuick, read:async()=>await (await readBlob(data.docs[0])).text()
 }
 `)
 const app=form((url,init)=>fetch(f.url+url,{...init,headers:{...init.headers,origin:f.url}}),()=>{},()=>{})
 await app.signin(f.password)
 await app.forms()
 assert.equal(app.get().goals[0].percent,23)
 assert.equal(app.get().transactions[1].ref,app.get().debts[0].id)
 assert.equal(app.get().events[1].type,'exam')
 await app.undo()
 assert.equal(app.get().events.length,1)
 assert.equal(app.get().transactions.length,0)
 const saved=structuredClone(app.get())
 await app.logout()
 await app.signin(f.password)
 assert.deepEqual(app.get(),saved)
 assert.equal(await app.read(),'Ghi chú cá nhân')
 await app.logout()
})

