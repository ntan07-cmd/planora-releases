// Generated documents stay inside the workspace. Never interpret model output as HTML or commands.
async function actionDocument(name,text,previous){
 const ext=extension(name),word=ext==='docx',sheet=ext==='xlsx'
 if(!word&&!sheet){
  if(!/^(txt|md|markdown|csv|tsv|json|js|css|html|py|sql|jsx|tsx?|java|cpp|cs|c|h|go|php|yaml|yml|xml|sass|scss|swift|rb|rs|toml|ini|log|vue|mdx|mjs|cjs|kt|tex|r|svelte|conf)$/.test(ext))throw Error('Chưa thể viết định dạng này. Chọn tệp văn bản, mã nguồn, Word hoặc Excel.')
  if(previous){
   let old
   try{old=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(await previous.arrayBuffer())}catch{throw Error('Chỉ ghi nối vào văn bản UTF-8.')}
   text=old+(old&&!old.endsWith('\n')?'\n':'')+text
  }
  if(ext==='json')try{JSON.parse(text)}catch{throw Error('Nội dung JSON không hợp lệ.')}
  if(['csv','tsv'].includes(ext)&&parseDelimited(text,ext==='csv'?',':'\t').some(row=>row.some(c=>/^\s*[=+@-]/.test(c)&&!/^[-+]\d+(\.\d+)?$/.test(c.trim()))))throw Error('Bảng có ô giống công thức. Hãy dùng XLSX để lưu ô này dưới dạng chữ.')
  const mime={md:'text/markdown',csv:'text/csv',tsv:'text/tab-separated-values',json:'application/json'}[ext]
  return new Blob([text],{type:mime||'text/plain'})
 }
 const zip=previous?await officeZip(previous):new (getLocalLib('zip'))()
 const rel='http://schemas.openxmlformats.org/officeDocument/2006/relationships'
 const base='application/vnd.openxmlformats-officedocument.'+(word?'wordprocessingml':'spreadsheetml')
 const main=word?'word/document.xml':'xl/workbook.xml'
 const ns='http://schemas.openxmlformats.org/'+(word?'wordprocessingml':'spreadsheetml')+'/2006/main'
 const relationship=(kind,target)=>'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="'+rel+'/'+kind+'" Target="'+target+'"/></Relationships>'
 if(!previous){
  zip.file('_rels/.rels',relationship('officeDocument',main))
  zip.file('[Content_Types].xml','<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/'+main+'" ContentType="'+base+(word?'.document':'.sheet')+'.main+xml"/>'+(word?'':'<Override PartName="/xl/worksheets/sheet1.xml" ContentType="'+base+'.worksheet+xml"/>')+'</Types>')
  if(word)zip.file(main,'<w:document xmlns:w="'+ns+'"><w:body/></w:document>')
  else{
   zip.file(main,'<workbook xmlns="'+ns+'" xmlns:r="'+rel+'"><sheets><sheet name="Dữ liệu" sheetId="1" r:id="rId1"/></sheets></workbook>')
   zip.file('xl/_rels/workbook.xml.rels',relationship('worksheet','worksheets/sheet1.xml'))
   zip.file('xl/worksheets/sheet1.xml','<worksheet xmlns="'+ns+'"><sheetData/></worksheet>')
  }
 }
 const path=word?main:'xl/worksheets/sheet1.xml'
 const doc=await readPart(zip,path)
 const root=tags(doc,word?'body':'sheetData')[0]
 if(!root||root.namespaceURI!==ns)throw Error('Không tìm thấy vùng ghi dữ liệu.')
 function add(parent,key,attrs={},before=null){
  const el=doc.createElementNS(ns,word?'w:'+key:key)
  for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v)
  parent.insertBefore(el,before)
  return el
 }
 if(word){
  for(const line of text.split(/\r?\n/)){
   const p=add(root,'p',{},childrenBy(root,'sectPr')[0]||null)
   const t=add(add(p,'r'),'t')
   t.setAttributeNS('http://www.w3.org/XML/1998/namespace','xml:space','preserve');t.textContent=line
  }
 }else{
  if(previous&&tags(await readPart(zip,main),'sheet').length!==1)throw Error('Hãy dùng trình sửa để chọn trang tính cần cập nhật.')
  let n=childrenBy(root,'row').reduce((max,r)=>Math.max(max,+r.getAttribute('r')),0)
  tags(doc,'dimension')[0]?.remove()
  for(const values of parseDelimited(text,text.includes('\t')?'\t':',')){
   if(values.length>256||!Number.isSafeInteger(n)||n>=1048576)throw Error('Bảng vượt giới hạn hàng hoặc cột.')
   const row=add(root,'row',{r:++n})
   values.forEach((v,i)=>{
    if(v.length>32767)throw Error('Nội dung ô quá dài.')
    const numeric=/^-?(0|[1-9]\d*)(\.\d+)?$/.test(v)&&v.length<=15
    const c=add(row,'c',{r:colName(i)+n,t:numeric?'n':'inlineStr'})
    const cell=numeric?add(c,'v'):add(add(c,'is'),'t')
    cell.textContent=v
   })
  }
 }
 zip.file(path,xmlText(doc))
 return zipBlob(zip,base+(word?'.document':'.sheet'))
}

