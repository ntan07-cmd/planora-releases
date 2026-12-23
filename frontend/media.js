const surface=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h})
function canvasBlob(canvas,mime='image/png'){
 return new Promise((ok,fail)=>canvas.toBlob(b=>b?ok(b):fail(Error('Không thể xuất ảnh. Hãy giảm kích thước.')),mime,.95))
}
function dragCanvas(canvas,start,move,end){
 let active=false
 const point=e=>{let r=canvas.getBoundingClientRect();return [Math.max(0,Math.min(canvas.width,(e.clientX-r.left)*canvas.width/r.width)),Math.max(0,Math.min(canvas.height,(e.clientY-r.top)*canvas.height/r.height))]}
 canvas.onpointerdown=e=>{if(e.button||active)return;canvas.setPointerCapture(e.pointerId);active=true;start(point(e))}
 canvas.onpointermove=e=>{if(active)move(point(e))}
 canvas.onpointerup=e=>{if(active){active=false;end(point(e))}}
 canvas.onpointercancel=()=>{active=false}
}
function boxDrag(a,b){return [Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.abs(a[0]-b[0]),Math.abs(a[1]-b[1])].map(Math.round)}
async function pictureStudio(f,b,save){
 const img=await createImageBitmap(b)
 const S=studio(f.name,`<div class="stBar">${tool('undo','Undo2','Hoàn tác')}${tool('redo','Redo2','Làm lại')}${sep}${tool('rot','RotateCw','Xoay 90°')}${tool('flip','FlipHorizontal','Lật ngang')}${cmd('crop','Cắt vùng chọn','Crop')}${cmd('reset','Đặt lại','RotateCcw')}</div>
 <div class="graphLayout"><div class="photoarea"><div><canvas></canvas><canvas class="gesture"></canvas></div></div><div class="inspector"><h3>Điều chỉnh</h3>${['Độ sáng','Tương phản','Độ bão hòa'].map((n,i)=>`<label>${n}<input type="range" aria-label="${n}" min="0" max="200" value="100" data-filter="${i}"></label>`).join('')}<p>Kéo trên ảnh để chọn vùng rồi nhấn Cắt vùng chọn.</p></div></div><div class="stFoot"><small class="dims"></small><small>Bản gốc được giữ lại</small></div>`,'photostudio','Lưu bản sửa',tool('export','Download','Tải ảnh'))
 const canvas=S.$('canvas'),layer=S.$('.gesture')
 const fresh=()=>({ops:[],fx:[100,100,100]})
 let state=fresh(),past=[],future=[],sel=null,at
 function paint(){
  let source=img
  for(let op of state.ops){
   let w=source.width,h=source.height,c=op==='rot'?surface(h,w):op==='flip'?surface(w,h):surface(op[2],op[3])
   let g=c.getContext('2d')
   if(op==='rot'){g.translate(h,0);g.rotate(Math.PI/2);g.drawImage(source,0,0)}
   else if(op==='flip'){g.translate(w,0);g.scale(-1,1);g.drawImage(source,0,0)}
   else g.drawImage(source,-op[0],-op[1])
   source=c
  }
  layer.width=canvas.width=source.width;layer.height=canvas.height=source.height;sel=null
  const c=canvas.getContext('2d'),[x,y,z]=state.fx
  c.filter=`brightness(${x}%) contrast(${y}%) saturate(${z}%)`
  c.drawImage(source,0,0)
  S.$('.dims').textContent=canvas.width+' × '+canvas.height+' px'
  S.all('[data-filter]').forEach((a,i)=>a.value=state.fx[i])
 }
 function stash(){past.push(structuredClone(state));future=[];S.dirty=true}
 function move(a,b){if(a.length){b.push(state);state=a.pop();paint()}}
 function act(op){stash();state.ops.push(op);paint()}
 S.all('[data-filter]').forEach((a,i)=>{a.oninput=()=>{if(!a.dataset.drag){stash();a.dataset.drag='yes'}state.fx[i]=+a.value;paint()};a.onchange=()=>delete a.dataset.drag})
 const see=p=>{sel=boxDrag(at,p);let ctx=layer.getContext('2d');ctx.clearRect(0,0,layer.width,layer.height);ctx.fillStyle='#061b2185';ctx.fillRect(0,0,layer.width,layer.height);ctx.clearRect(...sel);ctx.strokeStyle='#fff';ctx.lineWidth=2*layer.width/layer.clientWidth;ctx.strokeRect(...sel)}
 dragCanvas(layer,p=>at=p,see,see)
 const emit=async cb=>{let blob=await canvasBlob(canvas,({jpg:'image/jpeg',jpeg:'image/jpeg',webp:'image/webp'})[extension(f.name)]||'image/png');await cb(blob,blob.type==='image/png'?f.name.replace(/\.[^.]+$/,'.png'):f.name)}
 Object.assign(S.events,{rot:()=>act('rot'),flip:()=>act('flip'),reset:()=>{stash();state=fresh();paint()},crop:()=>{if(!sel||sel[2]<2||sel[3]<2)return S.msg('Kéo trên ảnh để chọn vùng trước.');act(sel)},undo:()=>move(past,future),redo:()=>move(future,past),save:()=>emit((blob,n)=>save(blob,S,n)),export:()=>emit(download)})
 S.dispose=()=>img.close();paint()
}
let pdfModule
async function pdfReader(){
 if(pdfModule)return pdfModule
 const urls=await Promise.all(pageModules.map(async s=>{
   const stream=new Blob([Uint8Array.from(atob(s),ch=>ch.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('gzip'))
   return URL.createObjectURL(new Blob([await new Response(stream).arrayBuffer()],{type:'text/javascript'}))
 }))
 const pdf=await import(urls[0]);pdf.GlobalWorkerOptions.workerSrc=urls[1]
 globalThis.pdfjsWorker=await import(urls[1])
 return pdfModule=pdf
}
async function pdfStudio(f,b,save){
 const pdf=await pdfReader(),doc=await pdf.getDocument({data:new Uint8Array(await b.arrayBuffer()),useSystemFonts:true,isEvalSupported:false,enableXfa:false,useWasm:false}).promise
 const S=studio(f.name,`<div class="stBar">${tool('undo','Undo2','Hoàn tác')}${tool('redo','Redo2','Làm lại')}${sep}${cmd('mode:marker','Đánh dấu','Highlighter')}${cmd('mode:draw','Vẽ','Pencil')}${cmd('mode:text','Chữ','Type')}<input type="color" aria-label="Màu nét" value="#ffb20b"><input class="wordbox" placeholder="Nội dung chú thích" aria-label="Nội dung chú thích">${sep}${tool('rot','RotateCw','Xoay trang')}${tool('up','MoveUp','Chuyển trang lên')}${tool('down','MoveDown','Chuyển trang xuống')}${tool('remove','Trash2','Xóa trang')}${sep}${tool('out','ZoomOut','Thu nhỏ')}${tool('in','ZoomIn','Phóng to')}</div>
 <div class="pdfarea"><div><canvas></canvas><canvas class="gesture"></canvas></div></div>
 <div class="stFoot"><div class="row">${tool('prev','ChevronLeft','Trang trước')}<span class="npage"></span>${tool('next','ChevronRight','Trang sau')}</div><small class="annotationHint"></small></div>`,'pdfstudio','Lưu bản sửa')
 let pages=Array.from({length:doc.numPages},(_,index)=>({index,rot:0,marks:[]})),cur=0,mode='marker',past=[],future=[],active=null,gen=0,zoom=1
 const canvas=S.$('canvas'),layer=S.$('.gesture'),wrap=S.$('.pdfarea>div'),ink=S.$('input[type=color]')
 function stash(){past.push(structuredClone({pages,cur}));if(past.length>50)past.shift();future=[];S.dirty=true}
 function draw(target,page,preview){
   const c=target.getContext('2d')
   c.clearRect(0,0,target.width,target.height)
   for(const m of page.marks.concat(preview?[preview]:[])){
     c.save();c.fillStyle=c.strokeStyle=m.color;c.lineWidth=3;c.lineJoin=c.lineCap='round'
     let [p,...others]=m.points
     if(m.kind==='text'){c.font='24px Inter,Arial,sans-serif';c.translate(...p);c.rotate((m.spin||0)*Math.PI/2);c.fillText(m.text,0,0)}
     else if(m.kind==='marker'){c.globalAlpha=.38;c.fillRect(...boxDrag(p,others.at(-1)||p))}
     else{c.beginPath();c.moveTo(...p);for(let q of others)c.lineTo(...q);c.stroke()}
     c.restore()
   }
 }
 const viewport=(p,state)=>p.getViewport({scale:Math.min(1.6,3200/Math.max(p.getViewport({scale:1}).width,p.getViewport({scale:1}).height)),rotation:(p.rotate+state.rot)%360})
 async function paint(){
  let version=++gen,state=pages[cur];active=null
  S.$('.npage').textContent=(cur+1)+' / '+pages.length
  layer.style.pointerEvents='none'
  let p=await doc.getPage(state.index+1),v=viewport(p,state),buff=surface(Math.round(v.width),Math.round(v.height))
  await p.render({canvasContext:buff.getContext('2d'),viewport:v}).promise
  if(version!==gen)return
  layer.width=canvas.width=buff.width;layer.height=canvas.height=buff.height
  canvas.getContext('2d').drawImage(buff,0,0);wrap.style.width=(v.width*zoom/1.5)+'px'
  draw(layer,state);layer.style.pointerEvents='';S.$('.pdfarea').scrollTop=0
 }
 function changeMode(m){
   mode=m;S.all('[data-tool^="mode"]').forEach(bt=>bt.classList.toggle('active',bt.dataset.tool==='mode:'+m))
   S.$('.wordbox').hidden=m!=='text';ink.value=m==='marker'?'#ffb20b':'#1249a0'
   S.$('.annotationHint').textContent=m==='text'?'Nhập chú thích và bấm vào trang để đặt chữ.':m==='marker'?'Kéo để đánh dấu một vùng trên trang.':'Kéo để vẽ nét tự do.'
 }
 function trace(p){if(!active)return;if(mode==='draw')active.points.push(p);else if(mode==='marker')active.points[1]=p;draw(layer,pages[cur],active)}
 dragCanvas(layer,p=>{let text=S.$('.wordbox').value.trim();if(mode==='text'&&!text)return S.msg('Hãy nhập nội dung chú thích.');active={kind:mode,text,points:[p],color:ink.value};trace(p)},trace,p=>{if(!active)return;trace(p);stash();pages[cur].marks.push(active);active=null})
 async function move(from,to){if(!from.length)return;to.push({pages,cur});({pages,cur}=from.pop());await paint()}
 function shift(dir){if(!pages[cur+dir])return;stash();pages.splice(cur+dir,0,pages.splice(cur,1)[0]);cur+=dir;return paint()}
 const rescale=f=>{zoom=Math.min(3,Math.max(.25,zoom*f));wrap.style.width=(canvas.width*zoom/1.5)+'px'}
 Object.assign(S.events,{mode:changeMode,prev(){if(cur){cur--;return paint()}},next(){if(cur+1<pages.length){cur++;return paint()}},up:()=>shift(-1),down:()=>shift(1),in:()=>rescale(1.2),out:()=>rescale(1/1.2),undo:()=>move(past,future),redo:()=>move(future,past),remove(){if(pages.length===1)return S.msg('Cần giữ ít nhất một trang.');stash();pages.splice(cur,1);cur=Math.min(cur,pages.length-1);return paint()},rot(){stash()
   const state=pages[cur]
   for(let m of state.marks){m.points=m.points.map(([x,y])=>[layer.height-y,x]);if(m.kind==='text')m.spin=((m.spin||0)+1)%4}
   state.rot=(state.rot+90)%360;return paint()
  },
  async save(){
   const {PDFDocument,degrees}=getLocalLib('pdf'),out=await PDFDocument.load(await b.arrayBuffer()),ordered=out.getPages()
   for(let i=ordered.length-1;i>=0;i--)out.removePage(i)
   for(let pg of pages){
    const page=ordered[pg.index],angle=(page.getRotation().angle+pg.rot)%360
    page.setRotation(degrees(angle));out.addPage(page)
    if(!pg.marks.length)continue
    const v=viewport(await doc.getPage(pg.index+1),pg),painted=surface(Math.round(v.width),Math.round(v.height))
    draw(painted,pg)
    const pic=angle%180?surface(painted.height,painted.width):surface(painted.width,painted.height)
    const ctx=pic.getContext('2d');ctx.translate(pic.width/2,pic.height/2);ctx.rotate(-angle*Math.PI/180);ctx.drawImage(painted,-painted.width/2,-painted.height/2)
    const stamp=await out.embedPng(await (await canvasBlob(pic)).arrayBuffer())
    page.drawImage(stamp,page.getCropBox())
   }
   await save(new Blob([await out.save()],{type:'application/pdf'}),S)
  }})
 S.dispose=()=>doc.destroy();changeMode('marker')
 try{await paint()}catch(e){S.close();throw e}
}
