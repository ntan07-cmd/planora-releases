// Injected at build time, scoped to the same closure as the original UI.
const backend=(()=>{
 let token='',activity=0
 for(const type of ['keydown','pointerdown','wheel','input'])addEventListener(type,()=>{activity=Date.now()},{passive:true})
 setInterval(()=>{
  if(!token||!session||session.demo||Date.now()-activity>300000)return
  call('session',{}).catch(e=>{if(e.message.includes('Phiên đã hết hạn'))toast(e.message)})
 },240000)
 const frame=(info,files=[])=>{
  const meta=enc.encode(JSON.stringify(info)),len=new DataView(new ArrayBuffer(4))
  len.setUint32(0,meta.length)
  return new Blob([len,meta,...files],{type:'application/octet-stream'})
 }
 async function call(path,body,options={}){
  const headers={'X-NT-Client':'5'}
  if(token)headers.Authorization='Bearer '+token
  if(body!==undefined&&!(body instanceof Blob)){
   headers['Content-Type']='application/json';body=JSON.stringify(body)
  }
  let r
  try{r=await fetch('/api/'+path,{method:body===undefined?'GET':'POST',headers,body,keepalive:!!options.keepalive,signal:options.signal,credentials:'omit',redirect:'error',cache:'no-store'})}
  catch(e){if(options.signal?.aborted)throw e;throw Error('Mất kết nối với máy chủ trên Mac. Kiểm tra máy chủ rồi thử lại.')}
  if(!r.ok){const obj=await r.json().catch(()=>({}));throw Error(obj.error||'HTTP '+r.status)}
  return options.binary?r.blob():r.json()
 }
 function begin(r){
  token=r.token
  enter(r.data,{rev:r.rev,demo:false})
  if(r.ai){ai=r.ai;render()}
 }
 async function logout(){
  if(!token)return
  const old=token
  try{await call('logout',{},{keepalive:true})}catch{}finally{if(token===old)token=''}
 }
 addEventListener('pagehide',e=>{if(!e.persisted)logout()})
 const groups=['events','goals','transactions','bills','debts','notes','docs','folders','habits','sessions','cards','feeds','wallets','cats','courses','moods','moments','gifts']
 function diff(a,b){
  const changes={}
  for(const k of groups){
   const prior=new Map(a[k].map(x=>[x.id,x]))
   const put=[],order=b[k].map(x=>x.id)
   for(const x of b[k]){
    if(JSON.stringify(prior.get(x.id))!==JSON.stringify(x))put.push(x)
    prior.delete(x.id)
   }
   if(put.length||prior.size||order.some((id,i)=>id!==a[k][i]?.id))changes[k]={put,remove:[...prior.keys()],order}
  }
  if(JSON.stringify(a.budget)!==JSON.stringify(b.budget))changes.budget=b.budget
  if(JSON.stringify(a.look)!==JSON.stringify(b.look))changes.look=b.look
  if(JSON.stringify(a.prefs)!==JSON.stringify(b.prefs))changes.prefs=b.prefs
  return changes
 }
 return {
  status:async()=> (await call('status')).exists,
  open:async(password,exists)=>begin(await call(exists?'login':'setup',{password})),
  demo:async()=>{token=(await call('demo',{})).token},
  logout,
  send:(path,body)=>call(path,body),
  join:async b=>begin(await call('join',b)),
  recover:async b=>begin(await call('recover',b)),
  async commit(s,before,next,items){
   const files=Object.entries(items).filter(([,b])=>b!=null)
   const meta={rev:s.rev,changes:diff(before,next),files:files.map(([id,b])=>({id,size:b.size}))}
   const r=await call('changes',files.length?frame(meta,files.map(([,b])=>b)):meta)
   s.rev=r.rev;syncSoon()
  },
  calendar:url=>call('calendar',{url}),
  file:async f=>new Blob([await call('files/'+f.id,undefined,{binary:true})],{type:f.type}),
  async export(){
   const b=await call('backup',{rev:session.rev},{binary:true})
   download(b,'Planora-'+today()+'.ntvault')
  },
  async restore(file,password){
   if(busy)throw Error('Hãy đợi lưu xong.')
   busy=true
   try{begin(await call('restore',frame({password,rev:session?.rev||0},[file])))}
   finally{busy=false}
  },
  config:({key,model,provider,url,parse,auto,remember})=>call('ai/config',{key,model,provider,url,parse:!!parse,auto:!!auto,remember:!!remember}),
  disconnect:()=>call('ai/disconnect',{}),
  plan:(input,signal)=>call('ai/plan',session.demo?{input}:{rev:session.rev},{signal}),
  async quick(text){
   const ctrl=quickAbort=new AbortController()
   try{return await call('quick',{text,rev:session.rev,workspace:true},{signal:ctrl.signal})}
   finally{if(quickAbort===ctrl)quickAbort=null}
  }
 }
})()
const exportData=()=>backend.export(),importData=(file,pwd)=>backend.restore(file,pwd)

