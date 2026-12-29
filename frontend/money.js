/* Categories, wallets, personal lending and bank statements */
const walletKinds={cash:['Tiền mặt','Wallet'],bank:['Ngân hàng','Landmark'],ewallet:['Ví điện tử','Smartphone'],saving:['Tiết kiệm','PiggyBank']}
const walletName=id=>wallets(data).find(w=>w.id===(id||mainWallet))?.name||'Ví chính'
const pickCats=(value,label='Danh mục')=>select('cat',label,value||'',{'':'Tự nhận theo nội dung',...Object.fromEntries(categories(data).map(c=>[c.id,c.name]))})
const catBadge=x=>{const c=categories(data).find(c=>c.id===catOf(x));return c?clean(c.name):'Khác'}
function catsPanel(s){
 const rows=spendByCat(data,s.current),total=sum(rows,r=>r.spent),planned=sum(rows,r=>r.limit||0),over=rows.filter(r=>r.limit&&r.spent>r.limit)
 const shown=rows.sort((a,b)=>b.spent-a.spent||(b.limit||0)-(a.limit||0)),slices=shown.filter(r=>r.spent)
 let at=0
 const arcs=slices.map(r=>{const pct=100*r.spent/total,from=at;at+=pct;return `<circle cx="80" cy="80" r="64" pathLength="100" stroke="${r.color}" stroke-dasharray="${Math.max(.2,pct-(slices.length>1?.8:0))} 100" stroke-dashoffset="-${from}" transform="rotate(-90 80 80)"><title>${clean(r.name)} · ${money(r.spent)}</title></circle>`}).join('')
 return `<div class="catsLayout">${card(glyphHead('ChartPie','Chi theo danh mục','#3f83d0'),`<div class="catRing"><svg viewBox="0 0 160 160" role="img" aria-label="Tỷ lệ chi theo danh mục"><circle class="base" cx="80" cy="80" r="64"/>${arcs}</svg><div><small>Tổng chi</small><strong>${money(total)}</strong>${planned?`<small>Ngân sách ${money(planned)}</small>`:''}</div></div>
 <div class="ringLegend">${slices.slice(0,6).map(r=>`<span style="--dot:${r.color}">${clean(r.name)} <b>${Math.round(100*r.spent/total)}%</b></span>`).join('')||'<p class="sub">Ghi khoản chi đầu tiên để xem biểu đồ.</p>'}</div>${over.length?`<p class="warning">Vượt ngân sách: ${over.map(r=>clean(r.name)).join(', ')}.</p>`:''}`)}
 ${card(glyphHead('ShoppingBag','Ngân sách từng danh mục','var(--accent)'),`<div class="catRows">${shown.map(r=>{const pct=r.limit?100*r.spent/r.limit:0;return `<button data-do="cat:${r.id}" style="--hue:${pct>100?'var(--red)':r.color}"><span class="catIcon">${I(r.icon,18)}</span><div><div class="spread"><b>${clean(r.name)}</b><span>${money(r.spent)}${r.limit?`<small> / ${money(r.limit)}</small>`:''}</span></div>${r.limit?meter(pct):''}<small>${r.limit?(pct>100?'Vượt '+money(r.spent-r.limit):'Còn '+money(r.limit-r.spent)):r.count?r.count+' khoản · Chưa đặt ngân sách':'Chưa đặt ngân sách'}</small></div></button>`}).join('')}</div>`,primary('cat','Danh mục mới'))}</div>`
}
function catForm(id){
 const c=categories(data).find(x=>x.id===id)||{color:'#3f83d0',icon:'Shapes',limit:0},built=baseCats.some(b=>baseId(b[0])===id)
 const icons=['Coffee','ShoppingBasket','Bike','House','ShoppingBag','HeartPulse','GraduationCap','Gamepad2','Users','Gift','Smartphone','Shapes','Dumbbell','Music','Film','Laptop','BriefcaseBusiness','Leaf']
 dialog(id?'Sửa danh mục':'Danh mục mới',titleInput(c.name,'Tên danh mục')+cashInput('limit','Ngân sách mỗi tháng, nhập 0 nếu không giới hạn',c.limit||0,0)+
 `<div class="field"><span>Biểu tượng</span><div class="iconPick">${icons.map(n=>`<label><input type="radio" name="icon" value="${n}" aria-label="${n}" ${n===c.icon?'checked':''}><i>${I(n,18)}</i></label>`).join('')}</div></div>`+input('color','Màu',c.color,'color'),'Lưu',f=>updateOne('cats',{id:id||uid(),name:f.name.trim(),icon:f.icon||'Shapes',color:f.color,limit:+f.limit,date:c.date||today()},'Đã lưu danh mục'),
 id&&!built?deleteBtn('cats',id):'')
}
function walletsPanel(){
 const rows=wallets(data)
 return `<div class="walletGrid">${rows.map(w=>`<button class="walletCard" data-do="wallet:${w.id}" style="--hue:${w.color||'#15916a'}"><span>${I(walletKinds[w.kind]?.[1]||'Wallet',20)}${walletKinds[w.kind]?.[0]||'Ví'}</span><b>${clean(w.name)}</b><strong>${money(w.balance)}</strong></button>`).join('')}
 <button class="walletCard add" data-do="wallet">${I('Plus',22)}<b>Thêm ví</b><small>Tài khoản ngân hàng, ví điện tử, tiền mặt</small></button></div>
 ${card(glyphHead('ArrowLeftRight','Chuyển giữa các ví','#8a6ccb'),data.transactions.filter(x=>x.type==='transfer').slice(-12).reverse().map(x=>`<button data-do="editTxn:${x.id}" class="fileline"><span class="tile">${I('ArrowLeftRight')}</span><div><b>${clean(walletName(x.wallet))} → ${clean(walletName(x.to))}</b><small>${vnDate(x.date)} · ${clean(x.name)}</small></div><b>${money(x.amount)}</b>${I('ChevronRight',16)}</button>`).join('')||nothing('ArrowLeftRight',rows.length>1?'Chưa có lần chuyển nào':'Thêm ví thứ hai để chuyển tiền qua lại'),rows.length>1?primary('txn:transfer','Chuyển tiền','ArrowLeftRight'):'')}`
}
function walletForm(id){
 const w=wallets(data).find(x=>x.id===id)||{kind:'bank',color:habitHues[(data.wallets.length+2)%habitHues.length]}
 const used=data.transactions.some(x=>x.wallet===id||x.to===id)
 dialog(id?'Sửa ví':'Ví mới',titleInput(w.name,'Tên ví')+grid(select('kind','Loại',w.kind,Object.fromEntries(Object.entries(walletKinds).map(([k,[n]])=>[k,n]))),input('color','Màu',w.color||'#15916a','color'))+(id?`<p>Số dư hiện tại <b>${money(w.balance)}</b></p>`+(used&&id!==mainWallet?'<small>Ví đã có giao dịch nên không thể xóa. Hãy chuyển các giao dịch sang ví khác trước.</small>':''):cashInput('start','Số dư đang có',0,0)),'Lưu ví',f=>{
  const item={id:id||uid(),name:f.name.trim(),kind:f.kind,color:f.color,date:w.date||today()}
  return update(d=>{
   const i=d.wallets.findIndex(x=>x.id===item.id)
   if(i<0)d.wallets.push(item);else d.wallets[i]=item
   if(+f.start)d.transactions.push({id:uid(),type:'opening',name:'Số dư ban đầu · '+item.name,date:today(),amount:+f.start,wallet:item.id})
  },'Đã lưu ví')
 },id&&!used&&id!==mainWallet?deleteBtn('wallets',id):'')
}
function loansPanel(){
 const rows=people(data),owed=sum(rows,p=>Math.max(0,p.owed)),owe=sum(rows,p=>Math.max(0,p.owe)),open=rows.filter(p=>p.owed>0||p.owe>0),closed=rows.filter(p=>p.owed<=0&&p.owe<=0)
 const row=p=>`<div class="loanRow"><span class="avatar">${clean([...p.name.trim()][0]?.toUpperCase()||'?')}</span><div><b>${clean(p.name)}</b><small>${p.items.length} giao dịch · Gần nhất ${vnDate(p.date)}</small></div>
 ${p.owed>0?`<div class="loanSum good"><b>${money(p.owed)}</b><small>Nợ bạn</small></div>${button('loan:collect:'+encodeURIComponent(p.name),'Đã nhận lại','ArrowDownLeft')}`:''}
 ${p.owe>0?`<div class="loanSum bad"><b>${money(p.owe)}</b><small>Bạn nợ</small></div>${button('loan:giveback:'+encodeURIComponent(p.name),'Đã trả','ArrowUpRight')}`:''}</div>`
 return `<div class="metrics pair loanTotals">${metric('Người khác nợ bạn',owed,'ArrowDownLeft')}${metric('Bạn đang nợ',owe,'ArrowUpRight')}</div>
 ${card(glyphHead('HandCoins','Sổ vay mượn','var(--accent)'),open.map(row).join('')||nothing('HandCoins','Không còn khoản vay mượn nào','Ghi nhanh bằng câu như “cho Hùng vay 500k” hoặc “mượn Nam 200k”.'),`<div class="row">${button('split','Chia tiền nhóm','Split')}${button('loan:lend','Cho vay','ArrowUpRight')}${primary('loan:borrow','Đi mượn')}</div>`)}
 ${closed.length?`<p class="sub">Đã xong: ${closed.map(p=>clean(p.name)).join(', ')}</p>`:''}`
}

