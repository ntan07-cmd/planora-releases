let heading=27,manualAngle=0,tracking=null,progress=0,renderedAngle=null,queuedTour=0,chapter=0
const tourKeys=['top','about','design','code']
const tourNames=['Trang chủ','Giới thiệu','Design','Code']
function tourCopy(){
 const info=[['Mình là An','Mình thích khám phá cách hình ảnh, chuyển động và mã nguồn cùng tạo nên trải nghiệm tương tác.','MapPin','TP. Hồ Chí Minh','GraduationCap','Công nghệ thông tin'],
 ['Thiết kế','Mình bắt đầu từ câu hỏi người dùng cần làm gì. Từ phác thảo đầu tiên, mình sắp xếp bố cục, chọn kiểu chữ và thử cách chuyển động giúp dẫn mắt.','PenTool','Giao diện & trải nghiệm','Palette','Màu sắc & chuyển động'],
 ['Lập trình','Mình dùng HTML, CSS và JavaScript để biến bản thiết kế thành một trang web có thể tương tác. Cả hòn đảo này, từ những tán cây đến thác nước, đều được vẽ bằng mã.','CodeXml','Phát triển web','Orbit','Đồ họa tương tác']]
 return info.map(([h,p,a,l,b,m],i)=>`<section class="chapter copy${i+1}" inert><div class="numbering">0${i+2} <i></i> ${tourNames[i+1]}</div><h2>${h}<span>.</span></h2><p>${p}</p>
 <div class="tourfact">${I(a)}${l}</div><div class="tourfact">${I(b)}${m}</div>
 <a class="btn solid explore" href="#${tourKeys[(i+2)%4]}" data-tour="${(i+2)%4}">${i===2?'Về đầu trang':tourNames[i+2]} ${I(i===2?'ArrowUp':'ArrowDown',17)}</a></section>`).join('')
}

