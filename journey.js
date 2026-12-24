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
 const pts=events.map(r=>screen(mapPoint(r)));
 let tip=pts[0],lines='',labels='';
 const visited=new Set(),limit=Math.floor(progress);
 for(let i=1;i<=Math.ceil(progress);i++){
  const a=pts[i-1],b=pts[i],r=events[i],prev=events[i-1];
  const part=Math.min(1,progress-i+1);
  if(a.x===b.x&&a.y===b.y){tip=b;continue}
  tip=journeyCurve(a,b,part);
  const uncertain=r[7]||prev[7]||r[0]>prev[1]+1;
  const dash=uncertain?' stroke-dasharray="5 4"':'';
  lines+=`<path class="underTrail" d="${tip.d}"/><path class="trail" d="${tip.d}"${dash}/>`
 }
 const base=[[0,0,190,95],[width-82,0,width,105],[0,height-77,355,height],[width-85,height-172,width,height]];
 function pastNames(cursor,hubs,cityBounds){
  const reserved=base.concat(cityBounds);
  if(cursor)reserved.push([cursor.cx-67,cursor.cy-54,cursor.cx+67,cursor.cy+54]);
  for(let i=limit;i>=0;i--){
  const {x,y}=pts[i],area=mapArea(events[i]).city,key=x+','+y;
  const name=mapAreas.has(area)?area:events[i][2];
  if(visited.has(key)||hubs.some(c=>c.city===area))continue;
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
 return {tip,svg:lines,pastNames}
}

// Use the poet as the key. Keep the same portrait and name node for the
// entire lifetime, including pan, scrubbing, uncertain years and stopovers.
function paintPoetPins(pins){
 const existing=new Map(Array.from(markers.querySelectorAll('.facePin'),b=>[b.dataset.find,b]));
 let markup='';
 for(const {name,cls,cx,cy,info,pick,alpha,badge,location} of pins){
  const b=existing.get(name);
  if(!b){
   markup+=`<button data-find="${name}" class="${cls}" style="left:${cx}px;top:${cy}px${alpha<1?';opacity:'+alpha:''}" title="${e(info)}" aria-label="${e(info)}" aria-pressed="${pick}" data-where="${e(location)}">${portrait(name)}<span class="plaque"><b>${name}</b></span><em>${badge}</em></button>`;
   continue
  }
  existing.delete(name);
  b.style.left=cx+'px';b.style.top=cy+'px';
  b.style.opacity=alpha<1?String(alpha):'';
  if(b.className!==cls)b.className=cls;
  if(b.dataset.where!==location)b.dataset.where=location;
  if(b.title!==info){b.title=info;b.setAttribute('aria-label',info)}
  if(b.getAttribute('aria-pressed')!==String(pick))b.setAttribute('aria-pressed',pick);
  const tag=b.querySelector('em');
  if(tag.textContent!==badge)tag.textContent=badge
 }
 for(const b of existing.values())b.remove();
 if(!markers.querySelectorAll('.facePin').length)markers.innerHTML=markup;
 else if(markup)markers.insertAdjacentHTML('beforeend',markup)
}

// Choose a nearly straight path once, never feed a collision correction
// back into the next frame. A stationary poet cannot be pushed by a passerby.
function planMoves(start,end){
 const source=new Map(start.map(p=>[p.name,p]));
 const legs=end.map(b=>{
  const a=source.get(b.name)||b;
  const dx=b.cx-a.cx,dy=b.cy-a.cy;
  return {a,b,dx,dy,d:Math.hypot(dx,dy)}
 }).sort((p,q)=>p.d-q.d);
 const moves=new Map(),tracks=[];
 for(const {a,b,dx,dy,d} of legs){
  let best;
  // A small change in timing can separate two crossings without a wide arc.
  const limit=Math.min(20,d*.16);
  for(const bend of d?[0,limit/2,-limit/2,limit,-limit]:[0]){
   for(const lead of d?[0,-.32,.32]:[0]){
    const track=[];
    const move={bx:-dy/(d||1)*bend,by:dx/(d||1)*bend,lead};
    let cost=Math.abs(bend)+Math.abs(lead)*20;
    for(let k=0;k<19;k++){
     const p=moveCenter(a,b,move,(k+1)/20);
     track.push(p);
     for(const path of tracks){
      const ox=56-Math.abs(p.cx-path[k].cx),oy=66-Math.abs(p.cy-path[k].cy);
      if(ox>0&&oy>0)cost+=ox*oy/100
     }
    }
    if(!best||cost<best.cost)best={move,cost,track};
    if(!cost)break
   }
   if(!best.cost)break
  }
  best.move.distance=d;moves.set(b.name,best.move);tracks.push(best.track)
 }
 return moves
}
function moveCenter(a,b,move,t){
 const u=t+move.lead*t*(1-t),w=4*u*(1-u);
 return {cx:clamp(a.cx+(b.cx-a.cx)*u+move.bx*w,35,width-35),
  cy:clamp(a.cy+(b.cy-a.cy)*u+move.by*w,41,height-41)}
}

// A town has a single fixed dot, including when several residents share it.
// Only draw the short, stationary guide once the portrait has arrived.
function townGuides(dots,focus){
 const towns=new Map();
 let paths='',points='';
 for(const p of dots){
  if(!p.anchor||p.outside||p.moving||p.unknown||p.alpha<1)continue;
  const {x,y}=p.anchor,key=x+','+y;
  const selected=p.name===focus;
  const dx=p.cx-x,dy=p.cy-y;
  const k=Math.min(1,Math.max(0,1-27/(Math.hypot(dx,dy)||1)));
  const line=`M${x} ${y} L${x+dx*k} ${y+dy*k}`;
  paths+=`<path class="guideHalo" d="${line}"/><path class="cityGuide${selected?' selected':''}" d="${line}"/>`;
  towns.set(key,{x,y,selected:selected||towns.get(key)?.selected})
 }
 for(const {x,y,selected} of towns.values()){
  points+=`<circle class="cityPoint${selected?' selected':''}" cx="${x}" cy="${y}" r="3.7"/>`
 }
 return paths+points
}
// Retarget from the last frame actually displayed, including while scrubbing.
// Projection changes reproject the same progress instead of starting a new leg.
function makeMapMotion(){
 let target,origin,live,frame=0,elapsed=0,span=0,requested=0,previousTime=null,frozen=false;
 const visited=$('#visited'),citiesLayer=$('#mapCities'),regionsLayer=$('#regions');
 let cityMarkup='',regionMarkup='',routeMarkup='',offsets;
 const mix=(a,b,f)=>a+(b-a)*f;
 const project=(p,view)=>{
  const x=(p.x-view.ox)*zoom/view.zoom+ox,y=(p.y-view.oy)*zoom/view.zoom+oy;
  return {...p,x,y,cx:x+p.cx-p.x,cy:y+p.cy-p.y}
 };
 function clear(){
  cancelAnimationFrame(frame);frame=0;span=0;requested=0;previousTime=null;frozen=false;
  live=target=origin=null;visited.innerHTML='';markers.innerHTML='';
  routeMarkup=svg.innerHTML='';cityMarkup=citiesLayer.innerHTML='';regionMarkup=regionsLayer.innerHTML=''
 }
 function prepare(ms){requested=ms}
 function plot(records,focus,year,trip){
  const sameView=target&&target.view.zoom===zoom&&target.view.ox===ox&&target.view.oy===oy;
  const previous=sameView&&!trip&&!target.trip?target.dots:null;
  const layout=layoutYearPins(records,year,trip,previous);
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
  offsets=span&&!trip?planMoves(origin.dots.map(p=>project(p,origin.view)),goal.dots):null;
  if(changed&&offsets&&span>=680){
   const distance=Math.max(0,...Array.from(offsets.values(),p=>p.distance));
   span*=1+Math.min(.75,Math.max(0,distance-80)/330)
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
   const pos=trail?.tip||{x:mix(a.x,dst.x,t),y:mix(a.y,dst.y,t)};
   const {cx,cy}=trail?{cx:pos.x,cy:pos.y+9}:moveCenter(a,dst,offsets.get(dst.name),t);
   const moving=(Math.hypot(dst.cx-a.cx,dst.cy-a.cy)>.5||Math.hypot(dst.x-a.x,dst.y-a.y)>1||trip&&Math.abs(index-from.index)>1)&&f<1;
   const stage=trip?trip.events[from.index>index?Math.floor(progress):Math.ceil(progress)]:null;
   const destination=stage?stage[2]:dst.place;
   now.push({...dst,x:pos.x,y:pos.y,cx,cy,alpha:1,moving,destination})
  }
  for(const a of start.values()){
   if(span&&(year<a.birth||year>a.death))now.push({...a,alpha:(a.alpha??1)*(1-t)})
  }
  live={dots:now,index:progress,year:shownYear,view:{zoom,ox,oy}};
  const pins=[];
  for(const pin of now){
   const {cx,cy,place,cityName,approx,unknown,name,moving,alpha,outside}=pin;
   const pick=focus===name,born=pin.birth===year,red=pick||born||target.chapter?.pair?.includes(name);
   const where=place+(place!==cityName?'（今'+cityName+'）':'');
   const detail=unknown?'行踪待考，上次记录在 '+pin.last[1]+' 年的'+where:
    moving?'往'+pin.destination:where+(approx?'，时间或地点存疑':'');
   const info=name+' · '+detail+(outside?'，位于当前视野外':'');
   const cls=['facePin',approx&&'uncertain',unknown&&'unlocated',red&&'red',moving&&'inTransit'].filter(Boolean).join(' ');
   const badge=unknown?'?':born?'生':'';
   const location=unknown?'上次在'+place:moving?'往'+pin.destination:place;
   pins.push({name,cls,cx,cy,info,pick,alpha,badge,location});
  }
  const ink=trail?.svg??townGuides(now,focus);
  if(routeMarkup!==ink)svg.innerHTML=routeMarkup=ink;
  paintPoetPins(pins);
  const prior=trail?trail.pastNames(now[0],target.core.hubs,target.cityBounds):'';
  if(visited.innerHTML!==prior)visited.innerHTML=prior
 }
 return {plot,prepare,freeze,resume,clear,get remaining(){return span?span-elapsed:0}}
}
