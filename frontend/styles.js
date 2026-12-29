/* Six looks for the signed-in app. Each one has its own navigation, type, surfaces and overview layout. */
const styleOf=(l=myLook())=>l.style||'classic'
const styleNotes={classic:'Thanh trên, đảo bốn mùa',desk:'Thanh bên, gọn và phẳng',paper:'Giấy kem, thẻ đánh dấu',bento:'Ô nhiều màu, dock dưới',calm:'Một cột, chỉ việc hôm nay',board:'Dày số liệu, góc vuông'}
/* Small drawings of each layout. r: x y width height radius colour */
const styleArt={
 classic:['#eef4f1',[[6,6,148,11,5,'#fff'],[52,9,56,5,3,'#157455'],[6,22,98,34,6,'#a9d8c8'],[12,31,40,6,2,'#17473a'],[12,41,26,4,2,'#4b8573'],[108,22,46,34,6,'#e6e1fa'],[6,61,46,34,6,'#fff'],[57,61,46,34,6,'#fff'],[108,61,46,34,6,'#fff']]],
 desk:['#fafbfd',[[0,0,36,100,0,'#eef0f8'],[6,8,20,5,2,'#4a56c9'],[6,22,24,5,2,'#cdd3f0'],[6,32,18,4,2,'#aab0c8'],[6,41,21,4,2,'#aab0c8'],[6,50,16,4,2,'#aab0c8'],[46,10,46,7,2,'#2b3050'],[46,24,106,14,3,'#e6e9fb'],[46,45,66,47,3,'#fff'],[118,45,34,21,3,'#fff'],[118,71,34,21,3,'#fff']]],
 paper:['#e6dcc8',[[14,7,24,12,4,'#c96f4a'],[41,7,24,12,4,'#d9a441'],[68,7,24,12,4,'#7d9a6a'],[95,7,24,12,4,'#6b8fa8'],[8,16,144,80,3,'#fffaf0'],[79,16,2,80,0,'#d8c9ac'],[17,25,42,7,2,'#6e3f28'],[17,40,52,2,1,'#d8c9ac'],[17,50,52,2,1,'#d8c9ac'],[17,60,52,2,1,'#d8c9ac'],[17,70,52,2,1,'#d8c9ac'],[90,28,52,2,1,'#d8c9ac'],[90,38,52,2,1,'#d8c9ac'],[90,56,40,14,2,'#f3dfb6']]],
 bento:['#fdf4f7',[[8,8,70,38,10,'#f2789f'],[14,18,36,7,3,'#fff'],[83,8,32,17,7,'#ffd36e'],[120,8,32,17,7,'#8fd9c0'],[83,29,32,17,7,'#a9b8ff'],[120,29,32,17,7,'#ffb38a'],[8,51,44,27,9,'#fff'],[57,51,44,27,9,'#fff'],[106,51,46,27,9,'#fff'],[42,84,76,12,6,'#3a2a45'],[48,87,6,6,3,'#f2789f'],[61,87,6,6,3,'#ffd36e'],[74,87,6,6,3,'#8fd9c0'],[87,87,6,6,3,'#a9b8ff'],[100,87,6,6,3,'#ffb38a']]],
 calm:['#fbfaf8',[[8,8,8,5,2,'#3f4a45'],[54,9,12,3,1,'#3f4a45'],[72,9,12,3,1,'#c2c5c0'],[90,9,12,3,1,'#c2c5c0'],[55,24,50,15,3,'#3f4a45'],[62,45,36,4,2,'#a9ada7'],[42,60,76,2,1,'#dcdeda'],[42,70,76,2,1,'#dcdeda'],[42,80,76,2,1,'#dcdeda'],[42,90,76,2,1,'#dcdeda']]],
 board:['#e9eef0',[[0,0,16,100,0,'#10191d'],[5,8,6,6,1,'#35d0b0'],[5,22,6,5,1,'#5b6d74'],[5,34,6,5,1,'#5b6d74'],[5,46,6,5,1,'#5b6d74'],[22,8,30,17,1,'#fff'],[56,8,30,17,1,'#fff'],[90,8,30,17,1,'#fff'],[124,8,30,17,1,'#fff'],[25,16,16,5,1,'#0e8a7d'],[59,16,20,5,1,'#1d2b30'],[93,16,13,5,1,'#d9722f'],[127,16,18,5,1,'#1d2b30'],[22,30,41,63,1,'#fff'],[67,30,41,63,1,'#fff'],[112,30,42,63,1,'#fff'],[71,82,5,8,0,'#0e8a7d'],[79,74,5,16,0,'#0e8a7d'],[87,66,5,24,0,'#0e8a7d'],[95,78,5,12,0,'#0e8a7d']]]
}
const styleDrawing=k=>`<svg viewBox="0 0 160 100" aria-hidden="true" preserveAspectRatio="xMidYMid slice"><rect width="160" height="100" fill="${styleArt[k][0]}"/>${styleArt[k][1].map(([x,y,w,h,r,c])=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`).join('')}</svg>`
const stylePicker=(now,act)=>`<div class="stylePick">${Object.entries(appStyles).map(([k,n])=>`<button type="button" data-do="${act(k)}" class="${now===k?'on':''}" aria-pressed="${now===k}">${styleDrawing(k)}<b>${n}${now===k?I('Check',14):''}</b><small>${styleNotes[k]}</small></button>`).join('')}</div>`
async function setStyle(k){
 if(!Object.hasOwn(appStyles,k)||k===styleOf())return
 await flushNote()
 await update(d=>{if(k==='classic')delete d.look.style;else d.look.style=k},'Đã đổi sang phong cách '+appStyles[k])
 lookDraft=null;moreCalm=false;settings()
}

let moreCalm=false
/* One line of figures, each opening its own section */
function figures(s,gs){
 const t=today(),open=myWork().filter(x=>x.date===t&&!x.done).length,shown=v=>showCash?money(v):'••••••'
 const out=[['nav:list','Việc hôm nay',open,'ListTodo','#d97a3e']]
 if(cardOn('money'))out.push(['nav:finance','Số dư',shown(s.cash),'Wallet','#15916a'],['fintab:log','Đã chi tháng này',shown(s.spent),'TrendingDown','#d0553f'])
 if(cardOn('goals'))out.push(['nav:goals','Mục tiêu năm',(gs.length?Math.round(sum(gs,g=>g.percent)/gs.length):0)+'%','Target','#8055ce'])
 if(cardOn('growth'))out.push(['growTab:focus','Tập trung hôm nay',minutesText(focusOf(t)),'Timer','#3273e0'],['growTab:cards','Thẻ cần ôn',dueCards().length,'GalleryHorizontalEnd','#c2557f'])
 return out
}
const figureTiles=list=>list.map(([a,n,v,i,c])=>`<button class="figure" data-do="${a}" style="--hue:${c}">${I(i,17)}<small>${n}</small><strong>${v}</strong></button>`).join('')
/* p holds the finished cards. Each style only decides where they go. */
function styledHome(k,p){
 const l=myLook(),t=today(),own=l.scene==='cover'&&l.cover
 const date=dateLong(t)+', '+t.slice(0,4)+(showLunar()?' · '+lunarText(t)+' âm lịch'+(holidayOf(t)?' · '+holidayOf(t):''):'')
 const acts=`<div class="row">${button('newtodo','Thêm việc','Plus','btn primary')}${button('note','Ghi chú mới','SquarePen')}</div>`
 const hello=`<header class="sxHello ${own?'covered':''}" ${coverStyle(l)}><div>${k==='calm'?`<div class="haClock">${vnClock.format(new Date()).slice(0,5)}</div>`:''}<small>${date}</small><h1>${clean(helloWord(l))} ${clean(shortName())}</h1>${l.line?`<p class="ownLine">${clean(l.line)}</p>`:''}<p>${p.desc}</p></div>${acts}</header>`
 const zone=(...x)=>{const s=x.filter(Boolean).join('');return s?`<div class="zone">${s}</div>`:''}
 const wrap=x=>`<div class="sx sx-${k}">${x}</div>`,cols=(...z)=>{const f=z.filter(Boolean);return f.length?`<div class="sxCols n${f.length}">${f.join('')}</div>`:''}
 if(k==='desk')return wrap(hello+p.pilot+p.start+cols(zone(p.day,p.next,p.growth),zone(p.money,p.goals,p.notes,p.moments)))
 if(k==='paper')return wrap(cols(zone(hello,p.day,p.next,p.moments),zone(p.start,p.pilot,p.goals,p.notes,p.money,p.growth)))
 if(k==='bento')return wrap(hello+`<div class="figures">${figureTiles(p.figures.slice(0,4))}</div>`+p.start+p.day+p.money+zone(p.goals,p.notes)+p.pilot+p.growth+p.moments+p.next)
 if(k==='calm')return wrap(hello+p.pilot+p.start+p.day+p.next+`<div class="figures">${figureTiles(p.figures.slice(1,5))}</div>`+(p.goals||p.notes||p.money||p.growth||p.moments?button('calmMore',moreCalm?'Thu gọn':'Xem thêm',moreCalm?'ChevronUp':'ChevronDown','textbtn calmMore',`aria-expanded="${moreCalm}"`)+(moreCalm?p.goals+p.notes+p.money+p.growth+p.moments:''):''))
 return wrap(hello+`<div class="figures">${figureTiles(p.figures)}</div>`+p.start+cols(zone(p.day,p.next),zone(p.money,p.goals),zone(p.pilot,p.notes,p.moments))+p.growth)
}
