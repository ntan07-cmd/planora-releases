/* Sync between the user's own machines, the recovery code, and the list of items edited on two machines. */
const syncOps=new Set('sync syncGoogle syncCancel syncNow syncOff clashes clashKeep clashOther recovery recoveryCopy recoverySave googleFile'.split(' '))
let syncInfo=null,syncBusy=false,syncTimer=null,syncError='',syncWaiting=false
const cloudAPI=()=>typeof backend==='undefined'||!session||session.demo||!globalThis.planora?null:backend.send
const resetSync=()=>{clearTimeout(syncTimer);syncInfo=null;syncBusy=false;syncError='';syncWaiting=false}
const syncWhen=t=>{const m=Math.round((Date.now()-t)/6e4);return !t?'Chưa đồng bộ lần nào':m<1?'Vừa xong':m<60?m+' phút trước':m<1440?Math.floor(m/60)+' giờ trước':vnDate(new Date(t).toISOString().slice(0,10))}
const syncLine=()=>!syncInfo?.on?'Dùng tiếp trên máy khác bằng tài khoản Google':syncError?'Chưa đồng bộ được':syncBusy?'Đang đồng bộ…':syncInfo.conflicts.length?syncInfo.conflicts.length+' mục cần chọn':syncWhen(syncInfo.last)
async function startSync(){
 const api=cloudAPI(),s=session
 if(!api)return
 const info=await api('sync',{});if(session!==s)return
 syncInfo=info;if(info.on)syncSoon(400)
}
function syncSoon(wait=9000){
 if(!syncInfo?.on||!session)return
 clearTimeout(syncTimer);syncTimer=setTimeout(()=>syncNow().catch(()=>{}),wait)
}
// New data is only swapped in while nothing is being typed or edited.
const syncIdle=()=>!busy&&!quickBusy&&!aiBusy&&!document.querySelector('dialog[open]')&&(!liveNote||!document.hasFocus())&&!(document.hasFocus()&&document.activeElement?.matches('input,textarea,[contenteditable=true]'))
async function syncNow(manual=false){
 const api=cloudAPI(),s=session
 if(!api||!syncInfo?.on)return
 if(syncBusy){if(manual)toast('Đang đồng bộ…');return}
 syncBusy=true;clearTimeout(syncTimer)
 const gone=()=>session!==s
 try{
  if(manual){await flushNote();stopNote();closeModal();render();toast('Đang đồng bộ…')}
  await api('sync/fetch',{});if(gone())return
  while(!(manual?!busy:syncIdle())){syncWaiting=true;await new Promise(r=>setTimeout(r,1500));if(gone())return}
  syncWaiting=false
  if(liveNote){await flushNote();stopNote();if(gone())return}
  busy=true
  let r;try{r=await api('sync/apply',{rev:s.rev})}finally{busy=false}
  if(gone())return
  takeSync(r)
  const done=await api('sync/push',{});if(gone())return
  syncInfo={...syncInfo,...done};syncError=''
  if(manual||r.changed)toast(done.conflicts.length?`Đã đồng bộ. ${done.conflicts.length} mục được sửa ở cả hai máy, mở Đồng bộ để chọn.`:r.changed?'Đã nhận thay đổi từ máy khác':'Đã đồng bộ')
 }catch(e){
  if(gone())return
  syncError=e.message;if(manual)throw e
 }finally{
  if(!gone()){syncBusy=false;syncWaiting=false;clearTimeout(syncTimer);syncTimer=setTimeout(()=>syncNow().catch(()=>{}),syncError?12e4:3e5)}
 }
}
function takeSync(r){
 session.rev=r.rev;syncInfo={...syncInfo,...r,data:undefined}
 if(!r.data)return
 data=upgradeWorkspace(r.data);lastChange=null;$('#toast .toastUndo')?.remove()
 if(JSON.stringify(financialInput(data))!==lastInput)invalidateAI()
 render();matchHome().catch(()=>{})
}
addEventListener('focus',()=>{if(syncInfo?.on&&Date.now()-(syncInfo.last||0)>6e4)syncSoon(800)})
const clashKinds={events:'Lịch',goals:'Mục tiêu',transactions:'Giao dịch',bills:'Chi phí',debts:'Khoản nợ',notes:'Ghi chú',docs:'Tệp',folders:'Thư mục',habits:'Thói quen',sessions:'Tập trung',wallets:'Ví',cats:'Danh mục',courses:'Môn học',moods:'Nhật ký',moments:'Ngày đặc biệt',gifts:'Giao diện'}
const googleMark='<svg width="19" height="19" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3A12 12 0 1 1 24 12c3 0 5.8 1.2 7.9 3l5.7-5.7A20 20 0 1 0 44 24c0-1.3-.1-2.6-.4-3.9z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8A12 12 0 0 1 24 12c3 0 5.8 1.2 7.9 3l5.7-5.7A20 20 0 0 0 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2A12 12 0 0 1 12.7 28l-6.5 5A20 20 0 0 0 24 44z"/><path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3a12 12 0 0 1-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z"/></svg>'
const googleBtn=(text,cls='btn full')=>`<button type="button" data-do="syncGoogle" class="${cls} googleBtn">${googleMark}<span>${text}</span></button>`
async function syncDialog(){
 const api=cloudAPI(),s=session
 if(!api)return toast('Đồng bộ có trong ứng dụng Planora đã đăng nhập.')
 syncInfo=await api('sync',{});if(session!==s)return
 const i=syncInfo
 if(!i.available)return dialog('Đồng bộ',`${nothing('Cloud','Bản này chưa bật đồng bộ Google','Dữ liệu của bạn vẫn nằm trên máy và dùng bình thường.')}${isAdmin()?`<div class="actions formend">${button('googleFile','Nạp tệp Google để thử','Upload')}</div>`:''}`)
 if(!i.on)return dialog('Đồng bộ qua Google',`<div class="syncIntro">${circleIcon('Cloud','#3f83d0',26)}<p>Đăng nhập cùng một tài khoản Google trên các máy của bạn. Lịch, ghi chú, tiền bạc và tệp sẽ tự khớp nhau.</p></div>
 <ul class="syncFacts"><li>Dữ liệu được mã hóa trước khi rời máy. Google không đọc được.</li><li>Planora chỉ thấy thư mục riêng của mình, không xem được tệp khác trong Drive.</li><li>Dùng dung lượng Google Drive của bạn.</li></ul>${googleBtn('Đăng nhập bằng Google','btn full')}`)
 dialog('Đồng bộ',`<div class="syncState ${syncError?'off':''}">${circleIcon(syncError?'TriangleAlert':'Cloud',syncError?'#c9762f':'#1b9a79',24)}<div><b>${syncError?clean(syncError):syncBusy?'Đang đồng bộ…':'Đang bật'}</b><small>${clean(i.email||'Tài khoản Google')} · ${syncWhen(i.last)}</small></div></div>
 ${i.conflicts.length?button('clashes',`<span>${i.conflicts.length} mục được sửa ở hai máy<small>Chọn bản bạn muốn giữ</small></span>${I('ChevronRight',16)}`,'GitCompare','popLine'):''}
 <div class="duo syncDuo">${button('syncNow','Đồng bộ ngay','RefreshCw')}${button('syncGoogle','Đăng nhập Google lại','KeyRound')}</div>${button('syncOff','Tắt đồng bộ trên máy này','','textbtn')}`)
}
function googleWait(){
 dialog('Đăng nhập Google',`<div class="syncIntro">${googleMark.replace(/"19"/g,'"34"')}<p>Trình duyệt vừa mở trang đăng nhập Google. Hãy chọn tài khoản và bấm cho phép, rồi quay lại đây.</p></div><small>Trang Google có ô xin quyền lưu dữ liệu của app. Hãy đánh dấu ô đó.</small><div class="actions formend">${button('syncCancel','Hủy')}</div>`,'','','','loginbox')
}
async function connectGoogle(){
 const s=session,again=!!syncInfo?.on;googleWait()
 const g=await backend.send('google/start',{});if(session!==s)return
 if(!s)return joinForm(g)
 if(again){syncInfo=await backend.send('sync/join',{});syncError='';closeModal();return syncNow(true)}
 dialog(g.found?'Mở dữ liệu trên Google':'Bật đồng bộ',`<p>${g.found?`<b>${clean(g.email)}</b> đã có dữ liệu Planora. Nhập mật khẩu Planora của máy đã bật đồng bộ. Dữ liệu hai máy sẽ được gộp lại.`:`Nhập mật khẩu Planora trên máy này. Máy khác sẽ cần đúng mật khẩu đó để mở dữ liệu.`}</p>${passwd('Mật khẩu Planora')}`,'Bật đồng bộ',async f=>{
  syncInfo=await backend.send('sync/join',{password:f.pwd});closeModal();await syncNow(true)
 },button('syncCancel','Hủy'),'loginbox')
}
/* First start on another machine: Google first, then the Planora password. */
function joinForm(g,withCode=false){
 const twice=!g.found||withCode
 dialog(g.found?'Dữ liệu của bạn đã sẵn sàng':'Tạo tài khoản',`<p>${withCode?'Nhập mã khôi phục và đặt mật khẩu mới.':g.found?`Nhập mật khẩu Planora bạn dùng trên máy kia để mở dữ liệu của <b>${clean(g.email)}</b>.`:`<b>${clean(g.email)}</b> chưa có dữ liệu Planora. Đặt mật khẩu để tạo mới. Google không biết mật khẩu này.`}</p>
 ${input('username','Tên đăng nhập','','text','required maxlength="48" autocomplete="username"')}${withCode?input('code','Mã khôi phục','','text','required autocomplete="off" spellcheck="false" placeholder="XXXXX-XXXXX-XXXXX-XXXXX-XXXXX"'):''}${passwd(twice?'Mật khẩu mới':'Mật khẩu Planora',twice)}${twice?input('confirm','Nhập lại mật khẩu','','password','required minlength="8" autocomplete="new-password"'):''}
 <button class="btn primary full" type="submit">${g.found?'Mở dữ liệu':'Tạo tài khoản'}</button>${g.found&&!withCode?'<button type="button" class="textbtn" id="useCode">Quên mật khẩu? Dùng mã khôi phục</button>':''}`,'',async f=>{
  if(twice&&f.pwd!==f.confirm)throw Error('Hai mật khẩu chưa khớp.')
  if(!f.username.trim())throw Error('Nhập tên đăng nhập.')
  await backend.join({username:f.username.trim(),password:f.pwd,...(withCode?{code:f.code}:{})})
 },'','loginbox')
 $('#useCode')?.addEventListener('click',()=>joinForm(g,true))
}
function recoverForm(){
 dialog('Dùng mã khôi phục',`<p>Nhập mã 25 ký tự bạn đã cất, rồi đặt mật khẩu mới. Dữ liệu giữ nguyên.</p>${input('code','Mã khôi phục','','text','required autocomplete="off" spellcheck="false" data-first placeholder="XXXXX-XXXXX-XXXXX-XXXXX-XXXXX"')}${passwd('Mật khẩu mới',true)}${input('confirm','Nhập lại mật khẩu','','password','required minlength="8" autocomplete="new-password"')}<button class="btn primary full" type="submit">Đặt mật khẩu mới</button>${button('login','Quay lại','','textbtn')}`,'',async f=>{
  if(f.pwd!==f.confirm)throw Error('Hai mật khẩu chưa khớp.')
  await backend.recover({code:f.code,password:f.pwd});toast('Đã đặt mật khẩu mới. Mã khôi phục vẫn dùng được.')
 },'','loginbox')
}
let shownCode=''
function recoveryDialog(){
 if(!cloudAPI())return toast('Mã khôi phục có trong ứng dụng Planora đã đăng nhập.')
 const has=syncInfo?.recovery
 dialog('Mã khôi phục',`<div class="syncIntro">${circleIcon('KeyRound','#c9762f',26)}<p>Quên mật khẩu thì mã này mở lại được dữ liệu, kể cả khi bạn đổi máy và đã bật đồng bộ. Planora không giữ bản sao của mã.</p></div>${has?'<p class="warning">Bạn đã có một mã. Tạo mã mới thì mã cũ không dùng được nữa.</p>':syncInfo?.on?'<p>Mã tạo ở đây mở được máy này và dữ liệu trên Google. Mã đã tạo ở máy khác từ nay chỉ còn mở máy đó.</p>':''}`,has?'Tạo mã mới':'Tạo mã',async()=>{
  const {code}=await backend.send('recovery',{});shownCode=code;syncInfo={...syncInfo,recovery:true}
  dialog('Cất mã này ở nơi an toàn',`<output class="codeBox">${code.split('-').map(p=>`<span>${p}</span>`).join('')}</output><p>In ra hoặc lưu ở nơi khác với máy này. Ai có mã và dữ liệu của bạn đều mở được.</p><div class="duo syncDuo">${button('recoveryCopy','Sao chép','Copy')}${button('recoverySave','Lưu thành tệp','Download')}</div>`,'Tôi đã cất mã',async()=>{shownCode='';closeModal();if(view==='homebase')render()})
  syncSoon(1500)
 },button('close','Để sau'))
}
function clashText(kind,x){
 const plain=h=>{const t=document.createElement('template');t.innerHTML=h;return t.content.textContent.replace(/\s+/g,' ').trim()}
 const bits=[kind==='docs'?sizeText(x.size):x.date&&!['habits','wallets','cats','notes','folders'].includes(kind)?vnDate(x.date):'',x.time?x.time+(x.until?' - '+x.until:''):'',x.amount!=null?money(x.amount):'',x.percent!=null?x.percent+'%':'',typeof x.done==='boolean'?(x.done?'Đã xong':'Chưa xong'):'',x.html?plain(x.html).slice(0,260):'',x.note?x.note.slice(0,160):''].filter(Boolean)
 return `<b>${clean(x.name)}</b><small>${clean(bits.join(' · '))||'Khác ở phần chi tiết'}</small>`
}
function clashDialog(){
 const list=syncInfo?.conflicts||[]
 if(!list.length)return closeModal()
 dialog('Sửa ở hai máy',`<p>Các mục này được sửa trên cả hai máy trước khi đồng bộ. Planora đang dùng bản mới hơn và giữ lại bản kia để bạn chọn.</p><div class="clashList">${list.slice(0,20).map(c=>`<section><small>${c.kind==='events'&&c.now.type==='task'?'Công việc':clashKinds[c.kind]||'Mục'}</small><div><article>${clashText(c.kind,c.now)}${button('clashKeep:'+c.id,'Giữ bản đang dùng','Check')}</article><article>${clashText(c.kind,c.other)}${button('clashOther:'+c.id,'Dùng bản này','Undo2')}</article></div></section>`).join('')}</div>${list.length>20?`<small>Còn ${list.length-20} mục nữa sẽ hiện sau khi bạn chọn xong.</small>`:''}`,'','','','clashBox')
}
async function chooseClash(id,use){
 if(busy||syncBusy)throw Error('Đang lưu hoặc đồng bộ. Hãy thử lại sau giây lát.')
 busy=true;let r
 try{r=await backend.send('sync/resolve',{rev:session.rev,id,use})}finally{busy=false}
 takeSync(r);clashDialog();if(!syncInfo.conflicts.length)toast('Đã chọn xong');syncSoon(1500)
}
async function syncAct(op,id){
 switch(op){
 case 'sync':return syncDialog()
 case 'syncGoogle':return connectGoogle()
 case 'syncCancel':closeModal();await backend.send('google/cancel',{}).catch(()=>{});return
 case 'syncNow':return syncNow(true)
 case 'syncOff':return dialog('Tắt đồng bộ?',`<p>Dữ liệu trên máy này vẫn còn nguyên. Các máy khác không bị ảnh hưởng.</p>${check('erase','Xóa luôn dữ liệu Planora trên Google Drive. Các máy khác cũng sẽ ngừng đồng bộ.',false)}`,'Tắt đồng bộ',async f=>{syncInfo={...syncInfo,...await backend.send('sync/off',{erase:!!f.erase})};clearTimeout(syncTimer);syncError='';closeModal();toast('Đã tắt đồng bộ')},button('close','Hủy'))
 case 'clashes':return clashDialog()
 case 'clashKeep':return chooseClash(id,false)
 case 'clashOther':return chooseClash(id,true)
 case 'recovery':return recoveryDialog()
 case 'recoveryCopy':{const t=document.createElement('textarea');t.value=shownCode;$('#form').append(t);t.select();const ok=document.execCommand('copy');t.remove();if(!ok)throw Error('Chưa sao chép được. Hãy ghi lại mã.');toast('Đã sao chép mã');return}
 case 'recoverySave':return download(new Blob(['Mã khôi phục Planora\r\n\r\n'+shownCode+'\r\n\r\nDùng khi quên mật khẩu: màn hình Đăng nhập, chọn Dùng mã khôi phục.\r\nHãy cất tệp này ở nơi khác với máy tính.\r\n'],{type:'text/plain'}),'Planora-ma-khoi-phuc.txt')
 case 'googleFile':{const el=document.createElement('input');el.type='file';el.accept='.json';el.onchange=async()=>{try{let file;try{file=JSON.parse(await el.files[0].text())}catch{throw Error('Tệp này không phải JSON của Google.')}await backend.send('sync/client',{file});await syncDialog()}catch(e){error(e)}};el.click();return}
 }
}
