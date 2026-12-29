import {test} from 'node:test'
import assert from 'node:assert/strict'
import {assistant,emptyData,providers,financialInput,today,first} from '../server/shared.mjs'
import {quick} from '../server/ai.mjs'
const base='2026-12-23'
const api=assistant(emptyData())
function run(text,events=[],day=base){
 const a=api.validQuick(api.quickLocal(text,day),true)
 return api.arrangeQuick(text,a,events,day,'09:02')
}
test('Vietnamese dates use the current Vietnam year even when the date has passed',()=>{
 for(const [text,date] of [
  ['Thi toán 3/1','2026-01-03'],['Ngày 5 tháng 2 họp','2026-02-05'],['Học 9-2','2026-02-09'],
  ['Ngày 25 họp','2026-12-25'],['Họp 25/12/2027','2027-12-25'],['Học 01/01 năm sau','2027-01-01'],
  ['Thứ 3, 8h họp','2026-12-29'],['Học thứ Hai tuần sau','2026-12-28'],['Thi chủ nhật tuần này','2026-12-27'],
  ['Họp sau 10 ngày','2027-01-02'],['Ngày kia học','2026-12-25'],['30/12: họp lúc 8h','2026-12-30']
 ])assert.deepEqual(run(text).batch.map(x=>x.date),[date],text)
 assert.equal(run('Mai họp',[],'2026-12-31').batch[0].date,'2027-01-01')
 assert.equal(run('Học 29/2',[],'2028-02-02').batch[0].date,'2028-02-29')
 assert(run('Thi 3/1').alerts.length)
 for(const text of ['họp 29/2','thi 31/04','học lúc 25h','Họp 8h75','Học 14h–13h'])assert.throws(()=>run(text),text)
})
test('Schedule ranges, duration, collision warnings, limited recurrence and free slots',()=>{
 const event={date:'2026-12-24',time:'08:00',until:'09:30',name:'Đã bận'}
 const fixed=run('Mai họp 8h30–10h15',[event])
 assert.equal(fixed.batch[0].time,'08:30')
 assert.equal(fixed.batch[0].until,'10:15')
 assert(fixed.review&&fixed.alerts[0].includes('Đã bận'))
 const auto=run('Xếp 90 phút ôn thi sáng mai; mai họp lúc 9h30 trong 30 phút',[event])
 assert(auto.review)
 assert.deepEqual(auto.batch.map(x=>[x.type,x.time,x.until]),[['work','09:30','10:00'],['study','10:00','11:30']])
 assert.throws(()=>run('Xếp 90 phút học sáng mai',[{...event,until:'12:00'}]))
 assert.throws(()=>run('Xếp 60 phút học sáng mai',[{...event,type:'exam',time:''}]))
 assert.equal(run('Xếp 30 phút học hôm nay').batch[0].time,'09:15')
 assert.equal(run('Tối mai học lúc 7 giờ rưỡi').batch[0].time,'19:30')
 assert.equal(run('Thứ 6 tuần này họp lúc 2 giờ chiều').batch[0].time,'14:00')
 const r=run('Học mỗi thứ Hai lúc 8h trong 4 tuần')
 assert.equal(r.batch.at(-1).date,'2027-01-18')
 assert.equal(new Set(r.batch.map(x=>x.id)).size,4)
 assert.throws(()=>run('Mỗi thứ Hai họp 9h trong 26 tuần'))
 const open=run('Mai họp hàng tuần').batch
 assert.equal(open.length,1)
 assert.deepEqual({unit:open[0].repeat.unit,every:open[0].repeat.every},{unit:'week',every:1})
})
test('Mixed requests preserve VND, goal dates and reminders without inventing payments',()=>{
 const items=run('Thu 2 triệu, ăn trưa 65k, vốn DevMMO 300k; mai thi 8h; mục tiêu đọc 12 sách trước ngày 31/12').batch
 assert.deepEqual(items.map(x=>x.type),['income','expense','dev','exam','goal'])
 assert.deepEqual(items.slice(0,3).map(x=>x.amount),[2000000,65000,300000])
 assert.equal(items[3].priority,'high')
 assert.equal(items[4].date,'2026-12-31')
 assert.equal(run('Nhắc tôi trả tiền nhà 2 triệu ngày 1/1').batch[0].type,'task')
 assert.throws(()=>api.quickPolicy('Xóa lịch 23/12'))
 assert.throws(()=>run('Chi -20k'))
 assert.throws(()=>run('Ăn 30k uống 20k'))
})
test('Opt-in AI uses economical models, honors typed date and time, and validates every amount',async()=>{
 const d=emptyData(),url=providers.OpenAI[0]
 d.events.push({name:'PRIVATE EVENT'})
 let calls=0
 const s={ai:{parse:true,provider:'OpenAI',model:providers.OpenAI[1],url,key:'private-test-token'},active:new Set(),calls:[]}
 const fetcher=async(u,init)=>{
  calls++
  const body=JSON.parse(init.body)
  assert.equal(body.model,'gpt-6-luna')
  assert.equal(body.reasoning.effort,'none')
  assert.equal(u,url)
  assert(!/PRIVATE EVENT|private-test-token/.test(init.body))
  const text=JSON.stringify([{type:'task',name:'Soát bản thảo',date:'2000-03-01',time:'',priority:'high'}])
  return Response.json({output:[{content:[{type:'output_text',text}]}]})
 }
 assert.equal((await quick(s,d,'Mai thi 8h',fetcher)).items[0].time,'08:00')
 assert.equal(calls,0)
 const answer=await quick(s,d,'Soát bản thảo 3/1',fetcher)
 assert.equal(answer.how,'AI · ')
 assert.equal(answer.items[0].date,today().slice(0,4)+'-01-03')
 assert.equal(calls,1)
 assert.equal(providers.OpenRouter[1],'qwen/qwen4-35b-a3b')
 const fake=assistant(d,async()=>Response.json({choices:[{message:{content:JSON.stringify([{type:'income',name:'Sai',date:today(),amount:8900000}])}}]}))
 await assert.rejects(()=>fake.parseQuickAI('Thiết kế 580k',{provider:'OpenRouter'}))
 await assert.rejects(()=>fake.parseQuickAI('Làm báo cáo',{provider:'OpenRouter'}))
 const failed=await quick(s,d,'Nộp bản thảo ngày 12/12',async()=>new Response(null,{status:429}))
 assert.equal(failed.items[0].type,'task')
 assert(failed.how.includes('trên máy'))
})
test('Budget context distinguishes invested capital, living shortfall, outstanding minimums and previous extra payments',()=>{
 const d=emptyData(),date=today()
 d.debts.push({id:'a',date:first(date),name:'PRIVATE',amount:1000000,min:120000,rate:9,due:15})
 d.transactions.push({date,amount:1200000,type:'income'},{date,amount:300000,type:'dev'},{date,ref:'a',amount:150000,type:'repay'})
 const input=financialInput(d)
 assert.equal(input.chiDuAn,300000)
 assert.equal(input.toiThieuConLai,0)
 assert.equal(input.soTienDaTraThem,30000)
 assert(!JSON.stringify(input).includes('PRIVATE'))
})
const preset={provider:'OpenRouter',url:providers.OpenRouter[0],model:providers.OpenRouter[1],parse:true}
function reply(content,finish_reason='stop'){
 return Response.json({choices:[{message:{content:JSON.stringify(content)},finish_reason}]})
}
function checkPreset(body,task){
 assert.equal(body.model,'qwen/qwen4-35b-a3b')
 assert.equal(body.reasoning.effort,'none')
 assert.equal(body.provider.sort,'price')
 assert.equal(body.provider.require_parameters,true)
 assert.deepEqual(body.provider.max_price,{prompt:0.04,completion:0.25})
 assert.equal(body.response_format.type,'json_schema')
 assert.equal(body.response_format.json_schema.name,'planora_'+task)
 assert.equal(body.response_format.json_schema.strict,true)
 assert.equal(body.response_format.json_schema.schema.additionalProperties,false)
}
test('OpenRouter preset handles mixed Vietnamese input and preserves typed dates, times and amounts',async()=>{
 const d=emptyData(),s={ai:preset,calls:[],active:new Set()}
 const task={type:'task',name:'Soát hồ sơ',amount:0,note:'',group:'',priority:'normal',date:'2001-03-04',time:'',until:''}
 const items=[task,{...task,type:'work',name:'Họp nhóm',time:'12:30'},{...task,type:'expense',name:'Ăn trưa',amount:65000,date:today()}]
 let calls=0, sent
 const fetcher=async(url,init)=>{
  calls++
  sent=JSON.parse(init.body)
  return reply({items})
 }
 await quick(s,d,'Thu 2 triệu, ăn trưa 65k',fetcher)
 assert.equal(calls,0)
 const result=await quick(s,d,'Soát hồ sơ 3/1; họp nhóm ngày 4/1 lúc 8h30–10h; hôm nay ăn trưa 65k',fetcher)
 assert.equal(calls,1)
 checkPreset(sent,'quick')
 assert.equal(result.how,'AI · ')
 assert.equal(result.items[0].date,today().slice(0,4)+'-01-03')
 assert.equal(result.items[1].time,'08:30')
 assert.equal(result.items[1].until,'10:00')
 assert.equal(result.items[2].amount,65000)
 const fake=(rows,finish)=>assistant(d,async()=>reply({items:rows},finish))
 await assert.rejects(fake([{...items[2],amount:650000}]).parseQuickAI('Ăn trưa 65k',preset))
 await assert.rejects(fake([task],'length').parseQuickAI('Soát hồ sơ 3/1',preset))
 const fallback=await quick(s,d,'Soát hồ sơ 3/1',async()=>reply({items:[]}))
 assert.match(fallback.how,/trên máy/)
})
test('Budget preset checks all debt IDs, interest, due dates, and allocation range',async()=>{
 const input={no:[{ma:'D1',laiNam:10,ngayHan:20},{ma:'D2',laiNam:20,ngayHan:12},{ma:'D3',laiNam:10,ngayHan:10}]}
 const order=['D2','D3','D1'],good={savePercent:40,reason:'Ưu tiên lãi cao.',order}
 const ask=(response,cfg=preset)=>assistant(emptyData(),async(url,init)=>{
  const body=JSON.parse(init.body)
  if(cfg===preset)checkPreset(body,'budget')
  else assert(!body.provider&&!body.response_format)
  return reply(response)
 }).requestAI(cfg,input)
 assert.deepEqual((await ask(good)).sequence,order)
 for(const invalid of [{order:['D2','D2','D1']},{order:['D2','D3','D9']},{order:['D1','D2','D3']},{order:['D2','D1','D3']},{savePercent:101}])
  await assert.rejects(ask({...good,...invalid}))
 assert.equal((await ask(good,{...preset,model:'openai/gpt-6-luna'})).ratio,40)
})
