const seasons={spring:['Xuân','Flower2'],summer:['Hạ','Sun'],autumn:['Thu','Leaf'],winter:['Đông','Snowflake']}
let season='spring',flower='peach',scrollWatch=null
try{let s=localStorage.getItem('hnt-season');if(Object.hasOwn(seasons,s))season=s;if(localStorage.getItem('hnt-flower')==='apricot')flower='apricot'}catch{}
function applySeason(){
 const b=$('.seasons');if(!b)return
 document.body.dataset.season=season;document.body.dataset.flower=flower
 try{localStorage.setItem('hnt-season',season);localStorage.setItem('hnt-flower',flower)}catch{}
 b.innerHTML=`<div class="seasonrail" aria-label="Bốn mùa">${Object.entries(seasons).map(([id,[label,icon]])=>button('season:'+id,label,icon,season===id?'on':'',`aria-pressed="${season===id}"`)).join('')}</div>${season==='spring'?`<div class="blossoms">${button('flower:apricot','<i></i>Mai vàng','','apricot '+(flower==='apricot'?'on':''),`aria-pressed="${flower==='apricot'}"`)}${button('flower:peach','<i></i>Đào hồng','','peach '+(flower==='peach'?'on':''),`aria-pressed="${flower==='peach'}"`)}</div>`:''}`
 scenery();renderForest(true)
 if(!quiet)$('.drift').animate([{opacity:.7},{opacity:1}],{duration:550,easing:'ease-out'})
}
function weather(g,t){
 if(season==='summer')return
 const winter=season==='winter',fall=season==='autumn'
 g.save()
 for(let i=0;i<(winter?124:34);i++){
  const a=i*54.3+t*.0014,y=((t*(.031+.013*(i%5))+i*327)%910)-12
  const x=(i*179+72*Math.sin(a*.41)+1000)%1000
  const w=(winter?1.5:3)+(i%4)*.95
  g.globalAlpha=(.38+.14*(i%4))*Math.min(1,Math.max(0,(910-y)/130),Math.max(0,y/80))
  g.save();g.translate(x,y);g.rotate(a)
  g.fillStyle=winter?'white':fall?['#ee7f2c','#ab4b1b','#e7a527'][i%3]:flower==='peach'?(i%2?'#f489aa':'#ffc1d2'):'#ffc125'
  if(winter){g.beginPath();g.arc(0,0,w*.84,0,Math.PI*2);g.fill()}
  else{g.beginPath();g.moveTo(-w,0);g.quadraticCurveTo(-w,-w,w*.8,-w*.25);g.quadraticCurveTo(1.2*w,1.3*w,-w,0);g.fill()}
  g.restore()
 }
 g.restore()
}
