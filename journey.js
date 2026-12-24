'use strict';
function journeyButton(name){
 return `<button class="journeyStart" data-journey="${name}" aria-label="播放${name}一生的行迹"><svg viewBox="0 0 16 16"><path fill="currentColor" d="M4 2v12l10-6Z"/></svg>播放一生</button>`
}

// An event, not a calendar year, identifies a stop. Two or three stops can
// share the same date. Historical positions are never synthesized for gaps.
function makeJourney(person,life){
 const {birth,death,events}=life,name=person.name;
 const last=events.length-1;
 const usable=i=>Number.isInteger(i)&&i>=0&&i<=last;
 const link=(i,yr)=>'#'+new URLSearchParams({journey:name,year:yr,stop:i+1});
 const towns=new Set(events.map(r=>r[3]));
 const dates=events.map(r=>r[0]);
 const milestones=Array.from({length:5},(_,i)=>Math.round(i*last/4));
 const current={person,name,birth,death,events,last,i:0,known:true,link,
  ruler:{first:birth,last:death,highlights:milestones.map(i=>[dates[i],i===0?'出生':events[i][2],i]),dates},
  choose,render
 };
 $('#traveller').innerHTML=`${portrait(name)}<h2><b>${person.era}</b>${name}<small>${person.life}</small></h2><span>一生行迹　${events.length} 站 · ${towns.size} 地</span>`;
 $('#switchPoet').innerHTML=`<option value="">换一位诗人</option>`+
  ['唐','宋'].map(d=>`<optgroup label="${d}">${poets.filter(p=>p.era===d&&p.name!==name).map(p=>`<option>${p.name}</option>`).join('')}</optgroup>`).join('');
 const entries=events.map(([a,b,town,cityName,lon,lat,what,approx],i)=>
  `<li><button data-stop="${i}" title="${e(what)}"><i>${i+1}</i><time>${a}${a===b?'':'—'+b} 年</time><b>${e(town)}</b><span>${[approx?'约':'',cityName===town?'':e(cityName)].filter(Boolean).join(' · ')}</span></button></li>`);
 $('#living').innerHTML='<ol class="waypoints">'+entries.join('')+'</ol>';
 function choose(yr,index){
  let i=usable(index)&&events[index][0]<=yr&&events[index][1]>=yr?index:events.findLastIndex(r=>r[0]<=yr);
  if(i<0)i=0;
  if(yr<events[i][0]||yr>events[i][1]){
   const k=events.findLastIndex(r=>r[0]<=yr&&yr<=r[1]);
   if(k!==-1)i=k
  }
  current.i=i;
  current.known=events[i][0]<=yr&&yr<=events[i][1];
  return current.known?events[i]:null
 }
 function render(yr,dated){
  const {i,known}=current;
  const r=events[i],place=r[2],cityName=r[3],living=$('#living');
  const state=yr===birth?'出生年':yr===death?'卒年':'约 '+(yr-birth)+' 岁';
  const matches=known?person.stops.filter(s=>s.city===cityName&&dated(s).some(y=>y>=r[0]&&y<=r[1])):[];
  const works=matches.flatMap(s=>s.works).map(w=>`<a class="quickRead" data-work="${e(w.id)}" href="./?read=${e(w.id)}&amp;from=atlas${e(link(i,yr))}">《${e(w.title)}》解读 ›</a>`).join('');
  const heading=known?`${e(place)}<small>${place===cityName?'':'今'+e(cityName)}${r[7]?' （约）':''}</small>`:'行踪待考';
  const body=known?e(r[6]):`行踪待考。图中保留 ${r[1]} 年最后有记录的地点${e(place)}。`;
  $('#yearIntro').innerHTML=`<div class="kicker">公元 ${yr} 年 · ${state}<span>第 ${i+1} / ${events.length} 站</span></div><h2>${heading}</h2><p>${body}</p>${works}`;
  let selected;
  living.querySelectorAll('[data-stop]').forEach(b=>{
   const n=Number(b.dataset.stop);
   b.setAttribute('aria-current',n===i);b.classList.toggle('past',n<i);
   if(n===i)selected=b
  });
  if(selected){
   const a=selected.getBoundingClientRect(),box=living.getBoundingClientRect();
   if(a.top<box.top+12||a.bottom>box.bottom-15)living.scrollTop+=a.top-box.top-box.height*.34
  }
  $('#legend').textContent=name+' · '+(i+1)+' / '+events.length+' 站';
  document.title=name+'行迹 · '+yr+'年 · 诗遇'
 }
 return current
}

