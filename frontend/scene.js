/* A miniature forest studio. The perspective and all textures are generated here. */
function islandModel(night,season,flower){
  const spring=season==='spring',winter=season==='winter',autumn=season==='autumn',pink=flower==='peach'
  let g
  let seed=54431
  const r=(n=1)=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296*n}
  const gradient=(x,y,u,v,...colors)=>{let f=g.createLinearGradient(x,y,u,v);colors.forEach((c,i)=>f.addColorStop(i/(colors.length-1),c));return f}
  const line=(p,c,w=1)=>{g.beginPath();p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.strokeStyle=c;g.lineWidth=w;g.stroke()}
  const poly=(p,c,stroke=true)=>{g.beginPath();for(let [x,y] of p)g.lineTo(x,y);g.closePath();g.fillStyle=c;g.fill();if(stroke){g.strokeStyle=c;g.lineWidth=.6;g.stroke()}}
  const dot=(x,y,w,h,c,a=0)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,w,h,a,0,Math.PI*2);g.fill()}
  const glow=(x,y,w,h,c)=>{g.save();g.translate(x,y);g.scale(w,h);let a=g.createRadialGradient(0,0,0,0,0,1);a.addColorStop(0,c);a.addColorStop(1,c.slice(0,7)+'00');dot(0,0,1,1,a);g.restore()}
  const mix=(a,b,t)=>a.map((n,i)=>n+(b[i]-n)*t)
  const hue=(h,s,l)=>'hsl('+h+' '+s+'% '+Math.max(2,Math.min(95,l))+'%)'
  const slate=l=>hue(164+r(26),12+r(7),l)
  // Outcroppings, with individually lit triangulated ridges
  function rock(x,y,w,h,light=0){
    g.save();g.translate(x,y);g.scale(w/100,h/100)
    let t=[-25+r(30),-98],a=[-67-r(20),-69+r(22)],b=[-92,-18],d=[-36+r(20),6],e=[36,2],f=[89,-25],j=[65,-68],k=[36,-89],m=[-29+r(40),-51+r(19)],n=[36+r(13),-49],o=[-58,-49]
    for(let [p,l] of [[[a,t,o],54],[[t,k,m],58],[[t,m,o],46],[[o,m,d],39],[[o,d,b],28],[[b,a,o],42],[[m,n,e],27],[[m,e,d],30],[[k,n,m],40],[[k,j,n],31],[[n,j,f],21],[[n,f,e],14]]) poly(p,slate(l+r(10)+light))
    g.restore()
  }
  // Grass, moss, foliage and overhanging vines
  // Reuse procedural canopy patches across branches.
  const sprites=new Map()
  function tuft(x,y,w,h,brightness=0,density=1){
    if(density===1)return leaves(x,y,w,h,brightness,density)
    let level=Math.round(brightness/3)*3,key=level*10+Math.floor(r(7)),texture=sprites.get(key)
    if(!texture){
      let old=g,original=seed
      texture=document.createElement('canvas');texture.width=texture.height=100
      g=texture.getContext('2d');g.scale(1.66,1.66)
      leaves(30,30,20,20,level,density);sprites.set(key,texture)
      g=old;seed=original
    }
    for(let k=Math.ceil(w*h*.27*density+24)*8;k>0;k--)r()
    g.drawImage(texture,x-w*1.5,y-h*1.5,w*3,h*3)
  }
  function leaves(x,y,w,h,brightness=0,density=1){
    let H=85+r(30),L=25+brightness
    const bloom=spring&&density<.6
    if(bloom){H=pink?323+H*.19:25+H*.16;L+=pink?34:22}
    if(autumn){H=(density<.6?-54:-32)+.76*H;L+=9}
    if(winter){H=195+H*.09;L+=density<.6?33:29}
    dot(x,y,w,h,gradient(x-w*.7,y-h,x+w*.4,y+h,hue(H,winter?17:bloom?92:54,L+24),hue(H+6,winter?19:bloom?80:52,L),hue(winter?204:autumn||bloom?H-12:144,winter?24:52,L-16)))
    for(let i=0;i<w*h*.27*density+24;i++){
      let a=r(6.283),t=Math.sqrt(r())*(density<.6?1.22:1.02),dx=t*Math.cos(a),dy=t*Math.sin(a)
      dot(x+dx*w,y+dy*h,.6+r(2.4),.5+r(1.3),hue(H+r(17)-7,(bloom?72:autumn?60:40)+r(25),L+8+r(22)-dy*17-dx*10-9),a+r(1))
    }
  }
  function trail(x,y,h){
    let prev=[x,y]
    for(let i=0;i<h;i+=3){let u=x+Math.sin(i*.115)*2.3+i*.085;line([prev,[u,y+i]],'#566c28',.7);prev=[u,y+i];let o=r()>.5?1:-1;dot(u+o*2,y+i,1+r(3)*(1-i/h),1+r(2),hue(78+r(35),49,24+r(28)),o*.96)}
  }
  function pine(x,y,h){
    g.save();g.translate(x,y);g.scale(h/130,h/130)
    glow(7,0,43,8,'#081909cc')
    poly([[-3,0],[2,0],[.5,-125]],'#46361f')
    let H=119+r(35)
    for(let k=0;k<15;k++){
      let cy=-17-7*k,w=(17-k)*(1.2+r(.8))
      for(let j=0;j<12;j++){
        let dir=j%2?1:-1,dx=dir*w*(.3+r(.7)),dy=cy+r(8)
        let color=hue((winter?192:autumn?H-60:H)+r(8),31+r(16),10+k*.95+(dir<0?12:0)+r(9)+(winter&&j%3?37:0))
        poly([[0,cy-15],[dx,dy],[dx*.62,dy-2],[dx*.87,dy+3],[0,cy+r(4)]],color,false)
      }
    }
    g.restore()
  }
  function tree(x,y,h,flipped=false){
    g.save();g.translate(x,y);g.scale((flipped?-1:1)*h/310,h/310)
    glow(0,2,74,16,'#0a1909c9')
    const foliage=[]
    function branch(x,y,angle,len,w,depth){
      let u=x+Math.cos(angle)*len,v=y+Math.sin(angle)*len
      let a=(angle-1.57),dx=w*Math.cos(a),dy=w*Math.sin(a)
      let m=mix([x,y],[u,v],.52);m[0]+=r(w)-w*.5
      line([[x,y],m,[u,v]],'#2f3022',w*1.4);line([[x+dx*.44,y+dy*.44],m,[u+dx*.32,v+dy*.32]],'#62543a',w*.7)
      line([[x+dx*.55,y+dy*.55],m,[u+dx*.3,v+dy*.3]],'#a19367',w*.17)
      if(depth){
        branch(u,v,angle+.25+r(.6),len*(.63+r(.17)),w*.68,depth-1)
        branch(u,v,angle-.27-r(.6),len*(.66+r(.14)),w*.62,depth-1)
        if(depth===3)branch(u,v,angle-.16,len*.77,w*.62,depth-1)
      }else foliage.push([u,v])
    }
    g.lineCap='round'
    branch(0,0,-1.72,81,14,4);branch(-9,-43,-1.34,69,9,4);branch(-14,-68,-1.59,91,9,3)
    foliage.sort((a,b)=>b[1]-a[1])
    for(let [u,v] of foliage){
      let w=21+r(26),k=r(12)-3
      for(let i=0;i<9;i++){
        let a=r(6.28),t=r(w),dx=Math.cos(a)*t,dy=Math.sin(a)*t*.77
        tuft(u+dx,v+dy,11+r(17),10+r(13),k-(dx*.18+dy*.4)+(v< -185?2:-8),.39)
      }
    }
    g.restore()
  }

  // Cache foliage drawn in code. The terrain mesh, architectural faces and
  // plant positions are projected from world space at each camera heading.
  const pi=Math.PI,TAU=pi*2,cs=Math.cos,sn=Math.sin,lerp=(a,b,k)=>a+(b-a)*k
  function texture(w,h,draw,scale=1.4){
    const c=document.createElement('canvas');c.width=w*scale;c.height=h*scale
    const old=g;g=c.getContext('2d');g.scale(scale,scale);draw();g=old
    return {c,w,h}
  }
  const plants=[],sky=[],props=[]
  function prop(a,x,y,k=1,z=0,base=.95,layer=plants){layer.push({a,x,y,k,z,base})}
  const tex=(count,f)=>Array.from({length:count},(_,i)=>f(i))
  const woods=tex(3,i=>texture(430,435,()=>tree(215,408,343,!!(i%2))))
  const needles=tex(6,()=>texture(95,170,()=>pine(48,158,145)))
  const stones=tex(6,()=>texture(160,100,()=>rock(80,92,84,86,0)))
  const shrub=tex(12,i=>texture(61,54,()=>{
   for(let j=0;j<6;j++)tuft(17+r(27),29+r(12),8+r(10),9+r(8),i%4*3-5)
   if(i%2===0)for(let j=0;j<14;j++){
    let x=11+r(41),y=12+r(19)
    line([[x,y+12],[x+2,y]],'#799534',1)
    dot(x+2,y,1+r(1.4),1+r(1.5),winter?'#fff':autumn?'#fff479':i%4?'#fffdf6':pink?'#ff93c2':'#ffdb55')
   }
  },1.6))
  const vines=tex(7,()=>texture(49,115,()=>{for(let j=0;j<5;j++)trail(10+r(17),3,35+r(70))}))
  const waterfall=texture(140,312,()=>{
   glow(72,209,63,90,'#9cf7f574')
   for(let j=0;j<145;j++){
    let x=29+r(81),y=10+r(9),h=170+r(125),w=r(3)+.6
    line([[x,y-5],[x,y+9],[x,y+20],[x+3+r(12),y+h]],gradient(x,y,x,y+h,j%4?'#e4fffdd8':'#5ed8ccbb','#e6ffff00'),w)
    dot(x,y,r(6),r(3),'#f9fffe96')
   }
  })
  const radii=tex(52,i=>i>10&&i<16?384:359+r(35))
  const rim=radii.map((v,i)=>[cs(i*TAU/52)*v,sn(i*TAU/52)*v,0])
  const rings=[rim,...[.92,.78,.57,.34,.16,.025].map((f,j)=>rim.map(([x,y],i)=>{
   let m=f-.055+r(.105),z=-[37,106,171,234,295,337][j]-r(21)
   return [x*m+sn(i*3)*9,y*m+cs(i*5)*6,z]
  }))]
  const cliffs=[]
  for(let j=1;j<rings.length;j++)for(let i=0;i<rim.length;i++){
   let next=(i+1)%rim.length,A=rings[j-1],B=rings[j]
   for(let tri of [[A[i],A[next],B[i]],[B[i],A[next],B[next]]]){
    let cloud=(tri[1][0]-tri[0][0])*.24+r(16)
    cliffs.push({p:tri,c:j===1&&r()<.67?hue(winter?200:autumn?41:94,winter?19:42,winter?62+r(16):22+r(14)):slate(Math.max(9,14+cloud+(j>2?4:0)))})
   }
  }
  const pick=a=>a[Math.floor(r(a.length))]
  for(let i=0;i<195;i++){
   let ang=TAU*i/195,t=347+r(26),x=cs(ang)*t,y=sn(ang)*t
   if(y>300&&x>-19&&x<97)continue
   prop(pick(shrub),x,y,.48+r(.64),-7,.8)
   if(i%4===0)prop(pick(vines),x*1.05,y*1.05,.28+r(.73),7,.06)
   if(i%9===0)prop(pick(stones),x*.94,y*.94,.26+r(.37))
  }
  for(let i=0;i<17;i++){
   let ang=.082+i*TAU/17,t=384+r(45)
   prop(pick(stones),t*cs(ang),t*sn(ang),.08+r(.26),-45-r(170),.95,sky)
  }
  prop(pick(stones),7,15,.13,-386,.95,sky)
  for(let [x,y,k,i] of [[-222,-137,.85,0],[204,-188,.66,1],[250,49,.52,2],[-270,42,.41,1]])prop(woods[i],x,y,k)
  for(let [x,y,h] of [[-296,-74,170],[-302,14,125],[-213,64,202],[-185,103,124],[-255,131,118],[-174,-250,173],[-82,-259,148],[258,-156,145],[292,-101,181],[299,-45,126],[280,121,112],[247,196,93],[70,-313,99],[-36,-311,117]])prop(pick(needles),x,y,h/142)
  for(let [x,y,f] of [[-165,-190,1.35],[-218,40,.76],[-253,110,1.02],[207,-149,.85],[-105,85,.66],[288,138,.83],[261,203,.46],[-123,271,.35],[131,271,.6],[-35,-281,.68],[-174,207,.42]])prop(pick(stones),x,y,f)
  for(let [x,y,dx,dy] of [[-255,-106,75,90],[184,-209,63,41],[-204,127,56,40],[272,64,43,99],[182,236,79,50],[-210,204,51,44],[99,-271,60,39],[-102,124,41,30]])for(let n=0;n<22;n++)prop(pick(shrub),x+r(dx*2)-dx,y+r(dy*2)-dy,.52+r(.58))
  const lawn=texture(810,810,()=>{
   g.translate(405,405)
   g.fillStyle=winter?'#dfedf5':autumn?'#d9b855':gradient(-250,-250,205,334,'#3f773d','#80aa45','#b4d85f','#5d8e3d');g.fillRect(-405,-405,810,810)
   for(let j=0;j<26000;j++)dot(r(800)-400,r(800)-400,r(2.7),r(2.6),j%2?'#eaffb535':'#244a2432')
   glow(55,-15,285,198,'#062419e5')
   for(let item of plants)if(item.z===0)glow(item.x,item.y,item.k*item.a.w*.4,item.k*item.a.w*.25,'#172415ce')
   // Gravel walk and watercourse
   for(let i=0;i<9;i++){
    let x=57+i*9+Math.sin(i*.62)*21,y=148+i*19
    poly([[x-25,y],[x+28,y-2],[x+25,y+13],[x-23,y+14]],winter?'#fff':'#faf6e4')
   }
   let river=new Path2D()
   river.moveTo(-264,47);river.bezierCurveTo(-211,114,-127,108,-139,173);river.bezierCurveTo(-156,247,9,260,-4,396);river.lineTo(82,396);river.bezierCurveTo(91,276,-89,200,-69,159);river.bezierCurveTo(-30,74,-178,84,-179,31);river.closePath()
   g.lineWidth=17;g.strokeStyle='#456742';g.stroke(river)
   g.fillStyle=gradient(-142,39,3,383,'#224d42','#53bdb4','#8ee8d9','#32b5a9','#bdffff');g.fill(river)
   g.save();g.clip(river);for(let i=0;i<1150;i++)dot(-243+r(333),35+r(360),2+r(10),r(1.5),'#efffff7c',-.33);g.restore()
   g.fillStyle='#f2e2b6';g.fillRect(-103,-302,178,137)
   for(let i=0;i<16;i++){g.fillStyle=i%3?'#b08158':'#cd9667';g.fillRect(-102+11*i,-302,10,137)}
   glow(-20,-253,102,64,'#41280888')
  },1.55)
  function draw(canvas,degrees=27,elevation=.371,stageMode=false){
    g=canvas.getContext('2d');const size=canvas.width/1000
    g.setTransform(size,0,0,size,0,0);g.clearRect(0,0,1000,930)
    const a=degrees*pi/180,c=cs(a),s=sn(a),q=elevation,zs=Math.sqrt(1-q*q)
    const depth=(x,y)=>x*s+y*c
    function P(x,y,z=0){return [500+x*c-y*s,466+depth(x,y)*q-z*zs]}
    function face(pts,color){poly(pts.map(p=>P(...p)),color)}
    function paint(o){const [x,y]=P(o.x,o.y,o.z),{a,k,base}=o;g.drawImage(a.c,x-a.w*k/2,y-a.h*k*base,a.w*k,a.h*k)}
    const ivory=['#fdfff9','#e2e8df','#a7bdb3'],dark=['#364e49','#162926','#2a3d38'],wood=['#c49862','#89603c','#61442c']
    function cuboid(x,y,z,w,d,h,[top,front,side]){
     const X=x+w,Y=y+d,Z=z+h,fx=s>0?X:x,fy=c>0?Y:y
     face([[fx,y,z],[fx,Y,z],[fx,Y,Z],[fx,y,Z]],side)
     face([[x,fy,z],[X,fy,z],[X,fy,Z],[x,fy,Z]],front)
     face([[x,y,Z],[X,y,Z],[X,Y,Z],[x,Y,Z]],top)
    }
    const floor=(x,y,z,w,d,h,colors)=>cuboid(x,y,z,w,d,h,colors)
    function windows(x,y,z,w,d,h){
     const wall=(ox,oy,dx,dy,n,slats)=>{
       function panel(u,v,u2,v2,col){face([[ox+dx*u,oy+dy*u,z+v],[ox+dx*u2,oy+dy*u2,z+v],[ox+dx*u2,oy+dy*u2,z+v2],[ox+dx*u,oy+dy*u,z+v2]],col)}
       for(let i=0;i<n;i++){
        let l=i/n,k=(i+1)/n,A=P(ox+dx*l,oy+dy*l,z),B=P(ox+dx*k,oy+dy*k,z+h)
        let gold=night||i%3===1||i===0
        const glass=gradient(...A,...B,...(gold?['#68472a','#f0b661','#aa8145','#2c392e']:['#57483b','#547264','#26433f','#172826']))
        panel(l,0,k,h,glass)
        if(i===2||i===0){panel(l+.012,10,k-.012,19,'#b58150');panel(l+.02,19,k-.02,21,'#eed8a4')}
        if(i%3===1){panel(l+.05,h-18,l+.054,h,'#2c3326');panel(l+.029,h-21,l+.074,h-17,'#fff4b6')}
        face([[ox+dx*l,oy+dy*l,z+h*.1],[ox+dx*(l+.6/n),oy+dy*(l+.6/n),z+h],[ox+dx*k,oy+dy*k,z+h],[ox+dx*(l+.4/n),oy+dy*(l+.4/n),z+h*.1]],'#d5ffe81c')
        panel(l,0,l+.011,h,'#182727')
       }
       panel(.99,0,1,h,'#162622')
       if(slats)for(let j=0;j<14;j++){
        let u=slats>0?.735+j*.019:j*.019
        panel(u,0,u+.012,h,j%2?'#7d5130':'#966a43');panel(u,0,u+.003,h,'#e2b17c')
       }
     }
     wall(x,y+(c>0?d:0),w,0,w>240?8:6,c>0?1:-1)
     wall(x+(s>0?w:0),y,0,d,5,s>0?-1:1)
    }
    function house(lift=0,part=0){
     g.save()
     const offset=P(51,-52,0)
     g.translate(offset[0]-500,offset[1]-466)
     if(!part||part===1){
     cuboid(-167,-100,2,334,201,9,dark);cuboid(-172,-105,11,344,210,10,ivory)
     windows(-151,-88,21,302,165,84)
     cuboid(-175,-106,105,350,214,6,dark);cuboid(-176,-107,111,352,216,10,ivory)
     }
     g.translate(0,-lift*53)
     if(!part||part===2){
     windows(-115,-93,121,222,126,71)
     // Balcony, trim and solar panels
     const rail=(x,y,w,d)=>{for(let j=0;j<=5;j++)cuboid(x+w*j/5,y+d*j/5,121,2,2,25,dark);cuboid(x,y,146,w||2,d||2,2.3,dark)}
     if(s>0)rail(160,-90,0,183);else rail(-159,-90,0,183);if(c>0){rail(-159,94,131,0);rail(26,94,136,0)}
     }
     g.translate(0,-lift*38)
     if(!part||part===3){
     cuboid(-134,-111,192,266,167,6,dark);cuboid(-135,-112,198,268,169,10,ivory)
     cuboid(-125,-102,208,248,150,3,['#e0eae1','#b1c3b8','#bdcec2'])
     for(let j=0;j<3;j++)for(let k=0;k<2;k++){
      let x=-70+j*48,y=-82+k*49
      cuboid(x,y,211,46,46,3,['#34525a','#223e46','#365652'])
      for(let a=1;a<6;a++)line([P(x+a*7.66,y,214),P(x+a*7.66,y+46,214)],'#aacacd91',.85)
      for(let a=1;a<4;a++)line([P(x,y+a*11.5,214),P(x+46,y+a*11.5,214)],'#aacacd79',.9)
     }
     if(winter){cuboid(-136,-114,214,270,172,4,['#fff','#c4d8dd','#d2e3ee'])}
     }
     if(!part||part===1){
     if(c>0)for(let j=0;j<6;j++)cuboid(-64,105+j*12,17-j*3,88,12,4,ivory)
     if(night){let p=P(16,34,60);glow(...p,169,93,'#ec973948')}
     }
     g.restore()
    }
    function patio(){
     for(let j=0;j<3;j++){let t=j*TAU/3;floor(-32+cs(t)*54,-236+sn(t)*44,1,24,24,17,ivory)}
     cuboid(-43,-247,2,46,42,20,wood);cuboid(-22,-227,22,3,3,82,dark)
     const pts=tex(8,i=>[-20+cs(i*pi/4)*68,-226+sn(i*pi/4)*68,87])
     for(let i=0;i<8;i++)face([pts[i],pts[(i+1)%8],[-20,-226,112]],i%2?'#fdf9e3':'#bed9ce')
    }
    const layer=(from,h,fn,key)=>{
     if(!stageMode){fn();return}
     if(stageMode==="direct")return (dy=0)=>{g.save();g.translate(0,dy);fn();g.restore()}
     if(key&&stageMode[key]){
       const old=g,C=stageMode[key];C.width=canvas.width;C.height=Math.ceil(h*size)
       C.style.top=(from/9.3)+'%';C.style.height=(h/9.3)+'%'
       g=C.getContext('2d');g.setTransform(size,0,0,size,0,-from*size);fn();g=old
       return key==='floor'?dy=>{C.style.transform='translate3d(0,'+(dy*100/h).toFixed(3)+'%,0)'}:()=>{}
     }
     const old=g,layer=document.createElement('canvas')
     layer.width=canvas.width;layer.height=Math.ceil(h*size)
     g=layer.getContext('2d');g.setTransform(size,0,0,size,0,-from*size)
     fn();g=old
     return (dy=0)=>g.drawImage(layer,0,from+dy,1000,layer.height/size)
    }
    function ground(){
    sky.filter(o=>depth(o.x,o.y)<0).forEach(paint)
    // Sort triangles far to near. Back-facing facets are covered by the lawn.
    let sorted=cliffs.map(t=>({t,d:t.p.reduce((n,[x,y,z])=>n+depth(x,y)+z*q,0)})).sort((a,b)=>a.d-b.d)
    for(let {t} of sorted)face(t.p,t.c)
    }
    function garden(){
    face(rim,'#657645');g.save();g.clip();g.transform(c,q*s,-s,q*c,500,466);g.drawImage(lawn.c,-405,-405,810,810);g.restore()
    }
    const all=plants.map(o=>({o,d:depth(o.x,o.y)}))
    all.push({d:depth(51,-52),fn:house},{d:depth(-20,-226),fn:patio})
    all.sort((a,b)=>a.d-b.d)
    if(!stageMode){
    ground();garden()
    for(let item of all){
     if(item.fn)item.fn()
     else if(item.o.a.h!==115||item.d>25)paint(item.o)
    }
    }
    function finish(){
    let fall=P(39,379,0),facing=depth(39,379)/381
    if(facing>-.06){
     g.save();g.globalAlpha=Math.min(1,(facing+.06)*6);let w=137*Math.max(.34,Math.abs(c))
     g.drawImage(waterfall.c,fall[0]-w/2,fall[1]-13,w,283);g.restore()
    }
    sky.filter(o=>depth(o.x,o.y)>=0).forEach(paint)
    return {x:fall[0],y:fall[1],factor:facing,w:82*Math.max(.34,Math.abs(c))}
    }
    if(!stageMode)return finish()
    // Static depth passes are rebuilt only for a new camera or a new season.
    const terrain=layer(255,636,ground,"floor")
    const back=layer(100,570,()=>{
     garden();patio()
     for(const {o,d} of all)if(o&&d<0&&o.a.h!==115&&o.a.h!==435)paint(o)
    },"lawn")
    const verge=layer(248,682,()=>{
      for(const {o,d} of all)if(o&&d>=0&&o.a.h!==435&&o.a.h!==170&&(o.a.h!==115||d>25))paint(o)
      finish()
    },"rim")
    const treeline=all.filter(({o,d})=>o&&(o.a.h===435||d>=0&&o.a.h===170))
    const floors=stageMode==='direct'?null:[1,2,3].map(n=>layer(150,435,()=>house(0,n)))
    const fall=P(39,379,0),facing=depth(39,379)/381
    function canopy(near,t,away){
     for(const {o,d} of treeline){
      if((d>0)!==near)continue
      const h=near?1-.67*t:1-.24*t
      const scale=h*(1-away*.18)
      paint({...o,k:o.k*scale,x:o.x*(1+t*.08),y:o.y*(1+t*.08)})
     }
    }
    const out=canvas.getContext('2d')
    return function compose(p){
     g=out
     g.setTransform(size,0,0,size,0,0);g.clearRect(0,0,1000,930)
     const t=tourEase((p-.12)/.56),f=p%1,cross=sn(pi*tourEase((f-.12)/.76))
     const gap=26*cross+tourEase((p-1.3)/.6)*9+tourEase((p-2.3)/.55)*15
     terrain(gap)
     if(gap>.1){
       g.save();g.globalAlpha=Math.min(1,gap/9)
       const rose=tourEase((p-1.21)/.58),mint=tourEase((p-2.21)/.58)
       const col='rgb('+[255-32*rose-90*mint,215-51*rose+91*mint,137+118*rose-21*mint].map(Math.round).join(',')+')'
       for(let i=1;i<=3;i++)line(rim.slice(0).map(([x,y])=>P(x*.992,y*.992,-gap*i/3)),i===3?col:'#fff9',i===3?2.4:1.3)
       g.restore()
     }
     back();canopy(false,t,cross)
     if(p<.55){
       const a=tourEase((p-.16)/.39)
       g.save();g.globalAlpha=1-tourEase((a-.46)/.54)
       g.translate(500,466);g.scale(1-a*.65,1-a*.65);g.translate(-500-80*a, -466-143*a)
       const lifting=sn(a*pi)
       if(floors){floors[0]();floors[1](-lifting*53);floors[2](-lifting*91)}
       else house(lifting)
       g.restore()
     }
     if(p>.27)installations(g,p,degrees,night)
     canopy(true,t,cross);verge()
     return {x:fall[0],y:fall[1],factor:facing,w:82*Math.max(.34,Math.abs(c))}
    }
  }
  return {draw}
}
let islandCache,cacheName='',cascade
function forest(canvas,night=false,season='summer',flower='peach',degrees=27,elevation=.371){
 const key=season+flower+night
 if(key!==cacheName){islandCache=islandModel(night,season,flower);cacheName=key}
 return islandCache.draw(canvas,degrees,elevation)
}
