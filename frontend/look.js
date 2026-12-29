/* Personal look, gift packs for other people, special days and the first steps */
let lookTab='mine',lookDraft=null,giftDraft=null
const momentIcons=['Heart','Cake','Star','Plane','Trophy','GraduationCap','House','Gift','PartyPopper']
const lookOps=new Set('look lookTab lookSet lookNav lookMove lookCard lookPick lookClear lookSave lookReset lookDrop gift giftOpen giftSave giftMoment giftSend packOpen letter giftUndo giftFull homeOff style calmMore adminOff photoAdd photoDrop wishAdd wishDrop moments moment guide startPick startDone'.split(' '))
const lookPage=()=>['Giao diện','Palette']
const myLook=()=>data?.look||{}
const fullName=()=>myLook().name||'Minh An',shortName=()=>myLook().name||'An'
const helloWord=l=>greetNow(l)
const navList=(l=myLook())=>['homebase',...(l.nav||sectionIds)]
const cardOn=(id,l=myLook())=>!l.cards?.includes(id)
const faceArt=(l=myLook())=>l.avatar?`<img src="${l.avatar}" alt="" width="38" height="38">`:profileArt()

function applyLook(l=myLook()){
 const body=document.body
 if(l.accent)body.style.setProperty('--tone',safeTone(l.accent));else body.style.removeProperty('--tone')
 if(session&&l.style)body.dataset.style=l.style;else delete body.dataset.style
 body.dataset.corner=l.corner||''
 document.documentElement.dataset.text=l.text||''
}
const coverStyle=l=>l.scene==='cover'&&l.cover?`style="background-image:url('${l.cover}')"`:''
const heroClass=l=>l.scene==='cover'&&l.cover?'covered':l.scene==='plain'?'plainScene':''

