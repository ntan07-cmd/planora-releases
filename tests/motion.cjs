const fs=require('fs'),assert=require('node:assert/strict')
const src=fs.readFileSync('frontend/journey.js','utf8')
const timing=src.substring(src.indexOf('function scrollEffects'),src.indexOf('function renderForest'))
const go=src.substring(src.indexOf('function goTour'),src.indexOf('function enableScroll'))
const calc=src.substring(src.indexOf('function layTour'),src.indexOf('function scrollEffects'))
const el=()=>({dataset:{},style:{setProperty(n,v){this[n]=v}},classList:{toggle(){},remove(){}},setAttribute(){},removeAttribute(){}})
const trip={center:302,dist:1820,width:1000,nav:el(),chapters:Array.from({length:4},el),world:el(),line:el(),landing:el(),links:Array.from({length:4},el),canvas:el(),count:el(),weather:el(),tints:[el(),el(),el()],pins:[el(),el()]}
const sceneLabel=['home','intro','design','code'],session=null,tracking=null
let queuedTour=0,progress=0,scrollStamp=0,quiet=false,unwind=0,manualAngle=0,chapter=-1,heading=27,renderedAngle=27,orbitFrame=null
let scrollY=0,voyage=null,pending=false,now=100,frame=0
const scheduleTour=()=>pending=true,renderForest=()=>{}
const window={scrollTo(opt){scrollY=Math.round(opt.top)}}
const limitProgress=v=>Math.max(0,Math.min(3,v)),tourEase=x=>x<0?0:x>1?1:x*x*(3-2*x)
const $=()=>null
const test=()=>{
 function step(dt){pending=false;scrollEffects(now+=dt);frame++;assert(Number.isFinite(progress)&&progress>=0&&progress<=3)}
 function settle(hz){
   for(let i=0;i<2000;i++){step(1000/hz);if(!pending)return}
   throw Error('Did not settle')
 }
 for(const hz of [30,60,90,120]){
   for(const p of [0,.1,.285,.45,.5,.69,1,1.46,1.75,2,2.08,2.7,3,1.72,.6,0]){
    scrollY=p*trip.dist;let before=scrollY
    settle(hz)
    assert.equal(before,scrollY);assert(Math.abs(progress-p)<1e-6);assert.equal(chapter,Math.round(p))
    let v=progress;step(1000/hz);assert.equal(progress,v)
    assert.equal(heading,27)
   }
   for(const p of [1,2,3,0]){goTour(p);settle(hz);assert.equal(progress,p);assert.equal(scrollY,p*trip.dist)}
   goTour(3);for(let i=0;i<hz*.42;i++)step(1000/hz)
   cancelTrip();scrollY=195;settle(hz);assert.equal(scrollY,195)
   quiet=true;goTour(2);step(1000/hz);assert.equal(progress,2);quiet=false
 }
 console.log('Motion checks passed at 30/60/90/120 Hz including idle positions, interruption, reverse and reduced motion.',frame,'frames')
}
eval(go+calc+timing+src.substring(src.indexOf('function cancelTrip'),src.indexOf("for(const name of ['wheel'"))+';('+test.toString()+')()')

