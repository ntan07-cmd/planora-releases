import {bindWindowSession,stayHome} from './window-session.mjs'
import {applyUpdate} from './update.mjs'
import {progressWindow} from './progress.mjs'
import {createAlerts} from './alerts.mjs'
import {app,BrowserWindow,Menu,Tray,Notification,globalShortcut,powerMonitor,nativeImage,ipcMain,WebContentsView,session,protocol,dialog,safeStorage,shell} from 'electron'
import {createApp} from '../server/index.mjs'
import {storage} from './data.mjs'
import {channelInfo,paths} from './channels.mjs'
import {release,devBuilds} from './releases.mjs'
import {join} from 'node:path'
import {readProfile,readWelcome} from './profile.mjs'
import {packPath,readGift} from './gift.mjs'
import {mkdirSync,existsSync,readFileSync,writeFileSync,rmSync} from 'node:fs'
import {randomUUID,randomBytes} from 'node:crypto'
import {execFile} from 'node:child_process'
import {once} from 'node:events'
const appDir=app.getAppPath()
const {edition,version,channel,build,google}=JSON.parse(readFileSync(join(appDir,'package.json')))
const win=edition==='win32'
const info=channelInfo(channel,version,build)
const {productName,versionLabel}=info
app.setName(productName)
if(win)app.setAppUserModelId(info.appId)
const appData=app.getPath('appData')
const {dir,profile}=paths(info,appData,win?process.env.LOCALAPPDATA:appData)
mkdirSync(profile,{recursive:true,mode:0o700})
app.setPath('userData',profile)
app.setPath('sessionData',profile)
app.setAppLogsPath(join(profile,'logs'))
const icon=join(appDir,'icon.png')
let tray,main,server,store,homeView,local,exit=false,saving,checking=false,noticed='',wantHome=false
const onError=e=>dialog.showErrorBox(productName,e.message||'Không thể hoàn tất thao tác.')
let live=()=>null
const quickKey='CommandOrControl+Shift+Space',shown=new Set()
const alerts=createAlerts({notify({title,body,open}){
 if(!Notification.isSupported())return
 const n=new Notification({title,body,icon:win?icon:undefined})
 // Keep a reference until it closes, otherwise the click handler can be collected.
 shown.add(n)
 n.on('click',()=>{shown.delete(n);show();if(open)live()?.send('planora:open',open)})
 n.on('close',()=>shown.delete(n))
 n.show()
}})
let gift=null
function offer(path){if(!path)return;gift=readGift(path);show();live()?.send('planora:gift')}
function capture(){show();live()?.send('planora:capture')}
function show(){
 if(!live())return
 if(main.isMinimized())main.restore()
 main.show();main.focus()
}
function hideHome(){
 const view=homeView
 homeView=null
 if(!view)return
 if(main&&!main.isDestroyed())main.contentView.removeChildView(view)
 if(!view.webContents.isDestroyed())view.webContents.close({waitForBeforeUnload:false})
}
function position(){
 if(!homeView||!live())return
 const [width,height]=main.getContentSize()
 homeView.setBounds({x:0,y:72,width,height:Math.max(0,height-72)})
}
const security={nodeIntegration:false,contextIsolation:true,sandbox:true,webSecurity:true,webviewTag:false,allowRunningInsecureContent:false,devTools:false}
function forbid(ses){
 ses.setPermissionRequestHandler((_wc,_perm,reply)=>reply(false))
 ses.setPermissionCheckHandler(()=>false)
 ses.on('will-attach-webview',e=>e.preventDefault())
}
function restrict(wc){
 wc.setWindowOpenHandler(()=>({action:'deny'}))
 wc.on('will-attach-webview',e=>e.preventDefault())
}
const start='planora-home://local/index.html'
let guest
async function renderHome(){
 if(!live())return
 if(!wantHome||!store.hasHome()){hideHome();return}
 if(homeView)return
 const view=new WebContentsView({webPreferences:{...security,session:guest}})
 homeView=view
 restrict(view.webContents)
 view.webContents.on('will-navigate',e=>e.preventDefault())
 view.webContents.on('will-frame-navigate',e=>e.preventDefault())
 main.contentView.addChildView(view)
 position()
 try{await view.webContents.loadURL(start)}catch{if(homeView===view)hideHome()}
}
function initGuest(){
 // Non-persistent, independent session. No preload, network, IPC or local filesystem.
 guest=session.fromPartition('home-'+randomUUID())
 forbid(guest)
 guest.on('will-download',e=>e.preventDefault())
 guest.webRequest.onBeforeRequest((d,done)=>done({cancel:!(d.url===start||/^(data|blob):/.test(d.url))}))
 guest.protocol.handle('planora-home',req=>{
  if(req.url!==start)return new Response(null,{status:404})
  return new Response(store.readHome(),{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store',
   'Content-Security-Policy':"default-src 'none'; sandbox allow-scripts; script-src 'unsafe-inline' data: blob:; style-src 'unsafe-inline' data:; img-src data: blob:; font-src data:; media-src data: blob:; connect-src 'none'; frame-src 'none'; worker-src 'none'; form-action 'none'; base-uri 'none'; object-src 'none'",
   'X-DNS-Prefetch-Control':'off','Referrer-Policy':'no-referrer'}})
 })
}
function guard(name,fn){
 ipcMain.handle('planora:'+name,(ev,...args)=>{
  const wc=live()
  if(!wc||ev.sender!==wc||!ev.senderFrame||ev.senderFrame!==wc.mainFrame||ev.senderFrame.url.split('#')[0]!==local)throw Error('Nguồn không hợp lệ.')
  return fn(...args)
 })
}
function saveBeforeChange(){
 const wc=live()
 if(!wc||saving)return Promise.resolve(false)
 return new Promise(resolve=>{
  const timer=setTimeout(()=>saving?.(false),10000)
  saving=ok=>{clearTimeout(timer);saving=null;resolve(ok===true)}
  wc.send('planora:save')
 })
}
async function prepare(){
 const saved=await saveBeforeChange()
 if(!live())return false
 if(!saved){
  await dialog.showMessageBox(main,{type:'info',message:'Hãy lưu bản nháp và đóng các hộp thoại rồi thử lại.'})
  return false
 }
 return true
}
let updating=false
async function install(update){
 if(!await prepare())return
 updating=true
 let progress
 try{
  progress=await progressWindow(main,appDir,update.version)
  const execPath=await applyUpdate({update,current:version,platform:edition,arch:process.arch,
   profile,appDir,local:process.env.LOCALAPPDATA,...progress,
   snapshot:async()=>{
    if(!await saveBeforeChange())throw Error('Hãy lưu công việc trước khi cập nhật.')
    await store.snapshot()
   }})
  app.relaunch({execPath,args:[]})
  exit=true
 }catch(e){
  noticed=''
  const cancelled=progress?.signal.aborted
  progress?.close()
  if(!cancelled&&live()){
   const detail=/^(Không |Cần |Hãy |Thông tin |Bản phát hành )/.test(e.message)?e.message:'Kiểm tra kết nối, quyền cài đặt và dung lượng trống. Bạn có thể thử lại trong Cài đặt.'
   await dialog.showMessageBox(main,{type:'error',message:'Chưa hoàn tất cập nhật',detail,buttons:['Đóng']})
  }
 }finally{
  progress?.close()
  updating=false
 }
 if(exit)app.quit()
}
async function check(manual){
 if(checking||!live())return
 checking=true
 try{
  if(channel==='dev'){
   if(manual)await shell.openExternal(devBuilds)
   return
  }
  const update=await release(version,edition,process.arch,fetch,channel,build)
  if(!live())return
  if(!update){
   if(manual)await dialog.showMessageBox(main,{message:productName+' '+versionLabel,detail:'Chưa có bản phát hành mới cho thiết bị này trên kênh GitHub.'})
   return
  }
  if(!manual&&(!main.isVisible()||noticed===update.version))return
  noticed=update.version
  const stable=channel==='stable'
  const {response}=await dialog.showMessageBox(main,{type:'info',message:'Đã có '+productName+' '+update.version,
   detail:stable?'Planora sẽ tải và kiểm tra bộ cài, sao lưu dữ liệu, cài đặt rồi tự mở lại. Hãy lưu công việc trước khi tiếp tục. Hệ điều hành có thể yêu cầu xác nhận.':'Planora sẽ sao lưu kho rồi mở trang phát hành Beta.',
   buttons:[stable?'Cập nhật':'Sao lưu và xem bản tải','Để sau'],defaultId:0,cancelId:1})
  if(!live()||response!==0)return
  if(stable)return await install(update)
  if(await prepare()){
   await store.snapshot()
   await shell.openExternal(update.link)
  }
 }catch(e){
  if(manual&&live())onError(Error('Không kiểm tra được GitHub hoặc không thể sao lưu. Chưa cài thay đổi nào.'))
 }finally{checking=false}
}
async function quit(){
 const wc=live()
 if(updating||!wc)return
 show()
 if(!wc.isCrashed()&&!await prepare())return
 exit=true
 app.quit()
}
function menus(){
 const lock=()=>{show();live()?.send('planora:lock')}
 const menu=[{label:'Mở '+productName,click:show},{label:'Ghi nhanh…',click:capture},{label:'Khóa ngay',accelerator:'CmdOrCtrl+Shift+L',click:lock},
  {type:'separator'},{label:'Kiểm tra cập nhật…',click:()=>{show();check(true)}},
  {label:'Sao lưu trên máy',click:async()=>{if(updating)return;try{show();if(await prepare())await shell.openPath(await store.snapshot())}catch{onError(Error('Không thể sao lưu.'))}}},
  {type:'separator'},{label:'Đăng xuất và thoát',accelerator:'CmdOrCtrl+Q',click:quit}]
 const trayIcon=nativeImage.createFromPath(icon).resize({width:18,height:18})
 tray=new Tray(trayIcon)
 tray.setToolTip(productName)
 tray.setContextMenu(Menu.buildFromTemplate(menu))
 tray.on('click',show)
 Menu.setApplicationMenu(Menu.buildFromTemplate([{label:productName,submenu:menu},{label:'Chỉnh sửa',submenu:['undo','redo','cut','copy','paste','selectAll'].map(role=>({role}))},{label:'Cửa sổ',submenu:[{role:'minimize'},{role:'close'}]}]))
}
function verify(){
 const helper=join(appDir,'native',win?'verify.exe':'verify')
 return new Promise(resolve=>execFile(helper,[],{windowsHide:false,timeout:125000},e=>resolve(!e)))
}
const loginArgs=win?{args:['--hidden']}:{}
async function boot(){
 store=storage(dir)
 if(channel==='dev'&&!store.hasHome())store.install(readFileSync(join(appDir,'demo.html'),'utf8'))
 
 const marker=join(dir,'opened-'+versionLabel)
 if(existsSync(store.file)&&!existsSync(marker))await store.snapshot()
 const secret=randomBytes(32).toString('hex')
 const device={secret,verify,
  // Only Google's own sign-in page may be opened this way.
  open:url=>{if(new URL(url).origin!=='https://accounts.google.com')throw Error('Địa chỉ không hợp lệ.');return shell.openExternal(url)},
  snapshot:store.snapshot,defaultUsername:'Planora',
  protect(key){
   if(!['darwin','win32'].includes(process.platform)||!safeStorage.isEncryptionAvailable())throw Error('Kho hệ điều hành chưa sẵn sàng.')
   return safeStorage.encryptString(key.toString('base64'))
  },
  unprotect:wrapped=>Buffer.from(safeStorage.decryptString(Buffer.from(wrapped)),'base64')}
 server=createApp({dir,device,google})
 server.listen(0,'127.0.0.1')
 await once(server,'listening')
 local='http://127.0.0.1:'+server.address().port+'/'
 const ses=session.defaultSession
 forbid(ses)
 initGuest()
 main=new BrowserWindow({width:1390,height:920,minWidth:900,minHeight:640,show:false,icon,autoHideMenuBar:true,backgroundColor:'#f6f9f7',
  webPreferences:{...security,preload:join(appDir,'desktop','preload.cjs'),additionalArguments:['--planora-version='+versionLabel,win?'--planora-windows':'--planora-mac']}})
 live=bindWindowSession(ses,main,local,secret,()=>exit)
 main.once('closed',()=>{
  main=null
  live=()=>null
  alerts.stop()
  saving?.(false)
  hideHome()
  if(!exit)app.quit()
 })
 if(channel!=='stable'){
  main.on('page-title-updated',(e,title)=>{e.preventDefault();main.setTitle(productName+' · '+title)})
 }
 restrict(main.webContents)
 stayHome(main.webContents,local)
 main.webContents.on('render-process-gone',()=>{server.lock();hideHome();if(live())main.loadURL(local).catch(e=>{if(live())onError(e)})})
 main.on('resize',position)
 main.on('close',e=>{if(!exit){e.preventDefault();main.hide()}})
 main.on('session-end',()=>{exit=true;server.lock()})
 const skinPath=join(dir,'appearance.json')
 guard('appearance',value=>{
  if(value===undefined){
   try{return JSON.parse(readFileSync(skinPath,'utf8'))}catch{return {}}
  }
  const {night,season,flower}=value
  if(typeof night==='boolean'&&['spring','summer','autumn','winter'].includes(season)&&['apricot','peach'].includes(flower))
   writeFileSync(skinPath,JSON.stringify({night,season,flower}),{mode:0o600})
 })
 const lookPath=join(dir,'look.json')
 guard('look',value=>{
  if(value===undefined)try{return readWelcome(JSON.parse(readFileSync(lookPath,'utf8')))}catch{return null}
  if(value===null){rmSync(lookPath,{force:true});return null}
  const next=readWelcome(value)
  writeFileSync(lookPath,JSON.stringify(next),{mode:0o600})
  return next
 })
 guard('gift',()=>{const text=gift;gift=null;return text})
 guard('lock',()=>{alerts.lock();server.lock();return true})
 guard('alerts',list=>alerts.set(list))
 const optionPath=join(dir,'desktop.json')
 let options={shortcut:false}
 try{options.shortcut=JSON.parse(readFileSync(optionPath,'utf8')).shortcut===true}catch{}
 const bindShortcut=on=>{
  globalShortcut.unregister(quickKey)
  return !on||globalShortcut.register(quickKey,capture)
 }
 bindShortcut(options.shortcut)
 guard('options',value=>{
  if(value!==undefined){
   if(typeof value?.shortcut!=='boolean'||typeof value.startup!=='boolean')throw Error('Cài đặt không hợp lệ.')
   if(!bindShortcut(value.shortcut)){bindShortcut(options.shortcut);throw Error('Tổ hợp phím đang được ứng dụng khác dùng.')}
   if(app.getLoginItemSettings(loginArgs).openAtLogin!==value.startup)app.setLoginItemSettings({openAtLogin:value.startup,...loginArgs})
   options={shortcut:value.shortcut}
   writeFileSync(optionPath,JSON.stringify(options),{mode:0o600})
  }
  return {shortcut:options.shortcut,startup:app.getLoginItemSettings(loginArgs).openAtLogin}
 })
 powerMonitor.on('resume',alerts.wake)
 powerMonitor.on('unlock-screen',alerts.wake)
 guard('saved',ok=>saving?.(ok))
 guard('view',v=>{wantHome=v===true;return renderHome()})
 guard('hasHome',()=>store.hasHome())
 guard('profile',()=>store.hasHome()?readProfile(store.readHome().toString('utf8')):null)
 guard('install',async html=>{

  const {response}=await dialog.showMessageBox(main,{message:store.hasHome()?'Thay trang chủ hiện tại?':'Kích hoạt trang chủ?',
   detail:'Chỉ dùng HTML từ người bạn tin cậy. App giữ một bản trên máy. Luôn nhập mật khẩu qua nút Đăng nhập trên thanh Planora.',buttons:['Xác nhận','Hủy'],cancelId:1})
  if(!live()||response!==0)return false
  store.install(html);return true
 })
 guard('check',async()=>{setTimeout(()=>check(true),150)})
 menus()
 await main.loadURL(local)
 if(!live())return
 writeFileSync(marker,'ok',{mode:0o600})
 const quietStart=win?process.argv.includes('--hidden'):app.getLoginItemSettings().wasOpenedAtLogin
 if(!quietStart||gift!==null)show()
 const daily=()=>store.daily().catch(()=>{})
 daily()
 setInterval(daily,3600000).unref()
 if(channel==='dev')return
 setTimeout(()=>check(false),25000).unref()
 setInterval(()=>check(false),6*3600000).unref()
}
if(!app.requestSingleInstanceLock())app.quit()
else{
 protocol.registerSchemesAsPrivileged([{scheme:'planora-home',privileges:{standard:true,secure:true}}])
 if(win)offer(packPath(process.argv))
 app.on('open-file',(e,path)=>{e.preventDefault();offer(path)})
 app.on('second-instance',(_e,argv,cwd)=>{show();offer(packPath(argv,cwd))})
 app.on('activate',show)
 app.on('before-quit',event=>{if(updating&&!exit){event.preventDefault();return}exit=true;alerts.stop();globalShortcut.unregisterAll();server?.lock();server?.close()})
 app.whenReady().then(boot).catch(e=>{if(!exit)onError(e);exit=true;app.quit()})
}