/* Editor. Both "mine" and a gift edit a draft, shown live in the preview, and nothing is stored until saved. */
const draftLook=()=>giftDraft?giftDraft.look:lookDraft
function startLook(){lookDraft??=structuredClone(myLook())}
const lookChanged=()=>!!lookDraft&&JSON.stringify(lookDraft)!==JSON.stringify(myLook())
function lookHeading(){
 if(giftDraft)return ['Soạn riêng cho một người, rồi gửi tệp',button('lookTab:people','Quay lại','ChevronLeft')+button('giftSave','Lưu lại','Check')+primary('giftSend','Tạo tệp tặng','Gift')]
 if(lookTab==='people'&&isAdmin())return ['Mỗi người một trang chủ do bạn soạn',button('packOpen','Mở tệp .planora','Upload')+primary('gift','Soạn cho một người','Gift')]
 return ['Không gian này theo ý bạn',primary('lookSave','Lưu giao diện','Check')]
}
const choice=(key,list,now)=>`<div class="segments">${list.map(([v,n])=>button('lookSet:'+key+':'+v,n,'',(now||'')===v?'active':'',`aria-pressed="${(now||'')===v}"`)).join('')}</div>`
function lookPreview(l,who){
 const name=l.name||who||shortName(),items=navList(l)
 if(l.style)return `<div class="stageStyle" aria-label="Xem trước">${styleDrawing(l.style)}</div>`
 return `<div class="lookStage" ${l.accent?`style="--tone:${safeTone(l.accent)}"`:''} data-corner="${l.corner||''}" aria-label="Xem trước">
 <div class="stageNav">${logo}<b>${clean(name)}</b><span>${items.map((k,i)=>`<i class="${i?'':'on'}">${I(navItems[k][1],14)}</i>`).join('')}</span><em>${faceArt(l)}</em></div>
 <div class="stageHero ${heroClass(l)}" ${coverStyle(l)}>${heroClass(l)?'':panorama()}<div><small>${dateLong(today())}</small><strong>${clean(helloWord(l))} ${clean(name)}<span>.</span></strong>${l.line?`<p class="own">${clean(l.line)}</p>`:''}<p>Bạn còn 2 việc cần hoàn thành hôm nay.</p><u>${I('Plus',13)}Thêm việc</u></div></div>
 <div class="stageCards">${Object.entries(homeCards).filter(([k])=>cardOn(k,l)).map(([,n])=>`<div>${n}</div>`).join('')||'<div>Chỉ có phần mở đầu</div>'}</div></div>`
}
/* The page a gift sets up, as the receiver sees it before sign-in */
const homePreview=h=>`<div class="lookStage homeStage" ${h.accent?`style="--tone:${safeTone(h.accent)}"`:''} data-corner="${h.corner||''}" aria-label="Xem trước trang chủ">${homeArt(h,{name:h.name||'bạn',moments:h.days||[],actions:`<u>${I('ArrowRight',13)}Đăng nhập</u>`})}</div>`
const draftHome=()=>homeOf({look:giftDraft.look,to:giftDraft.name||'bạn',from:giftDraft.from,letter:giftDraft.letter,moments:data.moments.filter(m=>giftDraft.moments.includes(m.id))})
const nudge=(a,i,t,off)=>button(a,'',i,'ib flat',`title="${t}" aria-label="${t}" ${off?'disabled':''}`)
const pickRow=(kind,title,hint,on)=>`<div class="pickRow">${on?`<img src="${on}" alt="" class="${kind}">`:`<span class="${kind}">${I(kind==='avatar'?'UserRound':'Image',20)}</span>`}<div><b>${title}</b><small>${hint}</small></div>${button('lookPick:'+kind,on?'Đổi ảnh':'Chọn ảnh','Upload')}${on?ib('lookClear:'+kind,'Trash2','Bỏ ảnh','flat'):''}</div>`
const corners=l=>`<div class="field"><span>Góc khung</span>${choice('corner',[['sharp','Vuông'],['','Mềm'],['round','Tròn']],l.corner)}</div>`
function tones(l){
 const hues=habitHues,custom=l.accent&&!hues.includes(l.accent)
 return `<div class="field"><span>Màu chủ đạo</span><div class="toneRow">${button('lookSet:accent:',giftDraft?'Mặc định':l.style?'Theo phong cách':'Theo từng mục','','toneAuto '+(l.accent?'':'on'),`aria-pressed="${!l.accent}"`)}${hues.map(h=>`<button data-do="lookSet:accent:${h}" class="${l.accent===h?'on':''}" style="--hue:${h}" aria-label="Màu ${h}" aria-pressed="${l.accent===h}"></button>`).join('')}<label class="${custom?'on':''}" title="Màu khác" style="--hue:${custom?l.accent:'#888888'}"><input type="color" data-look="accent" aria-label="Màu khác" value="${l.accent||'#13805d'}">${I('Plus',14)}</label></div><small>Màu quá nhạt sẽ được làm đậm vừa đủ để chữ trên nút luôn đọc rõ.</small></div>`
}
function lookEditor(l){
 const shown=l.nav||sectionIds
 if(giftDraft)return homeEditor(l)+card(glyphHead('Palette','Màu và khung','#8055ce'),tones(l)+corners(l)+(l.cover?pickRow('cover','Ảnh bìa cũ','Dùng khi chưa thêm ảnh nào.',l.cover):''))
 return card(glyphHead('LayoutDashboard','Phong cách','#3273e0'),stylePicker(styleOf(l),k=>'lookSet:style:'+(k==='classic'?'':k)))+card(glyphHead('Palette','Màu và khung','#8055ce'),
  `${tones(l)}
  <div class="lookPair">${corners(l)}<div class="field"><span>Cỡ chữ</span>${choice('text',[['small','Nhỏ'],['','Vừa'],['large','Lớn']],l.text)}</div></div>`)+
 card(glyphHead('Image','Phần mở đầu','#c7812b'),
  `${l.style?'':`<div class="field"><span>Khung cảnh ở Tổng quan</span>${choice('scene',[['','Đảo bốn mùa'],['cover','Ảnh bìa'],['plain','Màu trơn']],l.scene==='island'?'':l.scene)}</div>`}
  ${pickRow('cover','Ảnh bìa','JPG, PNG hoặc WebP. Ảnh được thu nhỏ và lưu cùng dữ liệu.',l.cover)}${pickRow('avatar','Ảnh đại diện','Hiện ở góc phải thanh mục.',l.avatar)}
  <div class="lookPair"><label>Lời chào<input data-look="hello" maxlength="24" value="${clean(l.hello||'')}" placeholder="Chào"></label><label>Tên hiển thị<input data-look="name" maxlength="48" value="${clean(l.name||'')}" placeholder="${giftDraft?'Tên người nhận':clean(shortName())}"></label></div>
  <label>Dòng dưới lời chào<input data-look="line" maxlength="160" value="${clean(l.line||'')}" placeholder="Ví dụ: Mỗi ngày một bước nhỏ"></label>`)+
 card(glyphHead('LayoutDashboard','Mục và thẻ','#3273e0'),
  `<div class="lookPair top"><div class="field"><span>Thanh mục</span><div class="orderList">${[...shown,...sectionIds.filter(k=>!shown.includes(k))].map(k=>{const on=shown.includes(k),i=shown.indexOf(k);return `<div class="${on?'':'off'}">${I(navItems[k][1],17)}<b>${navItems[k][0]}</b>${on?nudge('lookMove:'+k+':-1','ChevronUp','Đưa '+navItems[k][0]+' lên trước',!i)+nudge('lookMove:'+k+':1','ChevronDown','Đưa '+navItems[k][0]+' ra sau',i===shown.length-1):''}${ib('lookNav:'+k,on?'Eye':'EyeOff',(on?'Ẩn ':'Hiện ')+navItems[k][0],'flat')}</div>`}).join('')}</div></div>
  <div class="field"><span>Thẻ ở Tổng quan</span><div class="orderList">${Object.entries(homeCards).map(([k,n])=>`<div class="${cardOn(k,l)?'':'off'}"><b>${n}</b>${ib('lookCard:'+k,cardOn(k,l)?'Eye':'EyeOff',(cardOn(k,l)?'Ẩn ':'Hiện ')+n,'flat')}</div>`).join('')}</div></div></div>
  <small>Mục đã ẩn vẫn còn dữ liệu và vẫn mở được bằng Tìm nhanh.</small>`)
}
function look(){
 startLook();if(!isAdmin()){giftDraft=null;lookTab='mine'}
 const admin=isAdmin(),nav=!admin?'':`<div class="finNav growNav">${[['mine','Của tôi','UserRound'],['people','Người đặc biệt','Gift']].map(([k,n,i])=>button('lookTab:'+k,n+(k==='people'&&data.gifts.length?`<b>${data.gifts.length}</b>`:''),i,(giftDraft?'people':lookTab)===k?'picked':'',`aria-pressed="${(giftDraft?'people':lookTab)===k}"`)).join('')}</div>`
 if(admin&&!giftDraft&&lookTab==='people')return nav+peoplePage()
 const l=draftLook(),mine=!giftDraft
 const head=mine?'':card(glyphHead('Gift','Người nhận','#cf4d7c'),`<div class="lookPair"><label>Tên người nhận<input data-gift="name" maxlength="48" value="${clean(giftDraft.name)}" placeholder="Lan"></label><label>Người tặng<input data-gift="from" maxlength="48" value="${clean(giftDraft.from)}" placeholder="Tên của bạn"></label></div>
  <label>Lời nhắn<textarea data-gift="letter" rows="4" maxlength="3000" placeholder="Hiện khi người nhận mở gói. Có thể để trống.">${clean(giftDraft.letter)}</textarea></label>
  <div class="field"><span>Ngày đặc biệt gửi kèm</span><div class="pickMoments">${data.moments.map(m=>{const on=giftDraft.moments.includes(m.id);return button('giftMoment:'+m.id,clean(m.name),on?'Check':m.icon,'linkChip '+(on?'on':''),`aria-pressed="${on}"`)}).join('')}${button('moment','Thêm ngày','Plus','linkChip')}</div></div>`)
 return nav+`<div class="lookLayout"><div class="stack">${head}${lookEditor(l)}</div><div class="lookView"><section class="panel lookSide"><div class="spread cardhd"><h3>${glyphHead('Eye','Xem trước')}</h3>${mine&&lookChanged()?'<span class="countLabel">Chưa lưu</span>':''}</div><div id="lookPreview">${mine?lookPreview(l):homePreview(draftHome())}</div>
 ${mine?`${globalThis.planora?.look&&!myLook().home?check('welcomeLook','Dùng màu, ảnh và lời chào này ở trang chủ trước khi đăng nhập',welcomeLook?.show):''}<div class="actionGrid">${lookChanged()?button('lookDrop','Bỏ thay đổi','Undo2'):''}${button('lookReset','Về giao diện gốc','RotateCcw')}${myLook().home?button('homeOff','Bỏ trang chủ riêng','House'):''}${admin?button('adminOff','Tắt chế độ quản trị','KeyRound'):''}</div>`:button('giftFull','Xem toàn màn hình','Maximize2','btn full')+'<p class="sideNote">Đây là trang chủ trước khi đăng nhập. Người nhận bấm đúp vào tệp là có, và không thấy phần soạn này. Phần sau đăng nhập do họ tự chọn trong Cài đặt.</p>'}</section></div></div>`
}
function peoplePage(){
 return data.gifts.length?`<div class="giftGrid">${data.gifts.map(g=>`<section class="panel giftCard" ${g.look.accent?`style="--tone:${safeTone(g.look.accent)}"`:''}><button data-do="giftOpen:${g.id}" class="giftTop ${homePhotos(g.look).length?'covered':''}" ${homePhotos(g.look).length?`style="background-image:url('${homePhotos(g.look)[0]}')"`:''} aria-label="Sửa giao diện của ${clean(g.name)}"><strong>${clean(greetNow(g.look))} ${clean(g.name)}.</strong></button>
 <div class="spread"><div><b>${clean(g.name)}</b><small>${g.letter?'Có lời nhắn':'Chưa có lời nhắn'}${g.moments.length?' · '+g.moments.length+' ngày đặc biệt':''}</small></div>${ib('delete:gifts:'+g.id,'Trash2','Xóa giao diện của '+clean(g.name),'flat')}</div><div class="row">${button('giftOpen:'+g.id,'Sửa','Pencil')}${button('giftSend:'+g.id,'Tạo tệp','Gift')}</div></section>`).join('')}</div>`
 :`<section class="panel">${nothing('Gift','Soạn trang chủ riêng cho người bạn quý','Chọn bố cục, ảnh, lời chào và lời nhắn. Planora tạo một tệp nhỏ để bạn gửi cho họ.')}<div class="row" style="justify-content:center">${button('gift','Soạn cho một người','Gift')}</div></section>`
}
document.addEventListener('input',e=>{
 const el=e.target,key=el.dataset?.look
 if(!session||view!=='look'||!key&&!el.dataset?.gift)return
 if(key){const l=draftLook(),v=el.value;if(v.trim())l[key]=v;else delete l[key]}else giftDraft[el.dataset.gift]=el.value
 showLookPreview()
})
const showLookPreview=()=>$('#lookPreview').innerHTML=giftDraft?homePreview(draftHome()):lookPreview(draftLook())
document.addEventListener('change',e=>{
 if(session&&view==='look'&&e.target.dataset?.look==='accent')return render()
 if(e.target.name==='welcomeLook')saveWelcome(e.target.checked?homePart(myLook()):null).then(()=>toast(e.target.checked?'Trang chủ sẽ dùng giao diện này':'Trang chủ trở về mặc định')).catch(error)
})
function pickImage(kind){
 const el=document.createElement('input');el.type='file';el.accept='image/png,image/jpeg,image/webp'
 el.onchange=async()=>{
  try{
   const l=draftLook(),url=await shrinkImage(el.files[0],kind)
   if(!session||view!=='look'||l!==draftLook())return
   if(kind==='photo'){const all=[...(l.photos||[]),url];if(all.length>6)return;l.photos=all}else l[kind]=url
   if(kind==='cover')l.scene='cover';render()
  }catch{error(Error('Chưa đọc được ảnh này. Hãy thử tệp JPG, PNG hoặc WebP khác.'))}
 }
 el.click()
}
async function shrinkImage(file,kind){
 if(!file||file.size>40*1024*1024)throw Error()
 const img=await createImageBitmap(file),face=kind==='avatar',wide=kind==='photo'?1280:1600,max=face?80000:kind==='photo'?170000:600000
 let [w,h]=face?[192,192]:[wide,wide*img.height/img.width]
 if(!face){const k=Math.min(1,img.width/wide,wide*.75/h);w=Math.round(w*k);h=Math.round(h*k)}
 for(let i=0;i<12;i++){
  const c=surface(w,h),x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,w,h)
  if(face){const s=Math.min(img.width,img.height);x.drawImage(img,(img.width-s)/2,(img.height-s)/2,s,s,0,0,w,h)}else x.drawImage(img,0,0,w,h)
  const url=c.toDataURL('image/jpeg',.84-i*.05)
  if(url.length<=max)return url
  if(!face){w=Math.round(w*.86);h=Math.round(h*.86)}
 }
 throw Error()
}
/* The desktop shell keeps a small copy for the screen shown before sign-in. */
let welcomeLook=null
const openPart=h=>{if(!h)return null;const {letter,from,...x}=h;return x}
async function saveWelcome(show,pack=null){welcomeLook=await globalThis.planora?.look?.(show||pack?{show:openPart(show),pack}:null)||null}
/* The vault holds the page, so it follows the user to another machine. The copy outside is only for the first screen. */
async function matchHome(){
 if(!globalThis.planora?.look||!session||session.demo||welcomeLook?.pack)return
 const home=openPart(myLook().home),now=welcomeLook?.show
 if(home?JSON.stringify(home)!==JSON.stringify(now):now?.layout)await saveWelcome(home)
}
async function pendingGift(){
 const pack=welcomeLook?.pack,s=session
 if(!s||s.demo)return
 if(!pack)return matchHome()
 await update(d=>mergePack(d,pack),'Đã lưu trang chủ của bạn')
 if(session!==s)return
 lookDraft=null;await saveWelcome(data.look.home);letterDialog()
}