// Quadratic Bézier subdivision makes the tip of the growing ink line coincide
// with the geographical marker. A backward seek retracts the same path.
function journeyCurve(a,b,t){
 const dx=b.x-a.x,dy=b.y-a.y;
 const bend=Math.min(.17,38/Math.max(1,Math.hypot(dx,dy)));
 const qx=a.x+dx/2-dy*bend,qy=a.y+dy/2+dx*bend;
 const u=1-t;
 const x=u*u*a.x+2*u*t*qx+t*t*b.x,y=u*u*a.y+2*u*t*qy+t*t*b.y;
 const d=`M${a.x} ${a.y} Q${a.x+(qx-a.x)*t} ${a.y+(qy-a.y)*t} ${x} ${y}`;
 return {x,y,d}
}
function drawTrail(trip,progress){
 const {events}=trip;
 const pts=events.map(r=>screen(point(r[4],r[5])));
 let tip=pts[0],lines='',dots='',labels='';
 const visited=new Set(),limit=Math.floor(progress);
 for(let i=1;i<=Math.ceil(progress);i++){
  const a=pts[i-1],b=pts[i],r=events[i],prev=events[i-1];
  const part=Math.min(1,progress-i+1);
  tip=journeyCurve(a,b,part);
  if(a.x===b.x&&a.y===b.y)continue;
  const uncertain=r[7]||prev[7]||r[0]>prev[1]+1;
  const dash=uncertain?' stroke-dasharray="5 4"':'';
  lines+=`<path class="underTrail" d="${tip.d}"/><path class="trail" d="${tip.d}"${dash}/>`
 }
 const base=[[0,0,190,95],[width-82,0,width,105],[0,height-77,355,height],[width-85,height-172,width,height]];
 for(let i=0;i<=limit;i++){
  const {x,y}=pts[i];
  dots+=`<circle class="pastDot" cx="${x}" cy="${y}" r="3.5"/>`;
 }
 function pastNames(cursor,hubs,cityBounds){
  const reserved=base.concat(cityBounds);
  if(cursor)reserved.push([cursor.cx-67,cursor.cy-54,cursor.cx+67,cursor.cy+54]);
  for(let i=limit;i>=0;i--){
  const {x,y}=pts[i],name=events[i][2],key=x+','+y;
  if(visited.has(key)||hubs.some(c=>c.city===events[i][3]&&Math.hypot(c.x-x,c.y-y)<12))continue;
  visited.add(key);
  if(Math.hypot(tip.x-x,tip.y-y)<21)continue;
  const w=name.length*15+8;
  for(const [sx,sy] of [[8,-12],[-w-8,-12],[-w/2,10],[-w/2,-33]]){
   const bx=x+sx,by=y+sy;
   if(bx<3||by<2||bx+w>width-3||by+25>height-2)continue;
   if(pts.slice(0,limit+1).some(p=>p.x>=bx-6&&p.x<=bx+w+6&&p.y>=by-5&&p.y<=by+26))continue;
   if(reserved.some(([l,t,r,b])=>l<bx+w+4&&r>bx-4&&t<by+27&&b>by-3))continue;
   reserved.push([bx,by,bx+w,by+24]);
   labels+=`<button data-stop="${i}" class="pastLabel" style="left:${bx}px;top:${by}px" title="${events[i][0]} 年 · ${e(name)}">${e(name)}</button>`;
   break
  }
 }
  return labels
 }
 return {tip,svg:lines+dots,pastNames}
}