let trip=null,voyage=null,orbitFrame=null,scrollStamp=0,unwind=0
const sceneLabel=['Nhà giữa khu vườn','Sách mở và mũ tốt nghiệp','Bảng vẽ, ngòi bút và quạt màu','Máy tính và cửa sổ lập trình']
const limitProgress=v=>Math.max(0,Math.min(3,v))
function measureTour(){
 if(!trip)return
 const {path,base,canvas}=trip
 trip.dist=Math.max(1,(path.offsetHeight-innerHeight)/3)
 trip.center=base.clientWidth*.25
 trip.stack=matchMedia('(max-width:760px)').matches&&!matchMedia('(max-height:565px) and (orientation:landscape)').matches
 trip.vertical=trip.stack?Math.ceil(base.clientHeight*.43):0
 trip.width=Math.max(610,Math.min(1152,Math.round(canvas.clientWidth*Math.min(1.9,Math.max(1.32,devicePixelRatio)))))
}
function stopJourney(){
 cancelAnimationFrame(queuedTour);queuedTour=0
 trip=voyage=orbitFrame=tracking=null
 scrollStamp=unwind=0;renderedAngle=null
}
function goTour(n){
 if(!trip)return
 const from=progress
 trip.nav.classList.remove('open')
 if(quiet||Math.abs(from-n)<.006){
   voyage=null;window.scrollTo({top:trip.dist*n,behavior:'instant'})
 }else{
   voyage={from,to:n,time:0,duration:640+1170*Math.pow(Math.abs(n-from),.83)}
 }
 scheduleTour()
}
function enableScroll(){
 stopJourney()
 const world=$('.world'),el=$('#island')
 trip={layers:{floor:$('#bedrock'),lawn:$('#garden'),rim:$('#hedge')},path:$('.tourPath'),canvas:el,base:$('.centerstage'),world,landing:$('.landing'),nav:$('.hnav'),links:$$('.hnav a'),chapters:$$('.chapter'),count:$('.tourcount'),weather:$('#wild'),tints:$$('.climate i'),line:$('.progress-scroll'),compass:$('.compassline'),angle:$('.camangle'),pins:$$('.world .pin')}
 measureTour()
 progress=limitProgress(scrollY/trip.dist);manualAngle=0;heading=27;chapter=-1
 let contact=null
 el.onpointerdown=e=>{
  if(e.button||tracking)return
  voyage=null
  if(e.pointerType==='touch'){
   contact={x:e.clientX,y:e.clientY,id:e.pointerId}
   return
  }
  tracking={x:e.clientX,begin:manualAngle,id:e.pointerId,w:Math.max(250,el.clientWidth)}
  el.setPointerCapture(e.pointerId);world.classList.add('turning')
 }
 el.onpointermove=e=>{
  if(!tracking&&contact&&contact.id===e.pointerId){
   const dx=Math.abs(e.clientX-contact.x),dy=Math.abs(e.clientY-contact.y)
   if(dy>5&&dx<dy*1.3){contact=null;return}
   if(dx<8||dx<dy*1.3)return
   tracking={...contact,begin:manualAngle,w:Math.max(250,el.clientWidth)}
   el.setPointerCapture(e.pointerId);world.classList.add('turning')
  }
  if(!tracking||tracking.id!==e.pointerId)return
  manualAngle=tracking.begin-(e.clientX-tracking.x)*322/tracking.w
  scheduleTour()
 }
 el.onpointerup=el.onpointercancel=el.onlostpointercapture=e=>{
  if(contact?.id===e.pointerId)contact=null
  if(!tracking||tracking.id!==e.pointerId)return
  tracking=null;world.classList.remove('turning');scheduleTour()
 }
 el.onkeydown=e=>{if(['ArrowLeft','ArrowRight','Home'].includes(e.key)){e.preventDefault();turnIsland(e.key==='Home'?0:e.key==='ArrowLeft'?-30:30)}}
 trip.path.onclick=e=>{
  const link=e.target.closest('[data-tour]')
  if(link){e.preventDefault();goTour(+link.dataset.tour)}
 }
 layTour(progress)
}
function turnIsland(d){
 if(!d){manualAngle=0;unwind=((unwind+180)%360+360)%360-180}
 else manualAngle+=d
 scheduleTour()
}
function scheduleTour(){
 if(trip&&!queuedTour)queuedTour=requestAnimationFrame(scrollEffects)
}
function layTour(p){
 const {world,weather,line,chapters,links,count,landing,center,pins,tints}=trip
 const page=Math.round(p),i=Math.min(2,Math.floor(p)),part=p-i
 const f=quiet?Math.round(part):tourEase((part-.053)/.894)
 const mix=i%2?1-f:f,wave=quiet?0:Math.sin(f*Math.PI)
 world.style.setProperty('--shift',((1-2*mix)*center).toFixed(2)+'px')
 world.style.setProperty('--magnify',(1+.088*wave+.024*tourEase(p)).toFixed(5))
 world.style.setProperty('--ringturn',(-19+21*mix+4*wave).toFixed(2)+'deg')
 world.style.setProperty('--pinAlpha',String(1-tourEase((p-.05)/.21)))
 world.style.setProperty('--aura',String(.75*wave+.16*tourEase(p)))
 world.style.setProperty('--flock',String(.62*(1-tourEase(wave/.72))))
 weather.style.transform='translate3d('+(-2*mix)+'%,'+(1.6*Math.sin(p*2))+'%,0) scale(1.07)'
 for(let j=0;j<3;j++)tints[j].style.opacity=quiet?Number(page===j+1):tourEase((.94-Math.abs(p-j-1))/.80)
 line.style.transform='scaleX('+(p/3)+')'
 for(const [k,el] of chapters.entries()){
  const d=p-k,dist=Math.abs(d)
  // Keep the text in its own scroll window on narrow displays.
  const pct=tourEase((dist-.17)/.66)
  const alpha=quiet?Number(page===k):trip.stack?1-tourEase((pct-.355)/.405):1-tourEase((dist-.135)/.305)
  const shift=trip.stack?-Math.sign(d)*pct*trip.vertical:-Math.max(-.5,Math.min(.5,d))*96
  el.style.opacity=alpha.toFixed(4)
  el.style.visibility=alpha<=.001?'hidden':'visible'
  const away=trip.stack?0:tourEase((dist-.08)/.4)
  const x=(k%2?1:-1)*center*.22*away
  el.style.transform=quiet?'none':'translate3d('+x.toFixed(2)+'px,'+shift.toFixed(2)+'px,0) scale('+(1-.09*away).toFixed(4)+')'
  const inert=page!==k||alpha<.18
  if(el.inert!==inert)el.inert=inert
 }
 for(const pin of pins)if(pin.inert!==(p>.25))pin.inert=p>.25
 if(page!==chapter){
  chapter=page
  links.forEach((el,i)=>{el.classList.toggle('current',i===page);if(i===page)el.setAttribute('aria-current','step');else el.removeAttribute('aria-current')})
  count.textContent=String(page+1).padStart(2,'0')+' / 04'
  landing.dataset.chapter=page
  trip.canvas.setAttribute('aria-description',sceneLabel[page])
 }
}
function scrollEffects(now){
 queuedTour=0
 if(!trip||session)return
 const dt=scrollStamp?Math.max(1,Math.min(40,now-scrollStamp)):16
 scrollStamp=now
 const prev=progress
 let moving=false
 if(voyage){
   const flight=voyage
   flight.time+=dt
   const t=quiet?1:Math.min(1,flight.time/flight.duration)
   // Cosine ramps at each end, even travel through intermediate chapters.
   const ramp=.21,k=1/(1-ramp)
   const lead=v=>k*.5*(v-ramp/Math.PI*Math.sin(v*Math.PI/ramp))
   const u=t<ramp?lead(t):t>1-ramp?1-lead(1-t):k*(t-.5*ramp)
   progress=flight.from+(flight.to-flight.from)*u
   window.scrollTo({top:progress*trip.dist,behavior:'instant'})
   if(t>=1)voyage=null
   else moving=true
 }else{
   const target=limitProgress(scrollY/trip.dist),goal=Math.abs(target-Math.round(target))<.0006?Math.round(target):target
   const gap=goal-progress
   // The native scrollbar owns the destination. No wheel interception or snapping.
   const speed=Math.min(.00155,.00081+.00035*Math.abs(gap))
   if(quiet||Math.abs(gap)<.00012)progress=goal
   else{
     progress+=Math.sign(gap)*Math.min(speed*dt,Math.abs(gap)*(1-Math.exp(-dt/115)))
     moving=true
   }
 }
 const delta=manualAngle-unwind
 if(tracking||quiet||Math.abs(delta)<.25)unwind=manualAngle
 else{unwind+=delta*(1-Math.exp(-dt/94));moving=true}
 heading=27+unwind
 if(quiet)progress=Math.round(progress)
 layTour(progress)
 if(quiet){const d=$('#drops');d?.getContext('2d').clearRect(0,0,d.width,d.height)}
 if(prev!==progress||heading!==renderedAngle||!orbitFrame||orbitFrame.width!==trip.width||orbitFrame.drag!==(!!tracking||Math.abs(unwind-manualAngle)>.1))renderForest()
 if(moving)scheduleTour()
 else scrollStamp=0
}
function renderForest(force=false){
 if(!trip)return
 const {canvas,angle,compass,width}=trip
 const key=season+flower+night
 const drag=!!tracking||Math.abs(unwind-manualAngle)>.1
 const target=drag?Math.min(width,760):width
 const pose=drag?Math.round(heading*2)/2:heading
 if(force||!orbitFrame||orbitFrame.pose!==pose||orbitFrame.key!==key||orbitFrame.width!==width||orbitFrame.drag!==drag){
  if(key!==cacheName){islandCache=islandModel(night,season,flower);cacheName=key}
  if(canvas.width!==target){canvas.width=target;canvas.height=Math.round(target*.93)}
  trip.world.classList.toggle('fastOrbit',drag)
  orbitFrame={pose,key,width,drag,draw:islandCache.draw(canvas,pose,.36,drag?'direct':trip.layers)}
 }
 const at=progress<.115?0:progress
 if(orbitFrame.p!==at){
   cascade=orbitFrame.draw(at);orbitFrame.p=at
 }
 if(at===0&&pose===27&&!drawing[key]&&!drag){
   const keeper=surface(canvas.width,canvas.height)
   const ctx=keeper.getContext('2d')
   for(const C of [trip.layers.floor,trip.layers.lawn,canvas,trip.layers.rim])ctx.drawImage(C,0,Math.round((parseFloat(C.style.top)||0)*canvas.height/100))
   if(Object.keys(drawing).length>=3)delete drawing[Object.keys(drawing)[0]]
   drawing[key]=keeper
 }
 if(renderedAngle!==heading||force){
   const ang=Math.round(((heading-27)%360+360)%360)%360
   angle.textContent=ang===0?'360°':ang+'°'
   compass.style.transform='rotate('+ang+'deg)'
   canvas.setAttribute('aria-valuenow',ang)
 }
 renderedAngle=heading
}
function cancelTrip(){if(voyage){voyage=null;scheduleTour()}}
for(const name of ['wheel','pointerdown','touchstart'])addEventListener(name,cancelTrip,{passive:true,capture:true})
addEventListener('keydown',e=>{if(['ArrowDown','ArrowUp','PageUp','PageDown','Home','End',' '].includes(e.key))cancelTrip()})
addEventListener('scroll',()=>{if(!session&&!voyage)scheduleTour()},{passive:true})
addEventListener('resize',()=>{measureTour();scheduleTour()})


