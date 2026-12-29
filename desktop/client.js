let islandProfile=null, profileName='', activated=false,known=false
const desk=window.planora
function accountName(){return session?.demo?'Khách':(profileName||'Planora')}
function connectAccount(r){
 profileName=r.username||'';known=true
 if(!r.canReset) setTimeout(()=>toast('Chưa lưu được khóa khôi phục của máy. Hãy giữ mật khẩu và sao lưu.'),600)
}
async function desktopLogin(reset=false){
 const p=await backend.profile(), needsName=!p.username
 const name=needsName?input('username','Tên đăng nhập',islandProfile?.name||'','text','required maxlength="48" autocomplete="username" pattern=".*\\S.*"'):`<p>Tài khoản · <b>${clean(p.username)}</b></p>`
 const create=!p.exists, twice=reset||create
 const note=reset?'Xác minh bằng '+(desk.windows?'Windows Hello':'Touch ID hoặc mật khẩu máy Mac')+' để đặt lại mật khẩu. Các bản sao cũ vẫn dùng mật khẩu cũ.':create?'Tạo tài khoản riêng trên máy này. Hãy dùng mật khẩu từ 8 ký tự.':needsName?'Đặt tên tài khoản rồi nhập mật khẩu của kho cũ.':''
 const extra=reset?button('login','Quay lại','','textbtn'):create?button('restore','Khôi phục từ bản sao lưu','','textbtn'):`${p.canReset?button('recover','Quên mật khẩu?','','textbtn'):''}${p.recovery?button('recoverCode','Dùng mã khôi phục','','textbtn'):''}`
 dialog(reset?'Đặt lại mật khẩu':create?'Tạo tài khoản':'Đăng nhập',
  (note?'<p>'+note+'</p>':'')+name+passwd(twice?'Mật khẩu mới':'Mật khẩu',twice)+(twice?input('confirm','Nhập lại mật khẩu','','password','required minlength="8" autocomplete="new-password"'):'')+
  `<button class="btn primary full" type="submit">${I('LockKeyhole',17)}${reset?'Xác minh và đặt lại':create?'Đăng ký':'Đăng nhập'}</button>${extra}`+
  (!reset?`<div class="demofoot">${create&&p.google?googleBtn('Đã dùng Planora? Đăng nhập Google')+'<small>Lấy dữ liệu từ máy khác của bạn, hoặc tạo tài khoản có đồng bộ.</small>':''}${button('demo','Dùng thử với dữ liệu mẫu','Play','btn full')}</div>`:''),
  '',async f=>{
    if(twice&&f.pwd!==f.confirm)throw Error('Hai mật khẩu chưa khớp.')
    const user=needsName?f.username.trim():p.username
    if(!user)throw Error('Nhập tên đăng nhập.')
    await backend.signin(reset?'reset':create?'setup':'login',user,f.pwd)
  },'','loginbox')
}
async function lockDesktop(){
 if(!session)return
 if(liveNote)await flushNote()
 if(busy)throw Error('Đang lưu. Vui lòng khóa lại sau giây lát.')
 if(document.querySelector('.studio[open],.worktop-dialog[open]')&&!confirm('Bản nháp trong trình biên tập có thể chưa lưu. Khóa ngay?'))return
 // The desktop side revokes every session, so a failed sign-out request must not keep the screen open.
 await backend.logout().catch(()=>{})
 await desk.lock()
 modal.close();root.replaceChildren()
 location.reload()
}
desk.onGift?.(()=>takeGift().catch(error))
desk.onLock(()=>lockDesktop().catch(error))
desk.onSave(async()=>{
 try{
  if(liveNote)await flushNote()
  if(busy||document.querySelector('dialog[open]'))throw Error()
  desk.saved(true)
 }catch{desk.saved(false)}
})
async function installPage(f){
 if(!f)return
 if(!/\.html?$/i.test(f.name)||f.size>16*1024*1024)throw Error('Chọn tệp HTML tự chứa, tối đa 16 MiB.')
 const html=await f.text()
 if(!/<html[\s>]/i.test(html)||!/<\/html\s*>/i.test(html)||html.includes('\0'))throw Error('Trang HTML chưa đầy đủ hoặc không phải UTF-8.')
 if(!await desk.install(html))return
 activated=true;islandProfile=await desk.profile?.()
 if(session){closeModal();toast('Đã thay trang chủ. Đăng xuất để xem.')}
 else homepage()
}
function choosePage(){
 const input=document.createElement('input')
 input.type='file';input.accept='.html,.htm'
 input.onchange=()=>installPage(input.files[0]).catch(error)
 input.click()
}
function windowsHome(){
 const l=welcomeLook?.show||{},name=l.name||'',own=l.layout&&!activated
 document.body.className='planora-home';document.title='Planora'
 applyLook(l)
 paintTheme()
 root.innerHTML=`<main class="pl-shell"><header><div>${logo}Planora</div><div>${themeBtn()}${button('login',known?'Đăng nhập':'Bắt đầu','LockKeyhole','btn primary')}</div></header>
 ${own?`<section class="pl-art">${homeArt(l,{name:name||'bạn',moments:welcomeLook.pack?.moments||[],actions:button('login',known?'Đăng nhập':'Tạo tài khoản','ArrowRight','')+(known?'':button('demo','Xem thử với dữ liệu mẫu','Play',''))})}</section>`:activated?'':`<section class="pl-welcome ${name||l.accent||l.cover?'pl-own':''}"><div class="pl-field"></div>
 <div class="pl-copy"><h1>${name?clean(helloWord(l))+' '+clean(name):known?'Chào mừng trở lại':'Một nơi cho mọi việc của bạn'}</h1>
 <p>${l.line?clean(l.line):'Lịch, công việc, tài chính, ghi chú và thói quen. Tất cả được mã hóa và nằm trên máy của bạn.'}</p>
 <div class="pl-acts">${button('login',known?'Đăng nhập':'Tạo tài khoản','ArrowRight','pl-main')}${button('demo','Xem thử với dữ liệu mẫu','Play','pl-second')}</div></div>
 ${l.scene==='cover'&&l.cover?`<div class="pl-cover" ${coverStyle(l)}></div>`:`<div class="pl-tiles" aria-hidden="true">${[['CalendarDays','#316ad2','Lịch có ngày âm','Lặp lại, nhắc việc, lịch Google'],['Wallet','#0b795f','Tiền bạc rõ ràng','Danh mục, ví, vay mượn'],['Flame','#c4532f','Giữ nhịp mỗi ngày','Thói quen và giờ tập trung'],['GalleryHorizontalEnd','#7a68c9','Nhớ lâu hơn','Thẻ ôn lặp lại ngắt quãng'],['NotebookPen','#a86017','Ghi chú liên kết','Mẫu, sơ đồ, tệp đính kèm'],['Sparkles','#12788f','Ghi bằng một câu','“Mai họp nhóm lúc 9h”']].map(([i,c,t,p])=>`<div style="--hue:${c}"><span>${I(i,20)}</span><b>${t}</b><small>${p}</small></div>`).join('')}</div>`}
 </section>`}</main>`
 syncHome()
}
function syncHome(){
 desk.view(!islandProfile&&activated&&!session&&!modal.open&&document.body.classList.contains('planora-home'))
}
{
 new MutationObserver(syncHome).observe(modal,{attributes:true,attributeFilter:['open']})
 new MutationObserver(syncHome).observe(document.body,{attributes:true,attributeFilter:['class']})
 window.addEventListener('drop',e=>{
  if(session||activated||modal.open||[...e.dataTransfer.files].some(isPack))return
  e.preventDefault();e.stopImmediatePropagation()
  if(e.dataTransfer.files.length!==1)return toast('Chọn một trang HTML.')
  installPage(e.dataTransfer.files[0]).catch(error)
 },true)
}
async function bootPlanora(){
 const prefs=await desk.appearance()
 if(typeof prefs.night==='boolean')night=prefs.night
 if(Object.hasOwn(seasons,prefs.season))season=prefs.season
 if(['apricot','peach'].includes(prefs.flower))flower=prefs.flower
 activated=await desk.hasHome()
 welcomeLook=await desk.look?.()??null
 known=await backend.status().catch(()=>false)
 if(activated)islandProfile=await desk.profile?.()
 homepage()
 await takeGift()
}
