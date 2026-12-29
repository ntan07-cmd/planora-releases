import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {JSDOM} from 'jsdom'
import {today,emptyData} from '../server/shared.mjs'
import {validate} from '../server/validation.mjs'
import {planWorkspace,localActions,needsWorkspace} from '../server/workspace.mjs'
const read=p=>readFileSync(p,'utf8')
const code=['model','rules','docs','dashboard','schedule','finance','diagram','files','office','actions'].map(k=>read('frontend/'+k+'.js')).join('\n')
const dom=new JSDOM('')
const run=new Function('DOMParser','XMLSerializer','document','clean',read('assets/vendor.js')+'\n'+code+`
 return {stage:(actions,d,dir='personal')=>{data=d;return stageActions(actions,d,today(),dir)},actionDocument,readPart,officeZip,tags}`)(dom.window.DOMParser,dom.window.XMLSerializer,dom.window.document,v=>v.replaceAll('<','&lt;'))
const action=(op,target,content='',source=target)=>({op,target,content,source,time:'',until:'',date:''})
test('Nested creation resolves relative paths and existing roots, preserves text, rejects partial or ambiguous plans',async()=>{
 const d=emptyData(),source=structuredClone(d)
 const input='Tạo thư mục Học tập/Kỳ 2; tạo thư mục con Mạng; tạo file Lý thuyết.md: Mô hình TCP/IP'
 assert(needsWorkspace(input))
 const plan=await run.stage(localActions(input),d)
 validate(plan.next)
 const f=plan.next.docs[0]
 assert.equal(plan.next.folders.find(x=>x.id===f.parent).name,'Mạng')
 assert.equal(await plan.items[f.id].text(),'Mô hình TCP/IP')
 assert.equal(plan.next.folders.length,d.folders.length+2)
 assert.deepEqual(d,source)
 for(const name of ['../bad.md','/Users/a.txt','A/../X.md','a\\b.md','a.exe','bad.json']){
  await assert.rejects(run.stage([action('folder','Công ty/Test'),action('file',name,'!')],d))
  assert.deepEqual(d,source)
 }
 await assert.rejects(run.stage([action('file','Học tập/Kỳ 2/Mạng/Lý thuyết.md','no')],plan.next),/Đã có/)
 await assert.rejects(run.stage([action('file','a.md'),action('folder','a.md/b')],d))
 await assert.rejects(run.stage([action('append','missing.txt','no')],d))
 await assert.rejects(run.stage([action('file','evil.csv','=cmd')],d))
})
test('Word and Excel packages open in Planora, append without replacing previous paragraphs or cells',async()=>{
 for(const [filename,first,second,part,expected] of [
  ['test.docx','Dòng 1 & <đặc biệt>','Dòng 2','word/document.xml',['Dòng 1 & <đặc biệt>','Dòng 2']],
  ['test.xlsx','Tên\tĐiểm','An\t9','xl/worksheets/sheet1.xml',['Tên','Điểm','An']]]){
  const b=await run.actionDocument(filename,first)
  assert(b.size>200)
  const blob=await run.actionDocument(filename,second,b)
  const zip=await run.officeZip(blob)
  const xml=await run.readPart(zip,part)
  assert.deepEqual(run.tags(xml,'t').map(t=>t.textContent),expected)
  if(filename.endsWith('xlsx'))assert.equal(run.tags(xml,'v')[0].textContent,'9')
 }
})
test('Mixed assistant validates local event times, conflicts, goal progress, attachment, diagram and actual money',async()=>{
 const d=emptyData(),future='2030-12-20'
 const a=[action('work','Họp','','Họp 20/12/2030 lúc 8h'),action('study','Học SQL','','Học 20/12/2030 lúc 8h'),
  action('goal','Bằng A','','Mục tiêu Bằng A'),action('progress','Bằng A','60','Cập nhật Bằng A 60%'),
  action('file','Code/API/src/data.json','{"id":1}'),action('note','API','Đọc kỹ'),action('diagram','API','Tạo → Gửi → Nhận'),
  action('attach','API','Code/API/src/data.json'),action('entry','','','Chi ăn trưa 50k')]
 const {next,alerts}=await run.stage(a,d)
 validate(next)
 assert.equal(next.events[0].date,future);assert.match(alerts.join(' '),/trùng/)
 assert.equal(next.events[1].time,'08:00')
 assert.equal(next.transactions[0].amount,50000)
 assert.equal(next.goals[0].percent,60)
 assert.equal(next.notes[0].graphs[0].edges.length,2)
 assert(next.notes[0].html.includes(next.docs[0].id))
 const moved=await run.stage([action('reschedule','Họp','','Dời lịch Họp sang ngày 21/12/2030 lúc 10h'),action('done','Học SQL')],next)
 validate(moved.next)
 assert.equal(moved.next.events[0].time,'10:00')
 assert.equal(moved.next.events[0].date,'2030-12-21')
 assert(moved.next.events[1].done)
})
test('Workspace prompts support all providers and reject invalid actions, missing attribution, unintended overwrite, truncated output',async()=>{
 const input='Tạo file ghi.txt',a=action('file','ghi.txt','Nội dung',input)
 for(const provider of ['OpenRouter','Gemini','OpenAI','custom']){
  const cfg={provider,key:'test-only-key',url:'test',model:'qwen/qwen4-35b-a3b'}
  const ask=(item,finish='stop')=>planWorkspace(input,cfg,async(url,init)=>{
   assert.equal(url,cfg.url)
   assert(!init.body.includes(cfg.key))
   const body=JSON.parse(init.body)
   if(provider==='OpenRouter'){
    assert.deepEqual(body.provider.max_price,{prompt:0.04,completion:0.25})
    assert(body.response_format.json_schema.strict)
   }
   const content=JSON.stringify({actions:[item],question:''})
   return Response.json(provider==='OpenAI'?{status:finish==='stop'?'completed':'incomplete',output:[{content:[{type:'output_text',text:content}]}]}:{choices:[{finish_reason:finish,message:{content}}]})
  })
  assert.deepEqual(await ask(a),[a])
  for(const op of ['shell','delete','replace','task'])await assert.rejects(ask({...a,op}))
  await assert.rejects(ask({...a,source:'Tạo file khác'}))
  await assert.rejects(ask(a,'length'))
 }
})
test('Move within Planora, create then append and guard against cycles and duplicate paths',async()=>{
 const {next,items}=await run.stage([action('file','Học tập/A/B/test.txt','Đầu'),action('append','Học tập/A/B/test.txt','Cuối'),action('move','Học tập/A/B','Công ty/Thư viện/C')],emptyData())
 validate(next)
 assert.equal(next.docs.length,1)
 assert.equal(await items[next.docs[0].id].text(),'Đầu\nCuối')
 assert.equal(next.folders.find(f=>f.id===next.docs[0].parent).name,'C')
 await assert.rejects(run.stage([action('move','Công ty/Thư viện','Công ty/Thư viện/C/B')],next),/chính nó/)
 await assert.rejects(run.stage([action('move','Công ty','Cá nhân/Ví dụ')],next),/gốc/)
 assert(!needsWorkspace('chi 25.000đ'))
})

test('References to a file in a reminder stay a task, multiple clauses in one source can describe a single event',async()=>{
 const input='Mai lúc 9h, nhắc nộp file đồ án'
 assert(!needsWorkspace(input))
 assert(needsWorkspace(input+' và tạo file ghi.md'))
 const a=action('task','Nộp file đồ án','',input)
 const list=await planWorkspace(input,{provider:'custom',model:'test'},async()=>Response.json({choices:[{message:{content:JSON.stringify({actions:[a],question:''})}}]}))
 const {next}=await run.stage(list,emptyData())
 assert.equal(next.events.length,1)
 assert.equal(next.events[0].time,'09:00')
 assert.equal(next.docs.length,0)
 assert.equal(localActions('Tìm ghi chú Báo cáo')[0].target,'Báo cáo')
})
