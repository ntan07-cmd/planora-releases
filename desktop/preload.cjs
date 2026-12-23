const {contextBridge,ipcRenderer}=require('electron')
const command=name=>(...args)=>ipcRenderer.invoke('planora:'+name,...args)
contextBridge.exposeInMainWorld('planora',{
 windows:process.argv.includes('--planora-windows'),
 version:process.argv.find(s=>s.startsWith('--planora-version=')).split('=')[1],
 appearance:command('appearance'),view:command('view'),profile:command('profile'),hasHome:command('hasHome'),install:command('install'),lock:command('lock'),check:command('check'),
 saved:command('saved'),onLock:fn=>ipcRenderer.on('planora:lock',()=>fn()),onSave:fn=>ipcRenderer.on('planora:save',()=>fn())
})
