
/* Workspace navigation and commands */
let dayFocus='',taskLayout='board',goalSlice='all',vaultType='all',showCash=true,wideAgenda=false
let lastSection='',lastIndicator=null
const labelsSmall={homebase:'Chính',cal:'Lịch',list:'Việc',goals:'Mục tiêu',growth:'Rèn',finance:'Thu chi',notes:'Ghi chú',docs:'Tệp'}
const launchKinds=[
 ['newslot','Lịch làm việc','CalendarPlus','#477fee'],['newtodo','Công việc','ListChecks','#d67a3e'],['goal','Mục tiêu','Target','#895fce'],['habit','Thói quen','Flame','#d9603b'],
 ['txn:income','Khoản thu','TrendingUp','#159674'],['txn:expense','Khoản chi','ReceiptText','#df6747'],['note','Ghi chú','NotebookPen','#d19435'],
 ['newchart','Sơ đồ','Workflow','#3d8ab9'],['cards','Thẻ ôn tập','GalleryHorizontalEnd','#7a68c9'],['addfile','Tải tệp lên','Upload','#0d9aa0'],
 ['moment','Ngày đặc biệt','Heart','#cf4d7c'],['journal','Nhật ký','BookHeart','#c2557f']
]
const circleIcon=(ico,color='var(--accent)',size=19)=>`<span class="accentGlyph" style="--chip:${color}">${I(ico,size)}</span>`
const glyphHead=(i,title,color)=>`<span class="glyphTitle">${circleIcon(i,color)}${title}</span>`
const cornerLink=(id,label)=>ib('nav:'+id,'ArrowUpRight',label,'viewMore')
function notifier(){
 const t=today()
 return myWork().filter(x=>!x.done&&x.date<=plus(t,1))
}
function profileArt(){
 return `<svg viewBox="0 0 48 48" width="38" height="38" aria-hidden="true"><defs><linearGradient id="profileBg" x2="0" y2="1"><stop stop-color="#a0ded2"/><stop offset="1" stop-color="#f2f4be"/></linearGradient></defs>
 <rect width="48" height="48" fill="url(#profileBg)"/><circle cx="30" cy="15" r="8" fill="#fffae4"/><path d="M0 28 13 17 17 22 21 19 30 29 40 23 48 28V48H0Z" fill="#69b092"/><path d="M0 25Q13 24 31 34L48 27V48H0Z" fill="#287966"/><path d="M0 42Q16 36 22 36Q29 36 48 27V48H0Z" fill="#0d483c"/><path d="M8 33l4-17 4 17m-12 1 2-11 3 11M34 38l4-18 4 18" fill="#0e5042"/></svg>`
}
function popTrigger(name,body,title,cls){
 return button('menuPop:'+name,body,'','menuTrigger '+cls,`aria-haspopup="dialog" aria-expanded="false" title="${title}" aria-label="${title}"`)
}
function chromeHeader(){
 const unread=notifier().length
 return `<header class="wtop"><div class="wnav">
  <button class="brand" data-do="nav:homebase" aria-label="${clean(fullName())}">${logo}<b>${clean(fullName())}</b></button>
  <nav aria-label="Khu vực cá nhân">${navList().map(k=>[k,navItems[k]]).map(([k,[name,icon]])=>button('nav:'+k,`<span>${name}</span><small>${labelsSmall[k]}</small>`,icon,k===view?'active':'',`aria-label="${name}" title="${name}" ${k===view?'aria-current="page"':''}`)).join('')}</nav>
  <div class="commandBar">
   ${focusPill()}
   ${button('search','<kbd>⌘ K</kbd>','Search','cmdSearch','title="Tìm nhanh (⌘ K)" aria-label="Tìm nhanh (⌘ K)"')}
   ${popTrigger('create',I('Plus'),'Tạo nhanh','fastNew')}
   <i></i>${themeBtn()}${popTrigger('bell',I('Bell')+(unread?'<b></b>':''),'Nhắc việc','alertKey')}
   ${popTrigger('profile',`<span class="profileArt">${faceArt()}</span>${I('ChevronDown',15)}`,'Tài khoản và cài đặt','profileKey')}
  </div>
 </div></header>`
}
function accentNav(){
 const btn=$('.wnav nav .active')
 if(!btn||document.body.dataset.style)return
 const rect=btn.getBoundingClientRect()
 if(lastSection&&lastSection!==view&&lastIndicator&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&innerWidth>800){
  const dx=lastIndicator.left-rect.left
  btn.animate([{transform:'translateX('+dx+'px)',opacity:.35},{transform:'translateX(0)',opacity:1}],{duration:270,easing:'cubic-bezier(.2,.8,.22,1)',pseudoElement:'::before'})
 }
 lastIndicator=rect;lastSection=view
}
function hidePop(focus=false){
 const b=$('.menuTrigger[aria-expanded=true]')
 b?.setAttribute('aria-expanded','false')
 $('.flyout')?.remove()
 if(focus)b?.focus({preventScroll:true})
}
function togglePop(key,b){
 const open=b.getAttribute('aria-expanded')==='true'
 hidePop()
 if(open)return
 b.setAttribute('aria-expanded','true')
 const t=today(),entries=notifier()
 const title={create:'Tạo nhanh',profile:'Tài khoản',bell:'Nhắc việc'}[key]
 const box=document.createElement('section')
 box.className='flyout '+key+'Menu';box.setAttribute('role','dialog');box.setAttribute('aria-label',title)
 const line=(action,icon,title,sub='',cl='')=>button(action,`<span>${title}${sub?'<small>'+sub+'</small>':''}</span>${I('ChevronRight',15)}`,icon,'popLine '+cl)
 if(key==='create')box.innerHTML=`<h3>Tạo nhanh</h3><div class="newGrid">${launchKinds.map(([k,n,i,c])=>button(k,circleIcon(i,c)+n,'','newTile')).join('')}</div>`
 if(key==='profile')box.innerHTML=`<div class="accountInfo">${circleIcon('UserRound','var(--green)',22)}<div><b>Minh An</b><small>${session.demo?'Bản dùng thử · Dữ liệu mẫu':'Không gian cá nhân'}</small></div></div>
  ${line('look','Palette','Giao diện')}${myLetter()?line('letter','MailOpen','Lời nhắn của bạn'):''}${line('settings','Settings2','Cài đặt') }${line('ai','Sparkles','Cấu hình trợ lý AI')}
  ${line('prefs','BellRing','Nhắc việc và lịch')}${line('guide','BookOpen','Hướng dẫn nhanh')}
  ${cloudAPI()?line('sync','Cloud','Đồng bộ',syncLine()):''}${!session.demo?line('export','Database','Sao lưu kèm tệp'):''}
  <hr>${line('leave','LogOut',session.demo?'Thoát bản dùng thử':'Đăng xuất','','danger')}`
 if(key==='bell'){
  let groups=[['Quá hạn',entries.filter(x=>x.date<t)],['Hôm nay',entries.filter(x=>x.date===t)],['Ngày mai',entries.filter(x=>x.date>t)]]
  box.innerHTML=`<div class="spread"><h3>Nhắc việc</h3><span class="countLabel">${entries.length}</span></div>
   <div class="alertList">${groups.map(([title,arr])=>arr.length?`<div class="miniLabel">${title}</div>${arr.map(e=>line('event:'+evRef(e),kindIcons[e.type],clean(e.name),compactDate(e.date)+' · '+(e.time||'Cả ngày'))).join('')}`:'').join('')||nothing('BellRing','Bạn đã xử lý hết việc','Chưa có lịch nào cần nhắc đến hết ngày mai.')}</div>
   <hr>${line('nav:cal','CalendarDays','Mở lịch trình')}`
 }
 $('.wnav').append(box)
 const r=b.getBoundingClientRect(),p=$('.wnav').getBoundingClientRect()
 box.style.right=Math.min(Math.max(0,p.width-box.offsetWidth),Math.max(0,p.right-r.right-14))+'px'
 if(innerWidth<=760)box.style.right='0'
 if(document.body.dataset.style&&innerWidth>=880)Object.assign(box.style,{position:'fixed',right:'auto',top:Math.max(10,Math.min(r.bottom+9,innerHeight-box.offsetHeight-10,r.bottom>innerHeight/2?r.top-box.offsetHeight-9:1/0))+'px',left:Math.max(10,Math.min(innerWidth-box.offsetWidth-10,r.left<innerWidth/2?r.left:r.right-box.offsetWidth))+'px'})
 box.querySelector('button')?.focus({preventScroll:true})
}
document.addEventListener('pointerdown',e=>{if(!e.target.closest('.menuTrigger,.flyout'))hidePop()})
document.addEventListener('focusin',e=>{if(!e.target.closest('.menuTrigger,.flyout'))hidePop()})
document.addEventListener('keydown',e=>{
 const box=$('.flyout')
 if(!box)return
 if(e.key==='Escape'){e.preventDefault();hidePop(true);return}
 const list=[...box.querySelectorAll('button')],idx=list.indexOf(document.activeElement)
 if(idx<0)return
 const keys={ArrowUp:box.classList.contains('createMenu')?-2:-1,ArrowDown:box.classList.contains('createMenu')?2:1,ArrowLeft:-1,ArrowRight:1}
 if(keys[e.key]){e.preventDefault();list[(idx+keys[e.key]+list.length)%list.length].focus()}
})
function sectionHeading(){
 if(view==='homebase')return ''
 const [name,icon]=navItems[view]||lookPage()
 let sub,act
 if(view==='cal'){
  sub=dateLong(selected)+' · '+selected.slice(0,4)
  act=ib('agenda',wideAgenda?'PanelRightOpen':'PanelRightClose',wideAgenda?'Hiện chi tiết ngày':'Ẩn chi tiết ngày','agendaToggle')+primary('slot:'+selected,'Thêm lịch','CalendarPlus')
 }else if(view==='list'){
  sub=myWork().filter(x=>!x.done&&x.date===today()).length+' việc cần làm hôm nay'
  act=primary('newtask','Thêm việc')
 }else if(view==='goals'){
  sub='Kế hoạch cá nhân trong năm'
  act=pager('year','Năm '+year)+primary('goal','Thêm mục tiêu')
 }else if(view==='growth'){
  ;[sub,act]=growthHeading()
 }else if(view==='finance'){
  sub='Thu chi, tiết kiệm và trả nợ'
  act=pager('fmonth',finTab==='report'?'Năm '+finDate.slice(0,4):monthTitle(finDate))+((finTab==='report'?finDate.slice(0,4)!==today().slice(0,4):month(finDate)!==month(today()))?button('now',finTab==='report'?'Năm nay':'Tháng này'):'')+ib('statement','FileSpreadsheet','Nhập sao kê ngân hàng')+ib('budget','SlidersHorizontal','Quy tắc phân bổ')+primary('txn','Ghi thu chi')
 }else if(view==='notes'){
  sub='Ghi chép và sơ đồ'
  act=button('noteTemplate','Dùng mẫu','LayoutList')+button('newchart','Vẽ sơ đồ','Workflow')+primary('note','Viết mới','SquarePen')
 }else if(view==='look'){
  ;[sub,act]=lookHeading()
 }else if(view==='docs'){
  sub=data.docs.length+' tệp · '+sizeText(sum(data.docs,f=>f.size))
  act=button('folder','Thư mục mới','FolderPlus')+primary('upload','Tải tệp lên','Upload')
 }
 if(['cal','list','finance','goals','growth','notes','docs'].includes(view))act=ib('assistantEntry','Sparkles','Trợ lý Planora')+act
 return `<div class="sectionTitle"><div class="row">${circleIcon(icon,'var(--accent)',24)}<div><h1>${name}</h1><p>${sub}</p></div></div><div class="row sectionActions">${act}</div></div>`
}
function settings(){
 const demo=session.demo
 dialog('Cài đặt',`<div class="profileLine">${circleIcon('UserRound','var(--green)',24)}<div><b>Minh An</b><small>${demo?'Đang dùng thử · Dữ liệu mẫu sẽ được xóa khi thoát':'Dữ liệu mã hóa trong trình duyệt này'}</small></div></div>
 <section class="configGroup"><h3>Phong cách</h3>${stylePicker(styleOf(),k=>'style:'+k)}</section>
 <section class="configGroup"><h3>Màu sắc</h3><div class="spread"><div class="row">${I(night?'Moon':'Sun')} Chế độ ${night?'tối':'sáng'}</div>${button('appearance',night?'Dùng giao diện sáng':'Dùng giao diện tối',night?'Sun':'Moon')}</div>${button('look',`<span>Giao diện<small>Màu, ảnh, lời chào và thứ tự mục</small></span>${I('ChevronRight',16)}`,'Palette','popLine')}</section>
 <section class="configGroup"><h3>Nhắc việc & lịch</h3>
 ${button('prefs',`<span>Nhắc việc và ngày âm<small>${data.prefs.remind===false?'Đang tắt nhắc việc':'Nhắc trước '+(data.prefs.lead??10)+' phút · '+(showLunar()?'Hiện ngày âm':'Ẩn ngày âm')}</small></span>${I('ChevronRight',16)}`,'BellRing','popLine')}
 ${button('calendars',`<span>Lịch liên kết<small>${data.feeds.length?data.feeds.length+' lịch đang theo dõi':'Google, Outlook, Apple và tệp .ics'}</small></span>${I('ChevronRight',16)}`,'CalendarRange','popLine')}</section>
 <section class="configGroup"><h3>Trợ lý & tài chính</h3>
 ${button('ai',`<span>Trợ lý AI<small>${ai?clean(ai.model):'Xử lý trên máy · Cấu hình API'}</small></span>${I('ChevronRight',16)}`,'Sparkles','popLine')}
 ${button('budget','<span>Quy tắc phân bổ<small>Chi tiêu, tiết kiệm và trả nợ</small></span>'+I('ChevronRight',16),'SlidersHorizontal','popLine')}</section>
 ${demo?'':`<section class="configGroup"><h3>Dữ liệu cá nhân</h3>${cloudAPI()?button('sync',`<span>Đồng bộ qua Google<small>${syncLine()}</small></span>${I('ChevronRight',16)}`,'Cloud','popLine')+button('recovery',`<span>Mã khôi phục<small>${syncInfo?.recovery?'Đã tạo mã':syncInfo?.on?'Chưa có mã cho máy này':'Phòng khi quên mật khẩu'}</small></span>${I('ChevronRight',16)}`,'KeyRound','popLine'):''}<p>Sao lưu trước khi đổi trình duyệt, đổi máy hoặc xóa dữ liệu.</p><div class="row">${button('export','Sao lưu kèm tệp','Download') }${button('restore','Khôi phục','Database')}</div></section>`}
 ${button('leave',demo?'Thoát bản dùng thử':'Đăng xuất','LogOut','btn full danger')}`,'','','','newSettings')
}

