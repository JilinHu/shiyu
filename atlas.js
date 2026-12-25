'use strict';
const $=s=>document.querySelector(s);
const land=$('#land'),terrain=$('#terrain'),svg=$('#routes'),markers=$('#markers'),citySelect=$('#city'),list=$('#entries'),scrollBox=$('#scroll');
const e=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// Only accept anthology identifiers and a calendar day, never a return URL.
if(location.search){
 const args=new URLSearchParams(location.search),id=args.get('origin'),edition=args.get('edition');
 if(/^[A-Z]{1,3}\d{1,4}$/.test(id)&&/^\d{5}$/.test(edition)){
  const back=$('#returnHome'),reading=args.get('source')==='reader';
  const peer=args.get('compare'),paired=reading&&/^[A-Z]{1,3}\d{1,4}$/.test(peer);
  back.textContent=paired?'‹　返回诗词对读':reading?'‹　返回诗词解读':'‹　返回当日诗词';
  back.href='./?edition='+edition+(reading?'&read='+id+(paired?'&compare='+peer:''):'#poem-'+id)
 }
}
const places=new Map();
const point=(lon,lat)=>({x:(lon-89)*52,y:(44-lat)*60});
const coord=s=>point(s.lon,s.lat);
for(const poet of poets){
 poet.stops.forEach((stop,index)=>{
  if(!places.has(stop.city))places.set(stop.city,{city:stop.city,rows:[],names:new Set()});
  const c=places.get(stop.city);
  c.rows.push({poet,stop,index});c.names.add(poet.name)
 });
}
function year(row){
 const s=row.stop.year.match(/\d{3,4}/);
 if(s)return +s[0];
 const start=+row.poet.life.match(/\d{3,4}/)[0];
 return start+({'元和初年':35,'十七岁重阳':16,'居乡时，作年未详':30,'熙宁初年':48,'退居江宁后':56}[row.stop.year]||60)
}
const cities=[...places.values()];
for(const c of cities){
 c.rows.sort((a,b)=>year(a)-year(b));
 c.xy=coord(c.rows[0].stop)
}
// Modern city IDs stay in links and lookups. Labels come from the historical
// names already used in the timeline and in the selected works.
function hubName([city,tang,song],at){
 if(at>=1129&&city==='杭州')return '临安';
 if(at>=1129&&city==='南京')return '建康';
 return at<989?tang:song
}
function cityLabel(c,at){
 const hub=mapHubs.find(h=>h[0]===c.city);
 if(hub)return hubName(hub,at);
 const era=at<989?'唐':'宋';
 const row=c.rows.find(r=>r.stop.place===c.city)
  ||c.rows.find(r=>r.poet.era===era)||c.rows[0];
 return row.stop.place.replace(/一带$/,'')
}
function cityOptions(select,at,prompt){
 const period=at<989?'唐':at<1129?'北宋':'南宋';
 if(select.dataset.period===period)return;
 const choices=cities.map(c=>[c.city,cityLabel(c,at)]).sort((a,b)=>a[1].localeCompare(b[1],'zh-CN'));
 select.innerHTML=`<option value="">${prompt}</option>`+choices.map(([id,name])=>
  `<option value="${e(id)}">${e(name)}</option>`).join('');
 select.dataset.period=period
}
let viewYear=744;
$('#poets').innerHTML=['唐','宋'].map(d=>'<b>'+d+'</b>'+poets.filter(p=>p.era===d).map(p=>`<button data-poet="${e(p.name)}">${portrait(p.name)}${e(p.name)}</button>`).join('')).join('');
let poet,city,step=0,previous='',lastStep=0;
if(typeof history!=='undefined'&&'scrollRestoration' in history)history.scrollRestoration='manual';
function openPoet(name,index=0){location.hash=new URLSearchParams({poet:name,step:index+1})}
function openCity(name){
 const q=new URLSearchParams(location.hash.slice(1));
 const to=new URLSearchParams({city:name});
 const at=chronicle.active?$('#yearRange').value:q.get('at');
 if(!at)to.set('period',viewYear);
 if(at){
  to.set('at',at);
  const solo=chronicle.journey?.name||q.get('solo');
  if(solo){to.set('solo',solo);to.set('stop',chronicle.journey?chronicle.journey.i+1:q.get('stop'))}
  for(const k of ['focus','pair','topic','tracks'])if(q.has(k))to.set(k,q.get(k))
 }
 location.hash=to
}
function cityBack(){
 const q=new URLSearchParams(location.hash.slice(1));
 if(q.has('at')||!previous){
  const year=Number.parseInt(q.get('at'),10)||744;
  const to=new URLSearchParams({year});
  if(q.has('solo')){
   to.set('journey',q.get('solo'));to.set('stop',q.get('stop'))
  }
  for(const k of ['focus','pair','topic','tracks'])if(q.has(k))to.set(k,q.get(k));
  location.hash=to
 }else openPoet(previous,lastStep)
}
citySelect.onchange=()=>citySelect.value?openCity(citySelect.value):cityBack();
function piece(w){
 const more='./?read='+encodeURIComponent(w.id)+'&from=atlas'+location.hash;
 return `<div class="work"><a href="${e(more)}" data-work="${e(w.id)}">《${e(w.title)}》<span>解读 ›</span></a><q>${e(w.quote)}</q></div>`
}
function entry({poet:p,stop:s,index:i},n){
 const name=city?p.name:s.place;
 const note=city?s.place:i===step&&s.place!==s.city?'今'+s.city:'';
 return `<article class="${!city&&step===i?'current':''}">
 <button class="stage" data-poet="${e(p.name)}" data-step="${i}" title="${city?'查看'+e(name)+'的生平':'在地图上定位'}"><i>${n+1}</i><time>${e(s.year)}</time>${city?portrait(p.name):''}<strong>${e(name)}${city?' ›':''}</strong><small>${e(note)}</small></button>
 <h3>${e(s.state)}</h3><p>${e(s.event)}</p>${s.works.map(piece).join('')}
 ${city?`<button class="to-city" data-poet="${e(p.name)}" data-step="${i}">查看${e(p.name)}的生平 ›</button>`:`<button class="to-city" data-city="${e(s.city)}">到过${e(cityLabel(places.get(s.city),viewYear))}的 ${places.get(s.city).names.size} 位诗人 ›</button>`}</article>`
}
function poetLinks(name){
 const list=pairChoices.filter(([a,b])=>a===name||b===name);
 return list.length?'<div class="poetLinks">'+list.map(([a,b,y,label])=>`<button data-duo="${a},${b}" data-at="${y}">与${a===name?b:a} · ${label} ›</button>`).join('')+'</div>':''
}
function show(){
 const q=new URLSearchParams(location.hash.slice(1));
 if(chronicle.route(q))return;
 const saved=typeof history!=='undefined'&&history.state?.atlas;
 const restore=saved&&saved.hash===location.hash;
 if(restore){previous=saved.previous;lastStep=saved.lastStep}
 city=places.get(q.get('city'));
 poet=poets.find(p=>p.name===q.get('poet'))||poets.find(p=>p.name===previous)||poets[0];
 step=Math.min(poet.stops.length-1,Math.max(0,(Number.parseInt(q.get('step'),10)||1)-1));
 const at=Number.parseInt(q.get('at'),10);
 viewYear=city?(at||Number.parseInt(q.get('period'),10)||year(city.rows[0])):year({poet,stop:poet.stops[step]});
 const heading=city?cityLabel(city,viewYear):poet.name;
 cityOptions(citySelect,viewYear,'选择地点');
 $('#popularHangzhou').textContent=cityLabel(places.get('杭州'),viewYear);
 citySelect.value=city?city.city:'';
 document.querySelectorAll('#poets button').forEach(b=>b.setAttribute('aria-pressed',!!(!city&&poet.name===b.dataset.poet)));
 if(!city){previous=poet.name;lastStep=step}
 document.title=heading+' · 诗人地图 · 诗遇';
 const backLabel=q.has('solo')?'回到'+q.get('solo')+'行迹':at?'回到 '+at+' 年':previous?'回到'+previous:'年代演示';
 $('#intro').innerHTML=city?
 `<h2>${e(heading)}${heading===city.city?"":"<small>今"+e(city.city)+"</small>"}<button id="return">‹ ${e(backLabel)}</button></h2><p>${city.names.size} 位诗人 · ${city.rows.reduce((n,r)=>n+r.stop.works.length,0)} 篇　${e([...city.names].join("、"))}</p>`:
 `<div class="bioHead">${portrait(poet.name)}<div><h2><b>${poet.era}</b>${e(poet.name)}<small>${e(poet.life)}</small></h2>${journeyButton(poet.name)}<button class="birthJump" data-year="${chronicle.life(poet.name).birth}" data-person="${poet.name}">从出生年看同代人 ›</button></div></div><p>${e(poet.intro)}</p>${poetLinks(poet.name)}`;
 const rows=city?city.rows:poet.stops.map((stop,index)=>({stop,index,poet}));
 list.innerHTML=(city?'':chronicle.biography(poet.name))+rows.map(entry).join('');
 $('#legend').textContent=city?heading+' · '+city.names.size+' 位诗人':poet.name+' · 精选 '+poet.stops.length+' 站';
 scrollBox.scrollTop=0;
 if(!city&&step){
  const a=list.children[step+1];
  scrollBox.scrollTop=a.getBoundingClientRect().top-list.getBoundingClientRect().top
 }
 fit();
 if(restore){
  if(width===saved.width&&height===saved.height){
   zoom=saved.zoom;ox=saved.ox;oy=saved.oy;draw()
  }
  scrollBox.scrollTop=saved.top;
  const anchor=list.querySelector('[data-work="'+saved.work+'"]');
  if(anchor){
   anchor.focus({preventScroll:true});
   // The web font can change line wrapping when returning without a page cache.
   document.fonts.ready.then(()=>requestAnimationFrame(()=>{
    if(anchor.isConnected&&Math.abs(scrollBox.scrollTop-saved.top)<60){
     scrollBox.scrollTop+=anchor.getBoundingClientRect().top-scrollBox.getBoundingClientRect().top-saved.offset
    }
   }))
  }
 }
}
document.addEventListener('click',ev=>{
 const work=ev.target.closest('a[data-work]');
 if(work&&!ev.ctrlKey&&!ev.metaKey&&!ev.shiftKey&&!ev.altKey){
  chronicle.pause();
  const panel=chronicle.active?$('#living'):scrollBox;
  const atlas={hash:location.hash,previous,lastStep,previousView:chronicle.previousView,zoom,ox,oy,width,height,top:panel.scrollTop,
   work:work.dataset.work,offset:work.getBoundingClientRect().top-panel.getBoundingClientRect().top};
  try{history.replaceState({...history.state,atlas},'')}catch{/* The link still carries the map selection. */}
  return
 }
 const b=ev.target.closest('button');if(!b)return;
 if(chronicle.handle(b))return;
 if(b.id==='return'){cityBack();return}
 if(b.dataset.city){if(!chronicle.active&&b.dataset.city===city?.city)fit();else openCity(b.dataset.city);return}
 if(b.dataset.poet){
  const i=Number(b.dataset.step)||0;
  if(!chronicle.active&&!city&&b.dataset.poet===poet.name&&step===i){fit();if(!i)scrollBox.scrollTop=0;return}
  openPoet(b.dataset.poet,i);
 }
});
const W=2392,H=1740;
let zoom=1,ox=0,oy=0,width,height,minZoom;
const clamp=(a,b,c)=>Math.min(c,Math.max(b,a));
function fit(){
 width=land.clientWidth;height=land.clientHeight;
 if(!width||!height)return;
 minZoom=Math.max(width/W,height/H);
 if(chronicle.active){
  if(chronicle.journey){
   const pts=chronicle.journey.events.map(mapPoint);
   for(const hub of mapHubs)pts.push(point(hub[3],hub[4]));
   const xs=pts.map(p=>p.x),ys=pts.map(p=>p.y);
   const l=Math.min(...xs),r=Math.max(...xs),t=Math.min(...ys),b=Math.max(...ys);
   // One fixed view per lifetime keeps earlier lines visible throughout playback.
   zoom=Math.max(minZoom,Math.min(1.5,(width-206)/(r-l||1),(height-128)/(b-t||1)));
   ox=width/2-(l+r)*zoom/2;
   oy=height/2-(b+t)*zoom/2;
   draw();return
  }
  // Leave enough room for the northernmost and southernmost stops.
  minZoom=Math.min(minZoom,height/1320);
  zoom=Math.max(minZoom,Math.min((width-118)/1200,(height-112)/1160));
  ox=width/2-(113.2-89)*52*zoom;oy=height/2-(44-29.9)*60*zoom;
  draw();return
 }
 const pts=city?cities.map(c=>c.xy):poet.stops.map(coord);
 const range=d=>[Math.min(...pts.map(p=>p[d])),Math.max(...pts.map(p=>p[d]))];
 const [l,r]=range('x'),[t,b]=range('y');
 zoom=clamp(Math.min((width-Math.min(width*.34,220))/(r-l||1),(height-Math.min(height*.34,177))/(b-t||1)),minZoom,1.36);
 const focus=city?city.xy:coord(poet.stops[step]);
 ox=clamp(width*.5-(l+r)*zoom/2,Math.min(.23*width,115)-focus.x*zoom,width-Math.min(.23*width,115)-focus.x*zoom);
 oy=clamp(height*.5-(t+b)*zoom/2,Math.min(.23*height,92)-focus.y*zoom,height-Math.min(.23*height,92)-focus.y*zoom);
 draw()
}
const screen=p=>({x:Math.round(ox+p.x*zoom),y:Math.round(oy+p.y*zoom)});
const provinces=[
 ['巴 蜀',104.6,30.1],['关 中',108.4,34.95],['齐 鲁',117.3,36.7],['荆 楚',112.5,30.4],['两 浙',120.3,28.6],['江 淮',117.5,32.7],['岭 南',112.3,23.4],['河 东',112,37.8],['幽 燕',116.4,40.2],
 ['东 海',124.1,29.1,1],['南 海',115.8,19.2,1],['长 江',116.6,30,1],['黄 河',114.3,35.1,1],['汉 水',112,32,1]
];
function draw(){
 ox=W*zoom<width?(width-W*zoom)/2:clamp(ox,width-W*zoom,0);oy=clamp(oy,height-H*zoom,0);
 terrain.style.cssText=`width:${W*zoom}px;height:${H*zoom}px;transform:translate(${ox}px,${oy}px)`;
 if(chronicle.active){chronicle.plot();return}
 const path=city?[]:poet.stops.map(s=>screen(coord(s)));
 let route='';
 for(let i=1;i<path.length;i++){
  const a=path[i-1],b=path[i],dx=b.x-a.x,dy=b.y-a.y;
  if(Math.hypot(dx,dy)<3)continue;
  route+=`M${a.x} ${a.y}Q${(a.x+b.x)/2-dy*.12} ${(a.y+b.y)/2+dx*.12} ${b.x} ${b.y} `;
 }
 svg.innerHTML=`<path d="${route}" fill="none" stroke="#fff4d1" stroke-width="4" opacity=".68"/><path d="${route}" stroke="#a1452c" fill="none" stroke-dasharray="7 4" stroke-linecap="round" stroke-width="2"/>`;
 const boxes=[[0,0,Math.min(width*.38,255),height*.14],[width-74,0,width,94],[0,height-64,Math.min(width*.75,340),height],[width-71,height-160,width,height]];
 const vacant=([l,t,r,b])=>l>=3&&t>=3&&r<width-3&&b<height-3&&!boxes.some(([x,y,u,v])=>l<u&&r>x&&b>y&&t<v);
 const pins=cities.map(c=>{
   const ns=city?[]:poet.stops.flatMap((s,i)=>s.city===c.city?[i]:[]);
   const i=ns.includes(step)?step:ns[0],stop=i!==undefined,active=city?c===city:i===step;
   let pos=stop?path[i]:screen(c.xy);
   const label=stop?poet.stops[i].place:cityLabel(c,viewYear);
   return {...pos,c,label,stop,active,ns,rank:(active?200:0)+(stop?100:0)+c.names.size}
 }).filter(p=>p.x>=0&&p.y>=0&&p.x<=width&&p.y<=height).sort((a,b)=>b.rank-a.rank);
 const visible=[];
 if(!city){
  const activePin=pins.find(p=>p.active);
  if(activePin)boxes.push([activePin.x-27,activePin.y-70,activePin.x+27,activePin.y-14])
 }
 // Keep a leader at the true coordinate when neighbouring stops would cover each other.
 let leaders='';
 for(const pin of pins.filter(p=>p.stop)){
  const radius=pin.ns.length>1?24:15,near=pins.filter(p=>p!==pin&&p.stop);
  let origin={x:pin.x,y:pin.y};
  const nearby=near.find(p=>Math.hypot(p.x-pin.x,p.y-pin.y)<radius+(p.ns.length>1?24:15)+6);
  if(!nearby)continue;
  const angle=Math.atan2(pin.y-nearby.y,pin.x-nearby.x);
  outer:for(let d=22;d<=100;d+=8){
   for(let off of [0,-.6,.6,-1.25,1.25,2,-2,3.14]){
    const x=origin.x+Math.cos(angle+off)*d,y=origin.y+Math.sin(angle+off)*d;
    if(!vacant([x-radius,y-16,x+radius,y+16]))continue;
    if(near.some(p=>Math.hypot(x-p.x,y-p.y)<radius+(p.ns.length>1?24:15)+7))continue;
    pin.x=x;pin.y=y;
    leaders+=`<path d="M${origin.x} ${origin.y}L${x} ${y}" stroke="#8f321d" stroke-width="1.4"/><circle cx="${origin.x}" cy="${origin.y}" r="3.4" stroke="#fff2c8" fill="#96351f"/>`;
    break outer;
   }
  }
 }
 if(leaders)svg.insertAdjacentHTML('beforeend',leaders);
 for(let pin of pins){
  let {x,y,active,stop}=pin,sz=pin.ns.length>1?25:stop||active?16:8;
  if(!stop&&!active&&!vacant([x-sz,y-sz,x+sz,y+sz]))continue;
  visible.push(pin);boxes.push([x-sz,y-sz,x+sz,y+sz]);
 }
 let html='';
 for(const {x,y,c,label,stop,active,ns} of visible){
  const large=stop||active,w=(large?18:16)*label.length+4,h=large?26:23,r=ns.length>1?29:large?19:11;
  const shift=[[r,-h/2],[-w-r,-h/2],[-w/2,-r-h],[-w/2,r],[r-4,-r-h+5],[-w-r+4,-r-h+5],[r-5,r-4],[-w-r+5,r-4]];
  const found=(large||city||zoom>.85||c.names.size>1)&&shift.find(([u,v])=>vacant([x+u-1,y+v,x+u+w+1,y+v+h]));
  const [dx,dy]=found||shift[0];
  if(found)boxes.push([x+dx-3,y+dy-1,x+dx+w+3,y+dy+h+1]);
  const info=label+' · '+c.names.size+' 位诗人';
  html+=`<button class="pin ${stop?'stop':''} ${active?'active':''} ${c.names.size>=3?'major':''} ${ns.length>1?'multi':''}" data-city="${e(c.city)}" style="left:${x}px;top:${y}px" title="${e(info)}" aria-label="${e(info)}"><i>${stop?ns.map(k=>k+1).join('·'):''}</i><span style="transform:translate(${dx}px,${dy}px);display:${found||large?'block':'none'}">${e(label)}</span></button>`;
 }
 for(const [name,lon,lat,water] of provinces){
   let {x,y}=screen(point(lon,lat));
   if(!vacant([x-49,y-20,x+49,y+20]))continue;
   boxes.push([x-49,y-20,x+49,y+20]);
   html+=`<span class="regional ${water?'water':''}" style="left:${x}px;top:${y}px">${name}</span>`;
 }
 markers.innerHTML=html
 if(!city){
  const selected=markers.querySelector('.pin.active i');
  if(selected)selected.insertAdjacentHTML('beforeend',portrait(poet.name))
 }
}
function scale(k,x=width/2,y=height/2){
 const next=clamp(zoom*k,minZoom,3.3);
 ox=x-(x-ox)*next/zoom;oy=y-(y-oy)*next/zoom;zoom=next;draw()
}
$('#plus').onclick=()=>scale(1.3);$('#minus').onclick=()=>scale(1/1.3);$('#fit').onclick=fit;
land.addEventListener('wheel',ev=>{
 if(ev.ctrlKey||ev.metaKey)return;
 ev.preventDefault();const box=land.getBoundingClientRect();
 scale(Math.exp(-clamp(ev.deltaY,-160,160)*.0018),ev.clientX-box.left,ev.clientY-box.top)
},{passive:false});
let drag;
land.onpointerdown=ev=>{
 if(ev.button||ev.target.closest('button'))return;
 drag={x:ev.clientX-ox,y:ev.clientY-oy};land.setPointerCapture(ev.pointerId)
};
land.onpointermove=ev=>{if(!drag)return;ox=ev.clientX-drag.x;oy=ev.clientY-drag.y;draw()};
land.onlostpointercapture=land.onpointerup=land.onpointercancel=()=>{drag=null};
const chronicle=makeChronicle();
window.addEventListener('hashchange',show);
show();
new ResizeObserver(()=>{
 if(width!==land.clientWidth||height!==land.clientHeight)fit()
}).observe(land);
