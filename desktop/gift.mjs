import {statSync,readFileSync} from 'node:fs'
import {resolve} from 'node:path'
const isPack=v=>typeof v==='string'&&/\.planora$/i.test(v)&&!v.startsWith('-')
// Windows passes the opened file as an argument, sometimes after its own switches.
export const packPath=(argv,cwd='.')=>{const v=argv.slice(1).findLast(isPack);return v?resolve(cwd,v):null}
// Only text crosses into the page, which checks every field before using it.
export function readGift(path){
 try{
  const s=statSync(path)
  if(isPack(path)&&s.isFile()&&s.size<=6*1024*1024)return readFileSync(path,'utf8')
 }catch{}
 return ''
}