/* Packs */
const packBytes=v=>Uint8Array.from(atob(v),c=>c.charCodeAt(0)),packText=b=>{let s='';for(let i=0;i<b.length;i+=8192)s+=String.fromCharCode(...b.subarray(i,i+8192));return btoa(s)}
async function packKey(code,salt){
 const base=await crypto.subtle.importKey('raw',new TextEncoder().encode(code.normalize('NFC')),'PBKDF2',false,['deriveKey'])
 return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:600000},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])
}
async function sealPack(pack,code){
 if(!code)return JSON.stringify(pack)
 const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12))
 const body=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},await packKey(code,salt),new TextEncoder().encode(JSON.stringify(pack))))
 return JSON.stringify({planora:'look',v:1,locked:true,salt:packText(salt),iv:packText(iv),body:packText(body)})
}
async function unsealPack(box,code){
 let text
 try{const key=await packKey(code,packBytes(box.salt));text=new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:packBytes(box.iv)},key,packBytes(box.body)))}
 catch{throw Error('Mã mở chưa đúng hoặc tệp đã bị sửa.')}
 return openSigned(JSON.parse(text))
}
const isPack=f=>/\.planora$/i.test(f?.name||'')
async function openPack(file){
 if(!isPack(file)||file.size>6*1024*1024)throw Error('Chọn một tệp .planora, tối đa 6 MiB.')
 if(!globalThis.planora?.look)throw Error('Hãy mở tệp này trong ứng dụng Planora.')
 return openText(await file.text(),applyGift)
}
async function openText(text,use){
 let box;try{box=JSON.parse(text)}catch{throw Error('Tệp này không phải giao diện Planora.')}
 if(box?.planora==='admin')return useAdmin(box)
 if(box?.locked!==true)return use(await openSigned(box))
 dialog('Nhập mã mở',`<div class="giftLock">${circleIcon('LockKeyhole','#cf4d7c',26)}<p>Tệp này có mã mở. Hãy hỏi người gửi nếu bạn chưa có mã.</p></div>${input('code','Mã mở','','text','required maxlength="64" autocomplete="off" spellcheck="false" data-first')}`,'Mở',async f=>use(await unsealPack(box,f.code.trim())),'','loginbox')
}
/* A file opened from the desktop is set up at once. It only changes the page before sign-in, and one button takes it back. */
let giftWaiting=false,giftBefore=null
async function takeGift(){
 if(giftWaiting)return
 if(busy||modal.open){
  giftWaiting=true
  const again=()=>setTimeout(()=>{giftWaiting=false;takeGift().catch(error)},350)
  if(modal.open){if($('#err'))$('#err').textContent='Trang chủ mới đã sẵn sàng. Hoàn tất hoặc đóng hộp thoại này để dùng.';modal.addEventListener('close',again,{once:true})}else again()
  return
 }
 const text=await globalThis.planora?.gift?.()
 if(text!=null)await openText(text,applyGift)
}
const letterHTML=h=>h.letter?`<blockquote class="letter">${clean(h.letter)}${h.from?`<cite>${clean(h.from)}</cite>`:''}</blockquote>`:''
/* Before sign-in. A personal HTML home covers the page, so it needs a dialog rather than a short message. */
function giftReady(h){
 closeModal();homepage()
 if(!activated)return toast('Trang chủ của bạn đã sẵn sàng')
 dialog('Trang chủ của bạn',homePreview(h)+'<p>Trang HTML bạn đang dùng vẫn hiện trước. Bỏ trang đó để dùng trang chủ này.</p>','Đã hiểu',async()=>closeModal(),'','packBox')
}
async function applyGift(p){
 const h=homeOf(p),s=session
 if(!s||s.demo)await saveWelcome(h,p)
 if(!s)return giftReady(h)
 await flushNote()
 if(!s.demo){
  giftBefore=welcomeLook?.show||null
  await update(d=>mergePack(d,p),'Trang chủ của bạn đã sẵn sàng')
  if(session!==s)return
  lookDraft=null;await saveWelcome(data.look.home)
 }
 dialog('Trang chủ của bạn',`${homePreview(h)}${letterHTML(h)}<p>Trang này hiện mỗi khi bạn mở Planora, trước khi đăng nhập.</p>`,'Xong',async()=>closeModal(),s.demo?'':button('giftUndo','Hoàn tác','Undo2'),'packBox')
}
async function useAdmin(box){
 const key=await openAdmin(box)
 if(!session)return toast('Hãy đăng nhập rồi mở lại tệp khóa quản trị.')
 if(session.demo)throw Error('Hãy dùng tài khoản của bạn, không phải bản dùng thử.')
 await flushNote();stopNote()
 await update(d=>{d.prefs.admin=key},'Đã bật chế độ quản trị')
 view='look';lookTab='people';giftDraft=null;render()
}
const myLetter=()=>myLook().home?.letter?myLook().home:myLook().letter?myLook():null
function letterDialog(){
 const h=myLetter()
 if(h)dialog('Lời nhắn',letterHTML(h),'','','','packBox')
}
async function keepGift(message){
 const g=giftDraft,row={id:g.id||uid(),name:g.name.trim(),date:g.date||today(),from:g.from.trim(),letter:g.letter.trim(),look:g.look,moments:g.moments.filter(id=>data.moments.some(m=>m.id===id))}
 if(!row.name)throw Error('Nhập tên người nhận trước.')
 if(!g.id&&data.gifts.length>=12)throw Error('Bạn đã soạn 12 giao diện. Hãy xóa một giao diện cũ trước.')
 g.id=row.id;await update(d=>{const i=d.gifts.findIndex(x=>x.id===row.id);if(i<0)d.gifts.push(row);else d.gifts[i]=row},message)
 return row
}
function sendForm(g){
 dialog('Tạo tệp tặng '+clean(g.name),`<p>Planora tạo tệp <b>${clean(packName(g))}</b>. Gửi tệp qua Zalo, email hoặc USB đều được.</p>${input('code','Mã mở (không bắt buộc)','','text','minlength="6" maxlength="64" autocomplete="off" spellcheck="false" data-first')}
 <small>Có mã thì chỉ người biết mã mới mở được. Hãy gửi mã ở một nơi khác với tệp, và giữ lại mã vì Planora không lưu.</small>`,'Tạo tệp',async f=>{
  const pack=readPack({planora:'look',v:1,to:g.name,from:g.from,letter:g.letter,look:homePart({layout:'album',...g.look}),moments:data.moments.filter(m=>g.moments.includes(m.id))})
  const text=await sealPack(await signPack(pack,data.prefs.admin),f.code.trim())
  download(new Blob([text],{type:'application/octet-stream'}),packName(g));giftNote(g,!!f.code.trim())
 },button('close','Hủy'))
}
function giftNote(g,locked){
 const stable=/^\d+\.\d+\.\d+$/.test(globalThis.planora?.version||'')
 const text=`Mình có làm riêng cho ${g.name} một trang chủ Planora.\n1. Cài Planora bản 7.0 trở lên${stable?': https://github.com/ntan07-cmd/planora-releases/releases/latest':'.'}\n2. Tải tệp ${packName(g)} mình gửi kèm, rồi bấm đúp vào tệp.\nApp sẽ tự mở và hiện trang chủ của bạn.${locked?' Mã mở mình gửi riêng.':''}`
 dialog('Đã tạo tệp cho '+clean(g.name),`<p>Gửi tệp <b>${clean(packName(g))}</b> kèm lời nhắn dưới đây. Người nhận chỉ cần bấm đúp vào tệp.</p><label>Lời nhắn gửi kèm<textarea id="giftNote" rows="6" readonly>${clean(text)}</textarea></label>`,'Sao chép lời nhắn',async()=>{$('#giftNote').select();if(!document.execCommand('copy'))throw Error('Chưa sao chép được. Hãy chọn chữ rồi nhấn Ctrl C hoặc ⌘ C.');closeModal();toast('Đã sao chép lời nhắn')},button('close','Xong'),'packBox')
}
const packName=g=>'Planora-'+(docSearch(g.name).replace(/đ/g,'d').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'qua-tang')+'.planora'

