import {randomBytes} from 'node:crypto'
import {check,revision,Problem} from './validation.mjs'
import {derive,seal,unseal} from './format.mjs'

/* Recovery code: 25 characters, 125 random bits. The vault only stores its own key wrapped by the code. */
const letters='0123456789ABCDEFGHJKMNPQRSTVWXYZ'
export function newCode(){
 let bits=0n;for(const b of randomBytes(16))bits=bits<<8n|BigInt(b)
 return Array.from({length:25},(_,i)=>letters[Number(bits>>BigInt(i*5)&31n)]).join('').replace(/.{5}(?=.)/g,'$&-')
}
export function cleanCode(v){
 const c=String(v??'').toUpperCase().replace(/[^0-9A-Z]/g,'').replace(/O/g,'0').replace(/[IL]/g,'1')
 check(c.length===25&&[...c].every(x=>letters.includes(x)),'Mã khôi phục gồm 25 ký tự. Hãy kiểm tra lại.')
 return c
}
const box=(kek,salt,secret,label)=>({salt:salt.toString('base64'),key:seal(kek,secret,label).toString('base64')})
// The code's key is kept encrypted by the vault key, so it can follow a password change.
const codeKey=(vault,key)=>{const r=vault.getSealed(key,'recovery');return r&&{kek:Buffer.from(r.kek,'base64'),salt:Buffer.from(r.salt,'base64')}}
export const cloudRecovery=(vault,key)=>dek=>{const r=codeKey(vault,key);return r&&box(r.kek,r.salt,dek,'sync-key')}
export async function createRecovery(vault,key,still){
 const code=newCode(),salt=randomBytes(16),kek=await derive(cleanCode(code),salt)
 try{
  still()
  const st=vault.getSealed(key,'sync')
  vault.atomic(vault.rev,()=>{
   vault.putSealed(key,'recovery',{kek:kek.toString('base64'),salt:salt.toString('base64')})
   vault.recovery=box(kek,salt,key,'vault-key')
   if(st)vault.putSealed(key,'sync',{...st,rewrap:{...st.rewrap,rec:box(kek,salt,Buffer.from(st.dek,'base64'),'sync-key')}})
  })
  return code
 }finally{kek.fill(0)}
}
export async function openRecovery(vault,code){
 const r=vault.recovery;check(r,'Kho này chưa có mã khôi phục.',409)
 const kek=await derive(cleanCode(code),Buffer.from(r.salt,'base64'))
 try{return unseal(kek,Buffer.from(r.key,'base64'),'vault-key')}catch{throw new Problem(401,'Mã khôi phục chưa đúng.')}finally{kek.fill(0)}
}
/* Change the vault key. Records, files, the recovery code and the sync connection all move together. */
export async function rekey(vault,oldKey,password,{snapshot,wrap,also}={}){
 const head=vault.q.head.get(),salt=randomBytes(16),key=await derive(password,salt)
 try{
  const st=vault.getSealed(oldKey,'sync'),pass=st&&wrap?await wrap(Buffer.from(st.dek,'base64'),password):null
  const extra=also?.(key)
  revision(vault.rev,head.rev)
  const data=vault.load(oldKey)
  await snapshot?.()
  vault.atomic(head.rev,()=>{
   const parts=new Map()
   try{
    for(const f of data.docs)parts.set(f.id,vault.file(oldKey,f.id))
    vault.write(key,salt,head.rev+1,data,null,parts)
    const code=codeKey(vault,oldKey)
    vault.resealAll(oldKey,key)
    if(code)vault.recovery=box(code.kek,code.salt,key,'vault-key')
    else vault.recovery=null
    // Records were written again, so remembered file marks are refreshed on the next sync.
    if(st)vault.putSealed(key,'sync',{...st,blobs:{},rewrap:{...st.rewrap,...(pass?{pass}:{})}})
    extra?.(salt)
   }finally{for(const b of parts.values())b.fill(0)}
  })
  return {key,data,rev:head.rev+1}
 }catch(e){key.fill(0);throw e}
}
