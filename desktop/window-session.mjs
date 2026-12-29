// Electron can finish a request after its BrowserWindow or WebContents was destroyed.
// Read native getters only at creation. Never authenticate a missing or stale sender.
export function bindWindowSession(ses,window,local,secret,exiting){
 const contents=window.webContents
 const id=contents.id
 let active=true
 const revoke=()=>{active=false}
 window.once('closed',revoke)
 contents.once('destroyed',revoke)
 const current=()=>active&&!exiting()&&!window.isDestroyed()&&!contents.isDestroyed()?contents:null

 ses.webRequest.onBeforeSendHeaders((details,done)=>{
  if(!current())return done({cancel:true})
  if(details.url.startsWith(local)&&details.webContentsId===id){
   details.requestHeaders['X-Planora-App']=secret
   return done({requestHeaders:details.requestHeaders})
  }
  done({cancel:!/^blob:|^data:/.test(details.url)})
 })
 ses.on('will-download',(e,item,wc)=>{
  if(!wc||wc!==current()||!item.getURL().startsWith('blob:'))e.preventDefault()
 })
 return current
}

// Locking and signing out reload the page to drop everything it holds in memory.
// Every other navigation started by the page stays blocked.
export function stayHome(contents,local){
 contents.on('will-navigate',e=>{if(e.url!==local)e.preventDefault()})
}