/* Special days */
const momentCount=m=>{const f=momentFacts(m,today());return m.kind==='since'&&m.date<=today()?[f.passed.toLocaleString('vi-VN'),'ngày đã qua']:f.left===0?['Hôm nay',f.next.text]:f.left==null?['Đã qua',vnDate(m.date)]:[f.left.toLocaleString('vi-VN'),'ngày nữa']}
function momentNote(m){
 const {next,left}=momentFacts(m,today())
 if(!next)return vnDate(m.date)
 return (m.kind==='since'&&left===0?'Hôm nay tròn '+next.text:(next.text?'Tròn '+next.text+' · ':'')+vnDate(next.date))+(m.lunar?' · '+lunarText(m.date)+' âm':'')
}
const byNearest=()=>data.moments.map(m=>({m,left:momentFacts(m,today()).left??9999})).sort((a,b)=>a.left-b.left).map(x=>x.m)
const momentRow=m=>{const [n,u]=momentCount(m);return `<button class="momentRow" data-do="moment:${m.id}" style="--hue:${m.color}"><span>${I(m.icon,19)}</span><div><b>${clean(m.name)}</b><small>${momentNote(m)}</small></div><strong>${n}<small>${u}</small></strong></button>`}
const momentsCard=()=>data.moments.length?`<section class="panel nextDeck momentDeck"><div class="rowHead"><h3>${glyphHead('Heart','Ngày đặc biệt','#cf4d7c')}</h3>${button('moments','Xem tất cả','ArrowRight','seeMore')}</div><div class="momentGrid">${byNearest().slice(0,3).map(momentRow).join('')}</div></section>`:''
function momentsDialog(){
 dialog('Ngày đặc biệt',`${data.moments.length?`<div class="momentList">${byNearest().map(momentRow).join('')}</div>`:nothing('Heart','Chưa có ngày nào','Sinh nhật, ngày giỗ theo âm lịch, ngày kỷ niệm hoặc đếm ngược tới kỳ thi.')}<div class="actions formend">${primary('moment','Thêm ngày','Plus')}</div>`)
}
function momentForm(id){
 const m=data.moments.find(x=>x.id===id)||{name:'',date:today(),kind:'yearly',lunar:false,color:habitHues[5],icon:'Heart',note:''}
 dialog(id?'Sửa ngày đặc biệt':'Ngày đặc biệt mới',`${titleInput(m.name,'Tên')}${grid(input('date','Ngày bắt đầu hoặc ngày sinh',m.date,'date','required min="1900-02-01" max="2099-12-31"'),select('kind','Cách đếm',m.kind,momentKinds))}
 ${check('lunar','Tính theo âm lịch',m.lunar)}<small id="lunarHint"></small>
 <div class="field"><span>Biểu tượng</span><div class="iconPick">${momentIcons.map(n=>`<label><input type="radio" name="icon" value="${n}" aria-label="${n}" ${n===m.icon?'checked':''}><i>${I(n,18)}</i></label>`).join('')}</div></div>
 <div class="field"><span>Màu</span><div class="huePick">${habitHues.map(c=>`<label style="--hue:${c}"><input type="radio" name="color" value="${c}" aria-label="Màu ${c}" ${c===m.color?'checked':''}><i></i></label>`).join('')}</div></div>
 <label>Ghi chú<textarea name="note" rows="2" maxlength="500">${clean(m.note)}</textarea></label>`,'Lưu ngày',f=>{
  if(!isDay(f.date))throw Error('Chọn ngày hợp lệ.')
  return updateOne('moments',{id:id||uid(),name:f.name.trim(),date:f.date,kind:f.kind,lunar:f.kind==='yearly'&&!!f.lunar,color:f.color,icon:f.icon,note:f.note},'Đã lưu ngày đặc biệt')
 },deleteBtn('moments',id))
 const sync=()=>{const k=$('[name=kind]').value,on=$('[name=lunar]'),d=$('#form [name=date]').value;on.disabled=k!=='yearly';$('#lunarHint').textContent=on.checked&&!on.disabled&&isDay(d)?'Ngày đã chọn là '+lunarText(d,true)+' âm lịch.':''}
 $('#form').addEventListener('change',sync);sync()
}

