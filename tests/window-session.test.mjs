import {test} from 'node:test'
import assert from 'node:assert/strict'
import {EventEmitter} from 'node:events'
import {bindWindowSession,stayHome} from '../desktop/window-session.mjs'

const local='http://127.0.0.1:49281/'
function setup(){
 const session=new EventEmitter(),win=new EventEmitter(),wc=new EventEmitter()
 let windowGone=false,contentsGone=false,exiting=false,send
 win.isDestroyed=()=>windowGone
 wc.isDestroyed=()=>contentsGone
 Object.defineProperty(win,'webContents',{get(){
  if(windowGone)throw TypeError('Object has been destroyed')
  return wc
 }})
 Object.defineProperty(wc,'id',{get(){
  if(contentsGone)throw TypeError('Object has been destroyed')
  return 91
 }})
 session.webRequest={onBeforeSendHeaders(fn){send=fn}}
 const current=bindWindowSession(session,win,local,'test-secret',()=>exiting)
 function request(webContentsId,url=local+'api/status'){
  const replies=[],requestHeaders={}
  send({url,requestHeaders,webContentsId},reply=>replies.push(reply))
  assert.equal(replies.length,1)
  if(!replies[0].requestHeaders)assert.deepEqual(requestHeaders,{})
  return replies[0]
 }
 function blocked(sender,url='blob:test'){
  let prevented=false
  session.emit('will-download',{preventDefault(){prevented=true}},{getURL:()=>url},sender)
  return prevented
 }
 return {current,request,blocked,wc,win,quit(){exiting=true},destroyWindow(){windowGone=true},destroyContents(){contentsGone=true}}
}

test('Keep the active window authorized while hidden, never a guest or missing sender',()=>{
 const x=setup()
 x.win.emit('hide')
 assert.deepEqual(x.request(91),{requestHeaders:{'X-Planora-App':'test-secret'}})
 for(const id of [undefined,null,90])assert.deepEqual(x.request(id),{cancel:true})
 assert.deepEqual(x.request(91,'https://example.org/'),{cancel:true})
 assert.deepEqual(x.request(90,'data:text/plain,progress'),{cancel:false})
 assert.equal(x.blocked(x.wc),false)
 assert.equal(x.blocked(x.wc,'https://example.org/'),true)
 assert.equal(x.blocked(null),true)
 assert.equal(x.blocked({}),true)
})
for(const [event,stop] of Object.entries({
 'quit or relaunch':x=>x.quit(),
 'native window destroyed before closed':x=>x.destroyWindow(),
 'native contents destroyed before notification':x=>x.destroyContents(),
 'contents destroyed':x=>x.wc.emit('destroyed'),
 'window closed':x=>x.win.emit('closed')
})){
 test('Complete late requests exactly once without authorizing after '+event,()=>{
  const x=setup()
  assert.equal(x.current(),x.wc)
  stop(x)
  assert.equal(x.current(),null)
  for(const id of [91,undefined,90])assert.deepEqual(x.request(id),{cancel:true})
  assert.equal(x.blocked(x.wc),true)
  assert.equal(x.blocked(undefined),true)
 })
}

test('The page may reload itself to lock, but never leaves the local address',()=>{
 const wc=new EventEmitter()
 stayHome(wc,local)
 const allowed=url=>{let ok=true;wc.emit('will-navigate',{url,preventDefault(){ok=false}});return ok}
 assert.equal(allowed(local),true)
 for(const url of ['https://example.com/','http://127.0.0.1:49281/api/status','http://127.0.0.1:49281.example.com/','http://127.0.0.1:1/','file:///etc/passwd','planora-home://local/index.html',undefined])assert.equal(allowed(url),false,url)
})
