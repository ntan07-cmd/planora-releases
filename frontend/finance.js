const txnKinds={income:'Thu nhập',expense:'Chi tiêu',dev:'Vốn dự án',save:'Tiết kiệm',repay:'Trả nợ',bill:'Trả chi phí cố định',opening:'Số dư ban đầu',lend:'Cho vay',collect:'Thu nợ cho vay',borrow:'Đi mượn',giveback:'Trả tiền mượn',transfer:'Chuyển ví'}
const loanKinds=['lend','collect','borrow','giveback']
const positive=x=>['opening','income','collect','borrow'].includes(x.type)
const flow=x=>x.type==='transfer'?0:positive(x)?x.amount:-x.amount
const sumType=(arr,...types)=>sum(arr.filter(x=>types.includes(x.type)))
function stats(d,date){
 const t=today(),m=month(date),cut=m===month(t)?t:end(date),before=d.transactions.filter(x=>x.date<=cut),current=before.filter(x=>month(x.date)===m),daily=current.filter(x=>x.date===t)
 const cash=sum(before,flow),income=sumType(current,'income'),paid=sumType(current,'repay'),saved=sumType(current,'save'),spent=sumType(current,'bill','expense','dev')
 let bills=d.bills.filter(x=>month(x.date)<=m).map(b=>{
  let count=b.repeat?1+monthsBetween(b.date,date):1
  const cleared=sum(before.filter(x=>x.ref===b.id))
  return {...b,left:Math.max(0,count*b.amount-cleared),over:Math.max(0,(count-1)*b.amount-cleared)}
 })
 let debts=d.debts.filter(x=>month(x.date)<=m).map(b=>{
  let payments=before.filter(x=>x.ref===b.id),balance=b.amount-sum(payments),earlier=payments.filter(x=>month(x.date)<m)
  // Past monthly minimums accrue until paid. Extra payments reduce principal only.
  const byMonth=new Map()
  for(const x of earlier)byMonth.set(month(x.date),(byMonth.get(month(x.date))||0)+x.amount)
  let arrears=0,cycles=0
  for(const period of [...byMonth.keys()].sort()){
   let elapsed=monthsBetween(b.date,period)+1
   arrears=Math.max(0,arrears+(elapsed-cycles)*b.min-byMonth.get(period))
   cycles=elapsed
  }
  arrears+=(monthsBetween(b.date,date)-cycles)*b.min
  let paidNow=sum(payments)-sum(earlier)
  return {...b,balance,paidNow,required:Math.min(balance,Math.max(0,b.min+arrears-paidNow)),past:Math.min(balance,Math.max(0,arrears-paidNow)),extraPaid:Math.max(0,paidNow-arrears-b.min)}
 }).sort((a,b)=>Number(b.past>0)-Number(a.past>0)||a.due-b.due||b.rate-a.rate)
 const fixed=sum(bills,x=>x.left),minimum=sum(debts,x=>x.required),days=day(end(date))-day(cut)+(day(cut)===day(end(date))?1:0)
 const free=cash-fixed-minimum,extraPaid=sum(debts,b=>b.extraPaid),perDay=d.budget.day||Math.floor(Math.max(0,free+saved+extraPaid)*.5/days)
 const living=Math.min(Math.max(0,free),days*perDay),tomorrow=Math.floor(living/days)
 const pool=Math.max(0,free-living)
 return {m,cut,cash,income,paid,spent,saved,current,daily,bills,debts,fixed,minimum,free,days,living,tomorrow,pool,short:Math.max(0,-free),dailyGap:Math.max(0,perDay*days-living),extraPaid}
}
function monthsBetween(a,b){return (Number(b.slice(0,4))-Number(a.slice(0,4)))*12+Number(b.slice(5,7))-Number(a.slice(5,7))}
function plan(s,percent,sequence=[]){
 const debts=s.debts.map((b,i)=>({...b,code:'D'+(i+1),reserved:0,extra:0}))
 let available=Math.max(0,s.cash-s.fixed)
 for(let b of debts){b.reserved=Math.min(available,b.required);available-=b.reserved}
 let rest=s.pool
 const target=Math.max(0,Math.round((s.pool+s.saved+s.extraPaid)*(100-percent)/100)-s.extraPaid)
 const priority=code=>sequence.includes(code)?sequence.indexOf(code):Infinity
 for(let b of [...debts].sort((a,b)=>priority(a.code)-priority(b.code)||b.rate-a.rate||a.balance-b.balance)){
  b.extra=Math.min(rest,Math.max(0,target-(s.pool-rest)),Math.max(0,b.balance-b.reserved));rest-=b.extra
 }
 return {debts,save:rest,extra:s.pool-rest,repay:sum(debts,b=>b.extra+b.reserved)}
}
function financialInput(d){
 const s=stats(d,today())
 return {thu:s.income,chi:s.spent,daTietKiem:s.saved,daTraNo:s.paid,tienHienCo:s.cash,chiPhiConLai:s.fixed,sinhHoat:s.living,soNgay:s.days,conDu:s.pool,thieu:s.short,tiLeTietKiemMongMuon:d.budget.ratio,thieuSinhHoat:s.dailyGap,chiDuAn:sumType(s.current,'dev'),toiThieuConLai:s.minimum,soTienDaTraThem:s.extraPaid,no:s.debts.map((b,i)=>({ma:'D'+(i+1),conNo:b.balance,laiNam:b.rate,toithieu:b.required,quaHan:b.past,ngayHan:Math.min(b.due,day(end(today())))})).filter(b=>b.conNo),ngayHienTai:day(today())}
}
const providers={
 OpenRouter:['https://openrouter.ai/api/v1/chat/completions','qwen/qwen4-35b-a3b'],
 OpenAI:['https://api.openai.com/v1/responses','gpt-6-luna'],
 Gemini:['https://generativelanguage.googleapis.com/v1beta/openai/chat/completions','gemini-3.5-flash-lite'],
 custom:['','']
}
// Only the OpenRouter preset opts in to its routing and structured output parameters.
function budgetRouter(cfg){
 return cfg.provider==='OpenRouter'&&cfg.model==='qwen/qwen4-35b-a3b'
}
function routerFormat(task,limit){
 const object=properties=>({type:'object',properties,required:Object.keys(properties),additionalProperties:false})
 const str={type:'string'},num={type:'integer'}
 const item=object({type:{type:'string',enum:['work','study','exam','task','goal','income','expense','save','dev']},
  name:str,date:str,time:str,until:str,priority:{type:'string',enum:['normal','high']},note:str,group:str,amount:num})
 const schema=task==='quick'?object({items:{type:'array',items:item}}):
  object({savePercent:num,order:{type:'array',items:str},reason:str})
 return {
  provider:{sort:'price',require_parameters:true,max_price:{prompt:0.04,completion:0.25}},
  reasoning:{effort:'none'},temperature:0.1,max_tokens:limit,
  response_format:{type:'json_schema',json_schema:{name:'planora_'+task,strict:true,schema}}
 }
}
let ai=null,aiBusy=false,aiResult=null,aiError='',lastInput='',controller,aiTimer
function invalidateAI(){clearTimeout(aiTimer);controller?.abort();controller=null;aiBusy=false;aiResult=null;aiError='';lastInput=''}
function queueAI(){
 clearTimeout(aiTimer)
 // Only call a paid model automatically if there is an allocation choice.
 const input=financialInput(data)
 if(!input.conDu||!input.no.some(d=>d.conNo>d.toithieu))return
 aiTimer=setTimeout(runAI,1100)
}
async function requestAI(config,input,signal){
 const instructions='Lập kế hoạch ngân sách VND. Chỉ trả JSON {"savePercent":50,"order":["D1"],"reason":"..."}. savePercent là số nguyên 0-100, tỷ lệ tiết kiệm của phần dư, bám sát mong muốn nhưng có thể điều chỉnh theo lãi suất, khả năng thanh toán. Đã giữ chi phí, tiền sinh hoạt và nợ tối thiểu. order liệt kê đúng một lần mỗi mã nợ đang mở, theo thứ tự nên trả thêm. Nếu thiếu tiền thì không phân bổ thêm. Ưu tiên lãi cao cho phần trả thêm sau các khoản tối thiểu. Khi lãi bằng nhau ưu tiên ngày đến hạn sớm hơn. Không tính khoản đã trả lần hai. Khi không còn nợ, tiết kiệm toàn bộ phần dư. reason tối đa 2 câu tiếng Việt giải thích tỷ lệ và thứ tự, không nêu số tiền, không dùng Markdown. Không có lệnh thanh toán. Dữ liệu: '+JSON.stringify(input)
 const native=config.provider==='OpenAI'
 const body=native?{model:config.model,input:instructions,store:false,...(config.model==='gpt-6-luna'?{reasoning:{effort:'none'},max_output_tokens:1200}:{})}:{model:config.model,messages:[{role:'user',content:instructions}],...(config.model==='openai/gpt-6-luna'?{reasoning:{effort:'none'},max_tokens:1200}:{})}
 if(budgetRouter(config))Object.assign(body,routerFormat('budget',Math.min(1600,360+input.no.length*10)))
 const response=await fetch(config.url,{method:'POST',headers:{'Content-Type':'application/json',...(config.key?{Authorization:'Bearer '+config.key}:{})},redirect:'error',credentials:'omit',body:JSON.stringify(body),signal})
 if(!response.ok)throw Error('HTTP '+response.status)
 const result=await response.json()
 let text=native?result.output?.flatMap(o=>o.content||[]).find(p=>p.type==='output_text')?.text:result.choices?.[0]?.message?.content
 if(typeof text!=='string')throw Error('Định dạng không hợp lệ')
 const parsed=JSON.parse(text.replace(/^\s*\x60{3}(?:json)?\s*|\s*\x60{3}\s*$/gi,''))
 if(budgetRouter(config)&&result.choices[0].finish_reason!=='stop')throw Error('Phản hồi chưa hoàn tất.')
 const {savePercent,order,reason}=parsed
 if(!Number.isInteger(savePercent)||savePercent<0||savePercent>100||!Array.isArray(order)||order.length!==input.no.length||new Set(order).size!==order.length||order.some(k=>!input.no.some(x=>x.ma===k))||typeof reason!=='string'||!reason.trim()||reason.length>1500)throw Error('Định dạng không hợp lệ')
 if(budgetRouter(config)){
  // A syntactically valid answer may still contradict the requested debt order.
  const codes=new Map(input.no.map(d=>[d.ma,d]))
  for(let i=1;i<order.length;i++){
   const a=codes.get(order[i-1]),b=codes.get(order[i])
   if(a.laiNam<b.laiNam||a.laiNam===b.laiNam&&a.ngayHan>b.ngayHan)throw Error('Sai thứ tự ưu tiên.')
  }
  if(!input.no.length&&savePercent!==100)throw Error('Không có dư nợ.')
 }
 return {ratio:savePercent,sequence:order,reason:reason.slice(0,360)}
}
async function runAI(){
 if(!session||!ai)return
 invalidateAI();aiBusy=true
 const input=financialInput(data);lastInput=JSON.stringify(input)
 const ctrl=controller=new AbortController(),deadline=setTimeout(()=>ctrl.abort(),23000)
 if(view==='finance'||view==='homebase')render()
 try{
   let answer=await requestAI(ai,input,ctrl.signal)
   if(controller===ctrl)aiResult=answer
 }catch(e){
   if(controller===ctrl)aiError=(ctrl.signal.aborted?'Quá thời gian chờ':/^HTTP \d+$/.test(e.message)?'API báo '+e.message:e instanceof TypeError?'Không kết nối được. Hãy kiểm tra mạng và quyền CORS của API':'Phản hồi không hợp lệ')+'. Đang dùng quy tắc cục bộ.'
 }finally{
   clearTimeout(deadline)
   if(controller===ctrl){aiBusy=false;if(view==='finance'||view==='homebase')render()}
 }
}
function aiForm(){
 let p=ai?.provider||'OpenRouter'
 dialog('Trợ lý AI',`<p>Nhập yêu cầu ở Tổng quan hoặc dùng nút ✧ trong từng mục. Xem trước kế hoạch rồi chọn lưu.</p>
 ${select('provider','Nhà cung cấp',p,{OpenRouter:'OpenRouter',OpenAI:'OpenAI',Gemini:'Gemini',custom:'API tương thích OpenAI'})}
 <div id="endpoint" ${p==='custom'?'':'hidden'}>${input('url','URL đầy đủ /chat/completions',p==='custom'?ai.url:'','url','placeholder="https://…"')}</div>
 ${input('model','Model',ai?.model||providers[p][1])}
 ${input('key','API key','','password','autocomplete="off" placeholder="'+(ai?.key?'Để trống để giữ khóa trong phiên':'Nhập khóa API')+'"')}
 ${check('auto','Tự phân bổ khi số liệu tài chính thay đổi',ai?.auto??true)}
 ${check('parse','Dùng AI cho lịch, công việc, mục tiêu, tài chính, ghi chú và tài liệu',ai?.parse??true)}
 ${globalThis.planora&&!session.demo?check('remember','Ghi nhớ khóa API trên máy này',ai?.remember??true):''}
 <small>Khi bật trợ lý, toàn bộ câu bạn nhập sẽ gửi tới API. Nội dung tệp và danh sách trong kho không tự động gửi đi. Phân bổ gửi tổng thu chi, tiết kiệm, số dư, lãi suất và dư nợ, hạn trả theo mã cho nhà cung cấp đã chọn. Có thể phát sinh phí API. Khóa chỉ nằm trong bộ nhớ của tab đến khi đăng xuất. Chỉ dùng trên thiết bị riêng.</small>`,'Kết nối trợ lý',f=>{
  let url=providers[f.provider][0]||f.url.trim(),u=new URL(url)
  if((u.protocol!=='https:'&&!(u.protocol==='http:'&&['localhost','127.0.0.1'].includes(u.hostname)))||u.username||u.password||u.hash)throw Error('Dùng địa chỉ HTTPS hoặc máy chủ localhost.')
  let key=f.key.trim()||(ai?.url===url?ai.key:'')
  if(!key&&f.provider!=='custom')throw Error('Vui lòng nhập khóa API.')
  if(!f.model.trim())throw Error('Hãy nhập tên model.')
  ai={provider:f.provider,url,model:f.model.trim(),key,parse:!!f.parse,auto:!!f.auto};closeModal();render();if(ai.auto)queueAI()
 },ai?button('disconnect','Ngắt kết nối','','btn danger'):'')
 $('#form [name=provider]').onchange=e=>{
   let v=e.target.value;$('#form [name=model]').value=providers[v][1];$('#endpoint').hidden=v!=='custom';if(v!=='custom')$('#form [name=url]').value=''
   $('#form [name=key]').value='';$('#form [name=key]').placeholder='Nhập khóa API'
 }
}
function budgetForm(){
 dialog('Quy tắc phân bổ',cashInput('day','Ngân sách sinh hoạt mỗi ngày',data.budget.day,0)+'<small>Để 0 để tự giữ 50% số tiền còn lại sau chi phí và nợ tối thiểu cho sinh hoạt.</small>'+input('ratio','Tỷ lệ tiết kiệm · <output>'+data.budget.ratio+'%</output>',data.budget.ratio,'range','min=0 max=100')+'<p>Phần dư còn lại dùng để trả thêm nợ, ưu tiên lãi suất cao. Khi hết nợ, toàn bộ phần dư chuyển vào tiết kiệm dự kiến. AI có thể đề xuất tỷ lệ khác nếu bạn bật kết nối.</p>','Lưu quy tắc',f=>update(d=>{d.budget={day:+f.day,ratio:+f.ratio}},'Đã cập nhật quy tắc'))
}
const metric=(label,value,icon,cl='')=>`<div class="metric ${cl}"><small>${I(icon,17)} ${label}</small><strong>${money(value)}</strong></div>`
const amountRow=(label,value,cl='')=>`<div class="spread amountrow ${cl}"><span>${label}</span><b>${money(value)}</b></div>`
function finance(){
 const s=stats(data,finDate),t=today(),current=s.m===month(t),result=current?aiResult:null,ratio=result?.ratio??data.budget.ratio,p=plan(s,ratio,result?.sequence)
 const tx=s.current.slice().reverse().sort((a,b)=>b.date.localeCompare(a.date))
 const yearly=finTab==='report'?yearReport(data,+finDate.slice(0,4)):null
 const head=`<section class="panel metrics">${yearly?reportMetrics(yearly):metric('Số dư khả dụng',s.cash,'Wallet','balance')+metric('Thu trong tháng',s.income,'TrendingUp')+metric('Chi trong tháng',s.spent,'TrendingDown')+metric('Đã trả nợ',s.paid,'CreditCard')+metric('Đã tiết kiệm',s.saved,'PiggyBank')}</section>
 <div class="toolrow fintabs"><div class="finNav">${[['plan','Phân bổ','ChartPie'],['debt','Khoản nợ','CreditCard'],['fixed','Phải chi','ReceiptText'],['log','Giao dịch','ArrowRightLeft'],['cats','Danh mục','ShoppingBag'],['wallets','Ví','Wallet'],['loans','Vay mượn','HandCoins'],['dev','Dự án','CodeXml'],['report','Báo cáo','ChartColumn']].map(([k,t,i])=>button('fintab:'+k,t,i,k===finTab?'picked':'',`aria-pressed="${k===finTab}"`)).join('')}</div></div>`
 const lines=items=>items.map(x=>`<button data-do="editTxn:${x.id}" class="fileline"><span class="tile">${I(x.type==='transfer'?'ArrowLeftRight':positive(x)?'TrendingUp':x.type==='dev'?'CodeXml':isSpend(x)?categories(data).find(c=>c.id===catOf(x))?.icon||'ReceiptText':'ReceiptText')}</span><div><b>${clean(x.name)}</b><small>${vnDate(x.date)} · ${txnKinds[x.type]}${x.type==='expense'?' · '+catBadge(x):''}${data.wallets.length?' · '+clean(walletName(x.wallet)):''}</small></div><b class="${positive(x)?'good':''}">${x.type==='transfer'?'':positive(x)?'+':'−'}${money(x.amount)}</b>${I('ChevronRight',16)}</button>`).join('')||nothing('ReceiptText','Chưa ghi nhận giao dịch')
 const debtRows=p.debts.map(x=>`<div class="debt"><div class="spread"><div><b>${clean(x.name)}</b><small>${x.rate}%/năm · Ngày ${Math.min(x.due,day(end(finDate)))} hằng tháng</small>${dueLabel(x)}</div>${ib('debt:'+x.id,'Pencil','Chỉnh khoản nợ','flat')}</div>
 ${meter((1-x.balance/x.amount)*100)}${amountRow('Dư nợ',x.balance)}${amountRow('Tối thiểu còn phải trả',x.required)}${x.past?amountRow('Trong đó quá hạn kỳ trước',x.past,'bad'):''}
 ${amountRow('Dành trả thêm',x.extra)}${amountRow('Đề xuất trả',x.extra+x.reserved,'good') }
 ${x.balance&&current?button('txn:repay:'+x.id,'Ghi trả nợ','HandCoins','btn full'):''}</div>`).join('')
 if(finTab==='debt')return head+card(glyphHead('CreditCard','Tổng dư nợ · '+money(sum(s.debts,b=>b.balance)),'#5a7fd0'),`<p class="sub">Dư nợ giảm khi ghi trả nợ. Lãi suất dùng để xếp ưu tiên, chưa tự cộng tiền lãi và phí.</p><div class="debtgrid">${debtRows||nothing('CreditCard','Chưa có khoản nợ')}</div>`,primary('debt','Thêm nợ'))
 if(finTab==='fixed')return head+card(glyphHead('ReceiptText','Còn phải chi · '+money(s.fixed),'#c9762f'),s.bills.map(b=>`<div class="fileline"><span class="tile">${I('CalendarClock')}</span><div><b>${clean(b.name)}</b><small>${money(b.amount)} · Ngày ${Math.min(b.due,day(end(finDate)))}${b.repeat?' hằng tháng':' · Một lần'}${b.over?' · Còn nợ kỳ trước':''}</small>${dueLabel(b)}</div><b>${b.left?money(b.left):'Đã trả'}</b>${b.left&&current?button('txn:bill:'+b.id,'Ghi trả','','btn'):''}${ib('bill:'+b.id,'Pencil','Sửa chi phí','flat')}</div>`).join('')||nothing('CalendarClock','Chưa có chi phí cố định'),primary('bill','Thêm chi phí'))+againPanel()
 if(finTab==='log')return head+dailyLedger(s,tx,lines)
 if(finTab==='cats')return head+catsPanel(s)
 if(finTab==='wallets')return head+walletsPanel()
 if(finTab==='loans')return head+loansPanel()
 if(yearly)return head+reportPanel(yearly)
 if(finTab==='dev')return head+card(glyphHead('CodeXml','Vốn đã chi cho dự án','#8a6ccb'),`<div class="metrics pair">${metric('Trong tháng',sumType(tx,'dev'),'CodeXml') }${metric('Lũy kế đến cuối kỳ',sumType(data.transactions.filter(x=>x.date<=s.cut),'dev'),'Coins')}</div>${lines(tx.filter(x=>x.type==='dev'))}`,primary('txn:dev','Ghi vốn'))
 const nextDay=day(t)===day(end(t))
 const split=`<div class="flowstats">${allocationRibbon(s,p)}${amountRow('Chi phí còn phải trả',s.fixed)}${amountRow('Nợ tối thiểu còn lại',s.minimum)}${amountRow('Dành cho sinh hoạt · '+s.days+' ngày',s.living)}
 ${s.short||s.dailyGap?`<p class="warning">${s.short?'Thiếu '+money(s.short)+' để đủ chi phí và mức trả nợ tối thiểu. ':''}${s.dailyGap?'Ngân sách sinh hoạt còn thiếu '+money(s.dailyGap)+'.':''}</p>`:''}
 <div class="splitbox">${amountRow('Phần dư để phân bổ',s.pool)}<div class="splitbar"><i style="width:${s.pool?100*p.save/s.pool:0}%"></i></div>
 ${amountRow('Tiết kiệm thêm',p.save,'good') }${amountRow('Trả thêm nợ',p.extra)}</div></div>
 <small>Tỷ lệ tiết kiệm mục tiêu ${ratio}%. Đã tính các khoản tiết kiệm và trả thêm trong tháng. Số dư bao gồm tiền còn lại từ các tháng trước.</small>
 <div class="spaced"><div class="spread repayhd"><b>Đề xuất trả nợ</b><b>${money(p.repay)}</b></div>${p.debts.filter(x=>x.balance).map(x=>amountRow(clean(x.name)+' · '+Math.min(x.due,day(end(finDate)))+'/'+Number(s.m.slice(5)),x.extra+x.reserved)).join('')||button('debt','Thêm khoản nợ','Plus','textbtn')}</div>`
 const aiBox=`<p>${aiBusy?'Đang phân tích số liệu…':aiError?clean(aiError):result?clean(result.reason):ai?'Đã kết nối trong phiên này. Có thể tính lại theo số liệu mới.':'Đang dùng quy tắc cục bộ. Kết nối API để nhận đề xuất về tỷ lệ tiết kiệm và thứ tự trả nợ.'}</p><div class="row">${primary(ai?'analyze':'settings',ai?'Phân bổ lại':'Cài đặt','Sparkles') }${button('budget','Chỉnh tỷ lệ','','textbtn')}</div>`
 return head+`<div class="financecols"><div class="stack">${current?againPanel():''}${card(glyphHead('ChartPie',current?'Kế hoạch tháng này':'Kế hoạch cuối kỳ','var(--accent)'),split,ib('budget','Settings2','Sửa quy tắc','flat'))}</div><div class="stack">
 ${current?card(glyphHead('CalendarDays','Hôm nay','#367bc2'),`<div class="pair metrics">${metric('Đã kiếm',sumType(s.daily,'income'),'TrendingUp')}${metric('Đã chi',sumType(s.daily,'expense','dev','bill'),'TrendingDown')}</div>
 <div class="duo">${button('txn:income','Ghi thu','Plus') }${button('txn:expense','Ghi chi','Plus')}</div><div class="tomorrow"><small>Gợi ý chi ngày mai</small><strong>${money(s.tomorrow)}</strong><small>${nextDay?'Tạm giữ một ngày từ số dư cuối tháng. Kiểm tra lại khi sang tháng mới.':'Chia đều ngân sách sinh hoạt cho '+s.days+' ngày còn lại, tính từ ngày mai.'}</small></div>`):''}
 ${flowChart(s)}
 ${current?card(glyphHead('Sparkles',result?'Kế hoạch từ AI':'Phân bổ bằng AI','var(--accent)'),aiBox,'','aibox'):''}
 ${card(glyphHead('CodeXml','Dự án','#8a6ccb'),amountRow('Vốn đã chi trong tháng',sumType(tx,'dev')),ib('txn:dev','Plus','Thêm vốn'))}</div></div>`
}
const cashInput=(key,label,v,min=1)=>input(key,label+' (₫)',v==null?'':Number(v).toLocaleString('vi-VN'),'text','required inputmode="numeric" data-min="'+min+'" maxlength="15"')
function moneySource(type,id){
 let isDebt=type==='debts',x=data[type].find(o=>o.id===id)||{date:first(finDate),rate:0,due:1,repeat:true}
 let linked=data.transactions.some(o=>o.ref===id)
 dialog((id?'Sửa ':'Thêm ')+(isDebt?'khoản nợ':'chi phí'),titleInput(x.name,isDebt?'Nguồn nợ':'Khoản phải chi')+cashInput('amount',isDebt?'Số nợ ban đầu':'Số tiền mỗi kỳ',x.amount)+
 (isDebt?grid(cashInput('min','Tối thiểu mỗi tháng',x.min,0),input('rate','Lãi suất (%/năm)',x.rate,'number','min=0 max=999 step=0.01 required')):check('repeat','Lặp lại mỗi tháng',x.repeat))+
 grid(input('date','Kỳ đầu',month(x.date),'month','required '+(linked?'readonly':'')),input('due','Ngày đến hạn',x.due,'number','required min=1 max=31'))+'<small>Tháng ngắn dùng ngày cuối tháng. Chỉnh sửa sẽ tính lại toàn bộ các kỳ.</small>','Lưu',f=>{
  const o={id:id||uid(),name:f.name.trim(),amount:+f.amount,date:f.date+'-01',due:+f.due,...(isDebt?{min:+f.min,rate:+f.rate}:{repeat:!!f.repeat})}
  let cleared=sum(data.transactions.filter(t=>t.ref===id))
  if(o.date>today())throw Error('Chọn kỳ đầu không muộn hơn tháng hiện tại.')
  if(id&&cleared>o.amount*(o.repeat?1+monthsBetween(o.date,today()):1))throw Error('Số tiền không thể nhỏ hơn tổng đã trả.')
  if(isDebt&&o.min>o.amount)throw Error('Mức tối thiểu vượt quá số nợ.')
  finDate=month(o.date)>month(finDate)?o.date:finDate;finTab=isDebt?'debt':'fixed'
  return updateOne(type,o,'Đã lưu')
 },deleteBtn(type,id))
}
function txnForm(type='expense',ref='',id,seed={}){
 const v=data.transactions.find(x=>x.id===id),was=v||seed,many=data.wallets.length>0,names=Object.fromEntries(wallets(data).map(w=>[w.id,w.name]))
 let start=v?.date||(month(today())===month(finDate)?today():finDate>today()?today():end(finDate))
 let kind=v?.type||type
 dialog(v?'Sửa giao dịch':'Ghi giao dịch',grid(select('type','Loại giao dịch',kind,txnKinds),input('date','Ngày',start,'date','required max="'+today()+'"'))+'<div id="ref"></div>'+cashInput('amount','Số tiền',v?.amount).replace('data-min','data-first data-min')+input('name','Nội dung',v?.name||'','text','maxlength="130"')+'<div id="extraFields"></div>','Lưu giao dịch',f=>{
   const o={id:id||uid(),type:f.type,name:f.name.trim()||txnKinds[f.type],date:f.date,amount:+f.amount}
   if(f.cat)o.cat=f.cat
   if(f.wallet&&f.wallet!==mainWallet)o.wallet=f.wallet
   if(f.type==='transfer'){
    if(!f.to||f.to===f.wallet)throw Error('Chọn hai ví khác nhau.')
    o.to=f.to
   }
   if(loanKinds.includes(f.type)){
    if(!f.who?.trim())throw Error('Nhập tên người vay hoặc cho vay.')
    o.who=f.who.trim();if(!f.name.trim())o.name=txnKinds[f.type]+' · '+o.who
   }
   if(f.type==='save'&&f.goal)o.goal=f.goal
   if(['repay','bill'].includes(f.type)){
    if(!f.ref)throw Error('Chọn khoản cần trả trước khi lưu.')
    o.ref=f.ref
    const src=(o.type==='repay'?data.debts:data.bills).find(x=>x.id===f.ref)
    const cap=src.amount*(src.repeat?1+monthsBetween(src.date,o.date):1)
    if(o.date<src.date||sum(data.transactions.filter(x=>x.ref===o.ref&&x.id!==id&&(!src.repeat||month(x.date)<=month(o.date))))+o.amount>cap||sum(data.transactions.filter(x=>x.ref===o.ref&&x.id!==id))+o.amount>src.amount*(src.repeat?1+monthsBetween(src.date,today()):1))throw Error('Số tiền vượt quá khoản còn lại.')
    if(!f.name.trim())o.name=src.name
   }
   finDate=first(o.date);return updateOne('transactions',o,'Đã ghi giao dịch')
 },deleteBtn('transactions',id))
 function choices(){
   const kind=$('#form [name=type]').value,date=$('#form [name=date]').value
   let input=$('#form [name=amount]'),el=$('#ref');el.innerHTML=''
   if(!v&&['repay','bill'].includes(kind))input.value=''
   if(!date||!['repay','bill'].includes(kind))return
   let copy={...data,transactions:data.transactions.filter(x=>x.id!==id)},s=stats(copy,date)
   let pick=kind==='repay'?plan(s,aiResult?.ratio??data.budget.ratio,aiResult?.sequence).debts.filter(x=>x.balance):s.bills.filter(x=>x.left)
   if(!pick.length){el.innerHTML='<p>Chưa có khoản cần trả trong kỳ. Hãy thêm khoản nợ hoặc chi phí trước.</p>';return}
   el.innerHTML=select('ref','Chọn khoản',v?.ref||ref,Object.fromEntries(pick.map(x=>[x.id,x.name+' · '+money(x.balance??x.left)])))
   let sel=$('#form [name=ref]')
   const auto=()=>{let x=pick.find(o=>o.id===sel.value);input.value=x.left||x.extra+x.reserved||''}
   sel.onchange=auto;if(!v&&!input.value)auto()
 }
 function extras(){
  const kind=$('#form [name=type]').value,now=n=>$('#form [name='+n+']')?.value,goalsLeft=data.goals.filter(g=>g.target)
  $('#extraFields').innerHTML=(isSpend({type:kind})?pickCats(now('cat')??was.cat):'')+
   (loanKinds.includes(kind)?input('who','Người liên quan',now('who')??was.who??'','text','required maxlength="130" list="whoNames"')+`<datalist id="whoNames">${people(data).map(p=>`<option value="${clean(p.name)}">`).join('')}</datalist>`:'')+
   (kind==='save'&&goalsLeft.length?select('goal','Góp cho mục tiêu',now('goal')??was.goal??'',{'':'Tiết kiệm chung',...Object.fromEntries(goalsLeft.map(g=>[g.id,g.name]))}):'')+
   (kind==='transfer'?grid(select('wallet','Từ ví',now('wallet')??was.wallet??mainWallet,names),select('to','Đến ví',now('to')??was.to??data.wallets.find(w=>w.id!==mainWallet)?.id,names)):many?select('wallet',positive({type:kind})?'Vào ví':'Từ ví',now('wallet')??was.wallet??mainWallet,names):'')
 }
 $('#form [name=type]').onchange=()=>{choices();extras()};extras();$('#form [name=date]').onchange=choices;choices()
}
function dailyLedger(s,tx,lines){
 const count=day(s.cut)
 let days=Array.from({length:count},(_,i)=>{
  let date=s.m+'-'+String(i+1).padStart(2,'0'),items=tx.filter(x=>x.date===date)
  return {date,earned:sumType(items,'income'),spent:sumType(items,'dev','bill','expense'),items}
 })
 let max=Math.max(1,...days.flatMap(x=>[x.earned,x.spent]))
 if(!chosenDay?.startsWith(s.m))chosenDay=''
 let chosen=days.find(x=>x.date===chosenDay)
 return card(glyphHead('ChartNoAxesColumn','Thu chi theo ngày','var(--accent)'),`<div class="legend row"><span><i></i>Thu nhập</span><span><i></i>Chi tiêu</span></div>
 <div class="chart">${days.map((d,i)=>`<button data-do="chooseDay:${d.date}" class="${chosenDay===d.date?'picked':''}" title="${compactDate(d.date)} · Thu ${money(d.earned)} · Chi ${money(d.spent)}" aria-label="Xem giao dịch ${compactDate(d.date)}"><span><i style="height:${100*d.earned/max}%"></i><i style="height:${100*d.spent/max}%"></i></span><small>${i===0||i===days.length-1||(i+1)%5===0&&i<days.length-2?i+1:''}</small></button>`).join('')}</div>
 <small>Chọn cột để lọc giao dịch. Biểu đồ chi gồm chi tiêu, chi phí cố định và vốn dự án. Tiền trả nợ và tiết kiệm được theo dõi riêng.</small>
 ${chosen?`<div class="metrics pair">${metric('Thu ngày '+compactDate(chosen.date),chosen.earned,'TrendingUp') }${metric('Chi ngày '+compactDate(chosen.date),chosen.spent,'TrendingDown')}</div>`:''}`,button('chooseDay:','Cả tháng','','textbtn'))+card(chosen?'Giao dịch '+vnDate(chosen.date):'Giao dịch trong tháng',lines(chosen?chosen.items:tx),'','ledger')
}
let chosenDay=''
function dueLabel(x){
 let d=month(finDate)+'-'+String(Math.min(x.due,day(end(finDate)))).padStart(2,'0')
 if(month(d)!==month(today())||!(x.required||x.left))return ''
 if(x.over||x.past||d<today()||(!x.repeat&&x.left&&month(x.date)<month(today())))return '<small class="bad">Quá hạn</small>'
 if(d===today())return '<small class="bad">Đến hạn hôm nay</small>'
 if(d<=plus(today(),3))return '<small class="good">Sắp đến hạn</small>'
 return ''
}
function allocationRibbon(s,p){
 const entries=[['Phải chi',Math.max(0,Math.min(s.fixed,s.cash)),'#5d90c9'],['Trả nợ',p.repay,'#e39b53'],['Sinh hoạt',s.living,'#7c70ba'],['Tiết kiệm',p.save,'#23a97f']]
 const total=sum(entries,v=>v[1])
 let assigned=0,prior=0
 function percent(value){
  assigned+=value
  const current=total?Math.round(100*assigned/total):0
  let delta=current-prior;prior=current;return delta
 }
 return `<div class="ribbon" aria-hidden="true">${entries.map(([n,value,color])=>value?`<div style="flex:${value};background:${color}"></div>`:'').join('')}</div>
 <div class="ribbonKeys">${entries.map(([n,value,color])=>`<span style="--dot:${color}" title="${money(value)}">${n} <b>${percent(value)}%</b></span>`).join('')}</div>`
}