/* First steps and help */
const purposes={study:['Học tập','GraduationCap',['cal','list','growth','notes','docs']],work:['Công việc','BriefcaseBusiness',['cal','list','goals','notes','docs']],money:['Tiền bạc','Wallet',['finance','goals']],habit:['Thói quen','Flame',['cal','growth','goals']]}
let startPicks=new Set()
function startCard(){
 if(session.demo||data.prefs.started)return ''
 const done=[['newslot','Thêm một lịch hoặc việc','CalendarPlus',data.events.length],['txn:expense','Ghi một khoản chi','ReceiptText',data.transactions.length],['habit','Chọn một thói quen','Flame',data.habits.length],['look','Chọn màu và lời chào','Palette',Object.keys(data.look).some(k=>k!=='home')],...(cloudAPI()?[['recovery','Tạo mã khôi phục','KeyRound',syncInfo?.recovery]]:[])]
 return `<section class="panel nextDeck startDeck"><div class="rowHead"><h3>${glyphHead('Rocket','Bắt đầu','#d9603b')}</h3>${button('startDone','Ẩn thẻ này','X','seeMore plainMore')}</div>
 <div class="startGrid"><div><b>Bạn dùng Planora để làm gì?</b><small>Thanh mục chỉ giữ phần bạn cần. Đổi lại lúc nào cũng được trong Giao diện.</small><div class="row">${Object.entries(purposes).map(([k,[n,i]])=>button('startPick:'+k,n,startPicks.has(k)?'Check':i,'linkChip '+(startPicks.has(k)?'on':''),`aria-pressed="${startPicks.has(k)}"`)).join('')}</div></div>
 <div class="startSteps">${done.map(([a,n,i,ok])=>button(a,`<span>${n}</span>`,ok?'Check':i,'linkChip '+(ok?'on':''))).join('')}${button('guide','<span>Xem hướng dẫn</span>','BookOpen','linkChip')}</div></div></section>`
}
const guideParts=()=>[
 ['Ghi nhanh bằng một câu','Gõ vào ô Trợ lý ở Tổng quan, ví dụ “mai họp nhóm lúc 9h”, “ăn trưa 45k”, “mỗi thứ 2, 4, 6 tập gym 18h”. Bạn luôn được xem lại trước khi lưu.'],
 ['Tìm mọi thứ','Nhấn ⌘K rồi gõ tên lịch, ghi chú, tệp, giao dịch hoặc môn học.'],
 ['Lịch từ nơi khác','Vào Lịch trình, chọn Lịch liên kết để theo dõi Google, Outlook hoặc nhập tệp .ics.'],
 ['Ngày âm, ngày giỗ, sinh nhật','Thêm Ngày đặc biệt và bật Tính theo âm lịch. Planora tự tìm ngày dương mỗi năm và nhắc trước.'],
 ['Tiền bạc','Ghi thu chi, thêm hóa đơn và khoản nợ để thấy số tiền còn dùng được. Có thể nhập sao kê ngân hàng.'],
 ['Đổi phong cách','Vào Cài đặt để chọn một trong 6 phong cách, mỗi phong cách có cách sắp xếp riêng. Mở Giao diện để đổi màu, ảnh, lời chào và ẩn mục không dùng.'],
 ['Giữ dữ liệu an toàn','Dữ liệu được mã hóa trên máy. Vào Cài đặt để tạo mã khôi phục phòng khi quên mật khẩu, và bật đồng bộ Google nếu bạn dùng hai máy. Hãy vẫn sao lưu kèm tệp định kỳ.']]
