// Exercise the DMG, ditto, code signature and actual atomic replacement on a temporary installation.
import {mkdtemp,mkdir,readFile,writeFile,rm,readdir} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import assert from 'node:assert/strict'
import {installMac} from '../desktop/update.mjs'
const root=await mkdtemp(join(tmpdir(),'Planora QA '))
const bundle=join(root,'Planora.app')
const version=JSON.parse(await readFile('package.json')).version
const helper=resolve('dist/runtime-darwin-arm64/Planora.app/Contents/Resources/app/native/update')
try{
 await mkdir(bundle)
 await writeFile(join(bundle,'before'),'previous')
 const exe=await installMac({file:resolve('dist/Planora-Mac-arm64.dmg'),version,helper,bundle,folder:root})
 assert.equal(exe,join(bundle,'Contents/MacOS/Planora'))
 const previous=(await readdir(root)).find(f=>f.startsWith('.planora-'))
 assert.equal(await readFile(join(root,previous,'Planora.app/before'),'utf8'),'previous')
 assert.equal(JSON.parse(await readFile(join(bundle,'Contents/Resources/app/package.json'))).version,version)
 console.log('macOS DMG install + atomic replacement OK')
}finally{
 // Do not remove a directory if the test DMG is still mounted.
 if(!(await readdir(join(root,'volume')).catch(()=>[])).length)await rm(root,{recursive:true,force:true})
}
