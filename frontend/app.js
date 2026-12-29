let lastPick='' ,pickedAt=0
async function act(action,b,e){
 let [op,id,ref]=action.split(':')
 if(op==='menuPop')return togglePop(id,b)
 if(session)hidePop()
 if(liveNote&&['assistantEntry','nav','note','newchart','leave','settings','search','restore','export','newslot','newtodo','txn','event','ai','goal','addfile','appearance','habit','cards','growTab','focusOn','statement','noteTemplate','cardsAdd','reviewNote','course','courseMarks','journal','study','look','lookTab','gift','packOpen','moments','moment','guide','sync','recovery','clashes'].includes(op)){
  await flushNote()
  if(['leave','nav','look','lookTab','gift','addfile','cards','growTab','focusOn','statement'].includes(op))stopNote()
 }
 if(session&&growOps.has(op))return growAct(op,id,ref)
 if(session&&studyOps.has(op))return studyAct(op,id,ref)
 if(syncOps.has(op)&&(session||['syncGoogle','syncCancel'].includes(op)))return syncAct(op,id)
 if(lookOps.has(op)&&(session||op==='packOpen'))return lookAct(op,id,ref)
 if(session&&calendarOps.has(op))return calendarAct(op,id,ref,action)
 switch(op){
 case 'undoLast':return undoLast()
 case 'cat':return catForm(id)
 case 'wallet':return walletForm(id)
 case 'loan':finDate=first(today());return txnForm(id,'','',{who:decodeURIComponent(ref||'')})
 case 'saveFor':finDate=first(today());return txnForm('save','','',{goal:id})
 case 'statement':return chooseStatement()
 case 'split':finDate=first(today());return splitForm()
 case 'reportMonth':finDate=id+'-01';finTab='log';chosenDay='';window.scrollTo({top:0,behavior:'instant'});break
 case 'reportCSV':return exportReport()
 case 'noteTemplate':return templateDialog()
 case 'template':closeModal();return useTemplate(id)
 case 'againAdd':return againAdd(id)
 case 'againSkip':return againSkip(id)
 case 'dropEvent':return dropEvent(id,ref)
 case 'stepTick':return update(d=>{const s=d.events.find(e=>e.id===id).steps[+ref];s.done=!s.done},'Đã cập nhật việc con')
 case 'goalStep':return update(d=>{const s=d.goals.find(e=>e.id===id).steps[+ref];s.done=!s.done},'Đã cập nhật bước')
 case 'appearance':setTheme();return settings()
 case 'focusDay':dayFocus=id;$('.dayCard').innerHTML=homeAgenda();return
 case 'cashDay':finTab='log';chosenDay=id;window.scrollTo({top:0,behavior:'instant'});break
 case 'showCash':showCash=!showCash;break
 case 'agenda':wideAgenda=!wideAgenda;break
 case 'taskLayout':taskLayout=id;break
 case 'goalSlice':goalSlice=id;break
 case 'vaultType':vaultType=id;break
 case 'newtodo':return eventForm(undefined,'',today(),'task')
 case 'newslot':return eventForm(undefined,'',id||(view==='cal'?selected:today()),'work')
 case 'addfile':if(view!=='docs'){view='docs';folder='';query='';vaultType='all';render();window.scrollTo({top:0,behavior:'instant'})}
    $('#files').click();return
 case 'search':return launcher()
 case 'found':
  closeModal()
  if(id==='open'){stopNote();view='docs'}
  if(id==='fintab'){stopNote();view='finance';finDate=first(today())}
  return act(action.slice(6),b,e)
 case 'step':return update(d=>{const g=d.goals.find(x=>x.id===id);g.percent=Math.max(0,Math.min(100,g.percent+Number(ref)))},'Đã cập nhật tiến độ')
 case 'docLayout':docLayout=id;break
 case 'docOrder':docOrder=docOrder==='name'?'date':'name';break
 case 'season':season=id;return applySeason()
 case 'flower':flower=id;return applySeason()
 case 'snapday':selected=id;view='cal';filter='all';break
 case 'assistantEntry':return assistantEntry()
 case 'quick':return quickAdd()
 case 'quickundo':return undoQuick()
 case 'example':if(!quickBusy){$('#quick').value=$('#quick').value===workspaceExample?growExample:$('#quick').value===growExample?quickExample:workspaceExample;$('#quick').focus({preventScroll:true})}return
 case 'newchart':return chooseNote(undefined,true)
 case 'notefilter':noteFilter=id;$$('[data-do^="notefilter:"]').forEach(t=>{t.classList.toggle('active',t===b);t.setAttribute('aria-pressed',String(t===b))});return syncShelf()
 case 'note':return chooseNote(id)
 case 'login':return auth()
 case 'close':return closeModal()
 case 'demo':return enter(sample(),{demo:true,files:new Map()})
 case 'theme':return setTheme()
 case 'motion':
   quiet=!quiet;document.documentElement.classList.toggle('still',quiet);b.innerHTML=I(quiet?'Play':'Pause');b.title=b.ariaLabel=quiet?'Tiếp tục chuyển động':'Tạm dừng chuyển động';scheduleTour();return animateScene()
 case 'sound':return toggleSound()
 case 'menu':$('.hnav').classList.toggle('open');return
 case 'turn':return turnIsland(+id)
 case 'leave':return leave()
 case 'settings':return settings()
 case 'export':return exportData()
 case 'restore':$('#backup').click();return
 case 'nav':if(id==='finance'&&view==='homebase'){finTab='plan';finDate=first(today())}view=id;filter='all';window.scrollTo({top:0,behavior:'instant'});break
 case 'mode':mode=id;break
 case 'gotoDate':
   return dialog('Đến ngày cụ thể',input('when','Chọn ngày',selected,'date','required min="0100-01-01" max="9998-12-31"'),'Xem lịch',fields=>{selected=fields.when;closeModal();render()})
 case 'today':selected=today();break
 case 'filter':filter=id;break
 case 'jump':selected=mode==='month'?shift(selected,+id):plus(selected,(mode==='week'?7:1)*id);break
 case 'timecol':return planSlot(id,snapped(e,b))
 case 'slot':return planSlot(id)
 case 'select':
  if(id===lastPick&&Date.now()-pickedAt<420){lastPick='';return planSlot(id)}
  selected=lastPick=id;pickedAt=Date.now();break
 case 'event':return eventForm(id,undefined,undefined,undefined,ref)
 case 'newtask':return eventForm()
 case 'tick':return tickEvent(id,ref)
 case 'status':status=id;break
 case 'year':year+=+id;goalSlice='all';break
 case 'goal':if(!id&&view!=='goals')year=+today().slice(0,4);return goalForm(id)
 case 'delete':return removeOne(id,ref)
 case 'fmonth':chosenDay='';if(finTab==='report'){const next=shift(finDate,12*Number(id));if(next.slice(0,4)>today().slice(0,4))return toast('Chỉ xem các năm đã bắt đầu.');finDate=next>first(today())?first(today()):next;break}if(id==='1'&&finDate>=first(today()))return toast('Chỉ xem các tháng đã bắt đầu.');finDate=shift(finDate,+id);break
 case 'now':finDate=first(today());break
 case 'fintab':if(view!=='finance'){stopNote();view='finance';window.scrollTo({top:0,behavior:'instant'})}finTab=id;chosenDay='';break
 case 'chooseDay':chosenDay=chosenDay===id?'':id;break
 case 'debt':return moneySource('debts',id)
 case 'bill':return moneySource('bills',id)
 case 'txn':if(view!=='finance')finDate=first(today());return txnForm(id,ref)
 case 'editTxn':return txnForm(undefined,undefined,id)
 case 'budget':return budgetForm()
 case 'ai':return aiForm()
 case 'disconnect':invalidateAI();ai=null;closeModal();render();return
 case 'analyze':if(!aiBusy)return runAI();return
 case 'open':folder=id;query='';vaultType='all';break
 case 'folder':return itemForm('folders',id)
 case 'file':return itemForm('docs',id)
 case 'upload':$('#files').click();return
 case 'download':return showFile(id,false)
 case 'preview':return openFile(id)
 default:return
 }
 render()
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-do]'),a=e.target.closest('a')
 if(e.target.closest('.studio,.worktop-dialog'))return
 if(a){$('.hnav')?.classList.remove('open')}
 if(b)act(b.dataset.do,b,e).catch(error)
 if(e.target===modal){let r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeModal()}
})
modal.addEventListener('cancel',e=>{e.preventDefault();closeModal()})
modal.addEventListener('submit',async e=>{
 e.preventDefault();const f=e.target,btn=f.querySelector('[type=submit]')
 if(!btn||btn.disabled)return
 btn.disabled=true;$('#err').textContent=''
 try{
  const fields=Object.fromEntries(new FormData(f))
  for(let field of f.querySelectorAll('[data-min]')){
    const value=field.value.replace(/[.,\s]/g,'')
    if(!/^\d{1,12}$/.test(value)||Number(value)<Number(field.dataset.min))throw Error('Vui lòng nhập số tiền hợp lệ bằng đồng Việt Nam.')
    fields[field.name]=value
  }
  await onSend?.(fields)
 }catch(e){error(e)}finally{btn.disabled=false}
})
document.addEventListener('input',e=>{
 const el=e.target
 if(el.dataset.min!=null&&/^[0-9. ,]+$/.test(el.value)){
  const count=el.value.slice(el.selectionStart).replace(/\D/g,'').length
  const digits=el.value.replace(/\D/g,'')
  el.value=digits?Number(digits).toLocaleString('vi-VN'):''
  let pos=el.value.length,left=count
  while(pos>0&&left>0){if(/[0-9]/.test(el.value[--pos]))left--}
  el.setSelectionRange(pos,pos)
 }
 if(el.type==='range'&&el.closest('#form')&&$('output'))$('output').textContent=el.value+'%'
 if(el.type==='search'&&el.closest('.search')&&$('#docsbody')){query=el.value;$('#docsbody').innerHTML=listing()}
})
$('#files').onchange=e=>{let files=Array.from(e.target.files);e.target.value='';upload(files).catch(error)}
$('#backup').onchange=e=>{
 const f=e.target.files[0];e.target.value=''
 if(f)dialog('Khôi phục bản sao',`<p>${clean(f.name)}</p><p>${session?'Dữ liệu hiện tại sẽ được thay thế. Hãy chắc chắn bạn đã sao lưu trước.':'Nhập mật khẩu đã dùng khi tạo bản sao.'}</p>${passwd('Mật khẩu bản sao')}${session?'<label class="checkline"><input required type="checkbox">Thay thế dữ liệu hiện tại</label>':''}`,'Khôi phục',form=>importData(f,form.pwd))
}
window.addEventListener('dragover',e=>{e.preventDefault();$('.dropzone')?.classList.add('drag')})
window.addEventListener('dragleave',e=>{if(!e.relatedTarget)$('.dropzone')?.classList.remove('drag')})
window.addEventListener('drop',e=>{e.preventDefault();$('.dropzone')?.classList.remove('drag');if(document.querySelector('dialog[open]'))return;const pack=[...e.dataTransfer.files].find(isPack);if(pack)openPack(pack).catch(error);else upload([...e.dataTransfer.files]).catch(error)})
document.addEventListener('keydown',e=>{
 if(session&&lastChange&&(e.metaKey||e.ctrlKey)&&!e.shiftKey&&e.key.toLowerCase()==='z'&&!document.querySelector('dialog[open]')&&!e.target.closest('[contenteditable],textarea,input')){e.preventDefault();undoLast().catch(error)}
})
let lastDay=today()
setInterval(()=>{
 if(view==='cal'&&$('.clockline'))$('.clockline').style.top=clockMinutes(vnClock.format(new Date()))+'px'
 if($('.local time'))$('.local time').textContent=vnClock.format(new Date())
 if(session&&today()!==lastDay&&!modal.open){
  if(selected===lastDay)selected=today()
  if(finDate===first(lastDay))finDate=first(today())
  lastDay=today();dayFocus='';invalidateAI();render();if(ai?.auto)queueAI()
 }
},1000)
homepage()