function splitForm(){
 const names=people(data).map(p=>p.name),many=data.wallets.length>0
 dialog('Chia tiền nhóm',titleInput('','Khoản chung, ví dụ: Ăn tối')+grid(cashInput('amount','Tổng tiền'),input('date','Ngày',today(),'date','required max="'+today()+'"'))+`<label>Đi cùng ai, ngăn bằng dấu phẩy<input name="people" required maxlength="1000" placeholder="Hùng, Nam, Lan" autocomplete="off"></label>${names.length?`<div class="suggest nameChips">${names.slice(0,8).map(n=>`<button type="button" class="linkChip" data-name="${clean(n)}">${I('Plus',13)} ${clean(n)}</button>`).join('')}</div>`:''}`+
 grid(select('payer','Ai đã trả?','',{'':'Tôi trả'}),pickCats(''))+(many?select('wallet','Ví dùng để trả',mainWallet,Object.fromEntries(wallets(data).map(w=>[w.id,w.name]))):'')+'<div class="markPreview" id="splitPreview" aria-live="polite"></div>','Chia và ghi sổ',f=>{
  const rows=splitBill({name:f.name.trim(),amount:+f.amount,date:f.date,people:f.people.split(','),payer:f.payer,cat:f.cat,wallet:f.wallet&&f.wallet!==mainWallet?f.wallet:''})
  view='finance';finTab='loans'
  return update(d=>d.transactions.push(...rows.map(x=>({...x,id:uid()}))),'Đã chia cho '+(new Set(f.people.split(',').map(x=>x.trim()).filter(Boolean)).size+1)+' người')
 })
 const form=$('#form'),field=n=>form.querySelector('[name='+n+']')
 const show=()=>{
  const list=[...new Set(field('people').value.split(',').map(x=>x.trim()).filter(Boolean))],payer=field('payer'),old=payer.value,amount=+field('amount').value.replace(/\D/g,'')
  payer.innerHTML='<option value="">Tôi trả</option>'+list.map(n=>`<option value="${clean(n)}">${clean(n)} trả</option>`).join('');payer.value=list.includes(old)?old:''
  if(!list.length||!amount){$('#splitPreview').innerHTML='<span>Nhập số tiền và tên để xem mỗi người bao nhiêu.</span>';return}
  const share=Math.floor(amount/(list.length+1))
  $('#splitPreview').innerHTML=`<span>Mỗi người <b>${money(share)}</b></span><span>${payer.value?`Bạn nợ ${clean(payer.value)} <b>${money(share)}</b>`:`${list.length} người nợ bạn <b>${money(share*list.length)}</b>`}</span>`
 }
 form.addEventListener('input',show)
 form.querySelector('.nameChips')?.addEventListener('click',e=>{const b=e.target.closest('[data-name]');if(!b)return;const list=field('people').value.split(',').map(x=>x.trim()).filter(Boolean),n=b.dataset.name;field('people').value=(list.includes(n)?list.filter(x=>x!==n):[...list,n]).join(', ');show()})
 show()
}

