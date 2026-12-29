import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
import {Script} from 'node:vm'
process.chdir(fileURLToPath(new URL('..',import.meta.url)))
const read=p=>fs.readFileSync(p,'utf8'),file=k=>read('frontend/'+k+'.js')
const names='scene model rules public icons common schedule finance money docs season atelier journey chrome overview growth courses home look styles calendars insights sync dashboard actions notes diagram files calc office media samples app'.split(' ')
const fonts=['Inter_400Regular','Inter_700Bold','SpaceGrotesk_700Bold'].map(f=>'@font-face{font-family:'+f.split('_')[0]+';font-weight:'+f.split('_')[1].slice(0,3)+';src:url(data:font/woff;base64,'+fs.readFileSync('frontend/'+f+'.woff').toString('base64')+') format("woff");font-display:swap}').join('\n')
// Headings on personal home pages. Only the Latin and Vietnamese parts of each font are included.
const ranges={latin:'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122',vietnamese:'U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,U+20AB'}
const homeFonts=['Lora_600','Dancing_700','Nunito_800'].flatMap(f=>Object.entries(ranges).map(([k,r])=>'@font-face{font-family:'+f.split('_')[0]+';font-weight:'+f.split('_')[1]+';src:url(data:font/woff2;base64,'+fs.readFileSync('frontend/'+f+'_'+k+'.woff2').toString('base64')+') format("woff2");font-display:swap;unicode-range:'+r+'}')).join('\n')
const css=fonts+'\n'+homeFonts+'\n'+'base workspace small refresh editor tour shell planner studio frame deck sections growth align look home styles'.split(' ').map(f=>read('frontend/'+f+'.css')).join('\n')
const code=names.map(file).join('\n')
function between(text,a,b){
 const pos=text.indexOf(a),end=b?text.indexOf(b,pos+1):text.length
 if(pos===-1||end<pos)throw Error('Không tìm thấy đoạn mã '+a)
 return text.slice(pos,end)
}
const cut=(k,a,b)=>between(file(k),a,b)
// Generate pure shared logic without loading browser globals on the server.
const domain=[
 '// Generated from the bundled V4 sources by tools/build.mjs.',
 cut('model','const tz=', "let dbPromise").replace(/const enc=.*\n/,''),"const enc=new TextEncoder()",cut('schedule','const kinds=', '\n'),cut('schedule','const clockMinutes=','const periodEnd='),file('rules'),
 cut('finance','const txnKinds=', 'let ai=null'),cut('model','function checkedWorkspace('),
 cut('docs','const docSearch=', '\n'),
 'function assistant(data,fetch){let quickAbort',
 cut('finance','async function requestAI(','async function runAI('),
 cut('dashboard','function quickLocal(','async function quickAdd('),
 'return {quickContext,quickLocal,validQuick,parseQuickAI,requestAI,quickPolicy,arrangeQuick}}',
 'export {signPack,openSigned,openAdmin,adminKey,lookOk,safeTone,momentDates,momentFacts,momentEvents,readPack,mergePack,homeOf,homeOk,appStyles,learnedCats,merchant,monthlyHabits,gradeSummary,courseMark,markNeeded,classEvents,dueEvents,moodLinks,moodStreak,yearReport,splitBill,budgetRouter,routerFormat,assistant,stats,plan,financialInput,checkedWorkspace,monthsBetween,today,emptyData,providers,roots,first,month,lunarOf,nextLunar,holidayOf,fallsOn,occurrencesIn,workItems,repeatText,reminders,habitStats,gradeCard,cardLines,guessCat,categories,catOf,spendByCat,wallets,people,goalPercent,statementColumns,statementItems,toICS,fromICS,weekReview,sample}'
].join('\n')
fs.writeFileSync('server/shared.mjs',domain)
const shell=read('frontend/layout.html').replace('/* CSS */',()=>css)
const wrap=js=>{
 const script='(()=>{"use strict";'+read('assets/vendor.js')+js+'\n})();'
 new Script(script)
 return shell.replace('/* APP */',()=>script)+read('assets/licenses.txt').slice(1)
}
const raw=wrap(code)
let linked=code
function swap(a,b){
 const at=linked.indexOf(a)
 if(at<0)throw Error('Thiếu điểm nối '+a.slice(0,80))
 linked=linked.slice(0,at)+b+linked.slice(at+a.length)
}
// Keep the UI templates and layout. Replace only storage, request handlers
// and factual storage hints in the version served by the local process.
swap(between(linked,'let dbPromise','let data=null'),read('server/browser-adapter.js')+'\n')
swap(between(linked,'   const payload=await seal(s.key','  }else for(const [id,b]'),'   await backend.commit(s,data,next,items)\n')
swap(between(linked,'async function exportData(){','function checkedWorkspace('),'')
swap("if(!crypto.subtle)throw Error();head=await read('head')","head=await backend.status()")
swap(between(linked,'  const salt=head?.salt||'," },'','loginbox')"),"  await backend.open(f.pwd,!!head)\n")
swap('Dữ liệu được lưu trong trình duyệt này.', 'Dữ liệu được lưu trên máy này.')
swap('Dữ liệu mã hóa trong trình duyệt này','Dữ liệu mã hóa trên máy này')
swap("session.demo?'phiên dùng thử':'trình duyệt'","session.demo?'phiên dùng thử':'kho trên máy'")
swap('Trình duyệt này đang chặn lưu trữ hoặc mã hóa. Mở tệp trong cửa sổ Chrome thông thường để dùng dữ liệu riêng.', 'Chưa kết nối được với kho dữ liệu. Hãy kiểm tra máy chủ trên Mac rồi thử lại.')
swap("case 'leave':return leave()", "case 'leave':if(busy)throw Error('Vui lòng chờ lưu xong.');await backend.logout();return leave()")
swap("case 'disconnect':invalidateAI();","case 'disconnect':await backend.disconnect();invalidateAI();")
swap("case 'demo':return enter", "case 'demo':await backend.demo();return enter")
swap('s.demo?file:await seal(s.key,await file.arrayBuffer(),id)','file')
swap('session.demo?f:await seal(session.key,await f.arrayBuffer(),id)','f')
swap('new Blob([await unseal(s.key,await read(f.id),f.id)],{type:f.type})','await backend.file(f)')
swap('new Blob([await unseal(s.key,await read(id),id)],{type:f.type})','await backend.file(f)')
swap('s.demo?blob:await seal(s.key,await blob.arrayBuffer(),id)','blob')
swap('s.demo?b:await seal(s.key,await b.arrayBuffer(),oldid)','b')
swap(between(linked,'async function requestAI(','async function runAI('),'')
swap('let answer=await requestAI(ai,input,ctrl.signal)','let answer=await backend.plan(input,ctrl.signal)')
swap("ai?.key?'Để trống","ai?.hasKey?'Để trống")
swap("Khóa chỉ nằm trong bộ nhớ của tab đến khi đăng xuất.","Khóa được giữ trong bộ nhớ máy chủ trong phiên này.")
swap("kiểm tra mạng và quyền CORS của API","kiểm tra kết nối API")
swap("'Kết nối trợ lý',f=>{","'Kết nối trợ lý',async f=>{")
swap(between(linked,'  let key=f.key.trim()',";closeModal();render();if(ai.auto)queueAI()"),"  ai=await backend.config({...f,url})")
swap(between(linked,'async function parseQuickAI(','function arrangeQuick('),'')
swap(between(linked,'  const remote=quickPolicy(text,base)','  if(fromDialog&&(field'),"  const reply=await backend.quick(text)\n  if(session!==s||originView!==view||originFolder!==folder)return\n  if(reply.actions)return await previewActions(reply,text,s,source,base,fromDialog,field)\n  how=reply.how;items=reply.items||validQuick(quickLocal(text),true)\n")
const app=wrap(linked)
fs.mkdirSync('public',{recursive:true})
fs.writeFileSync('public/index.html',app)
if(process.argv.includes('--hash'))console.log(createHash('sha256').update(raw.replace(/^const logo=.*$/m,'(logo)')).digest('hex'))
if(process.argv.includes('--verify-ui')&&createHash('sha256').update(raw.replace(/^const logo=.*$/m,'(logo)')).digest('hex')!=='15e85986294dfd13759bfbcdf76685122716d32fa2217b2ec8924535527c00c6')throw Error('Gói giao diện khác phiên bản đã duyệt')
if(process.argv.includes('--standalone'))fs.writeFileSync('Planora.html',raw)
console.log('Đã tạo web • CSS SHA-256',createHash('sha256').update(css).digest('hex'))

