import {DatabaseSync} from 'node:sqlite'
import {randomBytes} from 'node:crypto'
import {mkdirSync,chmodSync} from 'node:fs'
import {join} from 'node:path'
import {emptyData} from './shared.mjs'
import {Problem,check,groups,revision,applyDelta,validate} from './validation.mjs'
import {derive,buffer,seal,unseal,json,vaultParts,restoreParts} from './format.mjs'

export class Vault{
 constructor(dir){
  mkdirSync(dir,{recursive:true,mode:0o700})
  const file=join(dir,'workspace.sqlite')
  this.db=new DatabaseSync(file)
  chmodSync(file,0o600)
  const schema=this.db.prepare('PRAGMA user_version').get().user_version
  if(schema>2)throw Error('Cần phiên bản phần mềm mới hơn để mở dữ liệu.')
  this.db.exec(`PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;
   PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; PRAGMA trusted_schema=OFF;
   CREATE TABLE IF NOT EXISTS workspace (
    singleton INTEGER PRIMARY KEY CHECK(singleton=1),rev INTEGER NOT NULL,
    salt BLOB NOT NULL, catalog BLOB NOT NULL
   ) STRICT;
   CREATE TABLE IF NOT EXISTS records (
    id TEXT PRIMARY KEY, kind TEXT NOT NULL, payload BLOB NOT NULL
   ) STRICT;
   CREATE TABLE IF NOT EXISTS files (
    id TEXT PRIMARY KEY REFERENCES records(id) ON DELETE CASCADE, payload BLOB NOT NULL
   ) STRICT;
   CREATE TABLE IF NOT EXISTS sealed (
    name TEXT PRIMARY KEY, payload BLOB NOT NULL
   ) STRICT;
   CREATE TABLE IF NOT EXISTS recovery (
    id INTEGER PRIMARY KEY CHECK(id=1), body TEXT NOT NULL
   ) STRICT;
   PRAGMA user_version=2;`)
  const stmt=sql=>this.db.prepare(sql)
  this.q={
   head:stmt('SELECT rev,salt,catalog FROM workspace'),
   info:stmt('SELECT rev FROM workspace'),
   write:stmt('INSERT OR REPLACE INTO workspace VALUES (1,?,?,?)'),
   put:stmt('INSERT INTO records VALUES(?,?,?) ON CONFLICT(id) DO UPDATE SET payload=excluded.payload,kind=excluded.kind'),
   del:stmt('DELETE FROM records WHERE id=?'),
   list:stmt('SELECT * FROM records'),
   blob:stmt('SELECT payload FROM files WHERE id=?'),
   putBlob:stmt('INSERT OR REPLACE INTO files VALUES(?,?)'),
   tail:stmt('SELECT hex(substr(payload,-16)) AS tag FROM files WHERE id=?'),
   box:stmt('SELECT payload FROM sealed WHERE name=?'),
   boxes:stmt('SELECT name,payload FROM sealed'),
   putBox:stmt('INSERT OR REPLACE INTO sealed VALUES(?,?)'),
   delBox:stmt('DELETE FROM sealed WHERE name=?'),
   code:stmt('SELECT body FROM recovery'),
   putCode:stmt('INSERT OR REPLACE INTO recovery VALUES(1,?)'),
   delCode:stmt('DELETE FROM recovery')
  }
 }
 get rev(){return this.q.info.get()?.rev||0}
 close(){this.db.close()}
 // Small values that belong to this device, encrypted by the vault key and never part of a backup file.
 getSealed(key,name){const row=this.q.box.get(name);if(!row)return null;try{return json(unseal(key,row.payload,'sealed/'+name))}catch{return null}}
 putSealed(key,name,value){this.q.putBox.run(name,seal(key,buffer(value),'sealed/'+name))}
 dropSealed(name){this.q.delBox.run(name)}
 resealAll(from,to){for(const {name} of this.q.boxes.all()){const v=this.getSealed(from,name);if(v)this.putSealed(to,name,v);else this.dropSealed(name)}}
 get recovery(){const r=this.q.code.get();return r?JSON.parse(r.body):null}
 set recovery(v){if(v)this.q.putCode.run(JSON.stringify(v));else this.q.delCode.run()}
 tag(id){return this.q.tail.get(id)?.tag||''}
 // Swap in a merged workspace. Unchanged records are the same objects, so only real changes are written.
 replace(key,expected,before,next,files,also){
  return this.atomic(expected,()=>{
   if(next){const head=this.q.head.get();this.write(key,head.salt,expected+1,next,before,files)}
   also?.()
  })
 }
 atomic(expected,fn){
  this.db.exec('BEGIN IMMEDIATE')
  try{
   revision(this.rev,expected)
   const result=fn()
   this.db.exec('COMMIT')
   return result
  }catch(e){this.db.exec('ROLLBACK');throw e}
 }
 load(key,head=this.q.head.get()){
  let catalog
  try{catalog=json(unseal(key,head.catalog,'catalog/'+head.rev))}
  catch{throw new Problem(401,'Sai mật khẩu hoặc kho dữ liệu không mở được.')}
  const d={start:catalog.start,budget:catalog.budget,prefs:catalog.prefs||{},look:catalog.look||{}}
  const table=new Map(this.q.list.all().map(o=>[o.id,o]))
  for(const k of groups){
   d[k]=(catalog[k]||[]).map(id=>{
    const row=table.get(id)
    check(row?.kind===k,'Thiếu bản ghi trong kho.',500)
    const record=json(unseal(key,row.payload,k+'/'+id))
    check(record.id===id,'Mã bản ghi không khớp.',500)
    return record
   })
  }
  return validate(d)
 }
 write(key,salt,rev,d,previous,files,encrypted=false){
  const catalog={start:d.start,budget:d.budget,prefs:d.prefs||{},look:d.look||{}}
  if(!previous)this.db.exec('DELETE FROM records')
  for(const k of groups){
   const ids=new Set(d[k].map(x=>x.id))
   catalog[k]=[...ids]
   if(previous)for(const x of previous[k])if(!ids.has(x.id))this.q.del.run(x.id)
  }
  for(const k of groups){
   const old=new Map((previous?.[k]||[]).map(o=>[o.id,o]))
   for(const x of d[k]){
    if(old.get(x.id)!==x)this.q.put.run(x.id,k,seal(key,buffer(x),k+'/'+x.id))
   }
  }
  for(const [id,b] of files)this.q.putBlob.run(id,encrypted?b:seal(key,b,id))
  this.q.write.run(rev,salt,seal(key,buffer(catalog),'catalog/'+rev))
 }
 async setup(password){
  revision(this.rev,0)
  const salt=randomBytes(16),key=await derive(password,salt),data=emptyData()
  try{this.atomic(0,()=>this.write(key,salt,1,data,null,new Map()))}
  catch(e){key.fill(0);throw e}
  return {key,rev:1,data}
 }
 async login(password){
  const head=this.q.head.get()
  check(head,'Chưa tạo không gian cá nhân.',409)
  const key=await derive(password,head.salt)
  try{
   revision(this.rev,head.rev)
   const data=this.load(key,head)
   return {key,rev:head.rev,data}
  }catch(e){key.fill(0);throw e}
 }
 commit(key,expected,changes,files){
  return this.atomic(expected,()=>{
   const head=this.q.head.get()
   const before=this.load(key,head),d=applyDelta(before,changes,files)
   this.write(key,head.salt,expected+1,d,before,files)
   return {rev:expected+1}
  })
 }
 file(key,id){
  const row=this.q.blob.get(id)
  check(row,'Không tìm thấy tệp.',404)
  return unseal(key,row.payload,id)
 }
 backup(key,expected){
  const head=this.q.head.get()
  revision(head.rev,expected)
  const d=this.load(key,head)
  const bytes=d.docs.map(f=>{
   const part=this.q.blob.get(f.id)?.payload
   check(part&&part.length===f.size+28,'Kho bị thiếu tệp. Chưa tạo bản sao.',500)
   unseal(key,part,f.id).fill(0)
   return part
  })
  revision(this.rev,expected)
  return vaultParts(key,head.salt,d,bytes)
 }
 async restore(expected,password,bytes,stillAuthorized){
  revision(this.rev,expected)
  const {key,data,salt,files}=await restoreParts(bytes,password)
  try{
   stillAuthorized()
   this.atomic(expected,()=>{
    this.write(key,salt,expected+1,data,null,files,true)
    // The restored vault has its own key. The recovery code and sync connection must be set up again.
    this.db.exec('DELETE FROM sealed; DELETE FROM recovery')
   })
   return {key,data,rev:expected+1}
  }catch(e){key.fill(0);throw e}
 }
}
