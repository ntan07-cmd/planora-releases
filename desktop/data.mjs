import {DatabaseSync,backup} from 'node:sqlite'
import {join} from 'node:path'
import {existsSync,readdirSync,mkdirSync,readFileSync,renameSync,writeFileSync,rmSync,chmodSync,cpSync} from 'node:fs'
import {randomUUID} from 'node:crypto'
export async function copyDb(src,dst){
 const db=new DatabaseSync(src,{readOnly:true})
 const tmp=dst+'.'+randomUUID()+'.partial'
 try{
  try{await backup(db,tmp)}finally{db.close()}
  const test=new DatabaseSync(tmp,{readOnly:true})
  try{
   if(test.prepare('PRAGMA integrity_check').get().integrity_check!=='ok'||test.prepare('PRAGMA foreign_key_check').get())throw Error('Invalid backup')
   test.prepare('SELECT rev FROM workspace').get()
  }finally{test.close()}
  chmodSync(tmp,0o600)
  renameSync(tmp,dst)
 }finally{for(const end of ['','-wal','-shm'])rmSync(tmp+end,{force:true})}
}
function hasWorkspace(file){
 if(!existsSync(file))return false
 const db=new DatabaseSync(file,{readOnly:true})
 try{return !!db.prepare('SELECT rev FROM workspace').get()}catch{return false}finally{db.close()}
}
export function storage(dir){
 mkdirSync(dir,{recursive:true,mode:0o700})
 const file=join(dir,'workspace.sqlite'),home=join(dir,'homepage.html')
 const hasHome=()=>existsSync(home)
 const readHome=()=>readFileSync(home)
 function install(text){
  if(typeof text!=='string'||Buffer.byteLength(text)>16*1024*1024||!/<html[\s>]/i.test(text)||!/<\/html\s*>/i.test(text)||text.includes('\0'))throw Error('Tệp HTML không hợp lệ.')
  const tmp=home+'.'+randomUUID()+'.tmp'
  try{
   writeFileSync(tmp,text,{mode:0o600,flag:'wx',flush:true})
   if(hasHome())cpSync(home,home+'.previous')
   renameSync(tmp,home)
  }finally{rmSync(tmp,{force:true})}
 }
 async function snapshot(dst=join(dir,'snapshots',new Date().toISOString().replace(/[:.]/g,'-')+'-'+randomUUID().slice(0,8))){
  mkdirSync(dst,{recursive:true,mode:0o700})
  if(existsSync(file))await copyDb(file,join(dst,'workspace.sqlite'))
  if(hasHome())cpSync(home,join(dst,'homepage.html'))
  return dst
 }
 // One automatic copy per day, keeping the last seven. Manual and update copies are never removed.
 async function daily(date=new Date()){
  if(!hasWorkspace(file))return
  const base=join(dir,'snapshots','auto'),name=date.toLocaleDateString('sv-SE'),dst=join(base,name)
  if(existsSync(dst))return
  await snapshot(dst)
  const old=readdirSync(base).filter(n=>/^\d{4}-\d\d-\d\d$/.test(n)).sort().slice(0,-7)
  for(const n of old)rmSync(join(base,n),{recursive:true,force:true})
  return dst
 }
 return {file,hasHome,readHome,install,snapshot:()=>snapshot(),daily}
}
