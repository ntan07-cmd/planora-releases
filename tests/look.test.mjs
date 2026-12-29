import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync,writeFileSync,mkdirSync} from 'node:fs'
import {packPath,readGift} from '../desktop/gift.mjs'
import {join,resolve} from 'node:path'
import {tmpdir} from 'node:os'
import {Vault} from '../server/vault.mjs'
import {signPack,openSigned,openAdmin,learnedCats,merchant,monthlyHabits,statementColumns,lookOk,safeTone,momentDates,momentFacts,readPack,mergePack,homeOf,appStyles,lunarOf,emptyData,sample,reminders,today} from '../server/shared.mjs'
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
test('A gift pack is strict and only sets the page before sign-in',()=>{
 assert.doesNotThrow(()=>readPack(pack()))
 for(const bad of [{v:2},{html:'<script>'},{moments:[{...moment('2020-05-04'),run:'x'}]},{moments:[moment('2020-13-04')]},{moments:[moment('2020-05-04'),moment('2020-05-04')]},{moments:[moment('2020-05-04',{icon:'x'.repeat(40)})]},{look:{cover:'javascript:1'}},{letter:'a'.repeat(3001)}])
  assert.throws(()=>readPack(pack(bad)),/không đúng định dạng/)
 for(const look of [{style:'desk'},{home:{}}])assert.throws(()=>readPack(pack({look})),/không đúng định dạng/)
 const d=sample();d.look={nav:['finance'],text:'large',cover:pic,scene:'cover',style:'paper'}
 const before=structuredClone(d);mergePack(d,pack());validate(d)
 const {home,...inside}=d.look;assert.deepEqual(inside,before.look);assert.deepEqual({...d,look:0},{...before,look:0})
 assert.equal(home.layout,'album');assert.equal(home.name,'Lan');assert.equal(home.hello,'Thương');assert.equal(home.letter,'Chúc mừng');assert.equal(home.days.length,1)
 mergePack(d,pack({look:{layout:'count'},moments:[]}));assert.equal(d.look.home.layout,'count');assert.equal(d.look.home.days,undefined)
})
test('Looks and gifts are stored like other data, and older vaults open without them',()=>{
 const old=sample();for(const k of ['look','moments','gifts'])delete old[k]
 validate(old);assert.deepEqual(old.look,{})
 const next=applyDelta(old,{look:{accent:'#3f83d0'},gifts:{put:[{id:id(2),name:'Lan',date:today(),from:'',letter:'',look:{},moments:[]}],remove:[],order:[id(2)]}},new Map())
 assert.equal(next.look.accent,'#3f83d0');assert.equal(next.gifts.length,1)
 assert.throws(()=>applyDelta(old,{look:{accent:'blue'}},new Map()));assert.throws(()=>applyDelta(old,{look:[]},new Map()))
 const many=sample();many.gifts=Array.from({length:61},(_,i)=>({id:id(100+i),name:'A',date:today(),from:'',letter:'',look:{},moments:[]}));assert.throws(()=>validate(many))
})
test('The screen before sign-in only reads checked data and never the letter',()=>{
 assert.deepEqual(readWelcome({show:{name:'Lan'},pack:pack()}).show,{name:'Lan'});assert.equal(readWelcome({show:null}).pack,null)
 const {letter,from,...show}=homeOf(readPack(pack()));assert.equal(readWelcome({show}).show.days.length,1)
 for(const bad of [null,{show:{letter:'riêng tư'}},{show:{style:'desk'}},{show:{days:[{name:'x'}]}},{show:{cover:'x'}},{pack:{}},{other:1}])assert.throws(()=>readWelcome(bad))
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
  writeFileSync(at('a.planora'),'{"a":"ă"}');writeFileSync(at('a.txt'),'x');writeFileSync(at('big.planora'),Buffer.alloc(6*1024*1024+1));mkdirSync(at('d.planora'))
  assert.equal(readGift(at('a.planora')),'{"a":"ă"}')
  for(const n of ['a.txt','big.planora','d.planora','none.planora'])assert.equal(readGift(at(n)),'',n)
 }finally{rmSync(dir,{recursive:true,force:true})}
})

