function extension(name){return name.includes('.')?name.split('.').pop().toLowerCase():''}
function fileMode(f){
 let ext=extension(f.name)
 if(['docx','xlsx','pdf','csv','tsv','md','markdown','pptx'].includes(ext))return ext
 if(['png','jpg','jpeg','webp','bmp'].includes(ext))return 'photo'
 if(f.type.startsWith('text/')||/^(txt|js|jsx|ts|tsx|java|cpp|cs|c|h|json|py|go|sql|php|yaml|yml|xml|css|sass|scss|sh|bash|swift|rb|rs|toml|ini|log|html|svg|vue|mdx|mjs|cjs|ipynb|kt|tex|r|svelte|conf|env)$/.test(ext))return 'text'
 return 'view'
}
async function readBlob(f){
 let s=session
 if(!f)throw Error('Không còn tệp này trong kho.')
 return s.demo?s.files.get(f.id):new Blob([await unseal(s.key,await read(f.id),f.id)],{type:f.type})
}
async function openFile(id){
 const s=session,f=data.docs.find(x=>x.id===id)
 if(!f)throw Error('Tệp đã được gỡ.')
 const mode=fileMode(f)
 if(mode==='view')return showFile(id,true)
 let b=await readBlob(f)
 if(s!==session)return
 const save=async(blob,S,name=f.name)=>{
  if(s!==session)return
  const ext=extension(f.name),stem=ext?f.name.slice(0,-ext.length-1):f.name
  const base=stem.replace(/( \(bản sửa \d+\))+$/,'');let n=1,copyName=base+' (bản sửa '+n+').'+extension(name)
  while(data.docs.some(x=>x.name===copyName&&x.parent===f.parent))copyName=base+' (bản sửa '+(++n)+').'+extension(name)
  const oldid=uid(),old={...f,id:oldid},next={...f,name:copyName,size:blob.size,type:blob.type||f.type,date:today()}
  const changes={[id]:s.demo?blob:await seal(s.key,await blob.arrayBuffer(),id),[oldid]:s.demo?b:await seal(s.key,await b.arrayBuffer(),oldid)}
  await update(d=>{const i=d.docs.findIndex(x=>x.id===id);if(i<0)throw Error('Tệp đã bị gỡ.');d.docs[i]=old;d.docs.push(next)},'Đã lưu bản sửa và giữ bản trước',changes)
  S.close()
  for(let el of $$('button.attName'))if(el.dataset.tool==='open:'+id)el.textContent=next.name
  for(let el of $$('button[data-attachment]'))if(el.dataset.attachment===id)el.textContent='📎 '+next.name
 }
 try{
  if(mode==='photo')return await pictureStudio(f,b,save)
  if(mode==='pdf')return await pdfStudio(f,b,save)
  if(['xlsx','csv','tsv'].includes(mode))return await sheetStudio(f,b,save,mode)
  if(['docx','pptx'].includes(mode))return await docStudio(f,b,save,mode)
  return await textStudio(f,b,save,mode)
 }catch(e){
  const D=studio('Mở tệp',`<p>${clean(f.name)}</p><p>${clean(e.message)}. Bạn vẫn có thể tải tệp gốc.</p>`,'confirmbox','Tải tệp')
  D.events.save=()=>download(b,f.name)
 }
}
function highlightSnippet(text){
 const re=/(\/\/[^\n]*|#[^\n]*|\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\b(?:const|var|let|while|for|import|from|export|return|def|function|class|else|switch|case|break|in|async|await|int|string|true|false|null|if|new|yield|try|except|catch|throw|public|void|boolean|static)\b|\b\d+(?:\.\d+)?\b)/g
 let result='',pos=0
 for(let m of text.matchAll(re)){
  result+=clean(text.slice(pos,m.index))+'<span class="hl'+(/^[/#]/.test(m[0])?'comment':/^['"]/.test(m[0])?'str':/^\d/.test(m[0])?'num':'keyword')+'">'+clean(m[0])+'</span>';pos=m.index+m[0].length
 }
 return result+clean(text.slice(pos))
}
function previewMD(t){
 let code=false
 return t.split('\n').map(line=>{
  if(line.startsWith('\x60\x60\x60')){code=!code;return code?'<pre>':'</pre>'}
  if(code)return clean(line)+'\n'
  let lineText=clean(line).replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>').replace(/\x60([^\x60]+)\x60/g,'<code>$1</code>').replace(/\*([^*]+)\*/g,'<em>$1</em>').replace(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g,'<a target="_blank" rel="noreferrer noopener" href="$2">$1</a>')
  const h=lineText.match(/^(#{1,4}) (.*)$/)
  if(h)return '<h'+h[1].length+'>'+h[2]+'</h'+h[1].length+'>'
  return lineText.startsWith('&gt; ')?'<blockquote>'+lineText.slice(5)+'</blockquote>':/^[*-] /.test(lineText)?'<li>'+lineText.slice(2)+'</li>':'<p>'+(lineText||'<br>')+'</p>'
 }).join('')
}
async function textStudio(f,b,save,mode){
 let value=await b.text(),md=['markdown','md'].includes(mode)
 const S=studio(f.name,`<div class="stBar">${tool('undo','Undo2','Hoàn tác')}${tool('redo','Redo2','Làm lại')}${sep}
 <input aria-label="Tìm văn bản" placeholder="Tìm" class="find">${tool('find','Search','Tìm tiếp')}<input aria-label="Thay bằng" placeholder="Thay bằng" class="substitute">${cmd('replace','Thay tất cả','Replace')}
 ${md?tool('strong','Bold','Đậm')+tool('em','Italic','Nghiêng')+tool('toggle','Eye','Xem trước'):''}
 ${extension(f.name)==='json'?cmd('pretty','Định dạng JSON','Braces'):''}</div>
 <div class="codeWrap ${md?'split':''}"><div class="codeView"><pre class="gutter"></pre><div class="codeText"><pre aria-hidden="true"></pre><textarea spellcheck="false" autocomplete="off" autocapitalize="off" wrap="off" aria-label="Nội dung tệp"></textarea></div></div>${md?'<article class="mdPreview"></article>':''}</div>
 <div class="stFoot"><small class="pos"></small><small>UTF-8 · Bản gốc được giữ lại</small></div>`,'textstudio','Lưu bản sửa',tool('export','Download','Tải bản đang chỉnh'))
 let a=S.$('textarea'),code=S.$('.codeText pre'),gutter=S.$('.gutter'),past=[],future=[],prior=value,crlf=value.includes('\r\n')
 a.value=value;prior=a.value
 function sync(){code.scrollTop=a.scrollTop;code.scrollLeft=a.scrollLeft;gutter.scrollTop=a.scrollTop}
 function cursor(){let x=a.value.slice(0,a.selectionStart);S.$('.pos').textContent='Dòng '+x.split('\n').length+' · Cột '+(x.length-x.lastIndexOf('\n'))+' · '+a.value.length+' ký tự'}
 function refresh(){
  gutter.textContent=a.value.split('\n').map((_,i)=>i+1).join('\n')+'\n'
  code.innerHTML=(a.value.length<=350000&&!md?highlightSnippet(a.value):clean(a.value))+'\n'
  if(md)S.$('.mdPreview').innerHTML=previewMD(a.value)
  sync();cursor()
 }
 function change(add=true){
   if(add&&prior!==a.value){past.push(prior);if(past.length>60)past.shift();future=[]}
   prior=a.value;S.dirty=true;refresh()
 }
 function history(from,to){if(!from.length)return;to.push(a.value);a.value=from.pop();change(false)}
 const blob=()=>new Blob([crlf?a.value.replace(/\n/g,'\r\n'):a.value],{type:f.type||'text/plain'})
 const wrap=d=>{a.setRangeText(d+a.value.slice(a.selectionStart,a.selectionEnd)+d,a.selectionStart,a.selectionEnd,'select');a.focus();change()}
 Object.assign(S.events,{save:()=>save(blob(),S),export:()=>download(blob(),f.name),undo:()=>history(past,future),redo:()=>history(future,past),
 find(){let v=S.$('.find').value;if(!v)return;let i=a.value.indexOf(v,a.selectionEnd);if(i<0)i=a.value.indexOf(v);if(i<0)return S.msg('Không có kết quả.');a.focus();a.setSelectionRange(i,i+v.length);a.scrollTop=Math.max(0,(a.value.slice(0,i).split('\n').length-3)*23)},
 replace(){let v=S.$('.find').value;if(!v)return;a.value=a.value.split(v).join(S.$('.substitute').value);change()},
 toggle(){S.$('.codeWrap').classList.toggle('split')},strong:()=>wrap('**'),em:()=>wrap('*'),pretty(){a.value=JSON.stringify(JSON.parse(a.value),null,2);change()}})
 a.oninput=()=>change();a.onscroll=sync;a.onkeyup=a.onclick=cursor
 a.onkeydown=e=>{if(e.key==='Tab'){e.preventDefault();a.setRangeText('  ',a.selectionStart,a.selectionEnd,'end');change()}if((e.ctrlKey||e.metaKey)&&e.key==='f'){e.preventDefault();S.$('.find').focus()}}
 refresh()
}