// Use the poet as the key. Keep the same portrait and name node for the
// entire lifetime, including pan, scrubbing, uncertain years and stopovers.
function paintPoetPins(pins){
 const existing=new Map(Array.from(markers.querySelectorAll('.facePin'),b=>[b.dataset.find,b]));
 let markup='';
 for(const {name,cls,cx,cy,info,pick,alpha,badge} of pins){
  const b=existing.get(name);
  if(!b){
   markup+=`<button data-find="${name}" class="${cls}" style="left:${cx}px;top:${cy}px${alpha<1?';opacity:'+alpha:''}" title="${e(info)}" aria-label="${e(info)}" aria-pressed="${pick}">${portrait(name)}<span class="plaque"><b>${name}</b></span><em>${badge}</em></button>`;
   continue
  }
  existing.delete(name);
  b.style.left=cx+'px';b.style.top=cy+'px';
  b.style.opacity=alpha<1?String(alpha):'';
  if(b.className!==cls)b.className=cls;
  if(b.title!==info){b.title=info;b.setAttribute('aria-label',info)}
  if(b.getAttribute('aria-pressed')!==String(pick))b.setAttribute('aria-pressed',pick);
  const tag=b.querySelector('em');
  if(tag.textContent!==badge)tag.textContent=badge
 }
 for(const b of existing.values())b.remove();
 if(!markers.querySelectorAll('.facePin').length)markers.innerHTML=markup;
 else if(markup)markers.insertAdjacentHTML('beforeend',markup)
}

// Plan a continuous offset for each label before a transition. Projecting
// intersecting labels apart independently per frame would swap them abruptly
// when the direction of their separation changes. The anchor never detours.
function planOffsets(start,end){
 const source=new Map(start.map(p=>[p.name,p]));
 const moving=end.map(b=>{
  const a=source.get(b.name)||b;
  source.delete(b.name);
  return {a,b,distance:Math.hypot(b.cx-a.cx,b.cy-a.cy)}
 }).sort((p,q)=>p.distance-q.distance);
 const paths=[],offsets=new Map(),samples=30;
 for(const p of source.values())paths.push(Array(samples).fill(p));
 for(const {a,b,distance} of moving){
  const mid=journeyCurve(a,b,.5),bendX=mid.x-(a.x+b.x)/2,bendY=mid.y-(a.y+b.y)/2;
  const base=Array.from({length:samples},(_,k)=>{
   const t=(k+1)/(samples+1),w=4*t*(1-t);
   return {cx:a.cx+(b.cx-a.cx)*t+w*bendX,cy:a.cy+(b.cy-a.cy)*t+w*bendY,w}
  });
  let best,lowest=Infinity;
  for(const radius of [0,14,26,40,55,72,90,110,132,158,190,225,265]){
   if((!paths.length&&radius)||radius>lowest)break;
   for(let j=0;j<(radius?24:1);j++){
    const dx=radius*Math.cos(j*Math.PI/12),dy=radius*Math.sin(j*Math.PI/12);
    let penalty=radius;
    const track=[];
    for(let k=0;k<samples;k++){
     const q=base[k];
     const cx=clamp(q.cx+dx*q.w,41,width-41),cy=clamp(q.cy+dy*q.w,52,height-52);
     track.push({cx,cy});
     for(const path of paths){
      const ox=69-Math.abs(cx-path[k].cx),oy=89-Math.abs(cy-path[k].cy);
      if(ox>0&&oy>0)penalty+=Math.min(ox,oy)*6
     }
     if(penalty>=lowest)break
    }
    if(penalty<lowest){lowest=penalty;best={track,dx,dy}}
   }
   if(lowest<=radius||distance<1)break
  }
  paths.push(best.track);
  offsets.set(b.name,{dx:best.dx,dy:best.dy})
 }
 return offsets
}

// Fine adjustment for close passes, continuous on both axes. Limit the
// correction near a coincident point so it never flips sides in a frame.
function spacePinLabels(pins){
 for(let pass=0;pass<4;pass++)for(let i=0;i<pins.length;i++)for(let j=0;j<i;j++){
  const a=pins[i],b=pins[j],dx=a.cx-b.cx,dy=a.cy-b.cy;
  const d=Math.max(Math.abs(dx)/66,Math.abs(dy)/88);
  if(d>=1)continue;
  const r=(1-d)*Math.min(1,4*a.alpha,4*b.alpha)/(2*Math.max(d,.45));
  a.cx=clamp(a.cx+r*dx,41,width-41);a.cy=clamp(a.cy+r*dy,52,height-52);
  b.cx=clamp(b.cx-r*dx,41,width-41);b.cy=clamp(b.cy-r*dy,52,height-52)
 }
}

