// Work on XML parts inside a copy of the package. Untouched parts remain in the archive.
function parsePart(xml){
 if(/<!DOCTYPE/i.test(xml))throw Error('Tệp XML không được hỗ trợ')
 const d=new DOMParser().parseFromString(xml,'application/xml')
 if(d.querySelector('parsererror'))throw Error('Không đọc được cấu trúc tài liệu')
 return d
}
const xmlText=x=>new XMLSerializer().serializeToString(x)
const tags=(x,name)=>Array.from(x.getElementsByTagNameNS('*',name))
const childrenBy=(x,name)=>Array.from(x.children).filter(e=>e.localName===name)
async function readPart(zip,path){
 const part=zip.file(path)
 if(!part)throw Error('Thiếu thành phần '+path)
 return parsePart(await part.async('string'))
}
async function officeZip(b){
 let z=await getLocalLib('zip').loadAsync(await b.arrayBuffer())
 let parts=Object.values(z.files)
 if(parts.length>12000||sum(parts,x=>x._data?.uncompressedSize||0)>300000000)throw Error('Tệp quá lớn để chỉnh sửa trong trình duyệt')
 return z
}
const zipBlob=(z,type)=>z.generateAsync({type:'blob',mimeType:type,compression:'DEFLATE'})
async function docStudio(f,b,save,mode){
 const zip=await officeZip(b),word=mode==='docx',names=word?['word/document.xml']:Object.keys(zip.files).filter(n=>/^ppt\/slides\/slide\d+\.xml$/.test(n)).sort((a,b)=>a.localeCompare(b,undefined,{numeric:true}))
 if(!names.length)throw Error('Không tìm thấy phần văn bản')
 const docs=await Promise.all(names.map(n=>readPart(zip,n)))
 const spans=[],parts=[],drawRuns=p=>childrenBy(p,'r').map(r=>{
  const ts=childrenBy(r,'t')
  if(!ts.length)return ''
  const pos=spans.length,style=childrenBy(r,'rPr')[0]
  const yes=key=>style&&(word?!!childrenBy(style,key).find(x=>!['0','false','none'].includes(x.getAttribute('w:val'))):key==='u'?!!style.getAttribute(key)&&style.getAttribute(key)!=='none':style.getAttribute(key)==='1')
  let s=ts.map(t=>t.textContent).join('')
  spans.push({r,ts,style,initial:s})
  let value=clean(s)
  if(yes('b'))value='<b>'+value+'</b>'
  if(yes('i'))value='<i>'+value+'</i>'
  if(yes('u'))value='<u>'+value+'</u>'
  return `<span data-run="${pos}">${value}</span>`
 }).join('')
 const html=docs.map((doc,di)=>{
   const paras=tags(doc,'p').filter(p=>(word?p.namespaceURI?.includes('wordprocessingml'):p.namespaceURI?.includes('drawingml'))&&childrenBy(p,'r').some(r=>childrenBy(r,'t').length))
   return `${word?'':`<h3 class="slideNo">Trang chiếu ${di+1}</h3>`}${paras.map(p=>{
    const idx=parts.length,v=drawRuns(p),align=word?tags(p,'jc')[0]?.getAttribute('w:val'):tags(p,'pPr')[0]?.getAttribute('algn')
    parts.push({p,di})
    let style=tags(p,'pStyle')[0]?.getAttribute('w:val')||''
    return `<div contenteditable="true" data-para="${idx}" role="textbox" aria-label="Đoạn ${idx+1}" class="opara ${/title|heading/i.test(style)?'oheading':''}" style="text-align:${({center:'center',ctr:'center',right:'right',r:'right'})[align]||'left'}">${v}</div>`
   }).join('')}`
 }).join('')
 if(!parts.length)throw Error('Không có đoạn văn bản chỉnh sửa được')
 const S=studio(f.name,`<div class="stBar">${tool('undo','Undo2','Hoàn tác') }${tool('redo','Redo2','Làm lại') }${sep}${tool('bold','Bold','Đậm')}${tool('italic','Italic','Nghiêng') }${tool('underline','Underline','Gạch chân') }
 ${sep}${tool('left','AlignLeft','Căn trái') }${tool('center','AlignCenter','Căn giữa') }${tool('right','AlignRight','Căn phải') }${sep}<input class="find" placeholder="Tìm văn bản"><input class="substitute" placeholder="Thay bằng">${cmd('replace','Thay tất cả','Replace')}</div>
 <div class="paperWrap"><article class="paper officePaper">${html}</article></div><div class="stFoot"><small>${parts.length} đoạn · Sửa văn bản và định dạng cơ bản. Hình, bảng và bố cục được giữ trong tệp, không mô phỏng ở đây.</small></div>`,'wordstudio','Lưu bản sửa')
 let current=S.$('.opara')
 for(let el of S.all('.opara')){
  el.onfocus=()=>current=el
  el.oninput=()=>{el.dataset.changed='1';S.dirty=true}
  el.onpaste=e=>{e.preventDefault();document.execCommand('insertText',false,e.clipboardData.getData('text/plain').replace(/\n/g,' '))}
  el.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();el.nextElementSibling?.focus()}}
  el.ondrop=e=>e.preventDefault()
 }
 for(const k of ['undo','redo','bold','italic','underline']){
  S.$('[data-tool='+k+']').onmousedown=e=>e.preventDefault()
  S.events[k]=()=>{document.execCommand(k);current.oninput()}
 }
 for(const k of ['left','center','right'])S.events[k]=()=>{current.style.textAlign=k;current.dataset.align=k;current.oninput()}
 S.events.replace=()=>{
  const find=S.$('.find').value;if(!find)return
  let count=0
  for(let el of S.all('.opara'))if(el.textContent.includes(find)){
   const tree=document.createTreeWalker(el,NodeFilter.SHOW_TEXT)
   while(tree.nextNode()){let t=tree.currentNode;if(t.data.includes(find)){t.data=t.data.split(find).join(S.$('.substitute').value);count++;el.oninput()}}
  }
  S.msg('Đã thay trong '+count+' đoạn chữ cùng định dạng.')
 }
 S.events.save=async()=>{
  const modified=new Set()
  for(const el of S.all('[data-changed]')){
   let {p,di}=parts[+el.dataset.para];modified.add(di)
   const runs=childrenBy(p,'r').filter(r=>childrenBy(r,'t').length)
   const mk=(parent,tag)=>parent.ownerDocument.createElementNS(parent.namespaceURI,(parent.prefix?parent.prefix+':':'')+tag)
   const set=(node,attr,v)=>word?node.setAttributeNS(p.namespaceURI,'w:'+attr,v):node.setAttribute(attr,v)
   if(el.dataset.align){
    let pr=childrenBy(p,'pPr')[0];if(!pr){pr=mk(p,'pPr');p.prepend(pr)}
    if(word){let j=childrenBy(pr,'jc')[0]||mk(p,'jc');set(j,'val',el.dataset.align);pr.append(j)}
    else pr.setAttribute('algn',({center:'ctr',left:'l',right:'r'})[el.dataset.align])
   }
   const out=[],tree=document.createTreeWalker(el,NodeFilter.SHOW_TEXT)
   while(tree.nextNode()){
    let t=tree.currentNode,src=spans[+t.parentElement.closest('[data-run]')?.dataset.run],ref=src?.r||runs[0],r=mk(ref,'r')
    let st=(src?.style||childrenBy(ref,'rPr')[0])?.cloneNode(true)||mk(ref,'rPr'),style=getComputedStyle(t.parentElement)
    const fmt={b:+style.fontWeight>=600,i:style.fontStyle==='italic',u:style.textDecorationLine.includes('underline')||!!t.parentElement.closest('u')}
    for(const [k,on] of Object.entries(fmt)){
     if(word){childrenBy(st,k).forEach(x=>x.remove());const x=mk(st,k);set(x,'val',k==='u'?on?'single':'none':on?'1':'0');st.append(x)}
     else set(st,k,k==='u'?on?'sng':'none':on?'1':'0')
    }
    r.append(st);let node=mk(r,'t');node.setAttributeNS('http://www.w3.org/XML/1998/namespace','xml:space','preserve');node.textContent=t.data;r.append(node);out.push(r)
   }
   if(!out.length){let r=mk(runs[0],'r');r.append(mk(r,'t'));out.push(r)}
   runs[0].before(...out)
   for(const r of runs){for(const t of childrenBy(r,'t'))t.remove();if(!Array.from(r.children).some(n=>n.localName!=='rPr'))r.remove()}
  }
  for(const di of modified)zip.file(names[di],xmlText(docs[di]))
  await save(await zipBlob(zip,f.type),S)
 }
}
function parseDelimited(text,delim){
 let rows=[],row=[],cell='',quoted=false
 for(let i=0;i<text.length;i++){
  let ch=text[i]
  if(ch==='"'){if(quoted&&text[i+1]==='"'){cell+='"';i++}else quoted=!quoted}
  else if(ch===delim&&!quoted){row.push(cell);cell=''}
  else if((ch==='\n'||ch==='\r')&&!quoted){row.push(cell);rows.push(row);row=[];cell='';if(ch==='\r'&&text[i+1]==='\n')i++}
  else cell+=ch
 }
 if(row.length||cell.length||!rows.length){row.push(cell);rows.push(row)}
 return rows
}
const colName=i=>{let s='';for(i++;i;i=Math.floor((i-1)/26))s=String.fromCharCode((i-1)%26+65)+s;return s}
const colIndex=ref=>ref.replace(/\d/g,'').split('').reduce((sum,a)=>26*sum+a.charCodeAt(0)-64,0)-1
async function sheetStudio(f,b,save,mode){
 const xlsx=mode==='xlsx',sheets=[]
 let zip,shared=[],delimiter=mode==='tsv'?'\t':',',book
 const blank=name=>({name,values:new Map(),dirty:new Set(),height:0,width:0})
 if(xlsx){
  zip=await officeZip(b);book=await readPart(zip,'xl/workbook.xml')
  const rels=tags(await readPart(zip,'xl/_rels/workbook.xml.rels'),'Relationship')
  if(zip.file('xl/sharedStrings.xml'))shared=tags(await readPart(zip,'xl/sharedStrings.xml'),'si').map(x=>tags(x,'t').map(z=>z.textContent).join(''))
  for(const part of tags(book,'sheet')){
   const ref=rels.find(x=>x.getAttribute('Id')===part.getAttribute('r:id'))?.getAttribute('Target')
   if(!ref)continue
   const path=ref.startsWith('/')?ref.slice(1):'xl/'+ref.replace(/^\.\//,'')
   if(!zip.file(path)||!path.includes('worksheets/'))continue
   const sheet=blank(part.getAttribute('name')),doc=await readPart(zip,path)
   sheet.xml=doc;sheet.path=path;sheet.cells=new Map()
   for(const c of tags(doc,'c')){
    let addr=c.getAttribute('r');if(!addr)continue
    const type=c.getAttribute('t'),val=tags(c,'v')[0]?.textContent||'',formula=tags(c,'f')[0]?.textContent
    const text=formula?'='+formula:type==='s'?shared[+val]||'':type==='inlineStr'?tags(c,'t').map(x=>x.textContent).join(''):val
    sheet.cells.set(addr,c);sheet.values.set(addr,text)
    sheet.width=Math.max(sheet.width,colIndex(addr)+1);sheet.height=Math.max(sheet.height,+addr.replace(/\D/g,''))
   }
   sheets.push(sheet)
  }
 }else{
  const text=await b.text();if(mode==='csv'&&text.split('\n')[0].split(';').length>text.split('\n')[0].split(',').length)delimiter=';'
  const table=parseDelimited(text,delimiter),sheet=blank(f.name)
  table.forEach((row,i)=>{row.forEach((v,j)=>sheet.values.set(colName(j)+(i+1),v));sheet.width=Math.max(sheet.width,row.length)})
  sheet.height=table.length;sheets.push(sheet)
 }
 if(!sheets.length)throw Error('Không tìm thấy trang tính')
 const S=studio(f.name,`<div class="stBar">${tool('undo','Undo2','Hoàn tác')}${tool('redo','Redo2','Làm lại')}${sep}
 <input aria-label="Đến ô" class="goto" value="A1">${tool('goto','Search','Đến ô')}${sep}<b>ƒx</b><input class="formula" placeholder="Giá trị hoặc công thức" aria-label="Giá trị ô">
 </div><div class="spreadsheet"></div><div class="stFoot"><div class="sheetNav">${sheets.map((x,i)=>cmd('sheet:'+i,x.name,'','')).join('')}</div><small>${xlsx?'Xem nhanh tổng, trung bình và phép tính cơ bản. Excel tính lại đầy đủ khi mở tệp.':'Bảng dữ liệu'} · Enter xuống hàng · Dán nhiều ô</small></div>`,'sheetstudio','Lưu bản sửa')
 let sheet=sheets[0],current='A1',left=0,top=0,past=[],future=[],grid=S.$('.spreadsheet'),formula=S.$('.formula')
 function paint(){
  S.all('.sheetNav button').forEach((bt,i)=>bt.classList.toggle('active',sheets[i]===sheet))
  const cols=Array.from({length:Math.min(28,16384-left)},(_,i)=>colName(left+i))
  grid.innerHTML=`<table><thead><tr><th></th>${cols.map(col=>'<th>'+col+'</th>').join('')}</tr></thead><tbody>${Array.from({length:Math.min(85,1048576-top)},(_,i)=>`<tr><th>${top+i+1}</th>${cols.map(col=>{let a=col+(top+i+1);return `<td><input aria-label="${a}" data-cell="${a}" value="${clean(sheet.values.get(a))}"></td>`}).join('')}</tr>`).join('')}</tbody></table>`
  recalc()
 }
 function recalc(){
  if(!xlsx)return
  const evaluate=sheetCalculator(sheet)
  for(let el of grid.querySelectorAll('[data-cell]')){
   if(el===document.activeElement)continue
   const addr=el.dataset.cell,raw=sheet.values.get(addr)||''
   if(raw.startsWith('=')){
    el.title=raw;el.value=evaluate(addr);el.classList.toggle('computed',el.value!==raw)
   }else if(el.title){el.title='';el.classList.remove('computed');el.value=raw}
  }
 }
 function go(addr){
  if(!/^[A-Z]{1,3}[1-9]\d{0,6}$/.test(addr))throw Error('Địa chỉ ô không hợp lệ.')
  const x=colIndex(addr),y=Number(addr.replace(/\D/g,''))-1
  if(x>=16384||y>=1048576)throw Error('Ngoài phạm vi bảng tính.')
  if(!S.$('[data-cell="'+addr+'"]')){left=Math.max(0,x-2);top=Math.max(0,y-3);paint()}
  const el=S.$('[data-cell="'+addr+'"]');el.focus();el.select()
 }
 function put(a,v){sheet.values.set(a,v);sheet.dirty.add(a);S.dirty=true;let el=S.$('[data-cell="'+a+'"]');if(el)el.value=v
  sheet.width=Math.max(sheet.width,colIndex(a)+1);sheet.height=Math.max(sheet.height,Number(a.replace(/\D/g,'')))
  if(current===a)formula.value=v
 }
 function setMany(items){let arr=[];for(const [a,v] of items){let old=sheet.values.get(a)??'';if(old===v)continue;arr.push([a,old,v]);put(a,v)}
  if(arr.length){past.push({sheet,arr});future=[];recalc()}}
 function rewind(one,two,idx){if(!one.length)return;let p=one.pop();two.push(p);sheet=p.sheet;for(let cs of p.arr)put(cs[0],cs[idx]);paint();go(p.arr[0][0])}
 grid.onfocusin=e=>{current=e.target.dataset.cell;S.$('.goto').value=current;formula.value=sheet.values.get(current)??'';e.target.value=formula.value}
 grid.onfocusout=()=>queueMicrotask(recalc)
 grid.oninput=e=>{S.dirty=true;formula.value=e.target.value}
 formula.oninput=()=>S.dirty=true
 grid.onchange=e=>setMany([[e.target.dataset.cell,e.target.value]])
 grid.onkeydown=e=>{if(['Enter','Tab'].includes(e.key)){
  e.preventDefault();const x=colIndex(current),y=Number(current.replace(/\D/g,'')),inc=e.shiftKey?-1:1
  if(e.key==='Enter'?y+inc>0&&y+inc<=1048576:x+inc>=0&&x+inc<16384){
   setMany([[current,e.target.value]]);go(colName(x+(e.key==='Tab'?inc:0))+(y+(e.key==='Enter'?inc:0)))
  }
 }}
 grid.onpaste=e=>{
  let val=e.clipboardData.getData('text/plain');if(!/[\t\n]/.test(val))return
  e.preventDefault();let rows=parseDelimited(val,'\t'),x=colIndex(current),y=Number(current.replace(/\D/g,''));let items=[]
  if(y+rows.length-1>1048576||rows.some(r=>x+r.length>16384))return S.msg('Vùng dán vượt quá trang tính.');rows.forEach((r,i)=>r.forEach((v,j)=>items.push([colName(x+j)+(y+i),v])));setMany(items)
 }
 S.$('.goto').onkeydown=e=>{if(e.key==='Enter')S.call('goto')}
 formula.onchange=()=>setMany([[current,formula.value]])
 formula.onkeydown=e=>{if(e.key==='Enter'){formula.blur();go(current)}}
 Object.assign(S.events,{sheet(i){sheet=sheets[i];left=top=0;paint();go('A1')},goto(){go(S.$('.goto').value.trim().toUpperCase())},undo(){rewind(past,future,1)},redo(){rewind(future,past,2)},
 async save(){
  const focus=document.activeElement;if(focus?.dataset.cell)setMany([[focus.dataset.cell,focus.value]]);if(focus===formula)formula.onchange()
  if(!xlsx){
   if(sheet.height*sheet.width>5000000)throw Error('Vùng dữ liệu xuất quá lớn. Hãy thu gọn bảng.')
   let rows=[]
   for(let i=0;i<sheet.height;i++){const row=[]
    for(let j=0;j<sheet.width;j++){let v=sheet.values.get(colName(j)+(i+1))??'';row.push(v.includes(delimiter)||/["\n\r]/.test(v)?'"'+v.replaceAll('"','""')+'"':v)}
    rows.push(row.join(delimiter))}
   return save(new Blob(['\ufeff',rows.join('\r\n')],{type:f.type||'text/csv'}),S)
  }
  for(const sh of sheets){
   if(!sh.dirty.size)continue
   const doc=sh.xml,rows=tags(doc,'sheetData')[0],mk=name=>doc.createElementNS(rows.namespaceURI,name)
   for(let a of sh.dirty){
    const v=sh.values.get(a),index=+a.replace(/\D/g,'')
    let cell=sh.cells.get(a)
    if(!cell){
     let row=childrenBy(rows,'row').find(r=>+r.getAttribute('r')===index)
     if(!row){row=mk('row');row.setAttribute('r',index);rows.insertBefore(row,childrenBy(rows,'row').find(r=>+r.getAttribute('r')>index)||null)}
     cell=mk('c');cell.setAttribute('r',a);row.insertBefore(cell,childrenBy(row,'c').find(r=>colIndex(r.getAttribute('r'))>colIndex(a))||null);sh.cells.set(a,cell)
    }
    cell.replaceChildren();cell.removeAttribute('t')
    if(v.startsWith('=')){const fn=mk('f');fn.textContent=v.slice(1);cell.append(fn)}
    else if(/^-?(?:0|[1-9]\d*)(?:\.\d+)?$/.test(v)&&v.length<=15){const n=mk('v');n.textContent=v;cell.append(n)}
    else{cell.setAttribute('t','inlineStr');let root=mk('is'),t=mk('t');t.textContent=v;t.setAttributeNS('http://www.w3.org/XML/1998/namespace','xml:space','preserve');root.append(t);cell.append(root)}
   }
   const dim=tags(doc,'dimension')[0];if(dim)dim.setAttribute('ref','A1:'+colName(sh.width-1)+sh.height)
   zip.file(sh.path,xmlText(doc))
  }
  tags(book,'calcPr')[0]?.setAttribute('fullCalcOnLoad','1');zip.file('xl/workbook.xml',xmlText(book))
  await save(await zipBlob(zip,f.type),S)
 }})
 paint();go('A1')
}
