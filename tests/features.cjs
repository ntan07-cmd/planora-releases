const fs=require('fs'),assert=require('node:assert/strict')
const lib=['model','rules','schedule','finance','docs','calc','office','dashboard'].map(k=>fs.readFileSync('frontend/'+k+'.js','utf8')).join('\n')
const spec=async()=>{
  const arr=validQuick(quickLocal(quickExample))
  assert.deepEqual(arr.map(x=>x.type),['income','expense','exam'])
  assert.equal(arr[0].amount,2000000);assert.equal(arr[1].amount,120000);assert.equal(arr[2].time,'08:00');assert.equal(arr[2].date,plus(today(),1))
  for(const [t,v,kind] of [['thu 1,2 triệu',1200000,'income'],['ăn trưa 65k',65000,'expense'],['chi 500.000đ',500000,'expense'],['tiết kiệm 1 200 000 đồng',1200000,'save'],['vốn dự án 230 nghìn',230000,'dev'],['Thu nhập dự án 3tr',3000000,'income']]){
   const item=validQuick(quickLocal(t))[0];assert.equal(item.amount,v);assert.equal(item.type,kind)
  }
  assert.throws(()=>validQuick(quickLocal('Thu 1tr ngày mai')))
  assert.throws(()=>validQuick([{type:'income',amount:-7000,date:today(),name:'test'}]))
  data=sample()
  const byName=validQuick(quickLocal('trả nợ thẻ tín dụng 1 triệu, thanh toán internet 210k'),true)
  assert.equal(byName[0].ref,data.debts[0].id)
  assert.equal(byName[1].ref,data.bills[1].id)
  assert.throws(()=>validQuick(quickLocal('trả nợ thẻ tín dụng 6 triệu, trả nợ thẻ tín dụng 7 triệu'),true))
  let dataForModel=JSON.stringify([{type:'income',name:'Thiết kế',amount:580000,date:today()}])
  for(const provider of ['OpenAI','OpenRouter','Gemini','custom']){
   fetch=async(url,params)=>{assert.equal(params.credentials,'omit');assert.equal(params.headers.Authorization,'Bearer mockOnly');assert(!params.body.includes('mockOnly'));return {ok:true,json:async()=>provider==='OpenAI'?{output:[{content:[{type:'output_text',text:dataForModel}]}]}:{choices:[{message:{content:dataForModel}}]}}}
   const answer=await parseQuickAI('Thiết kế 580k',{provider,key:'mockOnly',url:'mock',model:'mock'})
   assert.equal(answer[0].amount,580000)
  }
  console.log('Vietnamese quick entries and mock model parsing passed')
  const sheet={values:new Map(Object.entries({A1:'10',A2:'20',B1:'=A1*2',B2:'=B1*A2',B3:'=SUM(B1:B2)',B4:'=ROUND(AVERAGE(B1:B2)*20%,2)',B5:'=B5',B6:'=NOW()',B7:'=ABS(-2)+4*(3-2)',B8:'=1/0',B9:'=MAX(B1,B2)-MIN(A1:A2)',C1:'=COUNT(A1:A3)'}))}
  const calc=sheetCalculator(sheet)
  assert.deepEqual(Array.from({length:9},(_,i)=>calc('B'+(i+1))),['20','400','420','42','=B5','=NOW()','6','=1/0','390']);assert.equal(calc('C1'),'2')
  assert.deepEqual(parseDelimited('"a, b","c""d"\n1,"2\n3"\n',','),[['a, b','c"d'],['1','2\n3']])
  console.log('Formula math, circular refs, fallback, range, CSV round trip passed')
}
new Function('assert','document',lib+'\nlet fetch;return ('+spec.toString()+')()')(assert,{addEventListener(){}}).catch(e=>{console.error(e);process.exitCode=1})
