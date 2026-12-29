global.document={addEventListener(){}}
const fs=require('node:fs'),assert=require('node:assert/strict')
const files=['model','rules','schedule','finance','diagram']
const lib=files.map(k=>fs.readFileSync('frontend/'+k+'.js','utf8')).join('\n')
const spec=async()=>{
  assert.equal(end('2028-02-09'),'2028-02-29');assert.equal(shift('2026-12-23',1),'2027-01-01')
  assert.equal(dow('2026-12-22'),1)
  let a=sample(),s=stats(a,today()),p=plan(s,50)
  assert.equal(s.cash,10800000);assert.equal(s.minimum,3400000);assert.equal(s.fixed,860000)
  assert.equal(p.save+p.extra,s.pool)
  let extraDebt=p.debts.find(d=>d.extra>0)
  if(extraDebt)assert.equal(extraDebt.rate,26)
  let b=emptyData(),t=today(),ago=shift(t,-3)
  b.debts.push({id:'A',amount:2000,min:100,rate:13,due:26,date:ago})
  b.transactions.push({date:ago,ref:'A',type:'repay',amount:180},{date:plus(ago,1),type:'repay',ref:'A',amount:90},{date:shift(t,-1),type:'repay',ref:'A',amount:75})
  s=stats(b,t);assert.equal(s.debts[0].balance,1655);assert.equal(s.debts[0].past,125);assert.equal(s.minimum,225);assert.equal(s.tomorrow,0)
  b.transactions.push({date:t,type:'income',amount:6000})
  s=stats(b,t);p=plan(s,0);assert.equal(p.debts[0].extra,1430);assert.equal(p.save,s.pool-1430)
  b.transactions.push({date:t,type:'repay',amount:p.repay,ref:'A'})
  let after=stats(b,t);assert.equal(after.debts[0].balance,0);assert.equal(after.minimum,0);assert.equal(after.living,s.living)
  assert.equal(plan(after,0).save,p.save)
  b.bills.push({id:'B',date:ago,amount:300,repeat:true})
  b.transactions.push({date:ago,type:'bill',amount:210,ref:'B'})
  assert.equal(stats(b,t).fixed,990)
  for(let i=0;i<2500;i++){
    let d=sample();d.budget.day=i%2?0:200000;d.transactions[0].amount=Math.floor(Math.random()*90000000)
    d.transactions[1].amount=Math.floor(Math.random()*900000)
    d.transactions.push({date:t,type:'save',amount:Math.floor(Math.random()*2000000)})
    let x=stats(d,t),y=plan(x,i%101,i%2?['D3','D1','D2']:[])
    assert(x.tomorrow>=0&&y.save>=0&&y.extra>=0&&y.repay>=0)
    assert(y.debts.every(b=>b.reserved+b.extra<=b.balance&&b.extra>=0&&b.reserved>=0))
    assert.equal(x.pool,y.save+y.extra)
    assert.equal(y.repay+x.living+y.save,Math.max(0,x.cash-x.fixed))
    if(x.short)assert.equal(y.extra+y.save,0)
  }
  console.log('Calendar, minimums, carry-over, overpayment cap, 2,500 allocation cases passed')
  const inp=financialInput(a)
  assert(!/nhà|Thẻ|Minh An|\.txt|Internet/.test(JSON.stringify(inp)))
  let mock={savePercent:35,reason:'Ví dụ kiểm thử',order:['D2','D1','D3']}, cfg={model:'stub'}
  let fetchCases=0
  fetch=async (url,req)=>{fetchCases++;let reply=JSON.stringify(mock);return {ok:true,json:async()=>({choices:[{message:{content:reply}}],output:[{content:[{type:'output_text',text:reply}]}]})}}
  for(let provider of Object.keys(providers)){
   const ans=await requestAI({...cfg,provider},inp)
   assert.equal(ans.ratio,35);assert.equal(ans.sequence[0],'D2')
   const aiPlan=plan(stats(a,t),ans.ratio,ans.sequence)
   assert.equal(aiPlan.extra+aiPlan.save,stats(a,t).pool)
  }
  mock.savePercent=200;await assert.rejects(()=>requestAI(cfg,inp));mock.savePercent=50;mock.order=['D1','D1','D3'];await assert.rejects(()=>requestAI(cfg,inp))
  session={demo:true};data=a;ai={};view='cal'
  fetch=async()=>({ok:false,status:429})
  await runAI();assert.equal(aiResult,null);assert(aiError.includes('429'));assert(!aiBusy)
  fetch=async()=>({ok:true,json:async()=>({choices:[{message:{content:'abc'}}]})})
  await runAI();assert.equal(aiResult,null);assert(aiError.includes('cục bộ'));assert(!aiBusy)
  console.log('AI mocks, invalid allocations, API 429, malformed data and privacy checks passed')
  // Exercise the same WebCrypto and backup code against isolated in-memory storage.
  let store={},saved,loaded
  read=async k=>store[k];putAll=async (rev,head,items)=>{store={...items,head}}
  enter=(d,s)=>{session=s;data=d;loaded=true}
  download=b=>saved=b
  const salt=random(16),key=await derive(uidTest,salt)
  let id=uid(),payloadBytes=random(30000);a.docs.push({id,date:t,name:'sample.xyz',size:30000,type:'application/octet-stream',parent:'study'})
  const graph=exampleGraph();graph.files=[id];graph.nodes[0].files=[id]
  a.notes.push({id:uid(),name:'Nháp 1',date:t,html:'<p>Bài tập</p>',summary:'Bài tập',graphs:[graph]})
  const corrupted=structuredClone(a);corrupted.notes[0].graphs[0].nodes[0].x='invalid'
  assert.throws(()=>checkedWorkspace(corrupted))
  store.head={rev:1,salt,payload:await seal(key,enc.encode(JSON.stringify(a)),'workspace')}
  store[id]=await seal(key,payloadBytes,id)
  session={rev:1,salt,key};data=a
  await exportData()
  assert(!(await saved.text()).includes('sample.xyz'))
  store={};session=data=null
  await assert.rejects(()=>importData(saved,uid()))
  assert(!loaded);await importData(saved,uidTest)
  assert(loaded);assert.deepEqual(data,JSON.parse(JSON.stringify(a)))
  assert.deepEqual(new Uint8Array(await unseal(session.key,store[id],id)),payloadBytes)
  console.log('Encrypted backup, wrong password rejection, full restore and binary round trip passed')
}
new Function('assert',lib+'\nlet enter,fetch;const uidTest=uid();return ('+spec.toString()+')()')(assert).catch(e=>{console.error(e);process.exitCode=1})
