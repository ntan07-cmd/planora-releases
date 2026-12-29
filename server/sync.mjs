import {randomBytes} from 'node:crypto'
import {gzipSync,gunzipSync} from 'node:zlib'
import {Problem,check,isObj,revision,validate,groups,MAX_JSON,MAX_FILE} from './validation.mjs'
import {derive,seal,unseal,buffer,json} from './format.mjs'
import {index,merge,digest,singles} from './merge.mjs'
import {signIn,Drive} from './google.mjs'

/* Each device writes only its own state file and reads the others, so two devices never overwrite each other.
   Everything is encrypted here with a random key. Google stores that key only wrapped by the Planora password. */
const headName='planora-head.json',stateName=/^state-([a-f0-9]{16})\.bin$/,blobName=/^blob-([a-f0-9]{32})\.bin$/
const wrap=async(dek,password)=>{const salt=randomBytes(16),key=await derive(password,salt);try{return {salt:salt.toString('base64'),key:seal(key,dek,'sync-key').toString('base64')}}finally{key.fill(0)}}
async function unwrap(box,password){
 const key=await derive(password,Buffer.from(box.salt,'base64'))
 try{return unseal(key,Buffer.from(box.key,'base64'),'sync-key')}catch{return null}finally{key.fill(0)}
}
const readHead=b=>{const h=json(b);check(isObj(h)&&h.planora==='sync'&&h.v===1&&isObj(h.pass),'Dữ liệu trên Google Drive cần phiên bản Planora mới hơn.',409);return h}
export const newState=()=>({device:randomBytes(8).toString('hex'),marks:{},conflicts:{},done:[],blobs:{}})

