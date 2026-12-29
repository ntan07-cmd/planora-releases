import {channelInfo} from '../desktop/channels.mjs'
import {validClient} from '../server/google.mjs'
import fs from 'node:fs'
import {join} from 'node:path'
import {Script} from 'node:vm'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('..',import.meta.url)))
const platform=process.argv[2],win=platform==='win32'
if(!['win32','darwin'].includes(platform))throw Error('Cần win32 hoặc darwin')
const info=channelInfo(process.env.PLANORA_CHANNEL||'dev',JSON.parse(fs.readFileSync('package.json','utf8')).version,Number(process.env.PLANORA_BUILD||0))
const dest=join('stage',platform,'app')
const read=p=>fs.readFileSync(p,'utf8')
for(const dir of ['public','desktop','server'])fs.mkdirSync(join(dest,dir),{recursive:true})
const put=(path,bytes)=>fs.writeFileSync(join(dest,path),bytes)
if(info.channel==='dev')put('demo.html',read('Planora-Island.html'))
else fs.rmSync(join(dest,'demo.html'),{force:true})
const neutral=s=>s.replaceAll('trên Mac','trên máy').replaceAll('trên máy chủ trên máy','trên máy').replaceAll('⌘','Ctrl')
for(const dir of ['server','desktop'])for(const p of fs.readdirSync(dir)){
 if(!/\.(mjs|cjs)$/.test(p))continue
 const path=join(dir,p)
 put(path,neutral(read(path)))
}
let s=read('public/index.html')
function swap(a,b){
 const i=s.indexOf(a)
 if(i<0)throw Error(a)
 s=s.slice(0,i)+b+s.slice(i+a.length)
}
function replaceArea(a,b,str){
 const i=s.indexOf(a),j=s.indexOf(b,i)
 if(i<0||j<0)throw Error(a)
 s=s.slice(0,i)+str+'\n'+s.slice(j)
}
swap("night=!night;paintTheme()", "night=!night;desk.appearance({night,season,flower});paintTheme()")
swap("function applySeason(){", "function applySeason(){desk.appearance({night,season,flower});")

swap("Khóa được giữ trong bộ nhớ máy chủ trong phiên này.","Khóa ghi nhớ được hệ điều hành mã hóa và không nằm trong bản sao lưu.")
swap('</style>',read('desktop/client.css')+'</style>')
swap('  token=r.token\n  enter(r.data','  token=r.token\n  connectAccount(r)\n  enter(r.data')
swap("  status:async()=>","  profile:()=>call('status'),signin:async(path,username,password)=>begin(await call(path,{username,password})),\n  status:async()=>")
swap("frame({password,rev:session?.rev||0},[file])","frame({password,username:profileName||'Planora',rev:session?.rev||0},[file])")
replaceArea('async function auth(){','const navItems=',read('desktop/client.js')+'\nfunction auth(){return desktopLogin()}')
swap(" case 'login':return auth()",` case 'login':return auth()
 case 'recover':return desktopLogin(true)
 case 'recoverCode':return recoverForm()
 case 'homepage-file':return choosePage()
 case 'lock-planora':return lockDesktop()
 case 'update-planora':closeModal();return desk.check()`)
swap("  <hr>\${line('leave'",`  \${!session.demo?line('lock-planora','LockKeyhole','Khóa ngay'):''}
  <hr>\${line('leave'`)
swap("\${button('leave',demo?",`<section class="configGroup"><h3>Planora · v\${desk.version}</h3>
 \${button('homepage-file',activated?'Thay trang chủ':'Dùng trang chủ riêng (HTML)','Upload','popLine')}
 \${button('update-planora','Kiểm tra cập nhật','Download','popLine')}
 \${!demo?button('lock-planora','Khóa ngay','LockKeyhole','popLine'):''}</section>
 \${button('leave',demo?`)
swap('\nhomepage()\n','\nbootPlanora().catch(error)\n')
{
 swap('else forest(c,night,season,flower)','else {forest(c,night,season,flower);drawing[season+flower+night]=c}')
 swap('function homepage(){','function homepage(){if(!islandProfile)return windowsHome()')
 swap("document.title='Minh An — Design & Code'","document.title=islandProfile.name+' — Design & Code'")
 swap('<b>Minh An</b></a>','<b>${clean(islandProfile.name)}</b></a>')
 swap('<h1>Minh An<span>','<h1>${clean(islandProfile.name)}<span>')
 swap('Mình thiết kế giao diện và phát triển ứng dụng web.','${clean(islandProfile.headline)}')
 swap(' TP. Hồ Chí Minh <i>', ' ${clean(islandProfile.city)} <i>')
 replaceArea("const info=[['Mình là An'", " ['Thiết kế'", "const info=[['Mình là '+clean(islandProfile.short),clean(islandProfile.description),'MapPin',clean(islandProfile.city),'GraduationCap',clean(islandProfile.major)],")
 swap("T('STUDY',","T(islandProfile?.school||'STUDY',")
 swap("myLook().name||'Minh An',shortName=()=>myLook().name||'An'","myLook().name||islandProfile?.name||accountName(),shortName=()=>myLook().name||islandProfile?.short||accountName()")
 s=s.replaceAll('<b>Minh An</b><small>', '<b>\${clean(accountName())}</b><small>')
 swap('Minh An – Thiết kế và lập trình tại TP. Hồ Chí Minh.','Planora')
 s=neutral(s).replaceAll('Minh An','Planora').replaceAll(' — Design & Code</title>','</title>')
 if(!win)s=s.replaceAll('Ctrl','⌘')

}
if(info.channel!=='stable')s=s.replace('Planora · v',info.productName+' · v')
new Script(s.split('<script>')[1].split('</script>')[0])
put('public/index.html',s)
// The Google client is added while building. For a desktop app Google does not treat these values as secret.
const google=process.env.PLANORA_GOOGLE_ID?{google:{id:process.env.PLANORA_GOOGLE_ID.trim(),secret:(process.env.PLANORA_GOOGLE_SECRET||'').trim()}}:{}
if(google.google&&!validClient(google.google))throw Error('PLANORA_GOOGLE_ID hoặc PLANORA_GOOGLE_SECRET không đúng dạng.')
put('package.json',JSON.stringify({...info,...google,type:'module',main:'desktop/main.mjs',edition:platform}))
if(fs.existsSync('assets/icon.png'))fs.copyFileSync('assets/icon.png',join(dest,'icon.png'))
console.log(dest)
