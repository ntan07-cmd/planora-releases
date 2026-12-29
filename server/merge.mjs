import {createHash} from 'node:crypto'
import {groups} from './validation.mjs'
import {emptyData,roots} from './shared.mjs'

// Every record carries a version vector, one counter per device. A vector that covers another is newer;
// two that do not cover each other were edited apart. All rules below give the same result on every device.
export const singles=['budget','prefs','look']
const quiet=new Set(['feeds','cards',...singles])
const stable=v=>JSON.stringify(v,(_k,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,x[k]])):x)
export const digest=v=>createHash('sha256').update(typeof v==='string'||Buffer.isBuffer(v)?v:stable(v)).digest('hex').slice(0,32)
const keyOf=(kind,id)=>kind+'/'+id
const join=(a,b)=>{const out={...a};for(const [k,n] of Object.entries(b))out[k]=Math.max(out[k]||0,n);return out}
const covers=(a,b)=>Object.entries(b).every(([k,n])=>(a[k]||0)>=n)
const bump=(m,device,now)=>({v:{...m?.v,[device]:(m?.v[device]||0)+1},t:Math.max(now,(m?.t||0)+1)})

export function entries(d){
 const out=new Map()
 for(const k of groups)for(const x of d[k])out.set(keyOf(k,x.id),x)
 for(const k of singles)out.set(keyOf('one',k),d[k])
 return out
}
let untouched
function isDefault(key,h){
 untouched??=new Map([...entries(emptyData())].map(([k,x])=>[k,digest(x)]))
 return untouched.get(key)===h
}
/* Notice what changed on this device since the last pass. blobs: file id -> fingerprint of its content. */
export function index(d,marks,device,now,blobs={}){
 const next={},live=entries(d)
 for(const [key,x] of live){
  const old=marks[key],b=key.startsWith('docs/')?blobs[x.id]:undefined,h=digest(b?stable(x)+b:x)
  if(old&&!old.x&&old.h===h)next[key]=old
  // A brand-new workspace must never win over real content from another device.
  else if(!old&&isDefault(key,h))next[key]={v:{},t:0,h}
  else next[key]={...bump(old,device,now),h,...(b?{b}:{})}
 }
 for(const [key,m] of Object.entries(marks))if(!live.has(key))next[key]=m.x?m:{...bump(m,device,now),x:1}
 return next
}
const without=(x,...ks)=>stable({...x,...Object.fromEntries(ks.map(k=>[k,0]))})
// Ticks made on two devices are added together instead of one side being dropped.
function blend(kind,win,lose){
 if(kind==='habits'){
  const log={...lose.log};for(const [d,n] of Object.entries(win.log))log[d]=Math.max(log[d]||0,n)
  return {rec:{...win,log},clash:without(win,'log')!==without(lose,'log')}
 }
 if(kind==='events'&&(win.repeat||lose.repeat)){
  const rec={...win};for(const k of ['doneOn','skip']){const all=[...new Set([...(win[k]||[]),...(lose[k]||[])])].sort();if(all.length)rec[k]=all}
  return {rec,clash:without(win,'doneOn','skip')!==without(lose,'doneOn','skip')}
 }
 return {rec:win,clash:!quiet.has(kind)}
}
/* Pure. remotes: [{data,marks,conflicts,done}]. */
export function merge(local,remotes){
 const have=entries(local.data),marks={...local.marks},conflicts={...local.conflicts},done=new Set(local.done),touched=new Set()
 const order=Object.fromEntries(groups.map(k=>[k,local.data[k].map(x=>x.id)]))
 for(const r of remotes){
  const theirs=entries(r.data)
  for(const id of r.done||[])done.add(id)
  Object.assign(conflicts,r.conflicts)
  for(const [key,rm] of Object.entries(r.marks)){
   const lm=marks[key],x=theirs.get(key),kind=key.split('/')[0]
   if(!rm.x&&x===undefined)continue
   const take=m=>{marks[key]=m;touched.add(key);if(m.x)have.delete(key);else have.set(key,x)}
   if(!lm){take(rm);continue}
   const ahead=covers(lm.v,rm.v),behind=covers(rm.v,lm.v)
   if(ahead&&!behind)continue
   if(behind&&!ahead){take(rm);continue}
   if(!!lm.x===!!rm.x&&(lm.x||lm.h===rm.h)){marks[key]={...(lm.t>=rm.t?lm:rm),v:join(lm.v,rm.v)};continue}
   const v=join(lm.v,rm.v)
   // An edit made elsewhere wins over a deletion.
   if(lm.x){take({...rm,v});continue}
   if(rm.x){marks[key]={...lm,v};continue}
   const mine=lm.t!==rm.t?lm.t>rm.t:lm.h>rm.h,[win,wm,lose,lh]=mine?[have.get(key),lm,x,rm]:[x,rm,have.get(key),lm]
   const {rec,clash}=ahead&&behind?{rec:win,clash:false}:blend(kind,win,lose)
   const h=rec===win?wm.h:digest(rec)
   marks[key]={...wm,v,h};touched.add(key);have.set(key,rec)
   // The older version waits in a list for the user to choose. For a file, b names its content in the cloud.
   if(clash){const id=digest(key+lh.h).slice(0,24);conflicts[id]={key,rec:lose,at:Math.max(lm.t,rm.t),...(lh.b?{b:lh.b}:{})}}
  }
  // Put new records next to the neighbour they had on the other device.
  for(const k of groups){
   const list=order[k],known=new Set(list);let prev=-1
   for(const {id} of r.data[k]){
    if(known.has(id)){const at=list.indexOf(id);if(at>prev)prev=at}
    else if(have.has(keyOf(k,id))){list.splice(++prev,0,id);known.add(id)}
   }
  }
 }
 const data={...local.data}
 for(const k of groups){
  const rows=order[k].map(id=>have.get(keyOf(k,id))).filter(Boolean)
  data[k]=rows.length===local.data[k].length&&rows.every((x,i)=>x===local.data[k][i])?local.data[k]:rows
 }
 for(const k of singles)data[k]=have.get('one/'+k)??local.data[k]
 for(const r of remotes)if(r.data.start<data.start)data.start=r.data.start
 for(const id of Object.keys(conflicts))if(done.has(id)||marks[conflicts[id].key]?.x)delete conflicts[id]
 repair(data,[local,...remotes])
 return {data,marks,conflicts,done:[...done].slice(-3000),touched}
}
/* Two valid workspaces can combine into an invalid one, for example a payment for a debt removed elsewhere. */
function repair(d,sources){
 const home='personal'
 const ids=new Map(d.folders.map(f=>[f.id,f])),fixed=new Set(roots.map(r=>r[0]))
 const settle=f=>{const seen=new Set([f.id]);let p=f.parent;while(p){if(seen.has(p)||!ids.has(p))return false;seen.add(p);p=ids.get(p).parent}return true}
 const swap=(k,f)=>{const rows=d[k].map(f);if(rows.some((x,i)=>x!==d[k][i]))d[k]=rows}
 swap('folders',f=>{if(fixed.has(f.id)||settle(f))return f;const g={...f,parent:home};ids.set(f.id,g);return g})
 swap('docs',f=>!f.parent||ids.has(f.parent)?f:{...f,parent:home})
 const find=(k,id)=>{for(const s of sources){const x=s.data[k].find(x=>x.id===id);if(x)return x}}
 for(const t of d.transactions){
  const k=t.type==='repay'?'debts':t.type==='bill'?'bills':''
  if(k&&!d[k].some(x=>x.id===t.ref)){const x=find(k,t.ref);if(x)d[k]=[...d[k],x]}
 }
 // Both devices may have paid the same thing. Money already spent stays in the log as an ordinary expense.
 const paid=new Map(),plain=new Set(),src=new Map([...d.debts,...d.bills].map(x=>[x.id,x]))
 const months=(a,b)=>(+b.slice(0,4)-+a.slice(0,4))*12+(+b.slice(5,7)-+a.slice(5,7))
 for(const t of d.transactions.filter(t=>['repay','bill'].includes(t.type)).sort((a,b)=>a.date.localeCompare(b.date)||a.id.localeCompare(b.id))){
  const s=src.get(t.ref),sum=(paid.get(t.ref)||0)+t.amount
  if(!s||t.date<s.date||sum>s.amount*(s.repeat?months(s.date,t.date)+1:1))plain.add(t.id);else paid.set(t.ref,sum)
 }
 if(plain.size)d.transactions=d.transactions.map(t=>{if(!plain.has(t.id))return t;const {ref,...x}=t;return {...x,type:'expense'}})
}
