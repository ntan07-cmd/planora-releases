function diagramTemplate(type){
 const specs={
 flow:[['circle',0,104,'Bắt đầu'],['box',247,104,'Xử lý'],['decision',500,87,'Đạt yêu cầu?'],['circle',785,108,'Hoàn tất'],['box',511,298,'Điều chỉnh']],
 map:[['box',290,153,'Chủ đề'],['box',20,24,'Mục tiêu'],['box',20,283,'Nguồn lực'],['box',571,24,'Kế hoạch'],['box',571,283,'Kết quả']],
 db:[['box',0,90,'Giao diện'],['box',270,90,'Dịch vụ API'],['store',553,0,'Dữ liệu'],['store',553,190,'Tệp đính kèm']]
 }
 const pairs={flow:[[0,1],[1,2],[2,3,'Có'],[2,4,'Chưa'],[4,1]],map:[[0,1],[0,2],[0,3],[0,4]],db:[[0,1],[1,2],[1,3]]}
 const nodes=specs[type].map((args,i)=>({...graphNode(...args),color:shapeColors[[1,0,4,3,2][i]]}))
 const edges=pairs[type].map(([a,b,text])=>({id:uid(),from:nodes[a].id,to:nodes[b].id,text:text||'',curve:type==='map'||b===1&&a===4}))
 return {nodes,edges}
}
function blueprint(g){
 return `<div class="stBar diagramBar">
 <div class="row">${tool('undo','Undo2','Hoàn tác') }${tool('redo','Redo2','Làm lại') }${sep}${tool('select','MousePointer2','Chọn và di chuyển (V)') }${tool('pan','Hand','Kéo trang (H)') }${tool('connect','Workflow','Nối khối (C)') }${sep}
 ${tool('copy','Copy','Sao chép khối') }${tool('paste','ClipboardPaste','Dán khối') }${tool('duplicate','CopyPlus','Nhân bản') }${tool('delete','Trash2','Xóa vùng chọn') }${sep}
 ${tool('align:x','AlignHorizontalJustifyCenter','Căn giữa theo cột') }${tool('align:y','AlignVerticalJustifyCenter','Căn giữa theo hàng') }${tool('distribute','BetweenHorizontalStart','Giãn đều theo chiều ngang') }
 ${tool('layout','Network','Tự sắp xếp') }</div>
 <div class="row">${cmd('template','Mẫu sơ đồ','GitBranch') }${tool('grid','Grid2X2','Hiện hoặc ẩn lưới') }${tool('inspector','PanelRight','Ẩn hoặc hiện thuộc tính')}</div></div>
 <div class="graphLayout">
 <div class="drawingBoard">
 <div class="graphstage" tabindex="0" aria-label="Vùng vẽ sơ đồ"></div>
 <div class="shapeDock">${Object.entries(shapeTypes).map(([type,[name,i]])=>tool('add:'+type,i,name)).join('')}${sep}${tool('attach','Paperclip','Gắn tệp vào vùng chọn')}</div>
 <div class="zoomDock">${tool('smaller','Minus','Thu nhỏ')}<span class="zoomval">100%</span>${tool('bigger','Plus','Phóng to') }${sep}${tool('fit','Maximize2','Vừa khung')}</div>
 <button class="mapDock" type="button" aria-label="Bản đồ thu nhỏ"></button>
 <div class="canvasEmpty"><div class="tile">${I('Workflow',27)}</div><b>Bắt đầu với một khối</b><p>Chọn hình ở thanh công cụ hoặc mở một mẫu có sẵn.</p><div class="row">${cmd('add:box','Thêm khối','Plus','btn primary')}${cmd('template','Chọn mẫu','GitBranch')}</div></div>
 </div><div class="inspector"></div></div>
 <div class="stFoot"><small class="graphhint"></small><div class="row"><small class="gStats"></small>${cmd('svg','SVG','Download') }${cmd('png','PNG','Download')}</div></div>`
}
function miniMap(el,g,view){
 if(!g.nodes.length){el.hidden=true;return}
 el.hidden=false
 const b=graphBounds(g),x=Math.min(b.x,view.x),y=Math.min(b.y,view.y),w=Math.max(b.x+b.w,view.x+view.w)-x,h=Math.max(b.y+b.h,view.y+view.h)-y
 el.innerHTML=`<svg viewBox="${x} ${y} ${w} ${h}" width="100%" height="100%">${g.nodes.map(n=>`<rect x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}" rx="9" fill="${clean(n.color)}" stroke="#59717c" stroke-width="4"/>`).join('')}<rect x="${view.x}" y="${view.y}" width="${view.w}" height="${view.h}" fill="#2e9b8d12" stroke="#078074" stroke-width="1.6" vector-effect="non-scaling-stroke"/></svg>`
}

