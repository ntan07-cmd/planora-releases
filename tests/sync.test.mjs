import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash,randomBytes} from 'node:crypto'
import {mkdtempSync,rmSync,cpSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {request} from 'node:http'
import {once} from 'node:events'
import {createApp} from '../server/index.mjs'
import {index,merge,entries} from '../server/merge.mjs'
import {readClient} from '../server/google.mjs'
import {newCode,cleanCode} from '../server/account.mjs'
import {emptyData,today,first,sample} from '../server/shared.mjs'
import {validate} from '../server/validation.mjs'
const id=n=>String(n).padStart(24,'0')
const event=(n,name='Việc '+n,x={})=>({id:id(n),name,date:'2026-05-04',time:'',until:'',type:'task',priority:'normal',done:false,note:'',...x})

/* An in-memory Google Drive that checks the calls the way the real one does. */
function fakeGoogle(){
 const files=new Map(),state={calls:[],revoked:false,code:'',challenge:'',scope:'https://www.googleapis.com/auth/drive.appdata',fail:[]};let n=0,clock=Date.parse('2026-05-01T00:00:00Z')
 const reply=(v,status=200,headers={})=>new Response(v===null?null:typeof v==='string'||Buffer.isBuffer(v)?v:JSON.stringify(v),{status,headers})
 const meta=f=>({id:f.id,name:f.name,size:String(f.bytes.length),md5Checksum:createHash('md5').update(f.bytes).digest('hex'),createdTime:f.createdTime})
 const uploads=new Map()
 async function fetcher(url,o={}){
  const u=new URL(url),method=o.method||'GET';state.calls.push(method+' '+u.pathname)
  if(state.offline)throw Error('offline')
  if(u.host==='oauth2.googleapis.com'){
   const q=new URLSearchParams(o.body)
   if(u.pathname==='/revoke')return reply({})
   if(q.get('grant_type')==='refresh_token')return state.revoked?reply({error:'invalid_grant'},400):reply({access_token:'access-'+(++n)})
   assert.equal(createHash('sha256').update(q.get('code_verifier')).digest('base64url'),state.challenge);assert.equal(q.get('code'),state.code)
   return reply({access_token:'access-'+(++n),refresh_token:'refresh-'+n,scope:state.scope})
  }
  assert.equal(u.host,'www.googleapis.com');assert.match(o.headers.Authorization,/^Bearer access-\d+$/)
  if(state.fail.length){const s=state.fail.shift();return reply({error:{errors:[{reason:s===403?'storageQuotaExceeded':'x'}]}},s)}
  if(u.pathname==='/drive/v3/about')return reply({user:{emailAddress:'ban@example.com'}})
  if(u.pathname==='/drive/v3/files'){assert.equal(u.searchParams.get('spaces'),'appDataFolder');return reply({files:[...files.values()].map(meta)})}
  if(u.pathname.startsWith('/upload/')){
   if(u.searchParams.get('uploadType')==='resumable'){const key=randomBytes(6).toString('hex'),fid=u.pathname.split('/files/')[1],b=JSON.parse(o.body);if(!fid)assert.deepEqual(b.parents,['appDataFolder']);uploads.set(key,{fid,name:b.name});return reply('',200,{location:'https://www.googleapis.com/upload/put/'+key})}
   const up=uploads.get(u.pathname.split('/').at(-1)),fid=up.fid||'file'+(++n),old=files.get(fid);clock+=1000
   files.set(fid,{id:fid,name:old?.name||up.name,bytes:Buffer.from(o.body),createdTime:old?.createdTime||new Date(clock).toISOString()});return reply(meta(files.get(fid)))
  }
  const f=files.get(u.pathname.split('/').at(-1))
  if(!f)return reply({error:{}},404)
  if(method==='DELETE'){files.delete(f.id);return reply(null,204)}
  return reply(f.bytes)
 }
 const open=async url=>{const u=new URL(url),q=u.searchParams;assert.equal(u.host,'accounts.google.com');state.challenge=q.get('code_challenge');state.code=randomBytes(8).toString('hex')
  const back=new URL(q.get('redirect_uri'));assert.equal(back.hostname,'127.0.0.1')
  await new Promise(r=>request(back.href+'?state=wrong&code=x',x=>{assert.equal(x.statusCode,404);x.resume();x.on('end',r)}).end())
  await new Promise(r=>request(back.href+'?'+new URLSearchParams(state.deny?{state:q.get('state'),error:'access_denied'}:{state:q.get('state'),code:state.code}),x=>{x.resume();x.on('end',r)}).end())}
 return {files,state,fetcher,open}
}
const machines=new WeakMap()
async function machine(t,g,dir=mkdtempSync(join(tmpdir(),'planora-sync-')),now=()=>Date.now()){
 const app=createApp({dir,fetcher:g.fetcher,clock:now,pause:async()=>{},google:{id:'123-abc.apps.googleusercontent.com',secret:'mau'},device:{secret:'may',defaultUsername:'Planora',open:g.open,snapshot:async()=>{},protect:b=>Buffer.from(b),unprotect:b=>Buffer.from(b),verify:async()=>true}})
 app.listen(0,'127.0.0.1');await once(app,'listening')
 let closed=false;const close=async()=>{if(closed)return;closed=true;app.close();app.closeAllConnections();await once(app,'close').catch(()=>{})}
 // Two machines may share a folder. Windows only deletes it after every one of them has closed.
 if(!machines.has(t)){const all=[];machines.set(t,all);t.after(async()=>{for(const m of all)await m.close();for(const m of all)rmSync(m.dir,{recursive:true,force:true})})}
 machines.get(t).push({dir,close})
 const m={dir,close,token:'',rev:0,data:null}
 const send=(path,body,bin)=>new Promise((ok,fail)=>{const host='127.0.0.1:'+app.address().port,b=body===undefined?null:Buffer.isBuffer(body)?body:Buffer.from(JSON.stringify(body))
  const r=request({host:'127.0.0.1',port:app.address().port,path:'/api/'+path,method:b?'POST':'GET',headers:{'x-planora-app':'may','x-nt-client':'5',origin:'http://'+host,...(m.token?{authorization:'Bearer '+m.token}:{}),...(b?{'content-type':Buffer.isBuffer(body)?'application/octet-stream':'application/json','content-length':b.length}:{})}},x=>{const p=[];x.on('data',c=>p.push(c));x.on('end',()=>{const all=Buffer.concat(p);if(x.statusCode>=400)return fail(Error(JSON.parse(all).error));ok(bin?all:JSON.parse(all))})});r.on('error',fail);r.end(b)})
 m.call=async(path,body,bin)=>{const r=await send(path,body,bin);if(r.token)m.token=r.token;if(r.rev)m.rev=r.rev;if(r.data)m.data=r.data;return r}
 m.put=async(kind,...rows)=>{const list=new Map(m.data[kind].map(x=>[x.id,x]));for(const x of rows)list.set(x.id,x);await m.call('changes',{rev:m.rev,changes:{[kind]:{put:rows,remove:[],order:[...list.keys()]}},files:[]});await m.call('workspace')}
 m.drop=async(kind,x)=>{await m.call('changes',{rev:m.rev,changes:{[kind]:{put:[],remove:[x],order:m.data[kind].map(r=>r.id).filter(i=>i!==x)}},files:[]});await m.call('workspace')}
 m.file=async(row,text)=>{const b=Buffer.from(text),rows=m.data.docs.filter(x=>x.id!==row.id),meta=Buffer.from(JSON.stringify({rev:m.rev,changes:{docs:{put:[{...row,size:b.length}],remove:[],order:[...rows.map(x=>x.id),row.id].sort((a,c)=>m.data.docs.findIndex(x=>x.id===a)-m.data.docs.findIndex(x=>x.id===c))}},files:[{id:row.id,size:b.length}]})),len=Buffer.alloc(4);len.writeUInt32BE(meta.length);await m.call('changes',Buffer.concat([len,meta,b]));await m.call('workspace')}
 m.sync=async()=>{await m.call('sync/fetch',{});const r=await m.call('sync/apply',{rev:m.rev});return {...await m.call('sync/push',{}),changed:r.changed}}
 return m
}
async function pair(t){
 const g=fakeGoogle(),a=await machine(t,g)
 await a.call('setup',{username:'An',password:'mat-khau-1'});await a.put('events',event(1),event(2))
 assert.deepEqual(await a.call('google/start',{}),{email:'ban@example.com',found:false})
 await assert.rejects(a.call('sync/join',{password:'sai-mat-khau'}),/Sai mật khẩu/)
 assert((await a.call('sync/join',{password:'mat-khau-1'})).on);await a.sync()
 const b=await machine(t,g);assert((await b.call('google/start',{})).found)
 await assert.rejects(b.call('join',{username:'An',password:'mat-khau-khac'}),/Mật khẩu chưa khớp/)
 await b.call('join',{username:'An',password:'mat-khau-1'});assert((await b.sync()).changed)
 return {g,a,b}
}
const names=m=>m.data.events.map(x=>x.name)

test('A second machine gets everything after Google sign-in, and Google only holds encrypted bytes',async t=>{
 const {g,a,b}=await pair(t)
 assert.deepEqual(names(b),['Việc 1','Việc 2'])
 const all=Buffer.concat([...g.files.values()].map(f=>f.bytes)).toString('latin1');assert(!/Vi.{1,4}c 1|mat-khau/.test(all))
 await b.put('events',event(3));await b.sync();await a.sync();assert.deepEqual(names(a),['Việc 1','Việc 2','Việc 3'])
 await a.drop('events',id(1));await a.sync();await b.sync();assert.deepEqual(names(b),['Việc 2','Việc 3'])
 const before=g.state.calls.filter(c=>/^(PATCH|PUT|POST) \/upload/.test(c)).length;await a.sync();await b.sync();await a.sync();await b.sync()
 const settled=g.state.calls.filter(c=>/^(PATCH|PUT|POST) \/upload/.test(c)).length;await a.sync();await b.sync()
 assert.equal(g.state.calls.filter(c=>/^(PATCH|PUT|POST) \/upload/.test(c)).length,settled,'no endless uploads');assert(settled-before<=4)
})
test('The same item edited on two machines keeps both versions until the user picks one',async t=>{
 const {a,b}=await pair(t)
 await a.put('events',event(1,'Bản ở nhà'));await b.put('events',event(1,'Bản ở trường'),event(9));await a.sync();await b.sync();const x=await a.sync(),y=await b.sync()
 assert.equal(names(a)[0],names(b)[0]);assert.deepEqual([...names(a)].sort(),[...names(b)].sort());assert.equal(x.conflicts.length,1);assert.equal(y.conflicts.length,1)
 const c=x.conflicts[0];assert.deepEqual([c.now.name,c.other.name].sort(),['Bản ở nhà','Bản ở trường'])
 const r=await a.call('sync/resolve',{rev:a.rev,id:c.id,use:true});assert.equal(r.conflicts.length,0);assert.equal(names(a)[0],c.other.name)
 await a.sync();assert.equal((await b.sync()).conflicts.length,0);assert.equal(names(b)[0],c.other.name);assert.equal((await a.sync()).conflicts.length,0)
})
test('Edits survive a deletion made elsewhere, and habit ticks from both machines add up',async t=>{
 const {a,b}=await pair(t),habit=log=>({id:id(20),name:'Uống nước',date:'2026-05-01',goal:2,unit:'cốc',color:'#3f83d0',days:[],time:'',log})
 await a.put('habits',habit({'2026-05-01':1}));await a.sync();await b.sync()
 await a.put('habits',habit({'2026-05-01':1,'2026-05-02':2}));await b.put('habits',habit({'2026-05-01':2,'2026-05-03':1}));await a.drop('events',id(1));await b.put('events',event(1,'Vẫn cần'))
 await a.sync();await b.sync();const x=await a.sync();await b.sync()
 for(const m of [a,b]){assert.deepEqual(m.data.habits[0].log,{'2026-05-01':2,'2026-05-02':2,'2026-05-03':1});assert(names(m).includes('Vẫn cần'))}
 assert.equal(x.conflicts.length,0)
})
test('Files travel with their content, and a replaced file updates the other machine',async t=>{
 const {g,a,b}=await pair(t),row={id:id(30),name:'bài.md',type:'text/markdown',parent:'study',date:'2026-05-01'}
 await a.file(row,'nội dung một');await a.sync();await b.sync();assert.equal((await b.call('files/'+row.id,undefined,true)).toString(),'nội dung một')
 await b.file(row,'nội dung HAI');await b.sync();await a.sync();assert.equal((await a.call('files/'+row.id,undefined,true)).toString(),'nội dung HAI')
 await a.file(row,'từ máy A');await b.file(row,'từ máy B');await a.sync();await b.sync();const x=await a.sync(),read=async m=>(await m.call('files/'+row.id,undefined,true)).toString()
 assert.equal(await read(a),await read(b));const now=await read(a);await a.call('sync/resolve',{rev:a.rev,id:x.conflicts[0].id,use:true});assert.notEqual(await read(a),now);assert.match(await read(a),/^từ máy [AB]$/);await a.sync();await b.sync();assert.equal(await read(b),await read(a))
 assert(![...g.files.values()].some(f=>f.bytes.includes(Buffer.from('nội dung'))))
})
test('Payments recorded on both machines never break the ledger or lose money',async t=>{
 const {a,b}=await pair(t),t0=today(),bill={id:id(40),name:'Thuê',amount:100,due:5,date:first(t0),repeat:false},pay=n=>({id:id(n),name:'Trả',type:'bill',amount:100,date:t0,ref:id(40)})
 await a.put('bills',bill);await a.sync();await b.sync();await a.put('transactions',pay(41));await b.put('transactions',pay(42));await a.sync();await b.sync();await a.sync();await b.sync()
 for(const m of [a,b]){assert.equal(m.data.transactions.length,2);assert.equal(m.data.transactions.reduce((s,x)=>s+x.amount,0),200);assert.deepEqual(m.data.transactions.map(x=>x.type).sort(),['bill','expense'])}
 const debt={id:id(43),name:'Nợ',amount:500,min:10,due:5,rate:0,date:first(t0)};await a.put('debts',debt);await a.sync();await b.sync()
 await a.drop('debts',id(43));await b.put('transactions',{id:id(44),name:'Trả nợ',type:'repay',amount:50,date:t0,ref:id(43)});await b.sync();await a.sync();await b.sync();await a.sync()
 for(const m of [a,b]){assert.equal(m.data.debts.length,1);assert(m.data.transactions.some(x=>x.type==='repay'))}
})
test('Two machines that both had data are combined, and a blank one never erases settings',async t=>{
 const g=fakeGoogle(),a=await machine(t,g),b=await machine(t,g)
 await a.call('setup',{username:'An',password:'mat-khau-1'});await a.put('events',event(1));await a.call('changes',{rev:a.rev,changes:{look:{accent:'#3f83d0'},budget:{day:90000,ratio:40}},files:[]});await a.call('google/start',{});await a.call('sync/join',{password:'mat-khau-1'});await a.sync()
 await b.call('setup',{username:'An',password:'mat-khau-B'});await b.put('events',event(2));await b.call('google/start',{});await b.call('sync/join',{password:'mat-khau-1'});await b.sync();await a.sync()
 for(const m of [a,b]){assert.deepEqual([...names(m)].sort(),['Việc 1','Việc 2']);assert.equal(m.data.look.accent,'#3f83d0');assert.equal(m.data.budget.day,90000);assert.equal(m.data.folders.length,4)}
 await b.call('logout',{});await b.call('login',{password:'mat-khau-B'})
})
test('The recovery code opens the vault and a new machine, and a changed password reaches the cloud',async t=>{
 const {a,b}=await (async()=>{const g=fakeGoogle(),a=await machine(t,g);await a.call('setup',{username:'An',password:'mat-khau-1'});await a.put('events',event(1));await a.call('google/start',{});await a.call('sync/join',{password:'mat-khau-1'});return {a,b:await machine(t,g)}})()
 const {code}=await a.call('recovery',{});assert.match(code,/^([0-9A-Z]{5}-){4}[0-9A-Z]{5}$/);await a.sync()
 await a.call('logout',{});await assert.rejects(a.call('recover',{code:newCode(),password:'mat-khau-2'}),/chưa đúng/);await a.call('recover',{code:code.toLowerCase().replaceAll('-',' '),password:'mat-khau-2'});assert.deepEqual(names(a),['Việc 1'])
 await a.sync();await a.call('logout',{});await assert.rejects(a.call('login',{password:'mat-khau-1'}));await a.call('login',{password:'mat-khau-2'})
 await b.call('google/start',{});await assert.rejects(b.call('join',{username:'An',password:'mat-khau-1'}),/chưa khớp/);await b.call('join',{username:'An',password:'mat-khau-3',code});await b.sync();assert.deepEqual(names(b),['Việc 1'])
 await a.call('logout',{});await a.call('recover',{code,password:'mat-khau-4'});await a.sync();assert.deepEqual(names(a),['Việc 1'])
})
test('Offline, revoked, full, damaged and erased cloud data leave the local vault untouched',async t=>{
 const {g,a,b}=await pair(t),rev=a.rev
 g.state.offline=true;await assert.rejects(a.sync(),/Kiểm tra mạng/);g.state.offline=false
 g.state.fail=[503,429];await a.sync();g.state.fail=[403];await assert.rejects(a.sync(),/hết dung lượng/)
 await b.put('events',event(5));await b.sync();const f=[...g.files.values()].filter(f=>f.name.startsWith('state-')).at(-1),good=f.bytes;f.bytes=Buffer.from(good);f.bytes[40]^=1;await assert.rejects(a.sync(),/bị hỏng/);f.bytes=good
 assert.equal(a.rev,rev);await a.sync();assert(names(a).includes('Việc 5'))
 await a.close();g.state.revoked=true;const c=await machine(t,g,a.dir);await c.call('login',{password:'mat-khau-1'});await assert.rejects(c.sync(),/đăng nhập Google lại/)
 g.state.revoked=false;await c.call('google/start',{});await c.call('sync/join',{});await c.sync()
 assert.equal((await b.call('sync/off',{erase:true})).on,false);assert.equal(g.files.size,0);await assert.rejects(c.sync(),/đã bị xóa/);assert(names(c).includes('Việc 5'));assert(names(b).includes('Việc 5'))
})
test('Denied permission, a missing scope and a copied database are handled',async t=>{
 const g=fakeGoogle(),a=await machine(t,g);await a.call('setup',{username:'An',password:'mat-khau-1'})
 g.state.deny=true;await assert.rejects(a.call('google/start',{}),/chưa cho phép/);g.state.deny=false;g.state.scope='email';await assert.rejects(a.call('google/start',{}),/đánh dấu ô/);g.state.scope='https://www.googleapis.com/auth/drive.appdata'
 await a.call('google/start',{});await a.call('sync/join',{password:'mat-khau-1'});await a.put('events',event(1));await a.sync()
 await a.close();const twin=mkdtempSync(join(tmpdir(),'planora-twin-'));cpSync(a.dir,twin,{recursive:true})
 const x=await machine(t,g,a.dir),y=await machine(t,g,twin);await x.call('login',{password:'mat-khau-1'});await y.call('login',{password:'mat-khau-1'})
 await x.put('events',event(2));await y.put('events',event(3));for(const m of [x,y,x,y,x])await m.sync()
 for(const m of [x,y])assert.deepEqual([...names(m)].sort(),['Việc 1','Việc 2','Việc 3'])
})
test('Merging in any order gives every device the same valid workspace',()=>{
 let seed=7;const rnd=n=>{seed=(seed*1103515245+12345)&0x7fffffff;return seed%n}
 for(let round=0;round<25;round++){
  const base=sample();validate(base)
  const dev=['a','b','c'].map((n,i)=>({n,data:structuredClone(base),marks:index(base,{},'base',1),conflicts:{},done:[]}))
  let clock=10
  const edit=d=>{const x=d.data,k=['events','goals','transactions','notes','folders','bills'][rnd(6)],row=x[k][rnd(x[k].length||1)];clock++
   if(k==='events'&&row){if(rnd(3)===0)x[k]=x[k].filter(r=>r!==row);else x[k]=x[k].map(r=>r===row?{...r,name:'S'+clock}:r)}
   else if(k==='folders')x[k]=[...x[k],{id:id(1000+clock),name:'T'+clock,parent:x[k][rnd(x[k].length)].id}]
   else if(k==='transactions')x[k]=[...x[k],{id:id(1000+clock),name:'X',type:'expense',amount:clock,date:today()}]
   else if(k==='bills'&&row&&rnd(2)){const used=x.transactions.some(t=>t.ref===row.id);if(!used)x[k]=x[k].filter(r=>r!==row);else x[k]=x[k].map(r=>r===row?{...r,amount:r.amount+1}:r)}
   else if(row)x[k]=x[k].map(r=>r===row?{...r,name:'S'+clock}:r)
   d.marks=index(x,d.marks,d.n,clock)}
  const pull=(d,list)=>{const o=merge(d,list.map(x=>structuredClone(x)));validate(o.data);Object.assign(d,o);d.marks=index(d.data,d.marks,d.n,++clock)}
  for(let i=0;i<14;i++){edit(dev[rnd(3)]);if(rnd(4)===0){const d=dev[rnd(3)];pull(d,dev.filter(x=>x!==d))}}
  for(let i=0;i<4;i++)for(const d of dev)pull(d,dev.filter(x=>x!==d))
  const view=d=>JSON.stringify([...entries(d.data)].sort(([a],[b])=>a<b?-1:1))
  assert.equal(view(dev[1]),view(dev[0]),'round '+round);assert.equal(view(dev[2]),view(dev[0]),'round '+round)
  assert.deepEqual(Object.keys(dev[1].conflicts).sort(),Object.keys(dev[0].conflicts).sort())
 }
})
test('Recovery codes and Google client files are checked',()=>{
 for(let i=0;i<50;i++){const c=newCode();assert.equal(cleanCode(c).length,25)}
 assert.equal(cleanCode('ooooo-iiiii-lllll-00000-11111'),'0000011111111110000011111');assert.throws(()=>cleanCode('abc'))
 assert.deepEqual(readClient({installed:{client_id:'1-a.apps.googleusercontent.com',client_secret:'G-x_1'}}),{id:'1-a.apps.googleusercontent.com',secret:'G-x_1'})
 for(const bad of [{},{web:{client_id:'1-a.apps.googleusercontent.com'}},{installed:{client_id:'https://x'}}])assert.throws(()=>readClient(bad))
})
