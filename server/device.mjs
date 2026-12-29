import {randomBytes} from 'node:crypto'
import {check,revision,Problem} from './validation.mjs'
import {derive,unseal} from './format.mjs'

// Installed apps only. The protected key is never returned to the renderer.
// Login and restore can enroll a replacement local key after a device change.
export function attachDevice(vault,device){
 const db=vault.db
 db.exec('CREATE TABLE IF NOT EXISTS local_profile (id INTEGER PRIMARY KEY CHECK (id=1), username TEXT NOT NULL, wrapped BLOB, salt BLOB NOT NULL) STRICT')
 const profile=()=>db.prepare('SELECT username,wrapped,salt FROM local_profile WHERE id=1').get()
 const put=(name,wrapped,salt)=>db.prepare('INSERT OR REPLACE INTO local_profile VALUES(1,?,?,?)').run(name,wrapped,salt)
 function name(input){
  const val=profile()?.username||input?.trim?.()||device.defaultUsername
  check(typeof val==='string'&&val.length>0&&val.length<=48&&!/[\x00-\x1f<>]/.test(val),'Tên đăng nhập cần có từ 1 đến 48 ký tự.')
  return val
 }
 function status(){
  const p=profile()
  return {username:p?.username||'',canReset:!!p?.wrapped}
 }
 function enroll(account,username){
  const head=vault.q.head.get()
  revision(head.rev,account.rev)
  let wrapped=null
  try{wrapped=device.protect(account.key)}catch{}
  const old=profile()
  if(!wrapped&&old&&Buffer.from(old.salt).equals(head.salt))wrapped=old.wrapped
  put(username,wrapped,head.salt)
  return {...account,...status()}
 }
 let pending=false
 async function reset(password){
  const p=profile(),head=vault.q.head.get()
  check(!pending,'Đang xác minh. Vui lòng đợi.',409)
  check(p?.wrapped&&head&&Buffer.from(p.salt).equals(head.salt),'Chưa thiết lập khôi phục trên máy này. Cần đăng nhập bằng mật khẩu cũ trước.',409)
  pending=true
  let oldKey,key
  try{
   check(await device.verify(),'Chưa xác minh được chủ máy. Kiểm tra xác thực hệ điều hành hoặc thử lại.',403)
   oldKey=device.unprotect(p.wrapped)
   check(Buffer.isBuffer(oldKey)&&oldKey.length===32,'Không mở được khóa trên máy.',403)
   const salt=randomBytes(16)
   key=await derive(password,salt)
   const wrapped=device.protect(key)
   check(wrapped?.length,'Không lưu được khóa mới.',500)
   revision(vault.rev,head.rev)
   const data=vault.load(oldKey)
   await device.snapshot()
   vault.atomic(head.rev,()=>{
    // Keep file references and content while replacing the key atomically.
    const parts=new Map()
    try{
     for(const f of data.docs)parts.set(f.id,vault.file(oldKey,f.id))
     vault.write(key,salt,head.rev+1,data,null,parts)
     put(p.username,wrapped,salt)
    }finally{for(const b of parts.values())b.fill(0)}
   })
   return {key,data,rev:head.rev+1,...status()}
  }catch(e){
   key?.fill(0)
   if(e instanceof Problem)throw e
   throw new Problem(403,'Không thể xác minh hoặc mở khóa trên máy. Kho cũ vẫn được giữ nguyên.')
  }finally{oldKey?.fill(0);pending=false}
 }
 // Optional. The API key is encrypted by the operating system. It never enters a .ntvault export, and a local database copy only opens under the same OS account.
 db.exec('CREATE TABLE IF NOT EXISTS local_ai (id INTEGER PRIMARY KEY CHECK (id=1), wrapped BLOB NOT NULL) STRICT')
 const dropAI=()=>db.prepare('DELETE FROM local_ai').run()
 function saveAI(cfg){
  if(!cfg)return dropAI()
  let wrapped
  try{wrapped=device.protect(Buffer.from(JSON.stringify(cfg)))}catch{throw new Problem(409,'Kho khóa của hệ điều hành chưa sẵn sàng. Bỏ chọn ghi nhớ để dùng trong phiên này.')}
  db.prepare('INSERT OR REPLACE INTO local_ai VALUES(1,?)').run(wrapped)
 }
 function loadAI(){
  const row=db.prepare('SELECT wrapped FROM local_ai').get()
  if(!row)return null
  try{return JSON.parse(device.unprotect(row.wrapped).toString())}catch{dropAI();return null}
 }
 return {status,enroll,name,reset,saveAI,loadAI}
}
