const {ipcRenderer}=require('electron')
window.addEventListener('DOMContentLoaded',()=>{
 document.querySelector('button').onclick=()=>window.close()
 ipcRenderer.on('update-progress',(_,percent)=>{
  const installing=percent<0
  document.querySelector('progress').value=installing?100:percent
  document.querySelector('strong').textContent=installing?'Đang sao lưu và cài đặt…':percent===100?'Đang xác minh bộ cài…':'Đang tải · '+percent+'%'
  document.querySelector('button').hidden=installing
  document.querySelector('small').textContent=installing?'Planora sẽ tự khởi động lại.':'Bạn có thể hủy trước khi cài đặt.'
 })
})
