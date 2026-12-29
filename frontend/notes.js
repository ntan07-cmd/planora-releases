// Each editor is its own dialog, so opening an attachment keeps the document in place.
const tool=(a,n,t,extra='')=>`<button type="button" data-tool="${clean(a)}" title="${clean(t)}" aria-label="${clean(t)}" ${extra}>${I(n,18)}</button>`
const cmd=(a,t,n='',cls='btn')=>`<button type="button" data-tool="${a}" class="${cls}">${n?I(n,17):''}${clean(t)}</button>`
const sep='<span class="barsep"></span>'
function studio(title,body,cls='',saveText='Lưu',extras='',mount=null){
 let el=document.createElement(mount?'section':'dialog')
 el.className='studio '+cls;el.setAttribute('aria-label',title)
 el.innerHTML=`<div class="stHead"><div class="stTitle">${I('Layers',20)}<b>${clean(title)}</b></div><div class="row">${extras}${saveText?cmd('save',saveText,'Save','btn primary'):''}${tool('exit','X','Đóng')}</div></div><div class="stBody">${body}</div><div class="stMessage" role="status"></div>`
 if(mount){el.classList.add('inlinepad');mount.append(el)}else{document.body.append(el);el.showModal()}
 const S={el,$:s=>el.querySelector(s),all:s=>Array.from(el.querySelectorAll(s)),dirty:false,events:{},running:false,urls:[],
  msg(t){const n=S.$('.stMessage');n.textContent=t;clearTimeout(S.timeout);S.timeout=setTimeout(()=>n.textContent='',4000)},
  close(){S.dispose?.();for(let u of S.urls)URL.revokeObjectURL(u);el.close?.();el.remove()},
  exit(){if(S.running)return;if(S.dirty){const q=studio('Thay đổi chưa lưu',`<p>Nếu đóng bây giờ, bạn sẽ mất những thay đổi chưa lưu.</p><div class="row">${cmd('exit','Tiếp tục sửa') }${cmd('discard','Bỏ thay đổi','','btn danger')}</div>`,'confirmbox','');q.events.discard=()=>{q.close();S.close()}}else S.close()},
  async call(k,b){if(S.running)return;try{const [name,...params]=k.split(':');if(name==='exit')return S.exit();if(name==='save'){S.running=true;if(b)b.disabled=true}await S.events[name]?.(...params)}catch(e){S.msg(e.message||'Không thực hiện được thao tác.')}finally{S.running=false;if(b)b.disabled=false}}
 }
 el.addEventListener('click',e=>{const b=e.target.closest('[data-tool]');if(b)S.call(b.dataset.tool,b)})
 el.addEventListener('cancel',e=>{e.preventDefault();S.exit()})
 el.addEventListener('keydown',e=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='s'&&S.events.save){e.preventDefault();S.call('save')}})
 return S
}
const idPattern=/^[a-f0-9]{24}$/
function safeBody(text){
 const tmp=document.createElement('template');tmp.innerHTML=String(text||'')
 function crawl(container){
  const out=document.createDocumentFragment()
  for(const el of Array.from(container.childNodes)){
   if(el.nodeType===3){out.append(el.cloneNode());continue}
   if(el.nodeType!==1||['SCRIPT','STYLE','OBJECT','IFRAME','TEMPLATE','SVG','MATH'].includes(el.tagName))continue
   if(el.dataset?.attachment&&idPattern.test(el.dataset.attachment)){
    let a=document.createElement('button');a.dataset.attachment=el.dataset.attachment;a.contentEditable='false';a.type='button';a.className='attached';a.textContent='📎 '+(data.docs.find(x=>x.id===a.dataset.attachment)?.name||'Tệp đã gỡ');out.append(a);continue
   }
   if(el.dataset?.diagram&&idPattern.test(el.dataset.diagram)){
    let box=document.createElement('div');box.className='chartBlock';box.contentEditable='false';box.dataset.diagram=el.dataset.diagram;out.append(box);continue
   }
   const inside=crawl(el)
   if(!/^(P|DIV|SPAN|BR|B|I|U|EM|STRONG|H[1-4]|S|STRIKE|BLOCKQUOTE|CODE|PRE|UL|OL|LI|SUB|SUP|TABLE|THEAD|TBODY|TR|TH|TD|HR|FONT|A)$/.test(el.tagName)){out.append(inside);continue}
   let t=document.createElement(el.tagName.toLowerCase())
   if(el.tagName==='A'&&/^https?:\/\//i.test(el.getAttribute('href')||'')){t.href=el.href;t.rel='noreferrer noopener';t.target='_blank'}
   for(let k of ['textAlign','color','fontWeight','fontStyle','textDecorationLine','backgroundColor','fontSize'])if(el.style?.[k]&&!/url|var\(/i.test(el.style[k]))t.style[k]=el.style[k]
   if(el.getAttribute('align')&&/^(left|center|right)$/.test(el.getAttribute('align')))t.style.textAlign=el.getAttribute('align')
   if(el.tagName==='FONT')t.style.color=el.color
   t.append(inside);out.append(t)
  }
  return out
 }
 let result=document.createElement('div');result.append(crawl(tmp.content));return result.innerHTML
}
let liveNote=null,noteFilter='all',noteQuery='',notePin=false
function noteShelf(){
 return `<section class="writer"><div class="noteList">
  <div class="spread"><h3>${I('NotebookTabs',18)} Sổ ghi chú</h3><span id="noteTotal">${data.notes.length}</span></div>
  <div class="search">${I('Search',16)}<input id="seekNote" type="search" aria-label="Tìm ghi chú" placeholder="Tìm trong ghi chú" value="${clean(noteQuery)}"></div>
  ${tabs('notefilter',{all:'Tất cả',pin:'Đã ghim',diagram:'Sơ đồ'},noteFilter)}
  <div id="noteStack">${noteCards(noteQuery)}</div></div>
  <div class="padMount"></div></section>`
}
function noteCards(q){
 const notes=data.notes.filter(n=>noteFilter==='pin'?n.pinned:noteFilter==='diagram'?n.graphs.length:true).filter(n=>docSearch(n.name+' '+n.summary+' '+(n.tag||'')+' '+(n.graphs||[]).flatMap(g=>g.nodes.map(o=>o.text)).join(' ')).includes(docSearch(q.trim()))).sort((a,b)=>Number(!!b.pinned)-Number(!!a.pinned))
 return notes.map(n=>{
  const graphs=n.graphs.length,att=(n.html.match(/data-attachment/g)||[]).length+n.graphs.flatMap(g=>[...g.files,...g.nodes.flatMap(o=>o.files)]).length
  return `<button style="--mark:${n.graphs.length?'#407ede':n.pinned?'#d58a34':'#1b9a79'}" class="snippet ${n.id===liveNote?.id?'current':''}" data-do="note:${n.id}"><div class="spread"><span class="row">${I(graphs?'Workflow':'FileText',16)}${clean(n.tag||(graphs?'Sơ đồ':'Ghi chú'))}</span>${n.pinned?I('Pin',14):''}</div><b>${clean(n.name)}</b><p>${clean(n.summary?.slice(0,140)||'Chưa có nội dung')}</p><small>${n.date===today()?'Hôm nay':vnDate(n.date)}${graphs?' · '+graphs+' sơ đồ':''}${att?' · '+att+' tệp':''}</small></button>`
 }).join('')||nothing('NotebookPen',q?'Không tìm thấy ghi chú':'Chưa có ghi chú')
}
function syncShelf(){
 if(!$('#noteStack'))return
 $('#noteTotal').textContent=data.notes.length
 $('#noteStack').innerHTML=noteCards(noteQuery)
}
function stopNote(){
 liveNote?.close();liveNote=null
}
async function flushNote(){
 if(!liveNote)return
 if(liveNote.inflight)await liveNote.inflight
 if(liveNote?.dirty)await liveNote.persist()
}
function mountPad(){
 const el=$('.padMount')
 if(!el)return
 if(liveNote&&!liveNote.fresh&&!data.notes.some(n=>n.id===liveNote.id))stopNote()
 if(liveNote){el.append(liveNote.el);syncShelf();return}
 const first=data.notes.find(n=>n.pinned)||data.notes[0]
 openNote(first?.id,false,true)
}
const noteTemplates={
 journal:['Nhật ký hôm nay','Coffee','Nhật ký',()=>'<h2>Hôm nay thế nào?</h2><p><br></p><h2>Ba điều đáng nhớ</h2><ul><li><br></li><li><br></li><li><br></li></ul><h2>Ngày mai</h2><p><br></p>'],
 meeting:['Biên bản họp','Users','Họp',()=>'<p><b>Thời gian:</b> '+vnDate(today())+'</p><p><b>Thành phần:</b> </p><h2>Nội dung</h2><p><br></p><h2>Quyết định</h2><ul><li><br></li></ul><h2>Việc cần làm</h2><table><tr><td><b>Việc</b></td><td><b>Người phụ trách</b></td><td><b>Hạn</b></td></tr><tr><td><br></td><td><br></td><td><br></td></tr></table><p><br></p>'],
 lesson:['Bài học','GraduationCap','Học tập',()=>'<h2>Ý chính</h2><p><br></p><h2>Ví dụ</h2><p><br></p><h2>Thẻ ôn</h2><p>Câu hỏi :: Trả lời</p><h2>Còn chưa hiểu</h2><p><br></p>'],
 project:['Kế hoạch dự án','Target','Dự án',()=>'<h2>Mục tiêu</h2><p><br></p><h2>Phạm vi</h2><p><br></p><h2>Các mốc</h2><table><tr><td><b>Mốc</b></td><td><b>Hạn</b></td><td><b>Trạng thái</b></td></tr><tr><td><br></td><td><br></td><td><br></td></tr></table><h2>Rủi ro</h2><p><br></p>'],
 book:['Ghi chép sách','BookOpen','Đọc sách',()=>'<p><b>Tác giả:</b> </p><h2>Ý tưởng lớn</h2><p><br></p><h2>Trích dẫn</h2><blockquote><br></blockquote><h2>Áp dụng</h2><p><br></p>'],
 trip:['Chuyến đi','MapPin','Du lịch',()=>'<h2>Lịch trình</h2><p><br></p><h2>Đồ cần mang</h2><ul><li>Giấy tờ</li><li>Sạc điện thoại</li></ul><h2>Chi phí dự kiến</h2><p><br></p>']
}
function templateDialog(){
 dialog('Chọn mẫu ghi chú',`<div class="templateGrid">${Object.entries(noteTemplates).map(([k,[n,i,tag]])=>button('template:'+k,`<b>${n}</b><small>${tag}</small>`,i,'newTile')).join('')}</div>`)
}
function useTemplate(key){
 const [name,,tag,make]=noteTemplates[key],title=key==='journal'?'Nhật ký '+vnDate(today()):name
 const old=key==='journal'&&data.notes.find(n=>n.name===title)
 chooseNote(old?.id,false,old?null:{name:title,tag,html:make()})
}
// "[[Tên ghi chú]]" links notes by title, so links survive export and stay readable.
const noteRefs=text=>[...new Set([...text.matchAll(/\[\[([^\[\]\n]{1,130})\]\]/g)].map(m=>m[1].trim()).filter(Boolean))]
const plainNote=html=>{const t=document.createElement('template');t.innerHTML=html.replace(/<\/(?:p|div|li|h\d|tr|blockquote|pre)>|<br\s*\/?>/gi,'$&\n');return t.content.textContent}
const sameTitle=(a,b)=>docSearch(a.trim())===docSearch(b.trim())
function chooseNote(id,draw=false,seed=null){
 if(view!=='notes'){
  view='notes';noteFilter='all';noteQuery='';window.scrollTo({top:0,behavior:'instant'});render()
 }
 if(liveNote?.id!==id||seed){stopNote();openNote(id,draw,false,seed)}
 $('.writer').classList.add('editing')
}
function noteTools(S,n,id){
 const bar=S.$('.stHead')
 S.id=n.id;S.fresh=!id;liveNote=S
 bar.innerHTML=`<div class="row">${tool('list','PanelLeft','Danh sách ghi chú')}<span class="noteStatus">${id?'Đã lưu':'Ghi chú mới'}</span></div><div class="row">${tool('pin','Pin',n.pinned?'Bỏ ghim':'Ghim ghi chú')}${tool('export','Download','Xuất văn bản HTML')}${tool('wide','Maximize','Chế độ tập trung')}${tool('trash','Trash2','Xóa ghi chú')}${cmd('save','Lưu','Save','btn primary')}</div>`
 const pin=S.$('[data-tool=pin]'),status=S.$('.noteStatus')
 pin.classList.toggle('active',!!n.pinned)
 const meta=document.createElement('div');meta.className='notemeta'
 meta.innerHTML=`${I('CalendarDays',15)}<span>${vnDate(n.date||today())}</span>${I('Bookmark',15)}<input value="${clean(n.tag||'')}" aria-label="Nhãn ghi chú" maxlength="36" placeholder="Thêm nhãn">`
 S.$('.noteTitle').after(meta)
 meta.querySelector('input').oninput=e=>{n.tag=e.target.value.trim();S.dirty=true}
 let dirty=false,timer,revision=0
 Object.defineProperty(S,'dirty',{get:()=>dirty,set(v){
  dirty=v;clearTimeout(timer)
  if(v){revision++;status.textContent='Đang sửa…';timer=setTimeout(()=>flushNote().catch(e=>{status.textContent='Chưa lưu';S.msg(e.message)}),950)}
 }})
 S.persist=async function(){
  if(S.inflight)return S.inflight
  if(!S.dirty&&!S.fresh)return
  clearTimeout(timer)
  let rev=revision
  status.textContent='Đang lưu…'
  const snapshot=S.snapshot()
  try{
   S.inflight=update(d=>{d.notes=[snapshot,...d.notes.filter(x=>x.id!==n.id)]},'',{},true)
   await S.inflight;S.fresh=false
   if(revision===rev){S.dirty=false;status.textContent='Đã lưu · '+vnClock.format(new Date()).slice(0,5)}
   syncShelf()
  }catch(e){status.textContent='Chưa lưu';throw e}
  finally{S.inflight=null}
 }
 S.dispose=()=>clearTimeout(timer)
 S.events.pin=async()=>{n.pinned=!n.pinned;pin.classList.toggle('active',n.pinned);pin.title=n.pinned?'Bỏ ghim':'Ghim ghi chú';pin.setAttribute('aria-label',pin.title);S.dirty=true;await flushNote()}
 S.events.list=async()=>{await flushNote();const w=$('.writer')
 if(w.classList.contains('wide')){S.events.wide();w.classList.remove('hidelist','editing')}
 else if(innerWidth>800)w.classList.toggle('hidelist')
 else w.classList.remove('editing','hidelist')}
 S.events.wide=()=>{
  let full=$('.writer').classList.toggle('wide'),el=S.$('[data-tool=wide]')
  el.innerHTML=I(full?'Minimize2':'Maximize',18);el.title=full?'Thoát tập trung':'Chế độ tập trung';el.setAttribute('aria-label',el.title)
 }
 S.events.trash=async()=>{await flushNote();if(!S.fresh)removeOne('notes',S.id);else {stopNote();mountPad()}}
 S.events.save=async()=>{if(S.fresh)S.dirty=true;await flushNote();status.textContent='Đã lưu · '+vnClock.format(new Date()).slice(0,5)}
 S.el.onkeydown=e=>{if(e.key==='Escape'&&$('.writer').classList.contains('wide'))S.events.wide()}
 syncShelf()
}
document.addEventListener('input',e=>{if(e.target.id==='seekNote'){noteQuery=e.target.value;syncShelf()}})
document.addEventListener('selectionchange',()=>{
 const sel=getSelection(),ed=sel?.anchorNode?.parentElement?.closest('.rich')
 if(!ed)return
 const s=ed.closest('.studio');if(!s?.querySelector('.blockType'))return
 for(let name of ['bold','italic','underline','strikeThrough','insertUnorderedList','insertOrderedList','justifyLeft','justifyCenter','justifyRight']){
  const b=s.querySelector('[data-tool="'+name+'"]')
  b?.classList.toggle('active',document.queryCommandState(name))
 }
 const type=document.queryCommandValue('formatBlock')?.toLowerCase()
 s.querySelector('.blockType').value=['p','h1','h2','h3','blockquote','pre'].includes(type)?type:'p'
})

function richTools(){
 return `<div class="stBar richTools" role="group" aria-label="Định dạng văn bản"><span class="formatGroup">${tool('undo','Undo2','Hoàn tác')}${tool('redo','Redo2','Làm lại')}${sep}
 <select aria-label="Kiểu đoạn" class="blockType"><option value="p">Đoạn văn</option><option value="h1">Tiêu đề lớn</option><option value="h2">Tiêu đề vừa</option><option value="h3">Tiêu đề nhỏ</option><option value="blockquote">Trích dẫn</option><option value="pre">Mã nguồn</option></select>
 ${tool('bold','Bold','Đậm') }${tool('italic','Italic','Nghiêng')}${tool('underline','Underline','Gạch chân')}${tool('strikeThrough','Strikethrough','Gạch ngang')}<input type="color" class="fontInk" title="Màu chữ" aria-label="Màu chữ" value="#15825e">
 </span>${sep}<span class="formatGroup">${tool('justifyLeft','AlignLeft','Căn trái') }${tool('justifyCenter','AlignCenter','Căn giữa')}${tool('justifyRight','AlignRight','Căn phải') }${tool('insertUnorderedList','List','Danh sách')}${tool('insertOrderedList','ListOrdered','Đánh số') }${tool('link','Link','Chèn liên kết') }${tool('table','Table2','Chèn bảng') }${tool('removeFormat','Eraser','Xóa định dạng')}</span></div>`
}
function richEditor(S,editor){
 let range
 const formatButtons=S.all('.richTools [data-tool]').filter(b=>['bold','italic','underline','strikeThrough','justifyLeft','justifyCenter','justifyRight','insertOrderedList','insertUnorderedList'].includes(b.dataset.tool))
 function remember(){
  const sel=getSelection()
  if(!sel?.rangeCount||!editor.contains(sel.anchorNode)||!editor.contains(sel.focusNode))return
  range=sel.getRangeAt(0).cloneRange()
  for(const b of formatButtons){
   const on=document.queryCommandState(b.dataset.tool)
   b.classList.toggle('active',on)
   b.setAttribute('aria-pressed',String(on))
  }
  const block=S.$('.blockType'),value=document.queryCommandValue('formatBlock').toLowerCase()
  block.value=[...block.options].some(o=>o.value===value)?value:'p'
 }
 for(let name of ['focusout','mouseup','keyup','input','touchend'])editor.addEventListener(name,remember)
 function command(action,value=null){editor.focus();if(range&&editor.contains(range.commonAncestorContainer)){let sel=getSelection();sel.removeAllRanges();sel.addRange(range)}document.execCommand(action,false,value);remember();S.dirty=true}
 S.all('.richTools button').forEach(b=>{b.onmousedown=e=>e.preventDefault();S.events[b.dataset.tool]=()=>command(b.dataset.tool)})
 S.$('.fontInk').onchange=e=>command('foreColor',e.target.value)
 S.$('.blockType').onchange=e=>command('formatBlock',e.target.value)
 S.events.link=()=>{
  const d=studio('Chèn liên kết',input('address','Địa chỉ HTTPS','','url')+input('caption','Văn bản hiển thị',range?.toString()||''),'confirmbox','Chèn')
  d.events.save=()=>{let u=new URL(d.$('input').value);if(!['https:','http:'].includes(u.protocol))throw Error('Liên kết phải dùng HTTP hoặc HTTPS.');let label=d.$('[name=caption]').value||u.host;d.close();command('insertHTML',`<a href="${clean(u.href)}" target="_blank" rel="noopener noreferrer">${clean(label)}</a>`)}
 }
 S.events.table=()=>{
  const d=studio('Chèn bảng',grid(input('r','Hàng',3,'number','min=1 max=30'),input('c','Cột',3,'number','min=1 max=12')),'confirmbox','Chèn')
  d.events.save=()=>{let r=+d.$('[name=r]').value,c=+d.$('[name=c]').value;if(r<1||r>30||c<1||c>12)throw Error('Tối đa 30 hàng và 12 cột.');d.close();command('insertHTML','<table>'+('<tr>'+'<td><br></td>'.repeat(c)+'</tr>').repeat(r)+'</table><p><br></p>')}
 }
 editor.addEventListener('paste',e=>{e.preventDefault();if(e.clipboardData.files.length&&S.insertFiles)S.insertFiles([...e.clipboardData.files]);else command('insertText',e.clipboardData.getData('text/plain'))})
 editor.ondrop=e=>{e.preventDefault();e.stopPropagation();if(S.insertFiles&&e.dataTransfer.files.length)S.insertFiles([...e.dataTransfer.files])}
 editor.oninput=()=>S.dirty=true
 return command
}
async function pickFiles(cb,dropped){
 const get=()=>data.docs.map(f=>`<button class="pickfile" data-tool="pick:${f.id}">${I(fileIcon(f))}<span>${clean(f.name)}<small>${clean(pathText(f.parent)||'Tài liệu')} · ${sizeText(f.size)}</small></span></button>`).join('')
 let picker=studio('Gắn tệp',`<input type="file" multiple hidden>${cmd('local','Chọn từ máy','Upload','btn primary')}<div class="picklist">${get()||'<p>Tệp tải lên sẽ nằm trong thư mục Cá nhân.</p>'}</div>`,'confirmbox','')
 picker.events.pick=id=>{picker.close();cb([data.docs.find(x=>x.id===id)])}
 picker.events.local=()=>picker.$('input').click()
 async function add(files){
  if(!files.length)return
  picker.running=true;picker.msg('Đang lưu…')
  try{
   const entries=[],items={}
   for(let f of files){
    let id=uid();entries.push({id,name:f.name,type:f.type,size:f.size,parent:'personal',date:today()})
    items[id]=session.demo?f:await seal(session.key,await f.arrayBuffer(),id)
   }
   await update(d=>d.docs.push(...entries),'Đã thêm tệp',items)
   picker.close();cb(entries)
  }catch(e){picker.msg(e.message)}finally{picker.running=false}
 }
 picker.$('input').onchange=e=>add([...e.target.files])
 if(dropped)await add(dropped)
}
function openNote(id,draw=false,noFocus=false,seed=null){
 const mount=view==='notes'?$('.padMount'):null
 const n=structuredClone(data.notes.find(n=>n.id===id)||{id:uid(),name:'',html:'',graphs:[],...seed})
 const S=studio(id?'Chỉnh sửa ghi chú':'Ghi chú mới',`${richTools()}<div class="paperWrap"><article class="paper"><input class="noteTitle" placeholder="Tiêu đề ghi chú" aria-label="Tiêu đề ghi chú" value="${clean(n.name)}" maxlength="130"><div class="rich" contenteditable="true" role="textbox" aria-multiline="true" aria-label="Nội dung ghi chú" data-empty="Bắt đầu viết hoặc chèn sơ đồ…">${safeBody(n.html)}</div><div class="noteLinks"></div></article></div><div class="stFoot"><small id="wc"></small><div class="row">${cmd('makecards','Tạo thẻ ôn','GalleryHorizontalEnd')}${cmd('linknote','Liên kết','Link2')}${cmd('attach','Gắn tệp','Paperclip') }${cmd('draw','Chèn sơ đồ','Workflow')}</div></div>`,'notestudio','Lưu ghi chú',tool('export','Download','Xuất văn bản HTML'),mount)
 const editor=S.$('.rich'),command=richEditor(S,editor)
 const graphFiles=g=>[...new Set([...g.files,...g.nodes.flatMap(n=>n.files)])].map(id=>'<button type="button" data-attachment="'+id+'" class="attached">📎 '+clean(data.docs.find(f=>f.id===id)?.name||'Tệp đã gỡ')+'</button>').join('')
 const refresh=()=>{
  for(const el of S.all('.chartBlock')){
   let g=n.graphs.find(x=>x.id===el.dataset.diagram)
   el.innerHTML=g?`<div class="gcap">${I('Workflow',16)} ${clean(g.name||'Sơ đồ')}<small>${g.nodes.length} khối</small></div>${graphSVG(g,true)}<div class="graphFiles">${graphFiles(g)}</div><div>${cmd('editgraph:'+g.id,'Sửa sơ đồ','Workflow')}${cmd('removegraph:'+g.id,'Gỡ','Trash2') }</div>`:''
  }
  S.$('#wc').textContent=wordCount()
 }
 editor.addEventListener('input',()=>S.$('#wc').textContent=wordCount())
 S.$('.noteTitle').oninput=()=>S.dirty=true
 function diagram(gid){
   const existing=n.graphs.find(g=>g.id===gid)
   openDiagram(existing,g=>{
    if(existing)Object.assign(existing,g)
    else{if(!S.$('.noteTitle').value.trim()&&!n.graphs.length&&!editor.textContent.trim())S.$('.noteTitle').value=g.name||'Sơ đồ';n.graphs.push(g);command('insertHTML',`<div contenteditable="false" class="chartBlock" data-diagram="${g.id}">Sơ đồ</div><p><br></p>`)}
    S.dirty=true;refresh()
   })
 }
 S.events.draw=()=>diagram();S.events.editgraph=diagram
 function wordCount(){
  const clone=editor.cloneNode(true)
  clone.querySelectorAll('[data-attachment],[data-diagram]').forEach(e=>e.remove())
  return (clone.textContent.trim().match(/\S+/g)||[]).length+' từ'
 }

 S.events.removegraph=gid=>{S.$('[data-diagram="'+gid+'"]').remove();S.dirty=true;refresh()}
 editor.addEventListener('dblclick',e=>{let g=e.target.closest('[data-diagram]');if(g&&!e.target.closest('[data-tool]'))diagram(g.dataset.diagram)})
 function insert(files){command('insertHTML',files.map(f=>`<button type="button" contenteditable="false" class="attached" data-attachment="${f.id}">📎 ${clean(f.name)}</button>&nbsp;`).join(''));refresh()}
 S.insertFiles=files=>pickFiles(insert,files);S.events.attach=()=>pickFiles(insert)
 editor.addEventListener('click',e=>{let a=e.target.closest('[data-attachment]');if(a)openFile(a.dataset.attachment).catch(err=>S.msg(err.message))})
 const getTitle=()=>S.$('.noteTitle').value.trim()||'Ghi chú '+vnDate(today())
 S.events.export=()=>{
   const box=document.createElement('div');box.innerHTML=safeBody(editor.innerHTML)
   box.querySelectorAll('[data-diagram]').forEach(el=>{let g=n.graphs.find(i=>i.id===el.dataset.diagram);if(g)el.innerHTML=graphSVG(g,true)})
   download(new Blob(['<!doctype html><meta charset=utf-8><style>body{font:17px/1.6 system-ui;max-width:820px;margin:48px auto}svg{max-width:100%}td{border:1px solid #aaa;padding:8px}</style><h1>'+clean(getTitle())+'</h1>'+box.innerHTML],{type:'text/html'}),getTitle()+'.html')
 }
 S.snapshot=()=>{
  let snap=structuredClone(n);snap.name=getTitle();snap.date=today();snap.html=safeBody(editor.innerHTML)
  snap.graphs=snap.graphs.filter(g=>snap.html.includes('data-diagram="'+g.id+'"'))
  const copy=editor.cloneNode(true)
  copy.querySelectorAll('[data-diagram],[data-attachment]').forEach(e=>e.remove())
  snap.summary=copy.textContent.trim().slice(0,1000)
  return snap
 }
 if(seed)S.dirty=true
 S.events.linknote=()=>{
  const list=data.notes.filter(x=>x.id!==n.id),p=studio('Liên kết ghi chú',`<div class="picklist">${list.map(x=>`<button class="pickfile" data-tool="to:${x.id}">${I('FileText')}<span>${clean(x.name)}<small>${clean(x.tag||'Ghi chú')}</small></span></button>`).join('')||'<p>Chưa có ghi chú khác.</p>'}</div>`,'confirmbox','')
  p.events.to=k=>{const x=data.notes.find(o=>o.id===k);p.close();command('insertText','[['+x.name.replace(/[\[\]]/g,'')+']] ');links()}
 }
 S.events.gonote=k=>act('note:'+k)
 S.events.makenote=async k=>{await flushNote();chooseNote(undefined,false,{name:decodeURIComponent(k)})}
 S.events.makecards=()=>{
  const text=cardLines(plainNote(editor.innerHTML)).map(c=>c.name+' :: '+c.back).join('\n')
  if(!text)throw Error('Viết ít nhất một dòng theo mẫu “câu hỏi :: trả lời”.')
  cardsImport(text,getTitle().slice(0,80))
 }
 function links(){
  const box=S.$('.noteLinks'),mine=noteRefs(editor.textContent),title=getTitle(),back=data.notes.filter(x=>x.id!==n.id&&noteRefs(plainNote(x.html)).some(r=>sameTitle(r,title)))
  box.innerHTML=(mine.length?`<div><small>Liên kết đến</small>${mine.map(r=>{const x=data.notes.find(o=>sameTitle(o.name,r));return x?cmd('gonote:'+x.id,x.name,'FileText','linkChip'):cmd('makenote:'+encodeURIComponent(r),'Tạo “'+r+'”','Plus','linkChip new')}).join('')}</div>`:'')+(back.length?`<div><small>Được nhắc tới trong</small>${back.map(x=>cmd('gonote:'+x.id,x.name,'CornerDownRight','linkChip')).join('')}</div>`:'')
 }
 let linkTimer
 editor.addEventListener('input',()=>{clearTimeout(linkTimer);linkTimer=setTimeout(links,350)})
 links()
 if(mount)noteTools(S,n,id)
 else S.events.save=async()=>{
  const item=S.snapshot()
  await update(d=>{d.notes=[item,...d.notes.filter(x=>x.id!==n.id)]},'Đã lưu ghi chú')
  S.close()
 }
 refresh();if(draw)diagram();else if(!noFocus)S.$('.noteTitle').focus({preventScroll:true})
}
window.addEventListener('beforeunload',e=>{if(liveNote?.dirty||document.querySelector('dialog.studio[open]')){e.preventDefault();e.returnValue=''}})
