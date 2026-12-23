// Validate what the installer actually carries, without launching untrusted binaries.
import {channelInfo} from '../desktop/channels.mjs'
import {readFileSync,existsSync,openSync,readSync,closeSync} from 'node:fs'
import {resolve,join,dirname} from 'node:path'
import assert from 'node:assert/strict'
const [main,filename]=process.argv.slice(2)
const root=resolve(dirname(main),'..')
const runtime=resolve(root,'../..')
const version=JSON.parse(readFileSync(new URL('../package.json',import.meta.url))).version
const info=channelInfo(process.env.PLANORA_CHANNEL,version,Number(process.env.PLANORA_BUILD))
const actual=JSON.parse(readFileSync(join(root,'package.json')))
const mac=filename.endsWith('.dmg')
const arm=filename.endsWith('-arm64.exe')
const suffix=mac?'-Mac-arm64.dmg':arm?'-Windows-arm64.exe':'-Windows-x64.exe'
assert.equal(filename,info.assetPrefix+suffix)
for(const [key,value] of Object.entries({...info,edition:mac?'darwin':'win32',main:'desktop/main.mjs'}))
 assert.equal(actual[key],value,key+' in '+filename)
assert.equal(existsSync(join(root,'demo.html')),info.channel==='dev')
const binary=mac?join(runtime,'MacOS',info.productName):join(runtime,info.productName+'.exe')
for(const path of [binary,join(root,'native',mac?'verify':'verify.exe'),join(root,'native',mac?'update':'update.exe')]){
 const fd=openSync(path)
 const bytes=Buffer.alloc(4096)
 try{readSync(fd,bytes)}finally{closeSync(fd)}
 if(mac){
  assert.equal(bytes.readUInt32LE(0),0xfeedfacf,path)
  assert.equal(bytes.readUInt32LE(4),0x0100000c,path)
 }else{
  assert.equal(bytes.readUInt16LE(0),0x5a4d,path)
  const pos=bytes.readUInt32LE(60)
  assert.equal(bytes.readUInt32LE(pos),0x4550,path)
  assert.equal(bytes.readUInt16LE(pos+4),arm?0xaa64:0x8664,path)
 }
}
console.log(filename,info.versionLabel,'metadata and architecture OK')
