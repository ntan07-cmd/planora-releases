import {BrowserWindow} from 'electron'
import {join} from 'node:path'
export async function progressWindow(parent,appDir,version){
 const controller=new AbortController()
 const view=new BrowserWindow({parent,modal:true,show:false,width:420,height:235,resizable:false,
  minimizable:false,maximizable:false,autoHideMenuBar:true,title:'Planora',
  webPreferences:{sandbox:true,contextIsolation:true,nodeIntegration:false,devTools:false,preload:join(appDir,'desktop','progress.cjs')}})
 if(process.platform==='win32')view.removeMenu()
 let installing=false,last=-1
 view.on('close',e=>{if(installing)e.preventDefault();else controller.abort()})
 view.webContents.setWindowOpenHandler(()=>({action:'deny'}))
 view.webContents.on('will-navigate',e=>e.preventDefault())
 const html=`<!doctype html><html lang="vi"><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'">
 <title>Planora · ${version}</title>
 <style>:root{color-scheme:light dark}body{font:14px system-ui;margin:25px 28px}strong{display:block;font-size:18px}progress{width:100%;accent-color:#16956e;margin:18px 0;height:12px}button{border:0;border-radius:20px;padding:8px 18px;cursor:pointer}div{display:flex;align-items:center;justify-content:space-between}small{font-size:13px;opacity:.8}</style>
 <strong>Đang kết nối…</strong><progress max="100" value="0"></progress><div><small>Planora ${version}</small><button>Hủy tải</button></div></html>`
 try{await view.loadURL('data:text/html;charset=utf-8,'+encodeURIComponent(html));view.show()}
 catch(e){view.destroy();throw e}
 return {
  signal:controller.signal,
  progress(fraction){
   const n=Math.floor(100*fraction)
   if(n===last||view.isDestroyed())return
   last=n;view.webContents.send('update-progress',n)
   parent.setProgressBar(fraction)
  },
  onInstall(){
   controller.signal.throwIfAborted()
   installing=true
   view.setClosable(false)
   view.webContents.send('update-progress',-1)
  },
  close(){
   if(!parent.isDestroyed())parent.setProgressBar(-1)
   if(!view.isDestroyed())view.destroy()
  }
 }
}