// Retarget from the last frame actually displayed, including while scrubbing.
// Projection changes reproject the same progress instead of starting a new leg.
function makeMapMotion(){
 let target,origin,live,frame=0,elapsed=0,span=0,requested=0,previousTime=null,frozen=false;
 const visited=$('#visited'),citiesLayer=$('#mapCities'),regionsLayer=$('#regions');
 let cityMarkup='',regionMarkup='',offsets;
 const mix=(a,b,f)=>a+(b-a)*f;
 const project=(p,view)=>{
  const x=(p.x-view.ox)*zoom/view.zoom+ox,y=(p.y-view.oy)*zoom/view.zoom+oy;
  return {...p,x,y,cx:x+p.cx-p.x,cy:y+p.cy-p.y}
 };
 function clear(){
  cancelAnimationFrame(frame);frame=0;span=0;requested=0;previousTime=null;frozen=false;
  live=target=origin=null;visited.innerHTML='';markers.innerHTML='';
  cityMarkup=citiesLayer.innerHTML='';regionMarkup=regionsLayer.innerHTML=''
 }
 function prepare(ms){requested=ms}
 function plot(records,focus,year,trip){
  const layout=layoutYearPins(records,year,trip);
  if(cityMarkup!==layout.core.html)citiesLayer.innerHTML=cityMarkup=layout.core.html;
  if(regionMarkup!==layout.regions)regionsLayer.innerHTML=regionMarkup=layout.regions;
  if(target?.badge!==layout.badge)$('#storySite').innerHTML=layout.badge;
  const goal={...layout,focus,year,trip,index:trip?.i??0,view:{zoom,ox,oy}};
  const changed=target&&(target.index!==goal.index||target.year!==year);
  if(changed&&live&&requested>0){
   cancelAnimationFrame(frame);frame=0;previousTime=null;elapsed=0;frozen=false;
   origin=live;span=requested
  }else if(changed||!target){
   cancelAnimationFrame(frame);frame=0;span=0;frozen=false
  }
  target=goal;requested=0;
  offsets=span&&!trip?planOffsets(origin.dots.map(p=>project(p,origin.view)),goal.dots):null;
  if(changed&&offsets&&span>=680){
   const detour=Math.max(0,...Array.from(offsets.values(),p=>Math.hypot(p.dx,p.dy)));
   span*=1+Math.min(.5,detour/380)
  }
  render();
  if(span&&!frame&&!frozen)frame=requestAnimationFrame(tick)
 }
 function tick(now){
  frame=0;
  if(!span||frozen)return;
  if(previousTime!==null)elapsed+=Math.min(80,Math.max(0,now-previousTime));
  previousTime=now;
  if(elapsed>=span||!Number.isFinite(now))span=0;
  render();
  if(span)frame=requestAnimationFrame(tick)
 }
 function freeze(){
  if(!span)return;
  frozen=true;cancelAnimationFrame(frame);frame=0;previousTime=null
 }
 function resume(){
  if(span&&frozen){frozen=false;frame=requestAnimationFrame(tick)}
 }
 function render(){
  const {focus,year,trip,index}=target;
  const f=span?clamp(elapsed/span,0,1):1;
  const t=f*f*(3-2*f);
  const from=span?origin:target;
  const progress=mix(from.index,index,t);
  const range=$('#yearRange');
  const sameScale=from.year>=Number(range.min)&&from.year<=Number(range.max);
  let shownYear=year;
  if(span&&sameScale&&!range.matches?.(':active')){
   shownYear=mix(from.year,year,t);
   if(trip&&Math.abs(index-from.index)>1){
    const k=Math.floor(progress);
    shownYear=mix(trip.events[k][0],trip.events[Math.ceil(progress)][0],progress-k)
   }
  }
  $('#yearTrack').style.setProperty('--cur',100*(shownYear-range.min)/(range.max-range.min)+'%');
  const trail=trip?drawTrail(trip,progress):null;
  const start=new Map(from.dots.map(p=>[p.name,project(p,from.view)]));
  const now=[];
  let leaders='',points='';
  for(const dst of target.dots){
   const a=start.get(dst.name);
   start.delete(dst.name);
   if(!span){now.push({...dst,alpha:1});continue}
   if(!a){
    // Only entering the lifetime warrants a fade. A missing location is
    // represented by the last recorded place, never by absence from the map.
    const entered=from.year<dst.birth||from.year>dst.death;
    now.push({...dst,alpha:entered?t:1});continue
   }
   const pos=trail?.tip||journeyCurve(a,dst,t);
   const offsetX=mix(a.cx-a.x,dst.cx-dst.x,t),offsetY=mix(a.cy-a.y,dst.cy-dst.y,t);
   const plan=offsets?.get(dst.name),w=4*t*(1-t);
   const cx=clamp(pos.x+offsetX+(plan?.dx||0)*w,41,width-41);
   const cy=clamp(pos.y+offsetY+(plan?.dy||0)*w,52,height-52);
   const moving=(Math.hypot(dst.x-a.x,dst.y-a.y)>1||trip&&Math.abs(index-from.index)>1)&&f>0&&f<1;
   const stage=trip?trip.events[from.index>index?Math.floor(progress):Math.ceil(progress)]:null;
   const destination=stage?stage[2]:dst.place;
   now.push({...dst,x:pos.x,y:pos.y,cx,cy,alpha:1,moving,destination})
  }
  for(const a of start.values()){
   if(span&&(year<a.birth||year>a.death))now.push({...a,alpha:(a.alpha??1)*(1-t)})
  }
  if(span&&now.length>1)spacePinLabels(now);
  live={dots:now,index:progress,year:shownYear,view:{zoom,ox,oy}};
  const pins=[];
  for(const pin of now){
   const {x,y,cx,cy,place,cityName,approx,unknown,name,moving,alpha,outside}=pin;
   const pick=focus===name,born=pin.birth===year,red=pick||born||target.chapter?.pair?.includes(name),color=red?'#a53b24':'#225448';
   const rule=unknown?'stroke-dasharray="1 4"':approx?'stroke-dasharray="3 3"':'';
   const where=place+(place!==cityName?'（今'+cityName+'）':'');
   const detail=unknown?'行踪待考，上次记录在 '+pin.last[1]+' 年的'+where:
    moving?'往'+pin.destination:where+(approx?'，时间或地点存疑':'');
   const info=name+' · '+detail+(outside?'，位于当前视野外':'');
   const opacity=alpha===1?'':` opacity="${alpha}"`;
   const cls=['facePin',approx&&'uncertain',unknown&&'unlocated',red&&'red',moving&&'inTransit'].filter(Boolean).join(' ');
   const badge=unknown?'?':born?'生':'';
   pins.push({name,cls,cx,cy,info,pick,alpha,badge});
   leaders+=`<g${opacity}><path d="M${x} ${y} L${cx} ${cy}" stroke="#f5e9c8" stroke-width="3.4"/><path d="M${x} ${y} L${cx} ${cy}" stroke="${color}" stroke-width="1.6" ${rule}/></g>`;
   points+=`<g${opacity}>${moving?`<circle cx="${x}" cy="${y}" r="12" fill="${color}" fill-opacity=".22"/>`:''}<circle class="mapPoint" cx="${x}" cy="${y}" r="${moving?6:5}" stroke="${unknown?color:'#fff1cb'}" fill="${unknown?'#fff1cb':color}" stroke-width="2"/></g>`
  }
  svg.innerHTML=(trail?.svg||'')+leaders+storyThread(target.chapter,now)+points;
  paintPoetPins(pins);
  const prior=trail?trail.pastNames(now[0],target.core.hubs,target.cityBounds):'';
  if(visited.innerHTML!==prior)visited.innerHTML=prior
 }
 return {plot,prepare,freeze,resume,clear,get remaining(){return span?span-elapsed:0}}
}
