
/* Architectural objects for the public journey. All distances use the terrain's units.
   Only surface details (lettering, lines, keyboard, etc.) are painted once. */
const tourEase=x=>x<0?0:x>1?1:x*x*(3-2*x)
const platePaint=new Map()
function artwork(name,w,h,draw){
 if(platePaint.has(name))return platePaint.get(name)
 const tex=surface(2*w,2*h),ctx=tex.getContext('2d')
 ctx.scale(2,2)
 const ramp=(x,y,u,v,...colors)=>{
  const grad=ctx.createLinearGradient(x,y,u,v)
  colors.forEach((c,i)=>grad.addColorStop(i/(colors.length-1),c));return grad
 }
 const rect=(x,y,w,h,r,c)=>{ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=c;ctx.fill()}
 const circle=(x,y,r,c)=>{ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=c;ctx.fill()}
 const text=(s,x,y,size,c,face='Arial')=>{ctx.fillStyle=c;ctx.font='bold '+size+'px '+face;ctx.fillText(s,x,y)}
 const trace=(d,c,b=1,fill='')=>{let p=new Path2D(d);if(fill){ctx.fillStyle=fill;ctx.fill(p)}ctx.lineWidth=b;ctx.strokeStyle=c;ctx.stroke(p)}
 draw(ctx,rect,circle,text,ramp,trace)
 platePaint.set(name,tex)
 return tex
}
function installations(g,p,heading,dark){
 const {sin,cos,PI}=Math,rad=PI/180,clamp=t=>Math.min(1,Math.max(0,t)),E=tourEase
 const spin=heading-27
 const ramp=(x,y,u,v,...colors)=>{let r=g.createLinearGradient(x,y,u,v);colors.forEach((c,i)=>r.addColorStop(i/(colors.length-1),c));return r}
 const stroke=(points,col,w=1)=>{
  g.beginPath();for(const [x,y] of points)g.lineTo(x,y)
  g.strokeStyle=col;g.lineWidth=w;g.stroke()
 }
 const face=(points,col)=>{
  g.beginPath();for(const [x,y] of points)g.lineTo(x,y)
  g.closePath();g.fillStyle=col;g.fill();g.lineWidth=.64;g.strokeStyle=col;g.stroke()
 }
 const oval=(x,y,w,h,col)=>{g.beginPath();g.ellipse(x,y,w,h,0,0,Math.PI*2);g.fillStyle=col;g.fill()}
 const ball=(x,y,r,l,m,d)=>{
  let c=g.createRadialGradient(x-r*.33,y-r*.48,1,x,y,r)
  c.addColorStop(0,l);c.addColorStop(.46,m);c.addColorStop(.93,d);c.addColorStop(1,m)
  oval(x,y,r,r,c)
 }
 const shade=(x,y,w,h,a)=>{
  g.save();g.translate(x,y);g.scale(w,h)
  let f=g.createRadialGradient(0,0,.05,0,0,1);f.addColorStop(0,'rgba(12,30,32,'+a+')');f.addColorStop(1,'rgba(15,37,33,0)')
  oval(0,0,1,1,f);g.restore()
 }
 const local=(angle,tilt=.40)=>{
  const a=(angle+spin)*rad,x=cos(a),y=sin(a),z=Math.sqrt(1-tilt*tilt)
  const V=(u,v,h=0)=>[u*x-v*y,tilt*(u*y+v*x)-h*z]
  const P=(...args)=>{const [x,y]=V(...args);return [505+x,456+y]}
  return {P,V,x,y,z,tilt}
 }
 const plane=(o,u,v,paint)=>{
  g.save();g.transform(u[0],u[1],v[0],v[1],o[0],o[1]);paint();g.restore()
 }
 const det=(u,v)=>u[0]*v[1]-u[1]*v[0]
 // Extrude a rounded panel in orthographic projection.
 function panel(o,u,v,w,h,t,r,edge,paint,back='#526778'){
  const n=Math.max(1,Math.ceil(Math.hypot(...t)/1.7))
  if(Math.abs(det(u,v))<.012){stroke([o,[o[0]+u[0]*w+v[0]*h,o[1]+u[1]*w+v[1]*h]],edge,Math.max(1,Math.hypot(...t)));return}
  for(let i=n;i>=0;i--){
   const k=det(u,v)>0?i/n:1-i/n
   plane([o[0]+k*t[0],o[1]+k*t[1]],u,v,()=>{
    g.beginPath();g.roundRect(0,0,w,h,r);g.fillStyle=i?edge:back;g.fill()
    if(!i&&det(u,v)>0&&paint){g.clip();g.drawImage(paint,0,0,w,h)}
   })
  }
 }
 function disc(G,z,r,h,c){
  let [x,y]=G.P(0,0,z)
  oval(x,y+h,r,r*G.tilt,c[2]);oval(x,y+h*.5,r,r*G.tilt+h*.44,c[2])
  oval(x,y,r,r*G.tilt,c[0]);oval(x,y-2,r-5,r*G.tilt-3,c[1])
 }
 function place(n,fn){
  const start=E((p-(n-.73))/.49),end=E((p-n-.18)/.41)
  const t=start*(1-end)
  if(t<.002)return
  g.save();g.globalAlpha=E((t-.06)/.47)
  g.translate(505+(1-start)*73-end*83,456-(1-start)*7-end*92)
  const f=.40+.6*t;g.scale(f,f);g.translate(-505,-456)
  shade(505,470,270,86,.71)
  fn(start,end,p-n)
  g.restore()
 }
 function book(start,end,phase){
  const G=local(-15+phase*19,.415),{P,V,x,y}=G
  const open=E((phase+.63)/.44)*(1-E((phase-.17)/.52))
  const tilt=.38+.14*open,span=201,half=132
  const page=side=>artwork('folio'+side,202,264,(ctx,R,C,T,L,D)=>{
   R(0,0,202,264,1,L(0,0,202,0,...(side<0?['#e5d2a8','#fffbee','#fffef4','#f6edd8','#c1a980']:['#baa07c','#fff9e6','#fffef4','#fffaeb','#e9ddc7'])))
   R(21,20,158,2,1,'#d8ac66')
   if(side<0){
    T('STUDY',23,59,31,'#184c47')
    R(23,70,56,4,2,'#bd8e48')
    for(let i=0;i<9;i++)R(23,94+12*i,[147,136,151,123,146,148,116,135,73][i],3.5,1,'#486b657c')
    D('M23 225 Q47 195 54 224 T76 219 Q122 226 141 218','#31847b',1.9)
   }else{
    C(106,96,57,'#f8dfad')
    D('M32 147V92H77V72H91V52H120V72H139V96H171V147Z','#185d5d',2,'#dde7da')
    for(let j=0;j<4;j++)for(let i=0;i<9;i++)R(39+i*15,100+11*j,8,7,.6,'#236963')
    R(95,114,21,33,1,'#184540');R(76,86,64,7,1,'#559890')
    D('M24 148H178M33 154H167M105 52V30L130 36 106 42','#2d7067',2,'#cc7250')
    for(let i=0;i<5;i++)R(27,176+12*i,i===4?90:144,3.5,1,'#47666585')
   }
   T(side<0?'01':'02',94,248,8,'#9e7439')
  })
  const point=(s,f,v,d=0,beta=0)=>{
   const arch=Math.sin(Math.PI*f)*20+f*14
   return P(s*f*span*cos(beta),v,tilt*(half-v)+64+arch+d+span*f*sin(beta))
  }
  // Linen covers, cut page edges and the raised crease of each page.
  const sides=y>0?[-1,1]:[1,-1]
  for(const s of sides){
   const beta=(1-open)*1.12
   for(const [d,col] of [[-33,'#12332d'],[-25,'#2e7664'],[-22,'#e0b567']]){
    const path=[]
    for(let i=0;i<=16;i++)path.push(point(s,i/16,-half-7,d,beta))
    for(let i=16;i>=0;i--)path.push(point(s,i/16,half+7,d,beta))
    face(path,col)
   }
   for(let i=0;i<16;i++){
    const a=i/16,b=(i+1)/16,A=point(s,a,half,0,beta),B=point(s,b,half,0,beta)
    face([A,B,point(s,b,half,-21,beta),point(s,a,half,-21,beta)],'#c4ac83')
    for(let j=3;j<20;j+=4)stroke([point(s,a,half,-j,beta),point(s,b,half,-j,beta)],'#ffefd3',1.45)
   }
   face([point(s,1,-half,0,beta),point(s,1,half,0,beta),point(s,1,half,-21,beta),point(s,1,-half,-21,beta)],'#d1c2a3')
   for(let j=2;j<20;j+=4)stroke([point(s,1,-half,-j,beta),point(s,1,half,-j,beta)],'#f8ead1',1.2)
   const img=page(s)
   for(let i=0;i<16;i++){
    const a=s>0?i/16:1-i/16,b=a+s/16,A=point(s,a,-half,0,beta),B=point(s,b,-half,0,beta)
    plane(A,[B[0]-A[0],B[1]-A[1]],V(0,1,-tilt),()=>g.drawImage(img,i*img.width/16,0,img.width/16,img.height,0,0,1.055,half*2))
   }
  }
  const [u,v]=point(1,.11,half,-5,(1-open)*1.12)
  face([[u,v],[u+17,v+2],[u+14,v+52],[u+6,v+43],[u-4,v+49]],'#ba4e37')
  for(let j=0;j<3;j++){
   const t=E((phase+.6-j*.073)/.413)+E((phase-.13-j*.047)/.36)
   if(t<.005||t>.997&&t<1.003||t>1.995)continue
   const beta=t*PI,A=point(1,0,-half,3,beta)
   plane(A,V(cos(beta),0,sin(beta)),V(0,1,-tilt),()=>g.drawImage(page(1),0,0,200,264))
  }
  // Graduation cap with a suspended gold tassel.
  const cap=E((phase+.47)/.38)*(1-E((phase-.09)/.38))
  if(cap>.005){
   const center=P(-70,-103,282+(1-cap)*85+phase*26)
   g.save();g.translate(...center);g.scale(cap,cap)
   const a=(phase*.46+.13)
   g.rotate(a)
   const fabric=ramp(-76,0,70,0,'#112637','#364f5c','#172b3b','#0d1828')
   oval(0,38,72,25,fabric);g.fillStyle=fabric;g.fillRect(-72,-2,144,41)
   const brim=[[0,-76],[144,-8],[0,49],[-144,-8]]
   face(brim.map(([x,y])=>[x,y+9]),'#132133')
   face(brim,ramp(-90,-61,76,45,'#53727c','#263949','#101c2e'))
   stroke([[0,-9],[98,12],[104,25],[107+phase*36,81]],'#f3bc54',5)
   ball(0,-9,8,'#fffad5','#e7af48','#925c18')
   ball(107+phase*36,82,7,'#fff7aa','#fcc363','#9b5d24')
   for(let j=0;j<10;j++)stroke([[107+phase*36,83],[99+j*2+phase*53,122+3*Math.cos(j)]],j%2?'#eba83f':'#ffdc83',2.3)
   g.restore()
  }
 }


 function design(start,end,phase){
  const G=local(17-22*phase),{P,V}=G
  const t=E((phase+.58)/.41)*(1-E((phase-.18)/.4)),show=E((phase+.4)/.42)*(1-E((phase-.1)/.38))
  disc(G,25,193,17,['#ded0fa','#fffbfd','#9479b4'])
  const board=artwork('board',364,266,(ctx,R,C,T,L,D)=>{
   R(0,0,364,266,18,L(0,0,345,288,'#ffffff','#f7f5ff','#e0dafa'))
   R(2,36,360,1,0,'#e7ddf2')
   for(let i=0;i<3;i++)C(22+i*14,20,4.6,['#fc8976','#ffd475','#60c7b3'][i])
   for(let i=0;i<6;i++)R(143+15*i,16,8,8,2,i===3?'#674ed1':'#b0a9c9')
   for(let x=22;x<351;x+=15)for(let y=47;y<255;y+=15)C(x,y,.93,'#c2b9d7')
   R(37,61,285,174,10,L(30,186,232,56,'#fee4d6','#fff4e9'))
   ctx.save();ctx.beginPath();ctx.roundRect(37,61,285,174,10);ctx.clip()
   C(215,132,54,L(233,69,212,198,'#ffb04e','#fc6751','#e64073'))
   D('M20 163 Q84 82 155 165T333 130V277H20Z','#9076e4',.4,L(40,125,215,227,'#c8adff','#8866df'))
   D('M10 180 Q82 247 158 169T340 164V244H10Z','#7455c7',.5,L(110,147,158,244,'#7954ca','#473589'))
   D('M16 188 Q91 145 158 206T336 170V252H23Z','#175b70',.5,L(120,150,60,218,'#4cbbac','#21516e'))
   ctx.restore()
   D('M36 59H323V236H36Z','#795afa',2)
   for(let a of [36,323])for(let b of [59,236]){R(a-5,b-5,10,10,2,'#6652c5');R(a-3,b-3,6,6,1,'#fff')}
  })
  const B=V(0,cos(1.36*t),-sin(1.36*t)),U=V(1,0,0)
  for(let i=2;i>=0;i--){
   const x=-182-i*21*show,y=-71-i*43*show,z=39+i*14*show
   const top=P(x,y-266*cos(1.36*t),z+266*sin(1.36*t))
   const paint=i?artwork('swatch'+i,364,266,(ctx,R,C,T,L)=>R(0,0,364,266,16,L(0,0,364,250,...(i===1?['#dedbff','#9685e8','#554db4']:['#fce7eb','#faa9a2','#bf7396'])))):board
   panel(top,U,B,364,266,V(0,-8,-2),16,i?'#705093':'#aba6c5',paint,i?'#a093cf':'#d4caec')
  }
  // Handled vector curve, control nodes and an enamel nib.
  const bez=E((phase+.35)/.44)*(1-E((phase-.15)/.32))
  if(bez>.003){
   const x=32+(1-bez)*109,y=-23+11*phase
   g.save();g.translate(x,y)
   const path=new Path2D('M286 364 C347 188 444 480 568 319 S693 211 742 239')
   g.setLineDash([735*bez,1000]);g.strokeStyle='#663ce3';g.lineWidth=6;g.stroke(path)
   g.setLineDash([]);g.globalAlpha*=bez
   stroke([[446,476],[693,160]],'#7046cc',2)
   for(const [a,b] of [[286,364],[446,476],[693,160],[742,239]]){
    oval(a,b,10,10,'#6d42ea');oval(a,b,6,6,'#fff')
   }
   g.translate(567,319);g.rotate(-.64+phase*.43);g.scale(bez,bez)
   const metal=ramp(-41,0,40,0,'#937447','#ffe3a4','#fff4d3','#d8923e','#f4c875')
   face([[0,0],[48,84],[25,124],[-25,124],[-48,84]],metal)
   stroke([[0,0],[0,64]],'#60382c',4);oval(0,68,9,9,'#482930')
   g.fillStyle=ramp(-40,0,36,0,'#322463','#8861e6','#5833af','#341f72')
   g.beginPath();g.roundRect(-34,110,68,78,16);g.fill()
   g.fillStyle=metal;g.fillRect(-40,108,80,17)
   g.restore()
  }
  if(show>.003){
   const colors=['#f3537d','#ff9962','#ffd668','#45bea5','#7455da']
   g.save();g.translate(339,467);g.scale(show,show)
   for(let j=0;j<5;j++){
    g.save();g.rotate((-1.20+j*.4)*show)
    g.fillStyle='#9993a9';g.beginPath();g.roundRect(-25,-128,52,157,7);g.fill()
    g.fillStyle='#fff';g.beginPath();g.roundRect(-26,-133,52,157,7);g.fill()
    g.fillStyle=colors[j];g.fillRect(-21,-127,42,91)
    g.fillStyle='#64717b';g.fillRect(-19,-27,29,3)
    g.restore()
   }
   ball(0,2,7,'#fff','#d9d9df','#6c6d78')
   g.restore()
   ball(755-22*phase,357,34*show,'#d5fdea','#3acab7','#13685a')
   ball(774,287-55*phase,18*show,'#fffadd','#ffc044','#d4643b')
  }
 }
 function code(start,end,phase){
  const G=local(-17+phase*10,.43),{P,V,x,y}=G
  const opened=E((phase+.66)/.49),t=1.795*opened
  const keys=artwork('keys',428,257,(ctx,R,C,T,L,D)=>{
   R(0,0,428,257,14,L(25,0,380,180,'#dce4ed','#8594a5','#ecf4f9','#bac6cb'))
   R(30,25,368,142,7,'#687582')
   for(let j=0;j<6;j++)for(let k=0;k<15;k++){
    if(j===5&&k>3&&k<10)continue
    const x=35+k*24,y=30+j*22
    R(x,y,21+(j===5&&k===3?144:0),19,3,'#0b1721')
    R(x+1,y+1,19+(j===5&&k===3?144:0),15,2,'#29303f')
    if(j<5)R(x+6,y+6,6,1.6,.5,'#8f999e')
   }
   R(145,174,138,71,7,'#7b8b9a');R(147,176,134,67,6,'#c5d2db')
   R(54,3,320,9,2,'#344251');R(179,251,70,5,3,'#818e96')
  })
  const screen=artwork('terminal',428,274,(ctx,R,C,T,L,D)=>{
   R(0,0,428,274,15,'#090f1a');R(10,12,408,249,8,L(10,30,409,257,'#1c3543','#102738','#13202e'))
   R(10,12,408,28,7,'#223d4a')
   for(let i=0;i<3;i++)C(28+i*14,26,4.5,['#fc8976','#ffd475','#60c7b3'][i])
   R(10,40,31,221,3,'#122331')
   for(let i=0;i<6;i++)R(20,53+i*25,11,10,2,i===0?'#73ffe3':'#3c5368')
   const colors=['#7bc4eb','#be96fc','#fc986a','#69e3d4','#8ab2c1']
   for(let i=0;i<13;i++){
    let x=77+(i%4)*10,y=55+i*15
    T(''+(i+1),51,y+6,8,'#7593a3','monospace')
    for(let j=0;j<3+(i%2);j++){
     const w=14+(i*17+j*11)%44
     R(x,y,w,6,2,colors[(j+i)%5]);x+=w+8
    }
   }
   R(236,60,159,149,12,L(236,60,356,199,'#325767','#173545','#1d4055'))
   R(240,64,151,141,9,'#112736')
   D('M283 109 258 134 283 159M347 109 372 134 347 159M329 89 301 179','#7bf5cf',10)
   R(284,226,107,4,1,'#2c4d5a')
   D('M12 14H420V25L82 261H10Z','#ffffff05',0,'#bbfbff0c')
  })
  const u=V(1,0),v=V(0,-cos(t),-sin(t))
  const deck=()=>{
   panel(P(-214,-118,44),u,V(0,1),428,257,V(0,0,-14),14,'#6d7984',keys)
   stroke([P(-196,139,44),P(196,139,44)],'#ffffffcc',2)
   stroke([P(-27,139,39),P(27,139,39)],'#354050',4)
  }
  if(x>=0)deck()
  const lid=P(-214,-114+274*cos(t),51+274*sin(t))
  const shell=artwork('lid',428,274,(ctx,R,C,T,L,D)=>{
   R(0,0,428,274,15,L(0,0,377,274,'#c1d0dc','#dfe6ec','#718599'));D('M192 119 172 139 192 159M236 119 256 139 236 159M223 107 204 170','#607588',7)
  })
  if(det(u,v)>=0)panel(lid,u,v,428,274,V(0,-9*sin(t),9*cos(t)),15,'#8996ab',screen)
  else panel([lid[0]+428*u[0],lid[1]+428*u[1]],[-u[0],-u[1]],v,428,274,V(0,9*sin(t),-9*cos(t)),15,'#748397',shell)
  if(x<0)deck()
  const tokens=[[-239,-28,164,'{ }','#95ffe6','#168d7e','#06483e'],[225,32,234,'>_','#aaa9ff','#6154be','#39387a'],[201,96,106,'#','#83ceff','#307dcb','#254a85']]
  for(const [i,[a,b,z,s,l,m,d]] of tokens.entries()){
   const t=E((phase+.46-i*.06)/.32)
   if(!t)continue
   const loc=P(a,b,z+(1-t)*56)
   g.save();g.translate(...loc);g.scale(t,t);g.rotate((i?-.16:.11)+(1-t)*.75)
   const chip=artwork('chip'+i,91,86,(ctx,R,C,T,L)=>{
    R(0,0,91,86,19,L(8,0,70,86,l,m,d));R(3,3,85,80,17,L(20,2,82,80,m,d))
    T(s,i===0?12:i===1?18:30,57,39,'white','monospace')
   })
   const sz=i===2?.71:1
   panel([-45*sz,-42*sz],[sz,0],[.04,sz],91,86,[7,7],19,d,chip)
   g.restore()
  }
 }
 g.save();g.lineJoin='round';g.lineCap='round'
 if(p<1.6)place(1,book)
 if(p>1.27&&p<2.6)place(2,design)
 if(p>2.27)place(3,code)
 g.restore()
}

// Prepare one set of surface details per idle slot so first scrolling does not
// also need to rasterize lettering on book pages or keycaps.
function prepareSurfaces(owner){
 const idle=window.requestIdleCallback?.bind(window)||((fn)=>setTimeout(fn,130))
 const todo=[1,2,3].filter(n=>!platePaint.has(['','folio1','board','chip2'][n]))
 if(!todo.length)return
 const tiny=surface(2,2).getContext('2d')
 const prepare=()=>{
  if(trip!==owner||!todo.length)return
  if(!scrollStamp&&!tracking&&!voyage)installations(tiny,todo.shift(),27,night)
  if(todo.length)setTimeout(()=>idle(prepare),125)
 }
 idle(prepare)
}
