import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,readFileSync,rmSync,readdirSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {once} from 'node:events'
import {randomBytes} from 'node:crypto'
import {createApp} from '../server/index.mjs'
import {today} from '../server/shared.mjs'
import {release} from '../desktop/releases.mjs'
import {storage,copyDb} from '../desktop/data.mjs'
import {JSDOM,VirtualConsole} from 'jsdom'
const random=()=>randomBytes(12).toString('hex')
const sleep=n=>new Promise(ok=>setTimeout(ok,n))
async function fresh(t){
 const dir=mkdtempSync(join(tmpdir(),'test-planora-')),store=storage(dir)
 let now=Date.now(),token='',permitted=false,server,url
 const secret=random()
 const device={defaultUsername:'Planora',secret,snapshot:store.snapshot,protect:b=>Buffer.from(b),unprotect:b=>Buffer.from(b),verify:async()=>permitted}
 async function start(){
  server=createApp({dir,device,clock:()=>now})
  server.listen(0,'127.0.0.1');await once(server,'listening');url='http://127.0.0.1:'+server.address().port
 }
 async function stop(){const end=once(server,'close');server.close();await end}
 await start()
 t.after(async()=>{await stop();rmSync(dir,{force:true,recursive:true})})
 const request=(path,opts={})=>fetch(url+path,{...opts,headers:{'X-Planora-App':secret,Origin:url,...opts.headers}})
 const call=async(p,b,expected=200)=>{
  const r=await request('/api/'+p,{method:b===undefined?'GET':'POST',headers:{'X-NT-Client':'5','content-type':Buffer.isBuffer(b)?'application/octet-stream':'application/json',authorization:'Bearer '+token},body:Buffer.isBuffer(b)?b:JSON.stringify(b)})
  assert.equal(r.status,expected,p)
  const x=r.headers.get('content-type').includes('json')?await r.json():Buffer.from(await r.arrayBuffer())
  if(x.token)token=x.token
  return x
 }
 return {call,request,store,dir,get url(){return url},permit:()=>permitted=true,age:()=>now+=86400000*3,restart:async()=>{await stop();await start()}}
}
test('Desktop requires local secret, persists name and session until quit, rejects cancelled reset, rekeys files and records atomically',async t=>{
 const x=await fresh(t),pw=random(),next=random(),id=random()
 assert.equal((await fetch(x.url)).status,403)
 const r=await x.call('setup',{password:pw,username:'Ngọc'})
 assert.equal(r.canReset,true)
 x.age()
 assert.equal((await x.call('workspace')).rev,1)
 const bin=randomBytes(324)
 const doc={date:today(),name:'Bài học',type:'',parent:'personal',id,size:bin.length}
 const meta=Buffer.from(JSON.stringify({rev:1,changes:{docs:{put:[doc],remove:[],order:[id]}},files:[{id,size:bin.length}]})),len=Buffer.alloc(4)
 len.writeUInt32BE(meta.length)
 await x.call('changes',Buffer.concat([len,meta,bin]))
 await x.restart()
 await x.call('workspace',undefined,401)
 assert.equal((await x.call('status')).username,'Ngọc')
 await x.call('reset',{password:next},403)
 await x.call('login',{password:pw})
 const old=await x.call('workspace')
 x.permit()
 const result=await x.call('reset',{password:next})
 assert.deepEqual(result.data,old.data)
 assert.deepEqual(await x.call('files/'+id),bin)
 await x.restart()
 await x.call('login',{password:pw},401)
 await x.call('login',{password:next})
 assert.deepEqual(await x.call('files/'+id),bin)
 assert(readdirSync(join(x.dir,'snapshots')).length>0)
})
test('Home persisted outside application. Invalid replacement preserves old page. Upgrade backup preserves both files',async t=>{
 const x=await fresh(t)
 await x.call('setup',{password:random(),username:'Test'})
 const text='<html><body>Không gian mới</body></html>'
 x.store.install(text)
 assert.throws(()=>x.store.install('abc'))
 assert.equal(storage(x.dir).readHome().toString(),text)
 const dest=await x.store.snapshot()
 assert.equal(storage(dest).readHome().toString(),text)
 await copyDb(x.store.file,join(x.dir,'second.sqlite'))
 assert.equal((await x.call('workspace')).rev,1)
})
test('Only approved stable updates with matching installer',async()=>{
 const feed={tag_name:'v6.1.0',assets:[{name:'Planora-Windows-arm64.exe'}],body:'[planora-mac-private]'}
 const get=(sys,arch)=>release('6.0.0',sys,arch,async()=>Response.json(feed))
 assert((await get('win32','arm64')).link.endsWith('/v6.1.0'))
 assert.equal(await get('win32','x64'),null)
 assert.equal(await get('darwin','arm64'),null)
 feed.assets.push({name:'Planora-Mac-arm64.dmg'});delete feed.body
 assert.equal((await get('darwin','arm64')).asset,'Planora-Mac-arm64.dmg')
 feed.draft=true;assert.equal(await get('darwin','arm64'),null)
 feed.draft=false;feed.tag_name='v5.9.0';assert.equal(await get('darwin','arm64'),null)
})
test('Windows shipped JS, empty setup, import, registration, quick entry, logout and name recall',async t=>{
 const x=await fresh(t)
 const source=readFileSync('stage/win32/app/public/index.html','utf8')
 assert(!source.includes('Minh An'))
 const consoleLog=[],vc=new VirtualConsole()
 vc.on('jsdomError',e=>consoleLog.push(e.detail?.stack||e.message))
 const guest=[]
 const dom=new JSDOM(source,{virtualConsole:vc,url:x.url+'/',runScripts:'dangerously',pretendToBeVisual:true,beforeParse(w){
  w.planora={appearance:()=>({}),windows:true,version:'6',hasHome:()=>false,view:b=>guest.push(b),onLock(){},onSave(){},install:text=>{x.store.install(text);return true}}
  w.HTMLDialogElement.prototype.showModal=function(){this.open=true}
  w.HTMLDialogElement.prototype.close=function(){this.open=false}
  w.HTMLCanvasElement.prototype.getContext=()=>new Proxy({},{get:()=>()=>({addColorStop(){}})})
  Object.assign(w,{Path2D:class{constructor(){return new Proxy({},{get:()=>()=>{}})}},AbortController,TextEncoder,TextDecoder,structuredClone,fetch:x.request,matchMedia:()=>({matches:false,addEventListener(){}}),scrollTo(){},IntersectionObserver:class{observe(){}disconnect(){}},ResizeObserver:class{observe(){}disconnect(){}}})
 }})
 t.after(()=>dom.window.close())
 const w=dom.window,d=w.document,q=k=>d.querySelector(k)
 async function until(fn){
  for(let i=0;i<100;i++){if(fn())return;await sleep(20)}
  assert.fail((q('#err')?.textContent||'')+' '+consoleLog.join(' ').slice(0,500)+' '+q('#root').textContent.slice(100,680)+q('#toast').textContent)
 }
 await until(()=>q('.pl-welcome'))
 const drop=new w.Event('drop',{cancelable:true})
 drop.dataTransfer={files:[{name:'demo.html',size:12,text:async()=>'<html><body>test</body></html>'}]}
 w.dispatchEvent(drop)
 await until(()=>q('[data-do=login]'))
 q('[data-do=login]').click()
 await until(()=>q('[name=username]'))
 q('[name=username]').value='Hà'
 const pw=random()
 q('[name=pwd]').value=pw;q('[name=confirm]').value=pw
 q('#form').dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}))
 await until(()=>q('#quick'))
 assert(d.body.textContent.includes('Chào Hà'))
 q('#quick').value='Thu 300k, mai thi lúc 8 giờ'
 q('[data-do=quick]').click()
 await until(()=>d.body.textContent.includes('Đã ghi 2 mục'))
 q('[data-do="nav:cal"]').click()
 await until(()=>q('[data-do="assistantEntry"]'))
 q('[data-do="assistantEntry"]').click()
 await until(()=>q('#form textarea'))
 q('#form textarea').value='Xếp 90 phút ôn thi sáng mai'
 const submit=()=>q('#form').dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}))
 submit()
 await until(()=>q('#modal').textContent.includes('Xem trước · 1 mục'))
 assert.match(q('#modal').textContent,/09:00 – 10:30/)
 submit()
 await until(()=>!q('#modal').open&&q('#root').textContent.includes('ôn thi'))
 q('[data-do="nav:homebase"]').click()
 await until(()=>q('[data-do="quickundo"]'))
 q('[data-do="quickundo"]').click()
 await until(()=>q('#toast').textContent.includes('Đã hoàn tác'))

 q('[data-do="menuPop:profile"]').click()
 q('[data-do=leave]').click()
 await until(()=>q('[data-do=login]'))
 q('[data-do=login]').click()
 await until(()=>q('[name=pwd]'))
 assert(!q('[name=username]')&&q('#modal').textContent.includes('Hà'))
 assert(guest.includes(true)&&guest.includes(false))
 assert.deepEqual(consoleLog,[])
})