function guideDialog(){
 dialog('Hướng dẫn nhanh',`<div class="guideList">${guideParts().map(([t,p],i)=>`<details ${i?'':'open'}><summary>${t}${I('ChevronRight',16)}</summary><p>${p}</p></details>`).join('')}</div>`,'','','','newSettings')
}

async function lookAct(op,id,ref){
 if(['gift','giftOpen','giftSend','giftSave','giftMoment','giftFull','photoAdd','photoDrop','wishAdd','wishDrop'].includes(op)&&!isAdmin())return
 const l=draftLook()
 switch(op){
 case 'look':view='look';lookTab='mine';giftDraft=null;window.scrollTo({top:0,behavior:'instant'});break
 case 'lookTab':view='look';lookTab=id;giftDraft=null;window.scrollTo({top:0,behavior:'instant'});break
 case 'lookSet':if(id==='scene'&&ref==='cover'&&!l.cover)return pickImage('cover');if(ref)l[id]=ref;else delete l[id];break
 case 'lookNav':{const now=l.nav||[...sectionIds];l.nav=now.includes(id)?now.filter(k=>k!==id):[...now,id];if(!l.nav.length)return l.nav=now,toast('Giữ lại ít nhất một mục.');if(l.nav.join()===sectionIds.join())delete l.nav;break}
 case 'lookMove':{const now=[...(l.nav||sectionIds)],i=now.indexOf(id),j=i+Number(ref);if(j<0||j>=now.length)return;[now[i],now[j]]=[now[j],now[i]];if(now.join()===sectionIds.join())delete l.nav;else l.nav=now;break}
 case 'lookCard':{const off=l.cards||[],next=off.includes(id)?off.filter(k=>k!==id):[...off,id];if(next.length)l.cards=next;else delete l.cards;break}
 case 'lookPick':return pickImage(id)
 case 'lookClear':delete l[id];if(id==='cover'&&l.scene==='cover')delete l.scene;break
 case 'lookDrop':lookDraft=null;break
 case 'lookSave':{const next=structuredClone(lookDraft);await update(d=>{d.look=next},'Đã lưu giao diện');if(welcomeLook?.show&&!data.look.home)await saveWelcome(homePart(data.look));return}
 case 'lookReset':dialog('Về giao diện gốc?','<p>Màu, ảnh, lời chào và cách sắp xếp mục trở lại ban đầu. Dữ liệu của bạn không đổi.</p>','Về giao diện gốc',async()=>{lookDraft=null;await update(d=>{d.look=d.look.home?{home:d.look.home}:{}},'Đã về giao diện gốc');if(welcomeLook&&!data.look.home)await saveWelcome(null)},button('close','Hủy'));return
 case 'gift':view='look';lookTab='people';giftDraft={name:'',from:myLook().name||'',letter:'',look:{layout:'album'},moments:[]};window.scrollTo({top:0,behavior:'instant'});break
 case 'giftOpen':giftDraft=structuredClone(data.gifts.find(g=>g.id===id));giftDraft.look.layout??='album';window.scrollTo({top:0,behavior:'instant'});break
 case 'giftMoment':giftDraft.moments=giftDraft.moments.includes(id)?giftDraft.moments.filter(x=>x!==id):[...giftDraft.moments,id].slice(-20);break
 case 'giftSave':await keepGift('Đã lưu giao diện của '+giftDraft.name.trim());return
 case 'giftSend':return sendForm(id?data.gifts.find(g=>g.id===id):await keepGift('Đã lưu'))
 case 'giftUndo':closeModal();await undoLast();await saveWelcome(giftBefore);return
 case 'giftFull':dialog('Trang chủ của '+clean(giftDraft.name||'bạn'),homePreview(draftHome()),'','','','fullHome');return
 case 'homeOff':await update(d=>{delete d.look.home},'Đã bỏ trang chủ riêng');lookDraft=null;await saveWelcome(null);render();return
 case 'style':return setStyle(id)
 case 'calmMore':moreCalm=!moreCalm;break
 case 'packOpen':{const el=document.createElement('input');el.type='file';el.accept='.planora';el.onchange=()=>openPack(el.files[0]).catch(error);el.click();return}
 case 'photoAdd':return pickImage('photo')
 case 'photoDrop':l.photos=l.photos.filter((_,i)=>i!==+id);if(!l.photos.length)delete l.photos;break
 case 'wishAdd':return wishForm()
 case 'wishDrop':l.wishes=l.wishes.filter((_,i)=>i!==+id);if(!l.wishes.length)delete l.wishes;break
 case 'adminOff':dialog('Tắt chế độ quản trị?','<p>Phần soạn cho người khác sẽ ẩn đi trên tài khoản này. Các giao diện đã soạn vẫn còn. Mở lại tệp khóa quản trị để bật.</p>','Tắt',async()=>{lookTab='mine';giftDraft=null;await update(d=>{delete d.prefs.admin},'Đã tắt chế độ quản trị')},button('close','Hủy'));return
 case 'letter':return letterDialog()
 case 'moments':return momentsDialog()
 case 'moment':return momentForm(id)
 case 'guide':return guideDialog()
 case 'startPick':{startPicks.has(id)?startPicks.delete(id):startPicks.add(id);const on=new Set([...startPicks].flatMap(k=>purposes[k][2])),nav=sectionIds.filter(k=>on.has(k));await update(d=>{if(nav.length&&nav.length<sectionIds.length)d.look.nav=nav;else delete d.look.nav},'Đã chỉnh thanh mục');lookDraft=null;return}
 case 'startDone':await update(d=>{d.prefs.started=true},'Đã ẩn. Hướng dẫn vẫn nằm trong menu tài khoản.');return
 }
 render()
}