/* Yearly report */
const shortMoney=v=>Math.abs(v)>=1e9?markText(Math.round(v/1e8)/10)+' tỷ':Math.abs(v)>=1e6?markText(Math.round(v/1e5)/10)+' tr':Math.abs(v)>=1e3?Math.round(v/1e3)+'k':String(Math.round(v))
const reportMetrics=r=>metric('Giữ lại cả năm',r.kept,'PiggyBank','balance')+metric('Tổng thu',r.income,'TrendingUp')+metric('Tổng chi',r.spend,'TrendingDown')+metric('Chi trung bình tháng',r.average,'CalendarDays')+metric('Đã trả nợ',r.repaid,'CreditCard')
function reportPanel(r){
 const top=Math.max(1,...r.months.flatMap(m=>[m.income,m.spend])),step=10**Math.floor(Math.log10(top)),max=Math.ceil(top/step*2)/2*step,change=(a,b)=>b?(a>=b?'Tăng ':'Giảm ')+Math.abs(Math.round(100*(a-b)/b))+'%':''
 const notes=[r.rate==null?'':r.rate>=0?`Bạn giữ lại <b>${r.rate}%</b> thu nhập.`:`Bạn chi vượt thu nhập <b>${-r.rate}%</b>.`,r.previous.spend?`${change(r.spend,r.previous.spend)} chi so với năm ${r.year-1}.`:'',r.cats[0]?`Chi nhiều nhất cho <b>${clean(r.cats[0].name)}</b>, ${Math.round(100*r.cats[0].spent/r.spend)}% tổng chi.`:''].filter(Boolean)
 if(!r.count)return card(glyphHead('ChartColumn','Báo cáo năm '+r.year,'#168a6d'),nothing('ChartColumn','Chưa có giao dịch trong năm '+r.year,'Chọn năm khác ở phía trên hoặc ghi giao dịch đầu tiên.'))
 return card(glyphHead('ChartColumn','Thu và chi theo tháng','#168a6d'),`<div class="spread reportTop"><p>${notes.join(' ')}</p><div class="moodLegend"><span style="--dot:#168a6d">Thu</span><span style="--dot:#d97b2b">Chi</span></div></div>
 <div class="yearBars"><div class="yearScale">${[1,.5,0].map(k=>`<span>${shortMoney(max*k)}</span>`).join('')}</div>${r.months.map((m,i)=>`<button data-do="reportMonth:${m.month}" class="${m.future?'next':''} ${m.month===month(today())?'now':''}" ${m.future?'disabled':''} aria-label="Tháng ${i+1}, thu ${money(m.income)}, chi ${money(m.spend)}"><span class="pairBars"><i style="height:${100*m.income/max}%;--dot:#168a6d"></i><i style="height:${100*m.spend/max}%;--dot:#d97b2b"></i></span><small>Th ${i+1}</small>${m.future?'':`<span class="tip" aria-hidden="true"><b>Tháng ${i+1}</b><span>Thu <b>${money(m.income)}</b></span><span>Chi <b>${money(m.spend)}</b></span><span>Còn <b>${money(m.kept)}</b></span></span>`}</button>`).join('')}</div>`,button('reportCSV','Xuất Excel','FileSpreadsheet'))+
 `<div class="reportGrid">${card(glyphHead('ShoppingBag','Danh mục theo tháng','#d97b2b'),r.cats.length?`<div class="heatWrap"><table class="heatTable"><thead><tr><th scope="col">Danh mục</th>${r.months.map((m,i)=>`<th scope="col">${i+1}</th>`).join('')}<th scope="col">Cả năm</th></tr></thead><tbody>${r.cats.map(c=>{const most=Math.max(...r.cats.flatMap(c=>c.byMonth));return `<tr><th scope="row"><span>${I(c.icon,15)} ${clean(c.name)}</span></th>${c.byMonth.map((v,i)=>`<td style="--v:${v?Math.round(12+63*Math.sqrt(v/most)):0}%" title="${clean(c.name)} · Tháng ${i+1} · ${money(v)}">${v?shortMoney(v):''}</td>`).join('')}<td class="sum">${shortMoney(c.spent)}</td></tr>`}).join('')}</tbody></table></div>`:nothing('ShoppingBag','Chưa có khoản chi'))}
 ${card(glyphHead('ReceiptText','Khoản chi lớn nhất','#3f83d0'),r.top.map(x=>`<button class="fileline" data-do="editTxn:${x.id}"><div><b>${clean(x.name)}</b><small>${vnDate(x.date)}</small></div><b>${money(x.amount)}</b></button>`).join('')||nothing('ReceiptText','Chưa có khoản chi'))}</div>`
}
async function exportReport(){
 const year=finDate.slice(0,4),flat=s=>String(s).replace(/[\t\r\n]+/g,' '),rows=[['Ngày','Loại','Nội dung','Danh mục','Ví','Người liên quan','Số tiền'],...data.transactions.filter(x=>x.date.startsWith(year)).sort((a,b)=>a.date.localeCompare(b.date)).map(x=>[vnDate(x.date),txnKinds[x.type],x.name,isSpend(x)?categories(data).find(c=>c.id===catOf(x))?.name||'':'',x.type==='transfer'?walletName(x.wallet)+' → '+walletName(x.to):walletName(x.wallet),x.who||'',(positive(x)||x.type==='transfer'?1:-1)*x.amount])]
 download(await actionDocument('Thu-chi.xlsx',rows.map(r=>r.map(v=>{const s=flat(v);return s.includes('"')?'"'+s.replaceAll('"','""')+'"':s}).join('\t')).join('\n')),'Planora-thu-chi-'+year+'.xlsx')
 toast('Đã xuất '+(rows.length-1)+' giao dịch')
}

