import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync,writeFileSync,mkdirSync} from 'node:fs'
import {packPath,readGift} from '../desktop/gift.mjs'
import {join,resolve} from 'node:path'
import {tmpdir} from 'node:os'
import {Vault} from '../server/vault.mjs'
import {lookOk,safeTone,momentDates,momentFacts,readPack,mergePack,lunarOf,emptyData,sample,reminders,today} from '../server/shared.mjs'
import {validate,applyDelta} from '../server/validation.mjs'
import {readWelcome} from '../desktop/profile.mjs'
const id=n=>String(n).padStart(24,'a'),pic='data:image/jpeg;base64,/9j/4AAQ'
const moment=(date,extra={})=>({id:id(1),name:'Ngày',date,kind:'yearly',lunar:false,color:'#cf4d7c',icon:'Heart',note:'',...extra})
const pack=(extra={})=>({planora:'look',v:1,to:'Lan',from:'An',letter:'Chúc mừng',look:{accent:'#cf4d7c',hello:'Thương'},moments:[moment('2020-05-04')],...extra})
test('A look accepts plain choices and refuses anything that could run or leak',()=>{
 assert(lookOk({}));assert(lookOk({accent:'#12ab9F',scene:'cover',cover:pic,avatar:pic,nav:['cal','notes'],cards:['money'],text:'large',corner:'round',name:'Lan'}))
 for(const bad of [{accent:'red;x:url(//a)'},{scene:'cover'},{cover:'https://example.com/a.png'},{cover:'data:image/svg+xml;base64,PHN2Zz4='},{cover:"data:image/png;base64,AA==')"},{avatar:'data:image/png;base64,'+'A'.repeat(90001)},{nav:[]},{nav:['cal','cal']},{nav:['homebase']},{cards:['x']},{name:'a'.repeat(49)},{script:'x'},{constructor:'x'}])
  assert(!lookOk(bad),JSON.stringify(bad).slice(0,60))
 assert(!lookOk(null)&&!lookOk([]))
})
test('Every accent becomes dark enough for white text',()=>{
 const lum=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(v=>v<=.03928?v/12.92:((v+.055)/1.055)**2.4).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0)
 for(const h of ['#ffffff','#ffee00','#c9902d','#1b9a79','#000000','#3f83d0'])assert(1.05/(lum(safeTone(h))+.05)>=4.5,h)
 assert.equal(safeTone('#123e34'),'#123e34')
})
test('Special days: solar, leap day, lunar, elapsed and one-time',()=>{
 assert.deepEqual(momentDates(moment('2000-02-29'),'2026-01-01','2028-12-31').map(x=>x.date),['2026-02-28','2027-02-28','2028-02-29'])
 assert.equal(momentDates(moment('2000-02-29'),'2028-01-01','2028-12-31')[0].text,'28 năm')
 const born='1974-03-20',l=lunarOf(born),all=momentDates(moment(born,{lunar:true}),'2026-01-01','2027-12-31')
 assert.equal(all.length,2);for(const x of all){const y=lunarOf(x.date);assert.deepEqual([y.day,y.month],[l.day,l.month])}
 const since=moment('2026-01-01',{kind:'since'})
 assert.deepEqual(momentDates(since,'2026-04-01','2026-08-01').map(x=>[x.date,x.text]),[['2026-04-11','100 ngày'],['2026-07-20','200 ngày']])
 assert.equal(momentFacts(since,'2026-04-10').passed,99)
 const once=moment('2026-06-10',{kind:'once'})
 assert.equal(momentFacts(once,'2026-06-01').left,9);assert.equal(momentFacts(once,'2026-06-11').next,null)
 assert.equal(momentFacts(moment('2030-05-04'),'2026-01-01').next.date,'2030-05-04')
})
test('Special days remind the day before and the same morning, unless switched off',()=>{
 const d=emptyData();d.moments=[moment('2020-06-10')]
 const from=Date.parse('2026-06-08T20:00:00Z'),list=reminders(d,from)
 assert.deepEqual(list.map(x=>x.body),['Ngày mai · 6 năm','Hôm nay · 6 năm']);assert.equal(list[0].open,'moment:'+id(1))
 d.prefs.moments=false;assert.equal(reminders(d,from).length,0)
})
test('A gift pack is strict, keeps the receiver data and layout, and can be updated',()=>{
 assert.doesNotThrow(()=>readPack(pack()))
 for(const bad of [{v:2},{html:'<script>'},{moments:[{...moment('2020-05-04'),run:'x'}]},{moments:[moment('2020-13-04')]},{moments:[moment('2020-05-04'),moment('2020-05-04')]},{moments:[moment('2020-05-04',{icon:'x'.repeat(40)})]},{look:{cover:'javascript:1'}},{letter:'a'.repeat(3001)}])
  assert.throws(()=>readPack(pack(bad)),/không đúng định dạng/)
 const d=sample();d.look={nav:['finance'],text:'large',cover:pic,scene:'cover'}
 const events=structuredClone(d.events);mergePack(d,pack());validate(d)
 assert.deepEqual(d.events,events);assert.deepEqual(d.look,{nav:['finance'],text:'large',accent:'#cf4d7c',hello:'Thương',from:'An',letter:'Chúc mừng'})
 const count=d.moments.length;mergePack(d,pack({moments:[moment('2021-05-04')]}));assert.equal(d.moments.length,count);assert.equal(d.moments.at(-1).date,'2021-05-04')
})
test('Looks and gifts are stored like other data, and older vaults open without them',()=>{
 const old=sample();for(const k of ['look','moments','gifts'])delete old[k]
 validate(old);assert.deepEqual(old.look,{})
 const next=applyDelta(old,{look:{accent:'#3f83d0'},gifts:{put:[{id:id(2),name:'Lan',date:today(),from:'',letter:'',look:{},moments:[]}],remove:[],order:[id(2)]}},new Map())
 assert.equal(next.look.accent,'#3f83d0');assert.equal(next.gifts.length,1)
 assert.throws(()=>applyDelta(old,{look:{accent:'blue'}},new Map()));assert.throws(()=>applyDelta(old,{look:[]},new Map()))
 const many=sample();many.gifts=Array.from({length:13},(_,i)=>({id:id(100+i),name:'A',date:today(),from:'',letter:'',look:{},moments:[]}));assert.throws(()=>validate(many))
})
test('The screen before sign-in only reads checked data and never the letter',()=>{
 assert.deepEqual(readWelcome({show:{name:'Lan'},pack:pack()}).show,{name:'Lan'});assert.equal(readWelcome({show:null}).pack,null)
 for(const bad of [null,{show:{letter:'riêng tư'}},{show:{cover:'x'}},{pack:{}},{other:1}])assert.throws(()=>readWelcome(bad))
})
test('Every part of the workspace survives a close, a reopen and a backup',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'planora-look-')),copy=mkdtempSync(join(tmpdir(),'planora-copy-'))
 try{
  const first=new Vault(dir),{key,data}=await first.setup('mat-khau-dai')
  const want={...data,prefs:{night:false},look:{accent:'#3f83d0',cover:pic,scene:'cover',name:'Lan',letter:'Chúc'}}
  const list=x=>({put:[x],remove:[],order:[x.id]}),gift={id:id(2),name:'Lan',date:today(),from:'An',letter:'Chào',look:{cover:pic},moments:[]}
  first.commit(key,1,{look:want.look,prefs:{moments:false},moments:list(moment('2020-05-04')),gifts:list(gift)},new Map())
  const saved=first.backup(key,2);first.close()
  const second=new Vault(dir),opened=await second.login('mat-khau-dai');second.close()
  assert.deepEqual(opened.data.look,want.look);assert.deepEqual(opened.data.gifts,[gift]);assert.equal(opened.data.moments.length,1);assert.deepEqual(opened.data.prefs,{moments:false})
  assert.deepEqual(Object.keys(opened.data).sort(),Object.keys(emptyData()).sort(),'a new top-level field must be stored too')
  assert(saved)
 }finally{rmSync(dir,{recursive:true,force:true});rmSync(copy,{recursive:true,force:true})}
})
test('Opening a gift file from the desktop finds the file and reads only a small regular one',()=>{
 assert.equal(packPath(['C:/Planora.exe']),null);assert.equal(packPath(['x.planora','--hidden']),null)
 assert.equal(packPath(['app','--allow-file-access','/a/Quà của Hà.planora'],'/b'),resolve('/a/Quà của Hà.planora'))
 assert.equal(packPath(['app','qua.PLANORA'],'/b'),resolve('/b/qua.PLANORA'));assert.equal(packPath(['app','--x=.planora']),null)
 const dir=mkdtempSync(join(tmpdir(),'planora-gift-')),at=n=>join(dir,n)
 try{
  writeFileSync(at('a.planora'),'{"a":"ă"}');writeFileSync(at('a.txt'),'x');writeFileSync(at('big.planora'),Buffer.alloc(3*1024*1024+1));mkdirSync(at('d.planora'))
  assert.equal(readGift(at('a.planora')),'{"a":"ă"}')
  for(const n of ['a.txt','big.planora','d.planora','none.planora'])assert.equal(readGift(at(n)),'',n)
 }finally{rmSync(dir,{recursive:true,force:true})}
})
