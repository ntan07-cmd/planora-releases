import {test} from 'node:test'
import {strict as assert} from 'node:assert'
import {readFileSync} from 'node:fs'
import {readProfile} from '../desktop/profile.mjs'
const file=readFileSync('Planora-Island.html','utf8')
test('Island profile reads a bounded set of text values, rejects markup',()=>{
 const info=readProfile(file)
 assert.equal(info.name,'Minh An')
 assert.equal(readProfile(file.replace('"Minh An"','"<img src=x>"')),null)
 assert.equal(readProfile(file.replace('"Minh An"',JSON.stringify('a'.repeat(100)))),null)
 assert.equal(readProfile('<html></html>'),null)
})
test('Same island styles in the HTML and both desktop editions',()=>{
 const css=file.split('<style>')[1].split('</style>')[0]
 for(const target of ['darwin','win32']){
  const html=readFileSync('stage/'+target+'/app/public/index.html','utf8')
  // The published page only shares its scene and home styles, the app may add its own.
  const missing=css.split('\n').filter(line=>/meadow|scene|home|island|planet/i.test(line)&&!html.includes(line))
  assert.deepEqual(missing,[])
  assert(html.includes('if(!islandProfile)return windowsHome()'))
 }
})