/* Statements stay in memory until the user confirms the preview. */
async function firstSheet(file){
 if(file.size>16*1024*1024)throw Error('Tệp sao kê tối đa 16 MiB.')
 if(!/\.xlsx$/i.test(file.name)){
  const bytes=await file.arrayBuffer()
  let text=new TextDecoder().decode(bytes)
  if(text.includes('\uFFFD'))text=new TextDecoder('windows-1258').decode(bytes)
  text=text.replace(/^\uFEFF/,'')
  const head=text.slice(0,5000),delim=['\t',';',',','|'].map(d=>[d,head.split(d).length]).sort((a,b)=>b[1]-a[1])[0][0]
  return parseDelimited(text,delim)
 }
 const zip=await officeZip(file),rels=await readPart(zip,'xl/_rels/workbook.xml.rels'),book=await readPart(zip,'xl/workbook.xml')
 const sheet=tags(book,'sheet')[0],rid=sheet?.getAttribute('r:id')
 const target=tags(rels,'Relationship').find(r=>r.getAttribute('Id')===rid)?.getAttribute('Target')
 if(!target)throw Error('Không đọc được trang tính đầu tiên.')
 const doc=await readPart(zip,target.startsWith('/')?target.slice(1):'xl/'+target),strings=zip.file('xl/sharedStrings.xml')?tags(await readPart(zip,'xl/sharedStrings.xml'),'si').map(n=>tags(n,'t').map(t=>t.textContent).join('')):[]
 const rows=[]
 for(const r of tags(doc,'row')){
  if(rows.length>20000)throw Error('Sao kê có quá nhiều dòng. Hãy chia nhỏ theo tháng.')
  const row=[]
  for(const c of tags(r,'c')){
   const i=colIndex(c.getAttribute('r')||'A1'),v=tags(c,'v')[0]?.textContent??''
   if(i<200)row[i]=c.getAttribute('t')==='s'?strings[+v]??'':c.getAttribute('t')==='inlineStr'?tags(c,'t').map(t=>t.textContent).join(''):/e/i.test(v)?String(Number(v)):v
  }
  rows.push(Array.from(row,v=>v??''))
 }
 return rows
}
function chooseStatement(){
 const el=document.createElement('input')
 el.type='file';el.accept='.csv,.tsv,.txt,.xlsx'
 el.onchange=async()=>{
  const s=session
  try{
   const rows=(await firstSheet(el.files[0])).filter(r=>r.some(c=>String(c).trim()))
   if(session===s)statementDialog(rows)
  }catch(e){error(e)}
 }
 el.click()
}
function statementDialog(rows){
 if(rows.length<2)throw Error('Tệp chưa có dòng giao dịch nào.')
 const map=statementColumns(rows),headings=rows[Math.max(0,map.header)],print=map.header<0?'':headings.map(c=>plainText(String(c)).trim()).join('|').slice(0,600)
 // The same bank uses the same headings, so its columns and wallet are remembered.
 const bank=print&&data.prefs.banks?.find(b=>b.head===print),names=['date','name','debit','credit','amount'],learned=learnedCats(data),chosen=new Map()
 if(bank)names.forEach((k,i)=>map[k]=bank.cols[i])
 const width=Math.max(...rows.slice(0,50).map(r=>r.length)),head=rows[Math.max(0,map.header)]
 const opts={'-1':'Không có',...Object.fromEntries(Array.from({length:width},(_,i)=>['c'+i,(String(head[i]||'').trim()||'Cột '+colName(i)).slice(0,40)]))},key=n=>n<0?'-1':'c'+n
 dialog('Nhập sao kê ngân hàng',`<p>${bank?'Planora dùng lại các cột bạn đã chọn cho ngân hàng này.':'Kiểm tra cột Planora đã nhận ra. Lần sau Planora sẽ nhớ cho ngân hàng này.'} Dữ liệu chỉ đọc trên máy này.</p>`+grid(select('cDate','Ngày',key(map.date),opts),select('cName','Nội dung',key(map.name),opts))+`<div class="three">${select('cDebit','Tiền ra',key(map.debit),opts)}${select('cCredit','Tiền vào',key(map.credit),opts)}${select('cAmount','Hoặc một cột số tiền',key(map.amount),opts)}</div>`+select('wallet','Ghi vào ví',wallets(data).some(w=>w.id===bank?.wallet)?bank.wallet:mainWallet,Object.fromEntries(wallets(data).map(w=>[w.id,w.name])))+'<div id="statementRows"></div>','Nhập giao dịch',async f=>{
  const list=pick().filter(x=>!x.dup)
  if(!list.length)throw Error('Không có giao dịch mới để nhập.')
  if(list.length>5000)throw Error('Nhập tối đa 5.000 giao dịch mỗi lần.')
  finDate=first(list.map(x=>x.date).sort().at(-1));finTab='log';chosenDay='';view='finance'
  await update(d=>{
   d.transactions.push(...list.map(({dup,...x})=>({id:uid(),...x,...(f.wallet===mainWallet?{}:{wallet:f.wallet})})))
   if(print)d.prefs.banks=[{head:print,wallet:f.wallet,cols:[col('cDate'),col('cName'),col('cDebit'),col('cCredit'),col('cAmount')]},...(d.prefs.banks||[]).filter(b=>b.head!==print)].slice(0,20)
  },'Đã nhập '+list.length+' giao dịch')
 },'','statementBox')
 const form=$('#form'),col=n=>form.elements[n].value==='-1'?-1:+form.elements[n].value.slice(1)
 function pick(){
  const seen=new Map()
  for(const x of data.transactions){const k=[x.date,x.amount,plainText(x.name)].join('|');seen.set(k,(seen.get(k)||0)+1)}
  return statementItems(rows,{header:map.header,date:col('cDate'),name:col('cName'),debit:col('cDebit'),credit:col('cCredit'),amount:col('cAmount')}).filter(x=>x.date<=today()).map(x=>{
   const k=[x.date,x.amount,plainText(x.name)].join('|'),n=seen.get(k)||0
   if(n)seen.set(k,n-1)
   const m=merchant(x.name),cat=x.type==='expense'?chosen.get(m)||learned.get(m):''
   return {...x,...(cat?{cat}:{}),dup:n>0}
  })
 }
 function preview(){
  const list=pick(),fresh=list.filter(x=>!x.dup)
  $('#statementRows').innerHTML=list.length?`<div class="spread"><b>${fresh.length} giao dịch mới</b><small>${list.length-fresh.length?list.length-fresh.length+' khoản đã có, sẽ bỏ qua · ':''}Vào ${money(sum(fresh.filter(x=>x.type==='income')))} · Ra ${money(sum(fresh.filter(x=>x.type==='expense')))}</small></div><div class="statementList">${list.slice(0,40).map(x=>`<div class="${x.dup?'dup':''}"><small>${compactDate(x.date)}</small><span>${clean(x.name)}<small>${x.dup?'Đã có':x.type==='expense'?`<select data-merchant="${clean(merchant(x.name))}" aria-label="Danh mục của ${clean(x.name)}">${categories(data).map(c=>`<option value="${c.id}" ${c.id===catOf(x)?'selected':''}>${clean(c.name)}</option>`).join('')}</select>`:'Thu nhập'}</small></span><b class="${x.type==='income'?'good':''}">${x.type==='income'?'+':'−'}${money(x.amount)}</b></div>`).join('')}</div>${list.length>40?'<small>Đang hiện 40 dòng đầu.</small>':''}`:'<p class="warning">Chưa đọc được giao dịch. Hãy chọn lại cột ngày và số tiền.</p>'
 }
 form.addEventListener('change',e=>{
  const m=e.target.dataset?.merchant
  // One choice covers every line from the same shop.
  if(m!=null)chosen.set(m,e.target.value)
  const at=$('.statementList')?.scrollTop||0;preview();if($('.statementList'))$('.statementList').scrollTop=at
 });preview()
}