export function createSync({vault,client,open,fetcher,clock=Date.now,pause}){
 let pending=null,abort=null,drive=null,cache=new Map(),waiting=null
 const forget=()=>{abort?.abort();abort=null;pending=null;drive=null;cache=new Map();waiting=null}
 const load=key=>vault.getSealed(key,'sync')
 const need=key=>{const st=load(key);check(st,'Chưa bật đồng bộ.',409);return st}
 const link=st=>{
  if(!drive||drive.refresh!==st.refresh)drive=new Drive({client:client(),refresh:st.refresh,fetcher,pause})
  return drive
 }
 const heads=files=>files.filter(f=>f.name===headName).sort((a,b)=>a.createdTime<b.createdTime?-1:a.createdTime>b.createdTime?1:a.id<b.id?-1:1)
 async function google(){
  check(client(),'Bản Planora này chưa được gắn mã ứng dụng Google.',409)
  abort?.abort();const mine=abort=new AbortController()
  const t=await signIn({client:client(),open,fetcher,signal:mine.signal})
  const d=new Drive({client:client(),...t,fetcher,pause}),email=await d.email(),files=await d.list(),head=heads(files)[0]
  check(!mine.signal.aborted,'Đã hủy đăng nhập Google.',409)
  pending={drive:d,refresh:t.refresh,email,head:head?readHead(await d.read(head,65536)):null,headId:head?.id}
  return {email,found:!!head}
 }
 // Returns the sync state to store. The password opens existing cloud data, or protects new cloud data.
 async function open_({password,code,recovery}){
  const p=pending
  check(p,'Hãy đăng nhập Google trước.',409)
  let dek,rewrap={}
  if(p.head){
   if(code){
    check(p.head.rec,'Tài khoản này chưa có mã khôi phục.',409)
    dek=await unwrap(p.head.rec,code);check(dek,'Mã khôi phục chưa đúng.',401)
    rewrap={pass:await wrap(dek,password)}
   }else{dek=await unwrap(p.head.pass,password);check(dek,'Mật khẩu chưa khớp với dữ liệu trên Google Drive.',401)}
  }else{
   dek=randomBytes(32)
   const head={planora:'sync',v:1,pass:await wrap(dek,password),rec:recovery?.(dek)||null}
   const made=await p.drive.write(headName,buffer(head)),first=heads(await p.drive.list())[0]
   // Two devices may start at the same moment. The first one stays.
   if(first&&first.id!==made.id){await p.drive.remove(made.id);pending=null;throw new Problem(409,'Một máy khác vừa bật đồng bộ. Hãy đăng nhập Google lại.')}
   p.headId=made.id
  }
  check(pending===p,'Đã hủy đăng nhập Google.',409)
  drive=p.drive;pending=null;cache=new Map();waiting=null
  return {...newState(),dek:dek.toString('base64'),refresh:p.refresh,email:p.email,headId:p.headId,rewrap}
 }
 // Google permission ended or was replaced. The data and the key stay the same.
 function reconnect(st){
  const p=pending;check(p,'Hãy đăng nhập Google trước.',409)
  check(p.headId===st.headId,'Đây là tài khoản Google khác. Hãy tắt đồng bộ trước khi đổi tài khoản.',409)
  drive=p.drive;pending=null
  return {...st,refresh:p.refresh,email:p.email}
 }
 const inspect=(key,st)=>{
  const d=vault.load(key),blobs={},hashes={}
  for(const f of d.docs){
   const tag=vault.tag(f.id),old=st.blobs[f.id]
   let h=old?.tag===tag?old.h:''
   if(!h){const b=vault.file(key,f.id);h=digest(Buffer.concat([Buffer.from(st.dek,'base64'),b]));b.fill(0)}
   blobs[f.id]={tag,h};hashes[f.id]=h
  }
  return {d,blobs,marks:index(d,st.marks,st.device,clock(),hashes),hashes}
 }
 const plan=(key,st)=>{
  const now=inspect(key,st)
  return {now,out:merge({data:now.d,marks:now.marks,conflicts:st.conflicts,done:st.done},waiting?.states||[])}
 }
 const missing=(p)=>p.out.data.docs.map(f=>({f,h:p.out.marks['docs/'+f.id]?.b})).filter(x=>x.h&&x.h!==p.now.hashes[x.f.id])
 const blobOf=async(d,dek,files,h)=>{
  const file=files.find(f=>f.name==='blob-'+h+'.bin')
  check(file,'Một tệp đính kèm chưa tải xong từ máy kia. Planora sẽ thử lại sau.',409)
  try{return unseal(dek,await d.read(file,MAX_FILE+28),'sync-blob/'+h)}catch(e){if(e instanceof Problem)throw e;throw new Problem(502,'Tệp trên Google Drive bị hỏng.')}
 }
 /* Step 1, network only. Nothing local changes. */
 async function fetch_(key,still){
  const st=need(key),d=link(st),dek=Buffer.from(st.dek,'base64'),files=await d.list();still()
  check(files.some(f=>f.id===st.headId),'Dữ liệu trên Google Drive đã bị xóa. Hãy tắt đồng bộ rồi bật lại.',409)
  const states=[]
  let own=files.find(f=>f.name==='state-'+st.device+'.bin'),fork=!!own&&own.md5Checksum!==st.mine
  for(const f of files){
   const m=f.name.match(stateName)
   if(!m||f.id===own?.id&&!fork)continue
   const hit=cache.get(f.id)
   if(hit?.md5===f.md5Checksum){states.push(hit.state);continue}
   let s
   try{s=json(gunzipSync(unseal(dek,await d.read(f,MAX_JSON*2),'sync-state/'+m[1]),{maxOutputLength:MAX_JSON*4}))}catch(e){if(e instanceof Problem&&e.status!==400)throw e;throw new Problem(502,'Dữ liệu của một máy trên Google Drive bị hỏng.')}
   check(s.v===1&&s.schema<=1&&isObj(s.marks)&&isObj(s.data),'Máy kia đang dùng Planora mới hơn. Hãy cập nhật máy này.',409)
   for(const k of groups)s.data[k]??=[]
   for(const k of singles)s.data[k]??={}
   cache.set(f.id,{md5:f.md5Checksum,state:s});states.push(s)
  }
  still()
  // The same database was copied to a second machine, so this copy needs its own name.
  if(fork){const next={...load(key),device:newState().device,mine:'',pushed:''};vault.putSealed(key,'sync',next)}
  waiting={files,states,blobs:new Map()}
  for(;;){
   const want=missing(plan(key,need(key))).filter(x=>!waiting.blobs.has(x.h))
   if(!want.length)break
   for(const {h} of want){waiting.blobs.set(h,await blobOf(d,dek,files,h));still()}
  }
  return {changes:plan(key,need(key)).out.touched.size}
 }
 /* Step 2, local only and atomic. */
 function apply(key,rev){
  revision(vault.rev,rev)
  check(waiting,'Chưa tải dữ liệu đồng bộ.',409)
  const st=need(key),p=plan(key,st),next=p.out.data,files=new Map(),blobs={...p.now.blobs}
  for(const {f,h} of missing(p)){const b=waiting.blobs.get(h);check(b&&b.length===f.size,'Tệp đính kèm chưa khớp. Planora sẽ thử lại sau.',409);files.set(f.id,b)}
  let changed=[...groups,...singles].some(k=>next[k]!==p.now.d[k])||next.start!==p.now.d.start
  if(changed)try{validate(next)}catch(e){throw new Problem(e.status||422,'Chưa gộp được dữ liệu: '+e.message+' Hãy cập nhật Planora trên mọi máy.')}
  const hashes={...p.now.hashes};for(const {f,h} of missing(p))hashes[f.id]=h
  const marks=index(next,p.out.marks,st.device,clock(),hashes)
  const save=()=>{
   for(const id of Object.keys(blobs))if(!next.docs.some(f=>f.id===id))delete blobs[id]
   for(const id of files.keys())blobs[id]={tag:vault.tag(id),h:hashes[id]}
   vault.putSealed(key,'sync',{...st,marks,blobs,conflicts:p.out.conflicts,done:p.out.done})
  }
  vault.replace(key,rev,p.now.d,changed?next:null,files,save)
  waiting.blobs.clear()
  return {rev:vault.rev,changed,data:changed?vault.load(key):null,...view(key)}
 }
 /* Step 3, network only. */
 async function push(key,still){
  let st=need(key)
  const d=link(st),dek=Buffer.from(st.dek,'base64')
  check(waiting,'Chưa tải dữ liệu đồng bộ.',409)
  if(st.rewrap&&Object.keys(st.rewrap).length){
   const head=readHead(await d.read((await d.list()).find(f=>f.id===st.headId)||{size:Infinity},65536))
   await d.write(headName,buffer({...head,...st.rewrap}),st.headId);still()
   st={...need(key),rewrap:{}};vault.putSealed(key,'sync',st)
  }
  const now=inspect(key,st),names=new Set(waiting.files.map(f=>f.name))
  const body={v:1,schema:1,device:st.device,data:now.d,marks:now.marks,conflicts:st.conflicts,done:st.done},print=digest(body)
  vault.putSealed(key,'sync',{...st,marks:now.marks,blobs:now.blobs})
  if(print!==st.pushed||!names.has('state-'+st.device+'.bin')){
   for(const f of now.d.docs){
    const h=now.hashes[f.id],name='blob-'+h+'.bin'
    if(names.has(name))continue
    waiting.files.push(await d.write(name,seal(dek,vault.file(key,f.id),'sync-blob/'+h)));names.add(name);still()
   }
   const old=waiting.files.find(f=>f.name==='state-'+st.device+'.bin')
   const sent=await d.write('state-'+st.device+'.bin',seal(dek,gzipSync(buffer(body)),'sync-state/'+st.device),old?.id);still()
   vault.putSealed(key,'sync',{...need(key),mine:sent.md5Checksum,pushed:print})
  }
  // Old file contents are removed a week after no device mentions them.
  const used=new Set([...Object.values(now.hashes)])
  for(const s of [body,...waiting.states]){for(const m of Object.values(s.marks))if(m.b)used.add(m.b);for(const c of Object.values(s.conflicts||{}))if(c.b)used.add(c.b)}
  for(const f of waiting.files){const h=f.name.match(blobName)?.[1];if(h&&!used.has(h)&&clock()-Date.parse(f.createdTime)>7*86400000)await d.remove(f.id)}
  still();vault.putSealed(key,'sync',{...need(key),last:clock()})
  return view(key)
 }
 function view(key){
  const st=load(key)
  if(!st)return {available:!!client(),on:false,conflicts:[]}
  const live=vault.load(key),find=c=>{const [k,id]=c.key.split('/');return live[k]?.find(x=>x.id===id)}
  return {available:!!client(),on:true,email:st.email,last:st.last||0,conflicts:Object.entries(st.conflicts).map(([id,c])=>({id,kind:c.key.split('/')[0],at:c.at,other:c.rec,now:find(c)})).filter(c=>c.now)}
 }
 /* Keep the current version, or put the other one back. Either way every device hears about it. */
 async function resolve(key,rev,id,use,still){
  const st=need(key),c=st.conflicts[id];check(c,'Mục này đã được chọn ở máy khác.',409)
  const files=new Map(),[kind,rid]=c.key.split('/')
  if(use&&c.b){const d=link(st),b=await blobOf(d,Buffer.from(st.dek,'base64'),await d.list(),c.b);still();files.set(rid,b)}
  const d=vault.load(key),conflicts={...st.conflicts};delete conflicts[id]
  let next=null
  if(use){check(d[kind].some(x=>x.id===rid),'Mục này đã bị xóa.',409);next={...d,[kind]:d[kind].map(x=>x.id===rid?c.rec:x)};validate(next)}
  vault.replace(key,rev,d,next,files,()=>vault.putSealed(key,'sync',{...st,conflicts,done:[...st.done,id]}))
  return {rev:vault.rev,data:vault.load(key),...view(key)}
 }
 async function off(key,erase){
  const st=need(key),d=link(st)
  if(erase){for(const f of (await d.list()).filter(f=>f.id!==st.headId))await d.remove(f.id);await d.remove(st.headId)}
  await d.revoke();vault.dropSealed('sync');forget()
  return {available:!!client(),on:false,conflicts:[]}
 }
 return {google,cancel:()=>{abort?.abort();pending=null},open:open_,reconnect,pending:()=>pending&&{email:pending.email,found:!!pending.head,recovery:!!pending.head?.rec},
  save:(key,st)=>vault.putSealed(key,'sync',st),fetch:fetch_,apply,push,view,resolve,off,forget,wrap}
}
