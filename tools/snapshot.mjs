import {DatabaseSync,backup} from 'node:sqlite'
import {existsSync,chmodSync,mkdirSync,renameSync} from 'node:fs'
import {join} from 'node:path'
import {randomBytes} from 'node:crypto'
import {defaultDir} from '../server/index.mjs'
process.umask(0o077)
const file=join(defaultDir(),'workspace.sqlite')
if(!existsSync(file))throw Error('Chưa có kho để sao lưu.')
const dir=join(defaultDir(),'snapshots')
mkdirSync(dir,{mode:0o700,recursive:true})
const dst=join(dir,'Planora-'+new Date().toISOString().replace(/[:.]/g,'-')+'-'+randomBytes(3).toString('hex')+'.sqlite')
const tmp=dst+'.partial'
const db=new DatabaseSync(file,{readOnly:true})
try{
 if(!db.prepare('SELECT rev FROM workspace').get())throw Error('Kho đang trống.')
 await backup(db,tmp)
}finally{db.close()}
chmodSync(tmp,0o600)
const copy=new DatabaseSync(tmp,{readOnly:true})
try{
 if(copy.prepare('PRAGMA integrity_check').get()?.integrity_check!=='ok'||copy.prepare('PRAGMA foreign_key_check').get())throw Error('Bản sao chưa vượt qua kiểm tra.')
}finally{copy.close()}
renameSync(tmp,dst)
console.log(dst)