const shapeTypes={box:['Khối xử lý','RectangleHorizontal'],decision:['Điều kiện','Diamond'],circle:['Điểm đầu hoặc cuối','Circle'],store:['Cơ sở dữ liệu','Database'],label:['Văn bản','Type']}
const shapeColors=['#c8f1e4','#d7e8ff','#ffdfbf','#e4ddff','#fff1b7','#ffdae5','#ffffff']
function graphNode(type,x,y,text=''){
 return {id:uid(),type,x,y,w:type==='decision'?190:165,h:type==='decision'?110:76,text:text||shapeTypes[type][0],color:shapeColors[Object.keys(shapeTypes).indexOf(type)],files:[]}
}
function exampleGraph(){
 const nodes=[graphNode('circle',90,180,'Bắt đầu'),graphNode('box',350,180,'Xử lý'),graphNode('decision',600,163,'Đạt yêu cầu?'),graphNode('circle',900,180,'Hoàn tất')]
 return {id:uid(),nodes,files:[],edges:nodes.slice(1).map((n,i)=>({id:uid(),from:nodes[i].id,to:n.id,text:i===2?'Có':'',curve:false}))}
}
function graphBounds(g){
 let x=Math.min(...g.nodes.map(n=>n.x))-42,y=Math.min(...g.nodes.map(n=>n.y))-42,w=Math.max(...g.nodes.map(n=>n.x+n.w))-x+42,h=Math.max(...g.nodes.map(n=>n.y+n.h))-y+42
 return g.nodes.length?{x,y,w,h}:{x:0,y:0,w:1000,h:400}
}
function graphSVG(g,mini=false,selection=[],viewbox=null){
 const bounds=mini?graphBounds(g):(viewbox||{x:0,y:0,w:1200,h:640})
 const arrow='a'+uid()
 function edge(e){
  let a=g.nodes.find(n=>n.id===e.from),b=g.nodes.find(n=>n.id===e.to);if(!a||!b)return ''
  let dx=b.x+b.w/2-a.x-a.w/2,dy=b.y+b.h/2-a.y-a.h/2,horiz=Math.abs(dx)>Math.abs(dy)*1.55,dir=Math.sign(horiz?dx:dy)||1
  let x=a.x+a.w/2+(horiz?dir*a.w/2:0),y=a.y+a.h/2+(horiz?0:dir*a.h/2),u=b.x+b.w/2-(horiz?dir*b.w/2:0),v=b.y+b.h/2-(horiz?0:dir*b.h/2),m=(u+x)/2,k=(y+v)/2
  let d=e.straight?`L${u} ${v}`:horiz?(e.curve?`C${m} ${y} ${m} ${v} ${u} ${v}`:`H${m} V${v} H${u}`):(e.curve?`C${x} ${k} ${u} ${k} ${u} ${v}`:`V${k} H${u} V${v}`)
  if(e.curve&&!e.straight&&Math.abs(dx)>a.w*.75&&Math.abs(dy)>a.h*.85&&Math.abs(dx)<2.25*Math.abs(dy)){
   x=a.x+(dx<0?0:a.w);y=a.y+a.h/2;u=b.x+b.w/2;v=b.y+(dy>0?0:b.h)
   m=(x+u)/2;k=(y+v)/2;d=`Q${u} ${y} ${u} ${v}`
  }
  return `<g data-edge="${clean(e.id)}" cursor="pointer"><path d="M${x} ${y} ${d}" fill="none" stroke="${selection.includes(e.id)?'#0aa476':'#657e7b'}" stroke-width="${selection.includes(e.id)?3.5:2}" ${e.dashed?'stroke-dasharray="8 5"':''} ${e.plain?'':'marker-end="url(#'+arrow+')"'}/><path d="M${x} ${y} ${d}" fill="none" stroke="transparent" stroke-width="18"/>${e.text?`<text x="${m}" y="${k-7}" text-anchor="middle" style="paint-order:stroke;stroke:white;stroke-width:5px;fill:#304540;font-size:14px">${clean(e.text)}</text>`:''}</g>`
 }
 function renderNode(n){
  let {x,y,w,h}=n,sel=selection.includes(n.id)
  const shape={box:`<rect width="${w}" height="${h}" rx="14"/>`,decision:`<path d="M${w/2} 0 L${w} ${h/2} L${w/2} ${h} L0 ${h/2}Z"/>`,circle:`<ellipse cx="${w/2}" cy="${h/2}" rx="${w/2}" ry="${h/2}"/>`,store:`<path d="M0 14 A${w/2} 14 0 0 1 ${w} 14 V${h-14} A${w/2} 14 0 0 1 0 ${h-14}Z M0 14 A${w/2} 14 0 0 0 ${w} 14"/>`,label:`<rect width="${w}" height="${h}" fill="transparent" stroke="none"/>`}[n.type]
  const fs=[12,15,18,22].includes(n.font)?n.font:15,rows=[],max=Math.max(6,Math.floor(w*(n.type==='decision'?.065:.094)*15/fs))
  for(let line of n.text.split('\n')){let words=line.split(' '),row='';for(let word of words){if(row&&(row+' '+word).length>max){rows.push(row);row=''}row=(row+' '+word).trim()}rows.push(row)}
  const lines=rows.slice(0,Math.max(1,Math.floor(h/(fs+5))))
  return `<g data-node="${clean(n.id)}" transform="translate(${x} ${y})" cursor="move"><g fill="${clean(n.color)}" stroke="${sel?'#16816f':'#657975'}" stroke-opacity="${sel?1:.52}" stroke-width="${sel?2:1.3}">${shape}</g>
  ${lines.map((l,i)=>`<text x="${w/2}" y="${h/2+5+(fs+4)*(i-(lines.length-1)/2)+(n.type==='store'?6:0)}" text-anchor="middle" font-weight="${n.bold?750:550}" font-size="${fs}" fill="#173a34">${clean(l.length>max?l.slice(0,max-1)+'…':l)}</text>`).join('')}
  ${n.files.length?`<g transform="translate(${w-17} 4)"><circle r="13" fill="#17483e"/><text y="4" text-anchor="middle" font-size="12" fill="white">${n.files.length}</text></g>`:''}
  ${sel?`<rect x="-5" y="-5" width="${w+10}" height="${h+10}" rx="8" fill="none" stroke="#0aab7b" stroke-width="2" stroke-dasharray="6 3"/><rect data-handle="true" x="${w-5}" y="${h-5}" width="14" height="14" rx="3" fill="#00855e" stroke="#fff" cursor="nwse-resize"/>${selection.length===1?`<g data-extend="1" cursor="pointer" transform="translate(${w+18} ${h/2})"><circle fill="#117b66" r="11" stroke="#fff" stroke-width="2"/><path d="M-5 0H5M0 -5V5" stroke="white" stroke-width="1.7"/></g>`:''}`:''}</g>`
 }
 return `<svg xmlns="http://www.w3.org/2000/svg" font-family="Inter,Arial,sans-serif" viewBox="${bounds.x} ${bounds.y} ${bounds.w} ${bounds.h}" width="${mini?bounds.w:'100%'}" height="${mini?bounds.h:'100%'}" preserveAspectRatio="xMidYMid meet"><defs><marker id="${arrow}" refX="8" refY="4" orient="auto" markerWidth="9" markerHeight="8"><path d="M0 0 8 4 0 8Z" fill="#617e79"/></marker></defs>${g.edges.map(edge).join('')}${g.nodes.map(renderNode).join('')}</svg>`
}
function openDiagram(original,onDone){
 const g=original?structuredClone(original):{id:uid(),nodes:[],edges:[],files:[]}
 const S=studio('Sơ đồ',blueprint(g),'graphstudio','Áp dụng')
 const title=document.createElement('input');title.className='graphTitle';title.value=g.name||'Sơ đồ mới';title.maxLength=100;title.setAttribute('aria-label','Tên sơ đồ')
 S.$('.stTitle b').replaceWith(title);title.oninput=()=>{g.name=title.value;S.dirty=true}
 let hand=false,clip=null,hidden=false,tap=null
 const map=S.$('.mapDock')
 map.onclick=e=>{
  const svg=map.querySelector('svg');if(!svg)return
  const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse())
  pan.x=p.x-stage.clientWidth/zoom/2;pan.y=p.y-stage.clientHeight/zoom/2;paint(false)
 }
 let sel=[],zoom=1,pan={x:0,y:0},wire=false,drag=null,past=[],future=[],stage=S.$('.graphstage')
 const chosen=()=>g.nodes.filter(n=>sel.includes(n.id)),picked=()=>[...g.nodes,...g.edges].find(n=>sel.includes(n.id))
 const stash=()=>{past.push(JSON.stringify(g));if(past.length>70)past.shift();future=[];S.dirty=true}
 function historyMove(a,b){if(!a.length)return;b.push(JSON.stringify(g));Object.assign(g,JSON.parse(a.pop()));title.value=g.name||'Sơ đồ mới';sel=[];paint()}
 const box=()=>({x:pan.x,y:pan.y,w:stage.clientWidth/zoom,h:stage.clientHeight/zoom})
 function paint(inspect=true){
  stage.innerHTML=graphSVG(g,false,sel,box())
  stage.style.backgroundPosition=-pan.x*zoom+'px '+(-pan.y*zoom)+'px';stage.style.backgroundSize=Math.max(12,20*zoom)+'px '+Math.max(12,20*zoom)+'px'
  S.$('.zoomval').textContent=Math.round(zoom*100)+'%'
  S.$('[data-tool=connect]').classList.toggle('active',wire)
  S.$('.graphhint').textContent=wire?'Chọn khối bắt đầu rồi chọn khối đích. Nhấn Esc để hủy.':'Kéo để chọn nhiều · Nhấp đúp để sửa chữ · H để kéo trang'
  S.$('.canvasEmpty').hidden=!!g.nodes.length
  S.$('.gStats').textContent=g.nodes.length+' khối · '+g.edges.length+' liên kết'
  S.$('[data-tool=pan]').classList.toggle('active',hand)
  S.$('[data-tool=select]').classList.toggle('active',!hand&&!wire)
  stage.dataset.mode=wire?'wire':hand?'pan':'select'
  miniMap(map,g,box())
  for(const [tool,off] of Object.entries({undo:!past.length,redo:!future.length,duplicate:!chosen().length,copy:!chosen().length,paste:!clip,delete:!sel.length,distribute:chosen().length<3,'align:x':chosen().length<2,'align:y':chosen().length<2,layout:!g.nodes.length})){
   const btn=S.$('.diagramBar [data-tool="'+tool+'"]');if(btn)btn.disabled=off
  }
  if(!inspect)return
  const n=picked(),isNode=n&&n.type,files=(isNode?n:g).files
  S.$('.inspector').innerHTML=`<div class="inspLabel">THUỘC TÍNH</div><h3>${sel.length>1?sel.length+' khối':isNode?shapeTypes[n.type][0]:n?'Đường nối':'Trang vẽ'}</h3>
  ${isNode?select('shape','Hình dạng',n.type,Object.fromEntries(Object.entries(shapeTypes).map(([k,v])=>[k,v[0]]))):''}
  ${n?`<label>Nhãn<textarea rows="3" maxlength="180" id="nodeText">${clean(n.text)}</textarea></label>`:`<p>Chọn một khối để đổi màu, sửa chữ hoặc gắn tệp. Bấm dấu cộng bên cạnh khối để nối nhanh.</p><div class="keytips"><p>Chọn <kbd>V</kbd></p><p>Di chuyển trang <kbd>H</kbd></p><p>Nối hai khối <kbd>C</kbd></p><p>Nhân bản <kbd>⌘ D</kbd></p><p>Sao chép / Dán <kbd>⌘ C / V</kbd></p><p>Sửa nhãn <kbd>Enter</kbd></p></div>`}
  ${isNode?`<div class="row fonttools">${select('font','Cỡ chữ',String(n.font||15),{12:'12 px',15:'15 px',18:'18 px',22:'22 px'})}${tool('bold','Bold','Chữ đậm',n.bold?'class="active"':'')}</div><div><b>Màu nền</b><div class="swatchRow">${shapeColors.map((v,i)=>`<button data-tool="color:${i}" class="${n.color===v?'picked':''}" style="background:${v}" aria-label="Màu ${i+1}"></button>`).join('')}</div></div>
  ${grid(input('w','Rộng',n.w,'number','min=70 max=2000'),input('h','Cao',n.h,'number','min=45 max=2000'))}
  <div class="row">${tool('front','BringToFront','Đưa lên trước') }${tool('back','SendToBack','Đưa ra sau') }${tool('duplicate','Copy','Nhân bản khối') }${tool('delete','Trash','Xóa khối')}</div>`:n?`<div class="lineOptions">${select('route','Kiểu đường',n.straight?'straight':n.curve?'curve':'elbow',{elbow:'Vuông góc',curve:'Đường cong',straight:'Đường thẳng'})}${cmd('dash',n.dashed?'Dùng nét liền':'Dùng nét đứt','SeparatorHorizontal')}${cmd('arrow',n.plain?'Thêm mũi tên':'Bỏ mũi tên','MoveRight')}${cmd('reverse','Đảo chiều','ArrowLeftRight')}</div>`:''}
  <hr><b>${isNode?'Tệp của khối':'Tệp của sơ đồ'}</b>
  ${files.map(id=>{let f=data.docs.find(x=>x.id===id);return `<div class="row"><button class="attName" data-tool="open:${clean(id)}">${clean(f?.name||'Tệp đã gỡ')}</button>${tool('unlink:'+id,'X','Gỡ tệp')}</div>`}).join('')}
  ${cmd('attach','Gắn tệp','Paperclip')}`
  const txt=S.$('#nodeText')
  if(txt){txt.oninput=()=>{if(!txt.dataset.started){stash();txt.dataset.started='yes'}n.text=txt.value;paint(false)}}
  for(const inp of S.all('.inspector select'))inp.onchange=()=>{
   stash();let k=inp.name,v=inp.value
   if(k==='route'){n.straight=v==='straight';n.curve=v==='curve'}
   else for(const obj of chosen()){if(k==='font')obj.font=+v;else obj.type=v}
   paint()
  }
  for(const inp of S.all('.inspector input'))inp.onchange=()=>{stash();n[inp.name]=Math.min(2000,Math.max(+inp.min,+inp.value));paint()}
 }
 function scale(f,px=stage.clientWidth/2,py=stage.clientHeight/2){
  const old=zoom;zoom=Math.min(3,Math.max(.1,zoom*f));pan.x+=px/old-px/zoom;pan.y+=py/old-py/zoom;paint(false)
 }
 function fit(){
  const b=graphBounds(g);zoom=Math.min(1.35,Math.max(100,stage.clientWidth-(stage.clientWidth<550?49:135))/b.w,Math.max(100,stage.clientHeight-(stage.clientHeight<550?79:135))/b.h)
  pan={x:b.x+(b.w-stage.clientWidth/zoom)/2,y:b.y+(b.h-stage.clientHeight/zoom)/2}
  paint()
 }
 function addFiles(files){const x=chosen()[0]||g;stash();x.files=[...new Set([...x.files,...files.map(f=>f.id)])];paint()}
 Object.assign(S.events,{
  select(){wire=hand=false;paint(false)},pan(){wire=false;hand=true;paint(false)},
  inspector(){hidden=!hidden;S.$('.graphLayout').classList.toggle('hiddenProps',hidden);fit()},
  grid(){stage.classList.toggle('nogrid')},
  bold(){stash();const v=!picked().bold;chosen().forEach(n=>n.bold=v);paint()},
  dash(){stash();picked().dashed=!picked().dashed;paint()},arrow(){stash();picked().plain=!picked().plain;paint()},
  reverse(){stash();let n=picked();[n.from,n.to]=[n.to,n.from];paint()},
  distribute(){
   const list=chosen().sort((a,b)=>a.x-b.x)
   if(list.length<3)return S.msg('Chọn ít nhất ba khối để giãn đều.')
   stash();const gap=Math.max(20,(list.at(-1).x+list.at(-1).w-list[0].x-sum(list,n=>n.w))/(list.length-1))
   let x=list[0].x;for(let n of list){n.x=x;x+=n.w+gap}paint()
  },
  undo:()=>historyMove(past,future),redo:()=>historyMove(future,past),fit,bigger:()=>scale(1.22),smaller:()=>scale(1/1.22),
  add(type){stash();let v=box(),x=v.x+v.w*.5-85,y=v.y+v.h*.5-40;while(g.nodes.some(n=>Math.abs(n.x-x)<18&&Math.abs(n.y-y)<18)){x+=30;y+=45}
   let node=graphNode(type,Math.round(x/10)*10,Math.round(y/10)*10);g.nodes.push(node);sel=[node.id];wire=hand=false;paint();if(!hidden)S.$('#nodeText').select()},
  connect(){hand=false;wire=!wire;if(!chosen().length)sel=[];paint()},
  copy(){
   if(!chosen().length)return
   clip=structuredClone({nodes:chosen(),edges:g.edges.filter(e=>sel.includes(e.from)&&sel.includes(e.to)),count:0})
   paint(false);S.msg('Đã sao chép '+clip.nodes.length+' khối')
  },
  paste(){if(clip)S.events.duplicate(clip)},
  duplicate(clipboard){
   let src=clipboard||{nodes:chosen(),edges:g.edges,count:0}
   if(!src.nodes.length)return
   let offset=++src.count
   stash();const ids=new Map(src.nodes.map(n=>[n.id,uid()]))
   const dx=src.nodes.length===1?src.nodes[0].w+40:25,dy=src.nodes.length===1?0:Math.max(...src.nodes.map(n=>n.y+n.h))-Math.min(...src.nodes.map(n=>n.y))+45
   let clones=src.nodes.map(n=>({...structuredClone(n),id:ids.get(n.id),x:n.x+dx*offset,y:n.y+dy*offset}))
   let edges=src.edges.filter(e=>ids.has(e.from)&&ids.has(e.to)).map(e=>({...e,id:uid(),from:ids.get(e.from),to:ids.get(e.to)}))
   sel=[...ids.values()];g.nodes.push(...clones);g.edges.push(...edges);let b=box();if(clones.some(n=>n.x<b.x||n.y<b.y||n.x+n.w>b.x+b.w||n.y+n.h>b.y+b.h))fit();else paint()
  },
  delete(){if(!sel.length)return;stash();g.nodes=g.nodes.filter(n=>!sel.includes(n.id));g.edges=g.edges.filter(e=>![e.id,e.from,e.to].some(i=>sel.includes(i)));sel=[];paint()},
  align(k){let list=chosen();if(list.length<2)return S.msg('Dùng Shift để chọn ít nhất hai khối.');stash();const z=k==='x'?'w':'h',m=list[0][k]+list[0][z]/2;for(let n of list)n[k]=m-n[z]/2;paint()},
  layout(){
   if(!g.nodes.length)return
   stash()
   const tiers=[],rest=new Set(g.nodes.map(n=>n.id))
   while(rest.size){
    const incoming=new Set(g.edges.filter(e=>rest.has(e.from)).map(e=>e.to))
    let group=g.nodes.filter(n=>rest.has(n.id)&&!incoming.has(n.id))
    if(!group.length)group=[g.nodes.find(n=>rest.has(n.id))]
    for(let n of group)rest.delete(n.id)
    tiers.push(group)
   }
   let left=45
   for(let level of tiers){
    if(tiers.length===1){let k=0,maxH=Math.max(...level.map(n=>n.h)),maxW=Math.max(...level.map(n=>n.w));for(let n of level){n.x=60+(k%4)*(maxW+95);n.y=60+Math.floor(k/4)*(maxH+60);k++}break}
    let y=300-(sum(level,n=>n.h)+(level.length-1)*60)/2
    for(let n of level){n.x=left;n.y=y;y+=n.h+60}
    left+=Math.max(...level.map(n=>n.w))+110
   }
   fit()
  },
  template(){
   const t=studio('Mẫu sơ đồ',`<div class="tmplGrid">${[['flow','Quy trình'],['map','Sơ đồ tư duy'],['db','Kiến trúc ứng dụng']].map(([k,name])=>`<button data-tool="use:${k}">${graphSVG(diagramTemplate(k),true)}<b>${name}</b></button>`).join('')}</div>`,'confirmbox templates','')
   t.events.use=k=>{
    t.close();stash()
    if(!g.nodes.length&&title.value==='Sơ đồ mới')g.name=title.value=({flow:'Quy trình',map:'Sơ đồ tư duy',db:'Kiến trúc ứng dụng'})[k]
    let d=diagramTemplate(k),base=g.nodes.length?Math.max(...g.nodes.map(n=>n.y+n.h))+90:0
    d.nodes.forEach(n=>n.y+=base);g.nodes.push(...d.nodes);g.edges.push(...d.edges);sel=[];hand=wire=false;fit()
   }
  },
  color(i){stash();chosen().forEach(n=>n.color=shapeColors[i]);paint()},
  front(){stash();g.nodes=[...g.nodes.filter(n=>!sel.includes(n.id)),...chosen()];paint()},
  back(){stash();g.nodes=[...chosen(),...g.nodes.filter(n=>!sel.includes(n.id))];paint()},
  curve(){stash();picked().curve=!picked().curve;paint()},
  attach:()=>pickFiles(addFiles),open:openFile,unlink(id){stash();let x=chosen()[0]||g;x.files=x.files.filter(i=>i!==id);paint()},
  svg(){download(new Blob([graphSVG(g,true)],{type:'image/svg+xml'}),'So-do.svg')},
  async png(){let url=URL.createObjectURL(new Blob([graphSVG(g,true)],{type:'image/svg+xml'})),im=new Image()
   try{im.src=url;await im.decode();let c=document.createElement('canvas'),ratio=Math.min(2,5000/Math.max(im.width,im.height));c.width=im.width*ratio;c.height=im.height*ratio;c.getContext('2d').drawImage(im,0,0,c.width,c.height);c.toBlob(b=>download(b,'So-do.png'))}finally{URL.revokeObjectURL(url)}},
  save(){if(!g.nodes.length)throw Error('Thêm ít nhất một khối.');g.name=title.value.trim()||'Sơ đồ';S.close();onDone(g)}
 })
 stage.ondragover=e=>e.preventDefault();stage.ondrop=e=>{e.preventDefault();const n=e.target.closest('[data-node]');sel=n?[n.dataset.node]:[];pickFiles(addFiles,[...e.dataTransfer.files])}
 stage.onwheel=e=>{e.preventDefault();const b=stage.getBoundingClientRect();scale(Math.exp(-e.deltaY*.0012),e.clientX-b.left,e.clientY-b.top)}
 stage.onpointerdown=e=>{
  if(e.button!==0)return
  stage.focus();const n=e.target.closest('[data-node]'),edge=e.target.closest('[data-edge]'),id=n?.dataset.node
  const hit=id||edge?.dataset.edge
  if(hit&&!e.shiftKey&&!hand&&!wire&&!e.target.closest('[data-extend],[data-handle]')){
    const double=tap&&tap.hit===hit&&performance.now()-tap.time<430&&Math.hypot(e.clientX-tap.x,e.clientY-tap.y)<9
    tap={hit,time:performance.now(),x:e.clientX,y:e.clientY}
    if(double){tap=null;e.preventDefault();sel=[hit];paint();editHere(e);return}
  }else tap=null
  if(e.target.closest('[data-extend]')&&id){
   stash();const src=chosen()[0],x=src.x+src.w+85;let y=src.y
   while(g.nodes.some(n=>Math.abs(n.x-x)<155&&Math.abs(n.y-y)<74))y+=113
   const add=graphNode('box',x,y,'Khối mới');g.nodes.push(add);g.edges.push({id:uid(),text:'',from:id,to:add.id,curve:false});sel=[add.id];wire=false;fit();return
  }
  if(wire&&id){
    let a=chosen()[0]
    if(a&&a.id!==id){stash();const link={id:uid(),from:a.id,to:id,text:'',curve:false};g.edges.push(link);sel=[link.id];wire=false}else sel=[id]
    paint();return
  }
  if(!hand&&edge){sel=[edge.dataset.edge];paint();return}
  if(!hand&&id&&e.shiftKey){sel=sel.includes(id)?sel.filter(x=>x!==id):[...chosen().map(x=>x.id),id];paint();return}
  if(!hand&&(!id||!sel.includes(id)))sel=id?[id]:[]
  drag={x:e.clientX,y:e.clientY,id:hand?null:id,marquee:!hand&&!id&&!wire&&e.pointerType!=='touch',resize:e.target.hasAttribute('data-handle'),positions:structuredClone(chosen()),pan:{...pan}}
  stage.setPointerCapture(e.pointerId);paint()
 }
 stage.onpointermove=e=>{
  if(!drag)return
  let dx=(e.clientX-drag.x)/zoom,dy=(e.clientY-drag.y)/zoom
  if(!drag.moved&&Math.abs(dx)+Math.abs(dy)<3)return
  if(!drag.moved&&drag.id)stash();drag.moved=true
  if(drag.marquee){
   const r=stage.getBoundingClientRect(),x=Math.min(drag.x,e.clientX)-r.left,y=Math.min(drag.y,e.clientY)-r.top,w=Math.abs(dx)*zoom,h=Math.abs(dy)*zoom
   const a=pan.x+x/zoom,b=pan.y+y/zoom
   sel=g.nodes.filter(n=>n.x+n.w>=a&&n.y+n.h>=b&&n.x<a+w/zoom&&n.y<b+h/zoom).map(n=>n.id)
   paint(false);stage.insertAdjacentHTML('beforeend',`<div class="lasso" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px"></div>`);return
  }
  if(!drag.id)pan={x:drag.pan.x-dx,y:drag.pan.y-dy}
  else for(let o of drag.positions){let n=g.nodes.find(x=>x.id===o.id);const snap=v=>e.altKey?Math.round(v):Math.round(v/10)*10
   if(drag.resize){n.w=Math.max(70,snap(o.w+dx));n.h=Math.max(45,snap(o.h+dy))}
   else{n.x=snap(o.x+dx);n.y=snap(o.y+dy)}}
  paint(false)
 }
 stage.onpointerup=stage.onpointercancel=()=>{if(drag?.moved){paint();tap=null}drag=null}
 function editHere(event){
  let n=picked();if(!n)return
  const ed=document.createElement('textarea'),b=box()
  ed.className='localLabel';ed.value=n.text;ed.maxLength=180;ed.setAttribute('aria-label','Sửa nhãn tại chỗ')
  let x=n.type?(n.x+n.w/2-b.x)*zoom:stage.clientWidth/2,y=n.type?(n.y+n.h/2-b.y)*zoom:stage.clientHeight/2
  ed.style.left=Math.max(0,Math.min(stage.clientWidth-180,x-90))+'px';ed.style.top=Math.max(0,Math.min(stage.clientHeight-62,y-31))+'px'
  if(!n.type&&event){let r=stage.getBoundingClientRect();ed.style.left=Math.max(0,Math.min(stage.clientWidth-180,event.clientX-r.left-90))+'px';ed.style.top=Math.max(0,Math.min(stage.clientHeight-62,event.clientY-r.top-31))+'px'}
  stage.parentNode.append(ed);ed.focus();ed.select()
  ed.onkeydown=e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();ed.value=n.text;ed.blur()}else if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();ed.blur()}}
  ed.onblur=()=>{if(n.text!==ed.value){stash();n.text=ed.value;paint()}ed.remove()}
 }
 S.el.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&wire){e.preventDefault();wire=false;paint();return}
  if(e.target.matches('input,textarea,select'))return
  let key=e.key.toLowerCase(),act=(e.ctrlKey||e.metaKey)?({z:e.shiftKey?'redo':'undo',y:'redo',d:'duplicate',a:'all',c:'copy',v:'paste'})[key]:['backspace','delete'].includes(key)?'delete':null
  if((key==='enter'||key==='f2')&&sel.length===1){e.preventDefault();editHere();return}
  if(!e.metaKey&&!e.ctrlKey&&['v','c','h'].includes(key)){e.preventDefault();S.call(({v:'select',c:'connect',h:'pan'})[key]);return}
  if(key.startsWith('arrow')&&chosen().length){
   e.preventDefault();if(!e.repeat)stash()
   for(let n of chosen()){
    let d=e.shiftKey?10:1
    n.x+=key==='arrowright'?d:key==='arrowleft'?-d:0
    n.y+=key==='arrowdown'?d:key==='arrowup'?-d:0
   }
   paint(false);return
  }
  if(act){e.preventDefault();if(act==='all'){sel=g.nodes.map(n=>n.id);paint()}else S.call(act)}
 })
 const observer=new ResizeObserver(()=>paint(false))
 observer.observe(stage);S.dispose=()=>observer.disconnect()
 if(original)fit();else paint()
}