const adminPair=async()=>{const k=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']),j=await crypto.subtle.exportKey('jwk',k.privateKey);return {key:[j.d,j.x,j.y].join('.'),pub:j.x+'.'+j.y}}
test('Only gifts signed by the administrator open, and a key file must match the app',async()=>{
 const {key,pub}=await adminPair(),other=await adminPair(),box=await signPack(pack(),key)
 assert.deepEqual(await openSigned(box,pub),pack())
 await assert.rejects(openSigned({...box,pack:box.pack.replace('Lan','Hoa')},pub),/không do quản trị/);await assert.rejects(openSigned(await signPack(pack(),other.key),pub),/không do quản trị/)
 await assert.rejects(openSigned(box),/không do quản trị/,'the built-in key is a different one');await assert.rejects(openSigned(pack(),pub),/bản Planora cũ/);await assert.rejects(openSigned({planora:'look',v:2},pub));await assert.rejects(openSigned(null,pub))
 await assert.rejects(openSigned(await signPack(pack({look:{cover:'x'}}),key),pub),/không đúng định dạng/)
 assert.equal(await openAdmin({planora:'admin',v:1,key},pub),key);for(const bad of [{key:other.key},{key:other.key.split('.')[0]+'.'+pub},{},null])await assert.rejects(openAdmin(bad,pub),/khóa quản trị/)
 const d=sample();d.prefs.admin=key;validate(d);d.prefs.admin='x';assert.throws(()=>validate(d))
})
test('A personal home accepts the new choices and nothing else',()=>{
 assert(lookOk({layout:'album',font:'hand',motion:'petals',photos:[pic,pic],greets:{am:'Sáng rồi'},lines:['Một'],wishes:[{day:'02-29',text:'Chúc'}]}))
 for(const bad of [{layout:'toString'},{motion:'constructor'},{font:'x'},{photos:[]},{photos:Array(7).fill(pic)},{photos:['https://a/b.png']},{photos:['data:image/png;base64,'+'A'.repeat(260001)]},{greets:{}},{greets:{noon:'a'}},{lines:[' ']},{lines:Array(32).fill('a')},{wishes:[{day:'13-01',text:'a'}]},{wishes:[{day:'01-01',text:'a',run:1}]}])assert(!lookOk(bad),JSON.stringify(bad).slice(0,60))
})
test('Bank lines from the same shop share a name, a category and a monthly suggestion',()=>{
 assert.equal(merchant('THANH TOAN QR NETFLIX.COM 829311'),merchant('Netflix com GD 1200'));assert.equal(merchant('CHUYEN TIEN 123'),'chuyen tien')
 const d=emptyData(),cat='0'.repeat(20)+'ca04',row=(n,date,name,amount,x={})=>({id:id(n),name,date,amount,type:'expense',...x});d.start='2025-01-01'
 d.transactions=[row(1,'2026-01-10','NETFLIX 001',260000),row(2,'2026-02-11','NETFLIX 002',260000,{cat}),row(3,'2026-03-10','NETFLIX 003',270000),row(4,'2026-03-01','Cafe',50000),row(5,'2026-03-02','Cafe',50000),row(6,'2026-01-02','Quán A',50000),row(7,'2026-02-02','Quán A',90000),row(8,'2026-03-02','Quán A',50000)]
 assert.equal(learnedCats(d).get('netflix'),cat)
 const list=monthlyHabits(d,'2026-03-20');assert.deepEqual(list.map(x=>[x.key,x.amount,x.due,x.count]),[['netflix',260000,10,3]])
 d.prefs.notBills=['netflix'];validate(d);assert.equal(monthlyHabits(d,'2026-03-20').length,0);delete d.prefs.notBills;assert.equal(monthlyHabits(d,'2026-05-20').length,0,'stopped two months ago')
 d.prefs.banks=[{head:'ngay|so tien',wallet:'0'.repeat(20)+'aa01',cols:[0,1,-1,-1,2]}];validate(d);d.prefs.banks[0].cols[0]=900;assert.throws(()=>validate(d))
})
test('Six styles are offered, and only known ones are stored',()=>{
 assert.equal(Object.keys(appStyles).length,6)
 for(const style of Object.keys(appStyles))assert.equal(lookOk({style}),style!=='classic')
 for(const bad of [{style:'x'},{style:'constructor'},{style:1},{home:{nav:['finance']}},{home:{style:'desk'}},{home:{home:{}}}])assert.equal(lookOk(bad),false)
 const d=sample();d.look={style:'bento'};validate(d)
})
