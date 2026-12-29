let docLayout='list',docOrder='date'
const sizeText=n=>n<1024?n+' B':n<1048576?(n/1024).toFixed(1)+' KB':(n/1048576).toFixed(1)+' MB'
const pathTo=id=>{let parts=[];while(id){let f=data.folders.find(v=>v.id===id);if(!f||parts.includes(f))break;parts.unshift(f);id=f.parent}return parts}
const pathText=id=>pathTo(id).map(x=>x.name).join(' / ')
const fileIcon=f=>/\.(xlsx|csv|tsv)$/i.test(f.name)?'FileSpreadsheet':/\.pptx$/i.test(f.name)?'PanelsTopLeft':/\.(docx|pdf)$/i.test(f.name)?'FileText':f.type.startsWith('image/')?'Image':f.type.startsWith('audio/')?'Music':f.type.startsWith('video/')?'Film':/\.(zip|rar|7z|tar|gz)$/i.test(f.name)?'FileArchive':/\.(js|py|tsx?|html|css|java|go|json|cpp|rs|sh)$/i.test(f.name)?'FileCode':f.type.includes('text')||f.type==='application/pdf'?'FileText':'File'
const docSearch=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replaceAll('đ','d')
function library(){
 return `<div class="toolrow vaultBar"><div class="crumbs">${button('open:','Tất cả tài liệu','HardDrive','textbtn') }${pathTo(folder).map(f=>I('ChevronRight',16)+button('open:'+f.id,clean(f.name),'','textbtn')).join('')}</div>
 <div class="search">${I('Search',18)}<input type="search" placeholder="Tìm tệp hoặc thư mục" aria-label="Tìm tệp hoặc thư mục" value="${clean(query)}"></div></div>
 <div id="docsbody">${listing()}</div>
 <button class="dropzone" data-do="upload">${I('Upload',22)}<b>Kéo thả hoặc chọn tệp</b><small>Mọi định dạng · Tổng đã lưu ${sizeText(sum(data.docs,x=>x.size))} trong ${session.demo?'phiên dùng thử':'trình duyệt'}</small></button>`
}
function listing(){
 const q=docSearch(query.trim()),match=o=>q?docSearch(o.name).includes(q):o.parent===folder
 const folders=data.folders.filter(match),available=data.docs.filter(match).reverse()
 const groups={all:['Tất cả',()=>true],docs:['Văn bản',f=>fileIcon(f)==='FileText'],tables:['Bảng tính',f=>fileIcon(f)==='FileSpreadsheet'],media:['Đa phương tiện',f=>['Image','Film','Music'].includes(fileIcon(f))],code:['Mã nguồn',f=>fileIcon(f)==='FileCode'],other:['Khác',f=>!['Image','Film','Music','FileText','FileSpreadsheet','FileCode'].includes(fileIcon(f))]}
 const docs=available.filter(groups[vaultType][1])
 const groupTabs='<div class="slices docChips">'+Object.entries(groups).map(([k,[text,fn]])=>[k==='all'||k===vaultType||available.some(fn)?button('vaultType:'+k,text+'<b>'+available.filter(fn).length+'</b>','',k===vaultType?'active':'',`aria-pressed="${k===vaultType}"`):'']).flat().join('')+'</div>'
 if(docOrder==='name')for(const set of [folders,docs])set.sort((a,b)=>a.name.localeCompare(b.name,'vi'))
 else docs.sort((a,b)=>b.date.localeCompare(a.date))
 const toolbar=`<div class="row docActions">${button('docOrder',docOrder==='name'?'Tên A–Z':'Mới nhất','ArrowDown','','title="Đổi cách sắp xếp"')}${[['list','LayoutList','Danh sách'],['grid','LayoutGrid','Lưới']].map(([k,icon,label])=>ib('docLayout:'+k,icon,label,k===docLayout?'active flat':'flat')).join('')}</div>`
 return `${q?'<p class="sub">Kết quả trong tất cả thư mục</p>':''}<div class="folders">${folders.map(f=>{
  let root=roots.find(x=>x[0]===f.id),count=data.docs.filter(x=>x.parent===f.id).length,subs=data.folders.filter(x=>x.parent===f.id).length
  return `<div class="panel folder"><button data-do="open:${f.id}"><span class="folderDraw folder-${root?.[0]||'subfolder'}"><i></i>${I(root?.[2]||'FolderClosed',23)}</span><b>${clean(f.name)}</b><small>${subs} thư mục · ${count} tệp</small></button>${root?'':ib('folder:'+f.id,'Ellipsis','Tùy chọn thư mục','flat')}</div>`
 }).join('')}</div>
 ${card(glyphHead(query?'Search':'FolderClosed',query?'Kết quả tìm kiếm':'Tệp trong thư mục'),groupTabs+'<div class="filesView '+docLayout+'">'+(docs.map(f=>`<div class="fileline"><span class="tile ${fileIcon(f)}">${I(fileIcon(f))}</span><button class="docname" data-do="preview:${f.id}"><b>${clean(f.name)}</b><small>${sizeText(f.size)} · ${compactDate(f.date)}${q?' · '+clean(pathText(f.parent)):''}</small></button>${fileMode(f)!=='view'?ib('preview:'+f.id,'FilePenLine','Chỉnh sửa','flat'):''}${ib('download:'+f.id,'Download','Tải xuống','flat') }${ib('file:'+f.id,'Ellipsis','Tùy chọn tệp','flat')}</div>`).join('')||nothing('FolderOpen',query||vaultType!=='all'?'Không có tệp phù hợp':'Chưa có tệp ở đây'))+'</div>',toolbar,'vault')}`
}
function itemForm(key,id){
 const x=data[key].find(x=>x.id===id)||{parent:folder},isFolder=key==='folders'
 const opts={'':'Tất cả tài liệu'}
 for(let f of data.folders)if(!id||!pathTo(f.id).some(x=>x.id===id))opts[f.id]=pathText(f.id)
 dialog(!id?'Tạo thư mục':isFolder?'Chỉnh thư mục':'Chỉnh tệp',titleInput(x.name,isFolder?'Tên thư mục':'Tên tệp')+select('parent','Vị trí',x.parent,opts),'Lưu',f=>{
  if(isFolder&&data.folders.some(o=>o.id!==id&&o.name===f.name.trim()&&o.parent===f.parent))throw Error('Tên thư mục đã tồn tại.')
  query='';return updateOne(key,{...x,name:f.name.trim(),parent:f.parent,id:id||uid()},'Đã lưu')
 },deleteBtn(key,id))
}
async function upload(files){
 if(!files.length||!session||view!=='docs')return
 const s=session,items={},docs=[],dest=folder
 toast('Đang lưu '+files.length+' tệp…')
 for(let file of files){
  const id=uid();docs.push({id,name:file.name,type:file.type,size:file.size,date:today(),parent:dest})
  items[id]=s.demo?file:await seal(s.key,await file.arrayBuffer(),id)
 }
 if(s!==session)return
 query='';vaultType='all';await update(d=>{if(dest&&!d.folders.some(x=>x.id===dest))throw Error('Thư mục không còn tồn tại.');d.docs.push(...docs)},'Đã lưu '+files.length+' tệp',items)
}
async function showFile(id,preview){
 const s=session,f=data.docs.find(x=>x.id===id)
 const b=s.demo?s.files.get(id):new Blob([await unseal(s.key,await read(id),id)],{type:f.type})
 if(session!==s)return
 if(!preview)return download(b,f.name)
 const text=(f.type.startsWith('text/')||fileIcon(f)==='FileCode'||/\.(md|txt|log|yml|csv|yaml|xml)$/i.test(f.name))&&b.size<=900000
 let url=URL.createObjectURL(b),content=text?`<pre>${clean(await b.text())}</pre>`:/^image\/(jpe?g|png|webp|gif|avif|bmp)$/i.test(f.type)?`<img src="${url}" alt="Xem tệp">`:f.type.startsWith('video/')?`<video controls src="${url}"></video>`:f.type.startsWith('audio/')?`<audio controls src="${url}"></audio>`:f.type==='application/pdf'?`<iframe title="Xem PDF" src="${url}"></iframe>`:nothing('File','Tải bản gốc để mở bằng ứng dụng phù hợp')
 if(session!==s){URL.revokeObjectURL(url);return}
 dialog(clean(f.name),`<div class="preview">${content}</div><div class="spread"><small>${sizeText(f.size)}</small>${primary('download:'+id,'Tải bản gốc','Download')}</div>`,'',null,'','wide');objectURL=url
}
