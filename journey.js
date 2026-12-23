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
  const body=known?e(r[6]):`本年没有确切记录。路线停在上一处有记载的地点${e(place)}。`;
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
 const bearing=Math.atan2(u*(qx-a.x)+t*(b.x-qx),-u*(qy-a.y)-t*(b.y-qy))*180/Math.PI;
 return {x,y,d,bearing}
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
 function pastNames(cursor){
  const reserved=base.slice();
  if(cursor)reserved.push([cursor.cx-67,cursor.cy-54,cursor.cx+67,cursor.cy+54]);
  for(let i=limit;i>=0;i--){
  const {x,y}=pts[i],name=events[i][2],key=x+','+y;
  if(visited.has(key))continue;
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

// Retarget from the last frame actually displayed, including while scrubbing.
// Projection changes reproject the same progress instead of starting a new leg.
function makeMapMotion(){
 let target,origin,live,frame=0,elapsed=0,span=0,requested=0,previousTime=null,frozen=false;
 const visited=$('#visited');
 const mix=(a,b,f)=>a+(b-a)*f;
 const project=(p,view)=>{
  const x=(p.x-view.ox)*zoom/view.zoom+ox,y=(p.y-view.oy)*zoom/view.zoom+oy;
  return {...p,x,y,cx:x+p.cx-p.x,cy:y+p.cy-p.y}
 };
 function clear(){
  cancelAnimationFrame(frame);frame=0;span=0;requested=0;previousTime=null;frozen=false;
  live=target=origin=null;visited.innerHTML=''
 }
 function prepare(ms){requested=ms}
 function plot(records,focus,year,trip){
  const layout=layoutYearPins(records,focus,year,trip);
  const goal={...layout,focus,year,trip,index:trip?.i??0,view:{zoom,ox,oy}};
  const changed=target&&(target.index!==goal.index||target.year!==year);
  if(changed&&live&&requested>0){
   cancelAnimationFrame(frame);frame=0;previousTime=null;elapsed=0;frozen=false;
   origin=live;span=requested
  }else if(changed||!target){
   cancelAnimationFrame(frame);frame=0;span=0;frozen=false
  }
  target=goal;requested=0;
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
  const {focus,year,trip,index,regions}=target;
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
  let labels='',leaders='',points='';
  for(const dst of target.dots){
   let a=start.get(dst.name);
   start.delete(dst.name);
   if(!span){now.push({...dst,alpha:1});continue}
   if(!a&&trip){
    const r=trip.events[Math.floor(from.index)];
    const {x,y}=screen(point(r[4],r[5]));
    a={...dst,x,y,cx:x+dst.cx-dst.x,cy:y+dst.cy-dst.y,place:r[2],cityName:r[3],alpha:0}
   }
   if(!a){now.push({...dst,alpha:t});continue}
   const pos=trail?.tip||journeyCurve(a,dst,t);
   const distance=Math.hypot(dst.x-a.x,dst.y-a.y);
   const moving=distance>1||trip&&Math.abs(index-from.index)>1;
   const offsetX=mix(a.cx-a.x,dst.cx-dst.x,t),offsetY=mix(a.cy-a.y,dst.cy-dst.y,t);
   const cx=clamp(pos.x+offsetX,56,width-56),cy=clamp(pos.y+offsetY,52,height-52);
   const transfer=moving&&f>0&&f<1;
   const bearing=(pos.bearing||0)+(trip&&from.index>index?180:0);
   const tag=trip?trip.events[from.index>index?Math.floor(progress):Math.ceil(progress)]:null;
   const label=transfer&&tag?{place:tag[2],cityName:tag[3],approx:tag[7]}:(!transfer&&t<.5?a:dst);
   now.push({...dst,x:pos.x,y:pos.y,cx,cy,alpha:mix(a.alpha??1,1,t),transfer,bearing,place:label.place,cityName:label.cityName,approx:label.approx})
  }
  for(const a of start.values())if(span)now.push({...a,alpha:(a.alpha??1)*(1-t)});
  live={dots:now,index:progress,year:shownYear,view:{zoom,ox,oy}};
  for(const pin of now){
   const {x,y,cx,cy,place,cityName,approx,name,transfer,alpha}=pin;
   const pick=focus===name,born=pin.birth===year,red=pick||born,color=red?'#a53b24':'#225448';
   const rule=approx?'stroke-dasharray="3 3"':'';
   const info=`${name} · ${transfer?'往':''}${place}${place!==cityName?'（今'+cityName+'）':''}${approx?'，时间或地点存疑':''}`;
   const opacity=alpha===1?'':` opacity="${alpha}"`;
   const lift=transfer?10:0;
   leaders+=`<g${opacity}><path d="M${x} ${y} L${cx} ${cy+lift}" stroke="#f5e9c8" stroke-width="3.4"/><path d="M${x} ${y} L${cx} ${cy+lift}" stroke="${color}" stroke-width="1.6" ${rule}/></g>`;
   points+=`<g${opacity}>${transfer?`<circle cx="${x}" cy="${y}" r="12" fill="${color}" fill-opacity=".22"/>`:''}<circle class="mapPoint" cx="${x}" cy="${y}" r="${transfer?6:5}" stroke="#fff1cb" fill="${color}" stroke-width="2"/></g>`;
   const compass=`<span class="travellingSeal" aria-hidden="true"><svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="19" stroke-opacity=".6"/><path d="M22 3v5m0 28v5M3 22h5m28 0h5M9 9l3 3m20 20 3 3M9 35l3-3m20-20 3-3" stroke-opacity=".7"/><g transform="rotate(${pin.bearing||0} 22 22)"><path d="m22 5-6 17 6 16 6-16Z"/><path d="M22 5 16 22l6-2 6 2Z" fill="currentColor"/><circle cx="22" cy="22" r="2" fill="#fff1cd"/></g></svg></span>`;
   const anchor=transfer?compass:portrait(name);
   labels+=`<button data-find="${name}" class="facePin ${approx?'uncertain':''} ${red?'red':''}${transfer?' travelling':''}" style="left:${cx}px;top:${cy}px" title="${e(info)}" aria-label="${e(info)}" aria-pressed="${pick}"${alpha<1?` data-fade="${alpha}"`:''}>${anchor}<span class="plaque"><b>${name}</b> · ${transfer?'往':''}${e(place.slice(0,5))}</span>${born&&!transfer?'<em>生</em>':''}</button>`
  }
  svg.innerHTML=(trail?.svg||'')+leaders+points;
  markers.innerHTML=labels+regions;
  if(span)markers.querySelectorAll('[data-fade]').forEach(b=>b.style.opacity=b.dataset.fade);
  const prior=trail?trail.pastNames(now[0]):'';
  if(visited.innerHTML!==prior)visited.innerHTML=prior
 }
 return {plot,prepare,freeze,resume,clear,get remaining(){return span?span-elapsed:0}}
}
