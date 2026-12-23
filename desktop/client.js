let islandProfile=null, profileName='', activated=false
const desk=window.planora
function accountName(){return session?.demo?'Khách':(profileName||'Planora')}
function connectAccount(r){
 profileName=r.username||''
 if(!r.canReset) setTimeout(()=>toast('Chưa lưu được khóa khôi phục của máy. Hãy giữ mật khẩu và sao lưu.'),600)
}
async function desktopLogin(reset=false){
 const p=await backend.profile(), needsName=!p.username
 const name=needsName?input('username','Tên đăng nhập',islandProfile?.name||'','text','required maxlength="48" autocomplete="username" pattern=".*\\S.*"'):`<p>Tài khoản · <b>${clean(p.username)}</b></p>`
 const create=!p.exists, twice=reset||create
 const note=reset?'Xác minh bằng '+(desk.windows?'Windows Hello':'Touch ID hoặc mật khẩu máy Mac')+' để đặt lại mật khẩu. Các bản sao cũ vẫn dùng mật khẩu cũ.':create?'Tạo tài khoản riêng trên máy này. Hãy dùng mật khẩu từ 8 ký tự.':needsName?'Đặt tên tài khoản rồi nhập mật khẩu của kho cũ.':''
 const extra=reset?button('login','Quay lại','','textbtn'):create?button('restore','Khôi phục từ bản sao lưu','','textbtn'):p.canReset?button('recover','Quên mật khẩu?','','textbtn'):''
 dialog(reset?'Đặt lại mật khẩu':create?'Tạo tài khoản':'Đăng nhập',
  (note?'<p>'+note+'</p>':'')+name+passwd(twice?'Mật khẩu mới':'Mật khẩu',twice)+(twice?input('confirm','Nhập lại mật khẩu','','password','required minlength="8" autocomplete="new-password"'):'')+
  `<button class="btn primary full" type="submit">${I('LockKeyhole',17)}${reset?'Xác minh và đặt lại':create?'Đăng ký':'Đăng nhập'}</button>${extra}`+
  (!reset&&!!islandProfile?`<div class="demofoot">${button('demo','Dùng thử với dữ liệu mẫu','Play','btn full')}</div>`:''),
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
 await backend.logout()
 await desk.lock()
 location.reload()
}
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
 document.body.className='planora-home';document.title='Planora'
 paintTheme()
 root.innerHTML=`<main class="pl-shell"><header><div>${logo}Planora</div><div>${themeBtn()}${activated?button('login','Đăng nhập','LockKeyhole','btn primary'):''}</div></header>
 ${activated?'':`<section class="pl-welcome"><div class="pl-field"></div><div class="pl-art"><i></i><i></i><i></i><span>${logo}</span></div>
 <small>PLANORA &nbsp; / &nbsp; KHỞI TẠO</small>
 <h1>Trang chủ của bạn</h1>
 <p>Kéo và thả tệp HTML vào đây để bắt đầu.</p>
 <button data-do="homepage-file">${I('Upload',19)} Chọn tệp HTML</button>
 <div class="pl-tip">.html hoặc .htm &nbsp; · &nbsp; Tối đa 16 MiB</div>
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
  if(session||activated||modal.open)return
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
 if(activated)islandProfile=await desk.profile?.()
 homepage()
}