async function stageActions(actions,source,base,context){
 const next=structuredClone(source),items={},undoFiles={},rows=[],alerts=[]
 const key=v=>v.trim().normalize('NFC').toLocaleLowerCase('vi')
 function one(list,name){
  const exact=list.filter(x=>key(x.name)===key(name))
  const matches=exact.length?exact:list.filter(x=>docSearch(x.name.trim())===docSearch(name.trim()))
  if(matches.length>1)throw Error('Có nhiều mục tên “'+name+'”. Hãy chọn đường dẫn hoặc tên cụ thể hơn.')
  return matches[0]
 }
 const children=parent=>[...next.folders,...next.docs].filter(f=>f.parent===parent)
 const describe=(action,target,detail='')=>rows.push({action,target,detail})
 const pathFor=id=>{
  const parts=[]
  while(id){
   const f=next.folders.find(x=>x.id===id)
   if(!f||parts.length>100)throw Error('Thư mục không còn tồn tại.')
   parts.unshift(f.name);id=f.parent
  }
  return parts.join('/')
 }
 let destination,focusNote,focusEvent,focusYear
 function resolvePath(target,isFolder,create){
  const parts=target.split('/').map(s=>s.trim().normalize('NFC'))
  if(parts.length>32||parts.some(p=>!p||p==='.'||p==='..'||p.length>200||/[\\:*?"<>|\u0000-\u001f\u202a-\u202e\u2066-\u2069]/.test(p)))throw Error('Đường dẫn không hợp lệ. Dùng / giữa các cấp thư mục trong Planora.')
  const name=isFolder?'':parts.pop()
  let parent=context
  const top=parts.length&&one(children(''),parts[0])
  if(top&&!('size' in top))parent=''
  if(!isFolder&&!create&&!parts.length&&!one(children(parent),name)){
   const match=one(next.docs,name)
   if(match)parent=match.parent
  }
  for(const part of parts){
   let f=one(children(parent),part)
   if(f&&'size' in f)throw Error('Tên thư mục trùng tệp “'+part+'”.')
   if(!f){
    if(!create)throw Error('Không tìm thấy thư mục “'+part+'”.')
    f={id:uid(),name:part,parent}
    next.folders.push(f)
    describe('Tạo thư mục',pathFor(f.id))
   }
   parent=f.id
  }
  return {parent,name,path:[pathFor(parent),name].filter(Boolean).join('/'),existing:name&&one(children(parent),name)}
 }
 const ledger=[]
 for(const a of actions){
  const {op,source:part,content}=a
  const target=a.target.trim()
  if(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(content))throw Error('Văn bản chứa ký tự không hỗ trợ.')
  if(op==='folder'){
   destination=resolvePath(target,true,true).parent
   continue
  }
  if(op==='move'){
   const f=resolvePath(target,false,false).existing
   if(!f||roots.some(([id])=>id===f.id))throw Error('Không tìm thấy mục hoặc bạn đang chọn thư mục gốc.')
   const to=resolvePath(content,false,true)
   if(to.existing)throw Error('Đích đã tồn tại. Hãy chọn tên khác.')
   if('size' in f&&extension(f.name)!==extension(to.name))throw Error('Khi chuyển tệp cần giữ nguyên phần mở rộng.')
   for(let id=to.parent;id;id=next.folders.find(x=>x.id===id)?.parent){
    if(id===f.id)throw Error('Không thể chuyển thư mục vào chính nó hoặc một thư mục con.')
   }
   describe('Di chuyển hoặc đổi tên',target,'→ '+to.path)
   f.name=to.name;f.parent=to.parent;destination=to.parent
   continue
  }
  if(['file','append','replace'].includes(op)){
   const {parent,name,path,existing}=resolvePath(op==='file'&&!extension(target.split('/').at(-1))?target+'.md':target,false,op==='file')
   if(op==='file'&&existing)throw Error('Đã có “'+path+'”. Hãy đổi tên, ghi thêm hoặc ghi đè rõ ràng.')
   if(op!=='file'&&(!existing||!('size' in existing)))throw Error('Không tìm thấy tệp “'+path+'”.')
   const staged=existing&&items[existing.id]
   if(existing&&(!content||existing.size>8*1024*1024))throw Error('Cần nội dung mới và tệp gốc không quá 8 MiB.')
   if(sum(Object.values(items),b=>b.size)+(existing?.size||0)>32*1024*1024)throw Error('Hãy chia các tệp cần sửa thành nhiều lần.')
   const old=staged||(existing?await readBlob(existing):null)
   const blob=await actionDocument(name,content,op==='append'?old:null)
   const f=existing||{id:uid(),name,parent}
   if(existing&&!staged){
    let n=1,backup
    do{backup=name.slice(0,name.lastIndexOf('.'))+' (bản trước '+(n++)+').'+extension(name)}while(one(children(parent),backup))
    const copy={...existing,id:uid(),name:backup}
    next.docs.push(copy);items[copy.id]=old;undoFiles[copy.id]=null;undoFiles[f.id]=old
    describe('Giữ bản trước',backup)
   }else if(!existing){next.docs.push(f);undoFiles[f.id]=null}
   Object.assign(f,{date:base,type:blob.type,size:blob.size})
   items[f.id]=blob
   describe(op==='file'?'Tạo tệp':op==='append'?'Ghi thêm':'Ghi đè',path,content||'Tệp trống')
   destination=parent
   continue
  }
  if(['note','extend','diagram','attach'].includes(op)){
   let note=one(next.notes,target)
   if(note&&op==='note')throw Error('Ghi chú đã tồn tại. Hãy yêu cầu viết thêm hoặc đổi tên.')
   if(!note){
    if(!['note','diagram'].includes(op))throw Error('Không tìm thấy ghi chú “'+target+'”.')
    note={id:uid(),name:target,html:'',summary:'',graphs:[],date:base,tag:'',pinned:false}
    next.notes.unshift(note)
   }
   if(op==='attach'){
    const {existing:f,path}=resolvePath(content,false,false)
    if(!f||!('size' in f))throw Error('Không tìm thấy tệp cần gắn.')
    note.html+='<p><button type="button" contenteditable="false" class="attached" data-attachment="'+f.id+'">📎 '+clean(f.name)+'</button></p>'
    describe('Gắn tệp vào ghi chú',target,path)
   }else if(op==='diagram'){
    const labels=content.split(/\s*(?:→|->|\n)\s*/).map(v=>v.trim()).filter(Boolean)
    if(labels.length<2||labels.length>25||labels.some(v=>v.length>120))throw Error('Nhập từ 2 đến 25 bước ngắn, phân tách bằng →.')
    const nodes=labels.map((label,i)=>graphNode(!i||i===labels.length-1?'circle':'box',(Math.floor(i/4)%2?3-i%4:i%4)*235,Math.floor(i/4)*150,label))
    const g={name:target,id:uid(),files:[],nodes,edges:nodes.slice(1).map((n,i)=>({id:uid(),from:nodes[i].id,to:n.id,text:'',curve:false}))}
    note.graphs.push(g)
    note.html+='<div contenteditable="false" class="chartBlock" data-diagram="'+g.id+'">Sơ đồ</div><p><br></p>'
    describe('Vẽ sơ đồ',target,labels.join(' → '))
   }else{
    note.html+=content.split(/\r?\n/).map(line=>'<p>'+(clean(line)||'<br>')+'</p>').join('')
    note.summary=[note.summary,content].filter(Boolean).join(' ').slice(0,1000)
    describe(op==='extend'?'Viết thêm ghi chú':'Tạo ghi chú',target,content)
   }
   note.date=base;focusNote=note.id
   continue
  }
  if(op==='progress'){
   const goal=one(next.goals,target)
   if(!goal||!/^\d{1,3}$/.test(content)||+content>100||!new RegExp('(?:^|\\D)'+content+'\\s*%').test(part))throw Error('Ghi rõ tên mục tiêu và tiến độ từ 0 đến 100%.')
   describe('Cập nhật mục tiêu',goal.name,goal.percent+'% → '+content+'%')
   goal.percent=+content;focusYear=+goal.date.slice(0,4)
   continue
  }
  if(op==='done'){
   const event=one(next.events.filter(e=>!e.done),target)
   if(!event)throw Error('Không tìm thấy việc đang mở “'+target+'”.')
   event.done=true;focusEvent=event.date;describe('Hoàn thành',event.name,vnDate(event.date));continue
  }
  const moving=op==='reschedule'?one(next.events.filter(e=>!e.done),target):null
  if(op==='reschedule'&&!moving)throw Error('Không tìm thấy lịch “'+target+'”.')
  let entries,ctx,phrase=part
  if(op==='entry'){
   quickPolicy(part,base)
   entries=quickLocal(part,base)
  }else{
   if(!['work','exam','task','study','goal','reschedule'].includes(op))throw Error('Thao tác chưa được hỗ trợ.')
   if(moving)phrase=part.split(/\s+(?:sang|thành|tới)\s+/iu).at(-1)
   const c=ctx=quickContext(phrase,base,base)
   if(c.amount!==null&&!c.reminder&&op!=='goal'&&/\b(thu|chi|luong|tiet kiem|devmmo)\b/.test(c.t))throw Error('Hãy tách riêng giao dịch với công việc.')
   const date=c.dated?c.date:a.date||moving?.date||(op==='goal'?base.slice(0,4)+'-12-31':base)
   const time=c.when||(c.flex?'':a.time||moving?.time||'')
   let until=c.until||(c.flex||c.when&&a.time!==c.when?'':a.until)
   if(moving?.until&&!until&&time){
    const delta=Date.parse(base+'T'+moving.until+'Z')-Date.parse(base+'T'+moving.time+'Z')
    const endTime=Date.parse(base+'T'+time+'Z')+delta
    if(!Number.isFinite(endTime))throw Error('Giờ mới không hợp lệ.')
    until=new Date(endTime).toISOString().slice(11,16)
   }
   entries=[{type:moving?.type||op,name:target,date,time,until,priority:moving?.priority||c.priority,note:moving?.note||content,group:'Cá nhân'}]
  }
  const valid=validQuick(entries,true)
  const out=arrangeQuick(phrase,valid,next.events.filter(x=>x.id!==moving?.id),base,undefined,ctx?[ctx]:undefined)
  alerts.push(...out.alerts)
  if(moving&&out.batch.length!==1)throw Error('Chỉ dời một lịch mỗi lần.')
  for(const x of out.batch){
   const group=quickGroup(x)
   const detail=[vnDate(x.date),x.amount?money(x.amount):[x.time,x.until].filter(Boolean).join(' – '),x.note].filter(Boolean).join(' · ')
   if(!moving&&next[group].some(y=>y.name===x.name&&y.date===x.date&&y.time===x.time&&y.amount===x.amount))alerts.push('Có mục tương tự “'+x.name+'”.')
   if(moving){
    describe('Dời lịch',target,[vnDate(moving.date),moving.time,'→',detail].join(' '))
    Object.assign(moving,{date:x.date,time:x.time,until:x.until})
   }else if(group==='goals'){
    const {type,...goal}=x
    goal.note=content;next.goals.push(goal);focusYear=+x.date.slice(0,4)
    describe('Mục tiêu',x.name,detail)
   }else{
    if(x.amount)ledger.push(x)
    next[group].push(x)
    describe(x.amount?txnKinds[x.type]:kinds[x.type],x.name,detail)
   }
   if(group==='events')focusEvent=x.date
  }
 }
 if(ledger.length)validQuick(ledger,true)
 if(!rows.length)throw Error('Thư mục đã tồn tại. Không có thay đổi cần lưu.')
 if(rows.length>80)throw Error('Quá nhiều thay đổi. Hãy chia nhỏ yêu cầu.')
 checkedWorkspace(next)
 return {next,rows,alerts,items,undoFiles,destination,focusNote,focusEvent,focusYear}
}

async function previewActions(reply,text,s,source,base,fromDialog,field){
 const initialView=view,initialFolder=folder,initialAI=ai
 const active=()=>s===session&&source===data&&base===today()&&initialView===view&&initialFolder===folder&&initialAI===ai
 if(!active())return
 if(reply.actions.length===1&&reply.actions[0].op==='find'){
  if(fromDialog&&(field!==$('#form textarea')||field.value.trim()!==text)||!fromDialog&&(!$('#quick')||modal.open))return
  const a=reply.actions[0]
  const when=quickDate(docSearch(a.source),base,base)
  const date=['events','transactions','goals'].includes(a.content)&&when.dated?when.date:a.date
  launcher(a.target,a.content,date)
  return
 }
 const staged=await stageActions(reply.actions,source,base,view==='docs'?folder:'personal')
 const {next,rows,alerts,items,undoFiles,destination,focusNote,focusEvent,focusYear}=staged
 if(!active()||fromDialog&&(field!==$('#form textarea')||field.value.trim()!==text)||!fromDialog&&(!$('#quick')||modal.open))return
 const summary=rows.map(({action,target,detail})=>'<p style="overflow-wrap:anywhere"><small>'+clean(action)+'</small><br><b>'+clean(target)+'</b>'+(detail?'<br><span style="white-space:pre-wrap">'+clean(detail)+'</span>':'')+'</p>').join('')
 let saved
 async function undo(){
  if(session!==s||data!==saved||liveNote?.dirty)throw Error('Dữ liệu đã thay đổi. Hãy chỉnh từng mục để giữ các thay đổi mới.')
  const prev=quickBatch,last=quickFeedback
  quickBatch=null;quickFeedback=''
  try{
   await update(d=>Object.assign(d,source),'Đã hoàn tác toàn bộ',undoFiles)
   if(session===s&&folder&&!source.folders.some(f=>f.id===folder))folder=initialFolder||''
  }
  catch(e){quickBatch=prev;quickFeedback=last;throw e}
 }
 async function commit(){
  if(!active()||liveNote?.dirty||liveNote?.inflight)throw Error('Dữ liệu hoặc ngày đã thay đổi. Hãy xem lại yêu cầu.')
  const prev=[quickBatch,quickFeedback,quickDraft]
  quickBatch={undo}
  quickFeedback=reply.how+'Đã lưu '+rows.length+' thay đổi · '+rows.slice(-2).map(r=>r.target).join(' · ')
  quickDraft=''
  if($('#quick'))$('#quick').value=''
  try{
   await update(d=>Object.assign(d,next),'Đã lưu '+rows.length+' thay đổi',items)
   if(session!==s)return
   saved=data
  }catch(e){
   ;[quickBatch,quickFeedback,quickDraft]=prev
   if($('#quick'))$('#quick').value=quickDraft
   throw e
  }
  if(view==='docs'&&destination!==undefined){folder=destination;query='';vaultType='all';render()}
  if(view==='notes'&&focusNote){stopNote();noteFilter='all';noteQuery='';render();chooseNote(focusNote)}
  if(['cal','list'].includes(view)&&focusEvent){selected=focusEvent;filter='all';status='all';render()}
  if(view==='goals'&&focusYear){year=focusYear;render()}
 }
 dialog('Xem trước · '+rows.length+' thay đổi','<small>'+clean(reply.how)+'Chưa lưu vào Planora</small>'+alerts.map(a=>'<p class="warning">'+clean(a)+'</p>').join('')+summary,'Lưu tất cả',commit,button('reviseQuick','Sửa câu nhập','Pencil','btn'))
 $('[data-do="reviseQuick"]').onclick=e=>{e.stopPropagation();assistantEntry(text)}
}
