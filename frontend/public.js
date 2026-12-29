const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s)),root=$('#root'),modal=$('#modal')
const I=(n,s=19)=>`<svg class="ico" width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${paths[n]||paths.File}</svg>`
const logo=`<svg viewBox="0 0 44 40" class="logo" aria-hidden="true"><g transform="translate(22 20)" fill="currentColor"><path d="M-2 -19 -19 -2 -10 -2 0 -12Z" fill="var(--green)"/><path d="M19 -2 2 -19 2 -10 12 0ZM2 19 19 2 10 2 0 12ZM-19 2 -2 19 -2 10 -12 0Z"/><circle r="3.3" fill="var(--green)"/></g></svg>`
const clean=s=>String(s??'').replace(/[&<>"']/g,t=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[t]))
function button(action,label,icon='',cls='btn',attr=''){return `<button type="button" data-do="${action}" class="${cls}" ${attr}>${icon?I(icon):''}${label}</button>`}
const ib=(a,n,t,cl='')=>button(a,'',n,'ib '+cl,`title="${clean(t)}" aria-label="${clean(t)}"`)
const vnClock=new Intl.DateTimeFormat('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',hourCycle:'h23',hour:'2-digit',minute:'2-digit',second:'2-digit'})
let night=false,quiet=matchMedia('(prefers-reduced-motion:reduce)').matches,sound=null,sceneWatch, frame=0,audioInterval
try{night=localStorage.getItem('nt-skin')==='night'}catch{}
function paintTheme(){
 document.documentElement.dataset.theme=night?'dark':'light'
 $$('[data-do="theme"]').forEach(b=>{b.innerHTML=I(night?'Sun':'Moon',20);b.title=b.ariaLabel=night?'Chế độ sáng':'Chế độ tối'})
}
const themeBtn=()=>ib('theme','Moon','Chế độ tối','theme')
function setTheme(){
 night=!night;paintTheme();if(session&&view==='homebase')render()
 try{localStorage.setItem('nt-skin',night?'night':'light')}catch{}
 if($('#wild')){scenery();renderForest(true);}
}
function homepage(){
 document.body.className='home'
 document.title='Minh An — Design & Code'
 root.innerHTML=`<main id="top" class="tourPath">
 <section class="landing">
 <div class="climate" aria-hidden="true"><i></i><i></i><i></i></div><canvas aria-hidden="true" id="wild"></canvas><header class="wrap topbar">
 <a class="brand" href="#top" data-tour="0">${logo}<b>Minh An</b></a>
 <nav class="hnav" aria-label="Tham quan">${tourKeys.map((k,i)=>'<a href="#'+k+'" data-tour="'+i+'">'+tourNames[i]+'</a>').join('')}</nav>
 <div class="actions">${themeBtn()}${button('login','Đăng nhập','LockKeyhole','btn solid sign') }${ib('menu','Menu','Điều hướng','burger')}</div></header>
 <div class="wrap centerstage"><div class="narrative"><div class="intro chapter">
 <div class="hi"><i></i>Xin chào, mình là</div>
 <h1>Minh An<span>.</span></h1><div class="occupation">Designer <span>&amp;</span> Developer</div>
 <p>Mình thiết kế giao diện và phát triển ứng dụng web.</p>
 <a class="btn solid explore" href="#about" data-tour="1">${I('ArrowDown',19)}Khám phá thêm</a>
 </div>
 ${tourCopy()}</div><div class="world">
 <div class="orbit"></div><div class="aura"></div><div class="shadow"></div>
 <svg class="birds" viewBox="0 0 1000 930" aria-hidden="true">${[[68,258,1],[124,218,.65],[88,193,.44],[780,137,.55],[826,160,.86],[882,119,.47]].map(([x,y,k])=>`<path transform="translate(${x} ${y}) scale(${k}) rotate(-10)" d="M-18 -7Q-4 -8 0 0Q5 -9 18 -9Q5 -5 0 5Q-7 -4 -18 -7" fill="currentColor"/>`).join('')}</svg>
 <div class="drift"><canvas id="bedrock" class="terrain" aria-hidden="true"></canvas><canvas id="garden" class="terrain" aria-hidden="true"></canvas><canvas id="island" width="1500" height="1395" tabindex="0" role="slider" aria-valuemin="0" aria-valuemax="360" aria-label="Kéo hoặc dùng phím trái, phải để xoay đảo"></canvas>
 <canvas id="hedge" class="terrain" aria-hidden="true"></canvas><canvas id="drops" width="800" height="744" aria-hidden="true"></canvas>
 </div>
 <div class="pin design"><svg viewBox="0 0 160 85" aria-hidden="true"><path d="M 2 2 H 84 L 152 77"/><circle cx="152" cy="77" r="6"/></svg><a href="#design" data-tour="2">${I('PenTool',17)}Design</a></div>
 <div class="pin code"><svg viewBox="0 0 160 85" aria-hidden="true"><path d="M 158 2 H 85 L 8 77"/><circle cx="8" cy="77" r="6"/></svg><a href="#code" data-tour="3">${I('CodeXml',19)}Code</a></div>
 <div class="rotater">${ib('turn:-35','ChevronLeft','Xoay đảo sang trái','flat') }<button data-do="turn:0" title="Đặt lại góc nhìn" aria-label="Đặt lại góc nhìn"><span class="compassline">${I('Rotate3D',17)}</span><b class="camangle">360°</b></button>${ib('turn:35','ChevronRight','Xoay đảo sang phải','flat')}</div>
 </div><span class="tourcount">01 / 04</span></div>
 <div class="wrap bottomline"><div class="local">${I('MapPin',17)} TP. Hồ Chí Minh <i></i><time>${vnClock.format(new Date())}</time></div>
 <div class="seasons"></div>
 <div class="actions">${button('sound','<span>Âm thanh</span><em></em>','','sound','aria-pressed="false" aria-label="Âm thanh"') }${ib('motion',quiet?'Play':'Pause',quiet?'Tiếp tục chuyển động':'Tạm dừng chuyển động','motion')}</div>
 </div><div class="progress-scroll"></div></section>
 </main>`
 heading=27;progress=0;paintTheme();enableScroll();applySeason();animateScene()
 sceneWatch=new ResizeObserver(()=>{measureTour();scenery();scheduleTour()});sceneWatch.observe($('.landing'))
 prepareSurfaces(trip)
 document.documentElement.classList.toggle('still',quiet)
}
let drawing={}
function scenery(){
 const c=$('#wild')
 if(!c)return
 const w=c.clientWidth,h=c.clientHeight, g=c.getContext('2d')
 const tone=season+flower+night
 // A mobile address-bar resize only stretches the distant scenery.
 if(c.dataset.tone===tone&&c.dataset.w==w&&Math.abs(c.dataset.h-h)<h*.21)return
 c.dataset.tone=tone;c.dataset.w=w;c.dataset.h=h
 const dpr=Math.min(1.35,devicePixelRatio,2048/Math.max(1,w,h))
 c.width=w*dpr;c.height=h*dpr;g.scale(dpr,dpr)
 let k=439
 const rnd=()=>{k=k*16807%2147483647;return k/2147483647}
 function fog(x,y,a,b,rgb,opacity){
   g.save();g.translate(x,y);g.scale(a,b);let l=g.createRadialGradient(0,0,0,.04,0,0,1)
   l.addColorStop(0,'rgba('+rgb+','+opacity+')');l.addColorStop(1,'rgba('+rgb+',0)');g.fillStyle=l;g.fillRect(-1,-1,2,2);g.restore()
 }
 const rgb=night?'65,138,140':'255,255,255'
 if(night)for(let n=0;n<w*.3;n++){g.fillStyle='rgba(236,255,245,'+rnd()*.7+')';g.fillRect(rnd()*w,rnd()*h,.5+rnd()*1.2,1.3)}
 for(let i=0;i<22;i++){
    const x=w*(.28+rnd()*.82),y=h*(.07+rnd()*.83)
    for(let n=0;n<12;n++)fog(x+80*rnd(),y+20*rnd(),(24+rnd()*90),12+rnd()*32,rgb,night?.018:.13)
 }
 for(let j=0;j<5;j++){
   const gcol=night?({autumn:'114,61,42',winter:'60,99,122',spring:'105,65,90'}[season]||'25,94,88'):({spring:flower==='peach'?'143,104,131':'136,133,65',winter:'88,129,165',autumn:'186,104,46'}[season]||'40,129,110'),amp=h*.16
   const f=g.createLinearGradient(0,h*.59,0,h)
   f.addColorStop(0,'rgba('+gcol+',.29)');f.addColorStop(.66,'rgba('+gcol+','+(.11+j*.021)+')');f.addColorStop(1,'rgba('+gcol+',0)')
   g.fillStyle=f;g.beginPath();g.moveTo(0,h)
   const a=rnd()*7
   for(let x=0;x<w+3;x+=1){
     let t=x/w,edge=Math.pow(Math.abs(t-.48)*1.91,3)
     let y=h*(.84+j*.03)-amp*(edge*1.25+Math.sin(t*17+a)*.2+Math.cos(t*34+a)*.11+Math.sin(t*80+a)*.05+Math.sin(t*117+a)*.025+rnd()*.025)
     g.lineTo(x,y);if(rnd()<.18)g.lineTo(x,y-rnd()*(j+1)*2.5)
   }g.lineTo(w,h);g.fill()
   for(let n=0;n<11;n++)fog(w*rnd(),h*(.72+rnd()*.26),w*.21,h*.12,rgb,night?.026:.19)
 }
}
function animateScene(){
 cancelAnimationFrame(frame)
 let c=$('#drops'), world=$('.world');if(!c)return
 let g=c.getContext('2d');g.setTransform(.8,0,0,.8,0,0)
 let x=0,y=0,u=0,v=0,stamp=-1
 $('.landing').onpointermove=e=>{x=(e.clientX/innerWidth-.5)*19;y=(e.clientY/innerHeight-.5)*13}
 function animate(t){
   if(!c.isConnected||quiet)return
   frame=requestAnimationFrame(animate)
   if(t-stamp<15)return;stamp=t
   if(Math.abs(x-u)+Math.abs(y-v)>.12){
    u+=(x-u)*.09;v+=(y-v)*.09;world.style.setProperty('--dx',u.toFixed(2)+'px');world.style.setProperty('--dy',v.toFixed(2)+'px')
   }
   g.clearRect(0,0,1000,930)
   if(cascade?.factor>0)for(let i=0;i<95;i++){
     let a=(t*(.00073+i%7*.000045)+i*.121)%1,z=cascade.x+cascade.w*((i*97)%65/65-.5)+9*a
     g.fillStyle='rgba(255,255,255,'+(.93*(1-a))+')';g.fillRect(z,cascade.y+225*a*a,1+i%3,3+16*a)
   }
   for(let i=0;i<42;i++){
     let a=t*.0005+i,b=(i*293)%920
     g.fillStyle=night?'#c7ff95':'#fff';g.globalAlpha=.5+.43*Math.sin(a);g.beginPath();g.arc(b+Math.cos(a)*26,150+i*267%620+Math.sin(a)*16,1+i%3,0,Math.PI*2);g.fill()
   }g.globalAlpha=1;airTraffic(g,t);weather(g,t)
 }frame=requestAnimationFrame(animate)
}
function toggleSound(){
 const b=$('.sound')
 if(sound){clearInterval(audioInterval);sound.close();sound=null;b?.setAttribute('aria-pressed','false');return}
 let a=sound=new AudioContext(),gain=a.createGain(),filter=a.createBiquadFilter(),buf=a.createBuffer(1,a.sampleRate*4,a.sampleRate)
 const d=buf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1
 let n=a.createBufferSource();n.buffer=buf;n.loop=true;filter.frequency.value=520;n.connect(filter).connect(gain).connect(a.destination)
 gain.gain.value=0;gain.gain.linearRampToValueAtTime(.085,a.currentTime+1.7);n.start()
 const chord=()=>{let t=a.currentTime,o=a.createOscillator(),e=a.createGain();o.frequency.value=[196,246.94,293.66,369.99,440,587.33][Math.floor(Math.random()*6)]
 e.gain.value=0;e.gain.linearRampToValueAtTime(.03,t+.8);e.gain.exponentialRampToValueAtTime(.0001,t+5);o.connect(e).connect(a.destination);o.start();o.stop(t+5)}
 chord();audioInterval=setInterval(chord,2450);b.setAttribute('aria-pressed','true')
}
