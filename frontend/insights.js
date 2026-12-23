
function peakArt(){
 return `<svg viewBox="0 0 380 190" width="100%" height="100%" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><defs><linearGradient id="peak" x2="0.2" y2="1"><stop stop-color="#d9c8ff"/><stop offset="1" stop-color="#9a72d8"/></linearGradient><linearGradient id="peakB" x2=".6" y2="1"><stop stop-color="#9d78d9"/><stop offset=".92" stop-color="#673ca9"/></linearGradient></defs>
 <circle cx="223" cy="95" r="78" fill="#fffee4" opacity=".72"/><circle cx="223" cy="95" r="87" stroke="#fff" stroke-opacity=".7" fill="none" stroke-dasharray="3 7"/>
 <path d="M-5 190 89 97 107 113 126 86 228 190Z" fill="#b297e0"/><path d="M158 190 289 91 379 190Z" fill="#a286d7"/>
 <path d="M48 195 190 48 232 97 248 90 355 195Z" fill="url(#peak)"/><path d="M190 48 232 97 247 90 360 194H169L213 136 187 122 205 93Z" fill="url(#peakB)"/>
 <path d="M190 48 142 98 166 85 171 95 185 78 202 92 216 93 232 111 224 88Z" fill="#fff" opacity=".93"/>
 <path d="M190 49V9" stroke="#553593" stroke-width="3"/><path d="M191 10q13 -5 22 0t21 0l-7 11 7 9q-11 6 -24 0t-19 0Z" fill="#7744cc"/>
 <path d="M12 190Q70 134 112 138T185 160 286 149 380 190V200H12Z" fill="#8461bd" opacity=".65"/>
 <path d="M66 190 Q154 166 129 148T168 117 182 78" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-dasharray="2 7" fill="none"/></svg>`
}
function flowChart(s){
 const diffs=new Map()
 for(let x of s.current)diffs.set(x.date,(diffs.get(x.date)||0)+(positive(x)?x.amount:-x.amount))
 const values=[]
 let total=s.cash
 for(let d=s.cut;month(d)===s.m;d=plus(d,-1)){
  values.unshift([d,total])
  total-=diffs.get(d)||0
 }
 const hi=Math.max(...values.map(v=>v[1]),total),lo=Math.min(...values.map(v=>v[1]),total)
 const y=v=>hi===lo?54:100-87*(v-lo)/(hi-lo)
 const path=`M0 ${y(total)}`+values.map(([d,v],i)=>`L${(i+1)*600/values.length} ${y(v)}`).join('')
 return `<section class="panel funds"><div class="rowHead"><h3>${glyphHead('ChartSpline','Biến động số dư','#13886c')}</h3>${button('fintab:log','Giao dịch','ArrowRight','seeMore')}</div>
 <div class="flowRead">Số dư cuối ngày <span id="cashDate">${compactDate(s.cut)}</span><b id="cashValue">${money(s.cash)}</b></div>
 <div class="trend"><svg viewBox="0 0 600 110" aria-hidden="true" preserveAspectRatio="none"><defs><linearGradient id="fundGradient" x1="0" y1="0" x2="0" y2="1"><stop stop-color="currentColor" stop-opacity=".28"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs>
 <path d="${path}V110H0Z" fill="url(#fundGradient)"/><path d="${path}" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>
 ${values.map(([d,v],i)=>`<button data-do="cashDay:${d}" data-balance="${v}" style="--point:${y(v)/1.1}%" aria-label="${vnDate(d)}, số dư ${money(v)}"><small>${!i||i===values.length-1||i%5===0&&i<values.length-2?day(d):''}</small></button>`).join('')}</div></section>`
}
function setBalanceLabel(e){
 const dayBtn=e.target.closest('[data-balance]')
 if(!dayBtn||!$('#cashDate'))return
 $('#cashDate').textContent=compactDate(dayBtn.dataset.do.split(':')[1]);$('#cashValue').textContent=money(+dayBtn.dataset.balance)
}
document.addEventListener('pointerover',setBalanceLabel)
document.addEventListener('focusin',setBalanceLabel)