function airTraffic(g,time){
 if(!trip||progress<.27)return
 const p=progress,T=time*.001,pi=Math.PI
 g.save()
 // A paper plane follows a plotted route. The trail contracts on reverse scroll.
 const study=tourEase((p-.54)/.38)*(1-tourEase((p-1.09)/.32))
 if(study>.01){
  g.globalAlpha=study
  const at=u=>[153+647*u,226-135*Math.sin(pi*u)-91*u+27*Math.sin(pi*2*u)]
  const u=.62+.33*study+.018*Math.sin(T*1.8),v=at(u)
  g.beginPath()
  for(let j=0;j<=70;j++)g.lineTo(...at(.12+(u-.12)*j/70))
  g.setLineDash([5,11]);g.lineDashOffset=-T*13;g.lineWidth=2
  g.strokeStyle=night?'#d6f9ff8c':'#33595975';g.stroke();g.setLineDash([])
  g.save();g.translate(v[0],v[1]+5*Math.sin(T*1.6));g.rotate(.14+.14*Math.cos(T*1.8))
  for(const [b,c] of [['M34 -15 -38 -10 -14 2Z','#fff'],['M34 -15 -14 2 -11 22Z','#95adba'],['M34 -15 -11 22 -3 9Z','#617988'],['M34 -15 -12 4 15 21Z','#e6f5fe']]){
   g.fillStyle=c;g.fill(new Path2D(b))
  }
  g.restore()
 }
 // Traces on the floating rock illuminate as the terminal opens.
 const neon=tourEase((p-2.43)/.45)
 if(neon>0){
  g.globalAlpha=neon;g.lineJoin='round';g.lineCap='round'
  for(let j=0;j<7;j++){
   const far=j<3?-1:1,i=j<3?2-j:j-3
   const x=504+far*(48+54*i),y=617-i*13,z=76+27*(j%3)
   g.beginPath();g.moveTo(x,y);g.lineTo(x,y+26);g.lineTo(x-far*35,y+59);g.lineTo(x-far*35,y+z)
   g.strokeStyle='#73ffc64e';g.lineWidth=3;g.stroke()
   g.setLineDash([10,205]);g.lineDashOffset=210-(T*60+j*23)%210;g.strokeStyle='#a7fff0';g.stroke();g.setLineDash([])
   g.beginPath();g.arc(x-far*35,y+z,4,0,pi*2);g.fillStyle='#85ffdf';g.fill()
  }
 }
 g.restore()
}