/* Suggest turning a repeated expense into a monthly bill. */
function againPanel(){
 const list=monthlyHabits(data)
 return list.length?card(glyphHead('Repeat','Có vẻ là chi phí hằng tháng','#8a6ccb'),`<p class="sub">Các khoản này lặp lại nhiều tháng liền. Thêm vào chi phí cố định để Planora trừ trước và nhắc hạn.</p><div class="againList">${list.map(x=>`<div class="fileline"><div><b>${clean(x.name)}</b><small>Khoảng ${money(x.amount)} · ngày ${x.due} · ${x.count} tháng liền</small></div>${button('againAdd:'+encodeURIComponent(x.key),'Thêm','Plus')}${ib('againSkip:'+encodeURIComponent(x.key),'X','Không phải hằng tháng','flat')}</div>`).join('')}</div>`):''
}
function againAdd(id){
 const key=decodeURIComponent(id),x=monthlyHabits(data).find(x=>x.key===key)
 if(!x)return toast('Khoản này đã thay đổi.')
 dialog('Thêm chi phí hằng tháng',titleInput(x.name,'Khoản phải chi')+cashInput('amount','Số tiền mỗi kỳ',x.amount)+input('due','Ngày đến hạn',x.due,'number','required min=1 max=31')+(month(x.last.date)===month(today())?'<small>Khoản đã chi tháng này sẽ được tính là đã trả.</small>':''),'Thêm chi phí',f=>{
  const paid=month(x.last.date)===month(today())?x.last.id:'',amount=Math.max(+f.amount,paid?x.last.amount:0),bill={id:uid(),name:f.name.trim(),amount,date:first(today()),due:+f.due,repeat:true}
  // The new name may differ, so the shop is also marked as handled.
  return update(d=>{d.bills.push(bill);d.prefs.notBills=[...new Set([...(d.prefs.notBills||[]),key])].slice(-300);const t=d.transactions.find(t=>t.id===paid);if(t){t.type='bill';t.ref=bill.id;delete t.cat}},'Đã thêm chi phí hằng tháng')
 },button('close','Hủy'))
}
const againSkip=id=>update(d=>{d.prefs.notBills=[...new Set([...(d.prefs.notBills||[]),decodeURIComponent(id)])].slice(-300)},'Sẽ không gợi ý khoản này nữa')
