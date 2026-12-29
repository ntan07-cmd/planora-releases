let timer,onSend,objectURL
function toast(text,undo=false){let t=$('#toast');t.textContent=text;if(undo)t.insertAdjacentHTML('beforeend',button('undoLast','Hoàn tác','Undo2','toastUndo'));t.classList.add('show');clearTimeout(timer);timer=setTimeout(()=>t.classList.remove('show'),undo?7000:3200)}
function error(e){
 let msg=e.name==='OperationError'?'Mật khẩu không đúng hoặc dữ liệu bị hỏng.':e.message||'Chưa thể hoàn tất thao tác.'
 if(modal.open&&$('#err'))$('#err').textContent=msg;else toast(msg)
}
function closeModal(){
 if(modal.open)modal.close()
 if(objectURL)URL.revokeObjectURL(objectURL)
 objectURL=null;onSend=null;modal.innerHTML=''
}
function dialog(title,content,submit='',callback,extra='',cls=''){
 closeModal();modal.className=cls
 modal.innerHTML=`<div class="spread modalhd"><h2 id="mtitle">${title}</h2>${ib('close','X','Đóng','flat')}</div><form id="form">${content}<div id="err" role="alert"></div>${submit?`<div class="actions formend">${extra}<button type="submit" class="btn primary">${submit}</button></div>`:''}</form>`
 onSend=callback;modal.showModal();(modal.querySelector('[data-first]')||modal.querySelector('input:not([type=checkbox]):not([type=range])'))?.focus()
}
const input=(name,label,value='',type='text',attr='required')=>`<label>${label}<input name="${name}" type="${type}" value="${clean(value)}" ${attr}></label>`
const select=(name,label,val,opts,attr='')=>`<label>${label}<select name="${name}" ${attr}>${Object.entries(opts).map(([v,t])=>`<option value="${clean(v)}" ${val===v?'selected':''}>${clean(t)}</option>`).join('')}</select></label>`
const area=(val='',label='Ghi chú')=>`<label>${label}<textarea rows="3" name="note" maxlength="5000">${clean(val)}</textarea></label>`
const check=(name,label,on)=>`<label class="checkline"><input name="${name}" type="checkbox" ${on?'checked':''}>${label}</label>`
const titleInput=(v='',label='Tên')=>input('name',label,v,'text','required maxlength=130 pattern=".*\\S.*"')
const grid=(a,b)=>`<div class="duo">${a}${b}</div>`
const deleteBtn=(k,id)=>id?button('delete:'+k+':'+id,'Xóa','Trash2','btn danger'):''
const primary=(a,l,n='Plus',cl='')=>button(a,l,n,'btn primary '+cl)
const nothing=(i,h,p='')=>`<div class="empty">${I(i,30)}<b>${h}</b>${p?`<span>${p}</span>`:''}</div>`
const meter=(n,cl='')=>`<div class="meter ${cl}"><i style="width:${Math.min(n,100)}%"></i></div>`
const card=(title,body,right='',cl='')=>`<section class="panel ${cl}"><div class="spread cardhd"><h3>${title}</h3>${right}</div>${body}</section>`
const tabs=(a,obj,current)=>`<div class="segments">${Object.entries(obj).map(([id,n])=>button(a+':'+id,n,'',current===id?'active':'',`aria-pressed="${current===id}"`)).join('')}</div>`
const pager=(id,text)=>`<div class="row pages">${ib(id+':-1','ChevronLeft','Trước')}<b>${text}</b>${ib(id+':1','ChevronRight','Sau')}</div>`
async function removeOne(key,id){
 let item=data[key].find(x=>x.id===id)
 if(key==='folders'&&[...data.docs,...data.folders].some(o=>o.parent===id))throw Error('Hãy chuyển hoặc xóa nội dung trước khi xóa thư mục.')
 if(['debts','bills'].includes(key)&&data.transactions.some(x=>x.ref===id))throw Error('Khoản này đã có giao dịch. Hãy xử lý các giao dịch liên quan trước.')
 dialog('Xóa mục này?',`<p>Bạn sẽ xóa <strong>${clean(item.name)}</strong>. ${key==='docs'?'Thao tác này không thể hoàn tác.':'Bạn có thể hoàn tác ngay sau khi xóa.'}</p>`,'Xác nhận xóa',()=>update(d=>d[key]=d[key].filter(x=>x.id!==id),'Đã xóa',key==='docs'?{[id]:null}:{}),button('close','Hủy'))
}
const passwd=(label='Mật khẩu',newPass=false)=>input('pwd',label,'','password','required minlength="8" autocomplete="'+(newPass?'new-password':'current-password')+'"')
async function auth(){
 let head,canSave=true
 try{if(!crypto.subtle)throw Error();head=await read('head')}catch{canSave=false}
 const demo=button('demo','Dùng thử với dữ liệu mẫu','Play','btn full')
 const foot=`<div class="demofoot">${demo}<small>Dùng thử trong phiên này, tách biệt với dữ liệu cá nhân.</small></div>`
 dialog('Không gian cá nhân',canSave?`<p>${head?'Chào An, nhập mật khẩu để xem lịch và dữ liệu của bạn.':'Lần đầu sử dụng, hãy đặt mật khẩu từ 8 ký tự. Dữ liệu được lưu trong trình duyệt này. Hãy nhớ mật khẩu để mở lại.'}</p>${passwd(head?'Mật khẩu':'Tạo mật khẩu',!head)}${head?'':input('confirm','Nhập lại mật khẩu','','password','required autocomplete="new-password"')}<button class="btn primary full" type="submit">${I('LockKeyhole',17)}${head?'Đăng nhập':'Tạo không gian riêng'}</button>${!head?button('restore','Khôi phục từ bản sao lưu','','textbtn'):''}${foot}`:`<p>Trình duyệt này đang chặn lưu trữ hoặc mã hóa. Mở tệp trong cửa sổ Chrome thông thường để dùng dữ liệu riêng.</p>${foot}`,'',async f=>{
  if(!canSave)return
  if(!head&&f.pwd!==f.confirm)throw Error('Hai mật khẩu chưa khớp.')
  const salt=head?.salt||random(16),key=await derive(f.pwd,salt)
  let d=head?JSON.parse(dec.decode(await unseal(key,head.payload,'workspace'))):emptyData()
  if(!head)await putAll(0,{rev:1,salt,payload:await seal(key,enc.encode(JSON.stringify(d)),'workspace')})
  enter(d,{salt,key,rev:head?.rev||1})
 },'','loginbox')
}
const navItems={homebase:['Tổng quan','LayoutDashboard'],cal:['Lịch trình','CalendarDays'],list:['Công việc','ListTodo'],goals:['Mục tiêu','Target'],growth:['Rèn luyện','Flame'],finance:['Tài chính','Wallet'],notes:['Ghi chú','NotebookPen'],docs:['Tài liệu','FolderClosed']}
function enter(d,s){
 lastChange=null;lookDraft=null;giftDraft=null;resetGrowth();dayFocus='';wideAgenda=false;goalSlice='all';taskLayout='board';showCash=true;vaultType='all';lastSection=''

 stopNote();noteFilter='all';noteQuery='';closeModal();if(sound)toggleSound();cancelAnimationFrame(frame);sceneWatch?.disconnect();scrollWatch?.disconnect();stopJourney()
 ai=null;invalidateAI()
 data=upgradeWorkspace(d);data.notes??=[];if(s.demo)sampleSetup(d,s);session=s;resetQuick();chosenDay='';view='homebase';mode='month';selected=today();filter='all';status='all';year=+selected.slice(0,4);folder='';query='';finDate=first(selected);finTab='plan'
 if(s.demo){
  const sampleCanvas=surface(850,790),ctx=sampleCanvas.getContext('2d'),island=drawing[season+flower+night]
  ctx.fillStyle='#e5f4ef';ctx.fillRect(0,0,sampleCanvas.width,sampleCanvas.height)
  if(island)ctx.drawImage(island,0,0,850,790)
  sampleCanvas.toBlob(blob=>{
   if(!blob||session!==s||!island)return
   const id=uid()
   s.files.set(id,blob);data.docs.push({id,name:'Đảo nổi.png',type:'image/png',date:today(),parent:'personal',size:blob.size})
   if(view==='docs'&&!modal.open)render()
  })
 }
 window.scrollTo({top:0,behavior:'instant'});render()
 pendingGift().catch(error)
 resetSync();startSync().catch(()=>{})
}
function leave(){
 if(busy)throw Error('Vui lòng chờ lưu xong.')
 lastChange=null;resetGrowth();clearAlerts();resetSync();stopNote();noteQuery='';noteFilter='all';ai=null;invalidateAI();resetQuick();query='';data=null;session=null;closeModal();$('#toast').textContent='';$('#toast').classList.remove('show');$('#files').value='';$('#backup').value=''
 applyLook();lookDraft=null;giftDraft=null;startPicks.clear();view='';homepage();window.scrollTo({top:0,behavior:'instant'})
}
