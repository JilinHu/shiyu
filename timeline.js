'use strict';
// Portrait positions belong to the painting, independently of the roster order.
const painted=['李白','杜甫','白居易','王维','刘禹锡','李商隐','孟浩然','柳宗元','苏轼','陆游','辛弃疾','李清照','欧阳修','王安石','黄庭坚','范仲淹'];
function portrait(name){
 const k=painted.indexOf(name);
 return `<span class="portrait" aria-hidden="true" style="background-position:${(k%4)*100/3}% ${Math.floor(k/4)*100/3}%"></span>`
}
function makeChronicle(){
 const byName=new Map(chronicles.map(record=>[record.name,record]));
 const life=name=>byName.get(name);
 const eras={
  唐:{first:689,last:858,home:744,highlights:[[701,'李白出生'],[744,'李杜相逢'],[772,'白刘同岁'],[815,'衡阳送别'],[826,'扬州唱和']]},
  宋:{first:989,last:1210,home:1082,highlights:[[1037,'苏轼出生'],[1082,'东坡在黄州'],[1084,'李清照出生'],[1140,'辛弃疾出生'],[1205,'京口怀古']]}
 };
 const titles={744:'李白与杜甫相逢洛阳',745:'李白与杜甫在东鲁告别',772:'白居易与刘禹锡同年出生',815:'衡阳道上，刘柳分路',826:'扬州席上，白刘唱和',1057:'欧阳修主考，苏轼登第',1082:'苏轼在黄州',1203:'陆游与辛弃疾相会绍兴',1205:'辛弃疾登临京口'};
 const yearCity=$('#yearCity');
 yearCity.innerHTML=citySelect.innerHTML.replace('选择地点','按地点读诗');
 yearCity.onchange=()=>{if(yearCity.value){pause();openCity(yearCity.value);yearCity.value=''}};
 const range=$('#yearRange'),input=$('#yearField'),play=$('#playYears'),rate=$('#rate'),living=$('#living');
 let active=false,yr=744,era='唐',focus='',inView=[],timer=0,lastMap=null,frame=0,seenYear=false;
 const motion=makeMapMotion();
 let trip=null,autoplay='',previousView='';
 const occupants=()=>poets.filter(p=>p.era===era).sort((a,b)=>life(a.name).birth-life(b.name).birth);
 function interval(a,b){return a===b?a+'年':a+'—'+b+'年'}
 function birthYear(name){return poets.find(p=>p.name===name).life.startsWith('约')?'约':''}
 function flag(row){
  if(yr===row.birth)return birthYear(row.name)?'约生于此年':'出生';
  if(yr===row.death)return row.p.life.split('—')[1].includes('约')?'约卒于此年':'去世';
  return ''
 }
 function biography(name){
  const {events}=life(name);
  const steps=events.map(([a,b,town,cityName,lon,lat,what,approx])=>
   `<li><button data-year="${a}" data-person="${name}">${interval(a,b)} · ${e(town)}${approx?'（约）':''} ›</button><p>${e(what)}</p></li>`
  ).join('');
  return `<details class="chronology"><summary>生平大事年表 <small>${events.length} 则</small></summary><ol>${steps}</ol></details>`
 }
 function records(){
  if(trip){
   const {person:p,name,birth,death,events,i,known}=trip;
   inView=[{p,name,birth,death,main:known?events[i]:null}];
   focus=name;return
  }
  inView=occupants().filter(p=>life(p.name).birth<=yr&&life(p.name).death>=yr).map(p=>{
   const {birth,death,events}=life(p.name);
   const here=events.filter(r=>r[0]<=yr&&r[1]>=yr);
   // One location is always tied to an attested interval. Never interpolate across gaps.
   const featured={744:'洛阳',815:'衡阳',826:'扬州',1084:'南京',1186:'杭州'}[yr];
   const main=here.find(r=>r[3]===featured)||here.slice().sort((a,b)=>(a[1]-a[0])-(b[1]-b[0])||a[7]-b[7])[0];
   const last=events.filter(r=>r[1]<yr).at(-1);
   const next=events.find(r=>r[0]>yr);
   return {name:p.name,p,birth,death,main,here,last,next}
  });
  if(!inView.some(r=>r.name===focus))focus='';
  inView.sort((a,b)=>Number(b.birth===yr)-Number(a.birth===yr)||Number(b.death===yr)-Number(a.death===yr)||a.birth-b.birth)
 }
 function drawRuler(){
  const {first,last,highlights,dates}=trip?.ruler||eras[era],span=last-first;
  range.max=last;range.min=first;
  input.min=trip?first:689;input.max=trip?last:1210;
  let marks=[],stops=[first];
  const interval=trip?10:20,margin=trip?5:13;
  for(let y=Math.ceil(first/interval)*interval;y<last;y+=interval)if(y-first>=margin&&last-y>=margin)stops.push(y);
  stops.push(last);
  for(let y=first;y<=last;y++){
   const major=stops.includes(y);
   if(!major&&y%5)continue;
   marks.push(`<i class="${major?'major':''}" style="left:${(y-first)*100/span}%">${major?'<b>'+y+'</b>':''}</i>`)
  }
  $('#scaleMarks').innerHTML=marks.join('');
  $('#moments').innerHTML=highlights.map(([y,s,i])=>`<button ${trip?'data-stop="'+i+'"':'data-year="'+y+'"'}><em>${y}</em> ${s}</button>`).join('');
  $('#lifeBars').innerHTML=(dates||occupants().map(p=>life(p.name).birth)).map(y=>`<i style="left:${(y-first)*100/span}%"></i>`).join('');
 }
 function drawRoster(){
  $('#contemporaries').innerHTML=occupants().map(p=>{
   const {birth,death}=life(p.name),now=inView.some(r=>r.name===p.name),future=birth>yr;
   const state=birth===yr?'出生':death===yr?'卒于此年':now?'在世':future?'未出生':'已故';
   return `<button data-find="${p.name}" title="${p.name}（${p.life}）· ${state}，${now?'查看当年行踪':'跳至出生年'}" class="${now?'alive':''} ${birth===yr?'born':''}" aria-pressed="${focus===p.name}">${portrait(p.name)}<span>${p.name}<small>${now?(birth===yr?'出生':death===yr?'卒于此年':(yr-birth)+' 岁'):future?birth+' 年生':death+' 年卒'}</small></span></button>`
  }).join('');
  for(const b of document.querySelectorAll('[data-era]'))b.setAttribute('aria-pressed',b.dataset.era===era);
 }
 function renderRecord(row){
  const {p,name,here,main,last,next,birth}=row;
  const place=main?e(main[2]):'行踪待考';
  const mark=flag(row);
  const status=mark?`<b class="lifeEvent ${birth===yr?'born':''}">${mark}</b>`:'';
  const area=main?`${place}${main[2]!==main[3]?' · 今'+e(main[3]):''}`:'行踪待考';
  const age=yr===birth?'':`<small>约 ${yr-birth} 岁</small>`;
  const matches=p.stops.filter(s=>here.some(r=>r[3]===s.city)&&dated(s).includes(yr));
  const detail=here.length?here.map(ev=>{
   const tag=[here.length>1?e(ev[2]):'',ev[0]!==ev[1]?interval(ev[0],ev[1]):''].filter(Boolean).join(' · ');
   return `<p>${tag?'<span class="interval">'+tag+'</span> ':''}${e(ev[6])}</p>`
  }).join(''):
   `<p>这一年的行踪没有收录。${last?'上一条记录在 '+last[1]+' 年的'+e(last[2])+'。':''}</p>`+
   (next?`<button class="skipTo" data-year="${next[0]}" data-person="${name}">下一站　${next[0]} 年 · ${e(next[2])} ›</button>`:'');
  return `<section class="lifeRow ${focus===name?'chosen':''}" data-row="${name}">
   <div class="lifeTop"><button class="find" data-find="${name}" title="${main?'在地图上定位':'选中这位诗人'}">${portrait(name)}
   <span><strong>${name}</strong>${age}${status}
   <span class="where">${main?.[7]?'<i>约</i> ':''}${area}</span></span></button>
   <div class="lifeActions">${journeyButton(name)}<button class="viewLife" data-poet="${name}">看生平 ›</button></div></div>
   ${detail}${matches.flatMap(s=>s.works).map(w=>`<a class="quickRead" data-work="${e(w.id)}" href="./?read=${e(w.id)}&amp;from=atlas#year=${yr}&amp;focus=${name}">《${e(w.title)}》解读 ›</a>`).join('')}
  </section>`
 }
 function redraw(reset=false){
  records();
  seenYear=true;
  if(!trip)drawRoster();
  const bounds=trip?.ruler||eras[era];
  range.value=input.value=yr;
  range.setAttribute('aria-valuetext',era+'，公元'+yr+'年');
  $('#yearTrack').style.setProperty('--cur',100*(yr-bounds.first)/(bounds.last-bounds.first)+'%');
  $('#yearDynasty').textContent=era;$('#yearNumber').textContent=yr;
  if(trip){
   trip.render(yr,dated);
   for(let b of $('#moments').children)b.setAttribute('aria-current',Number(b.dataset.stop)===trip.i);
   if(reset)fit();else draw();
   return
  }
  const born=inView.filter(r=>r.birth===yr),died=inView.filter(r=>r.death===yr);
  const news=[...born.map(r=>r.name+flag(r)),...died.map(r=>r.name+flag(r))];
  $('#legend').textContent=inView.filter(r=>r.main).length+' 人有行迹';
  const title=titles[yr]||news.join(' · ')||'这一年，他们在哪里';
  $('#yearIntro').innerHTML=`<div class="kicker">公元 ${yr} 年 <span>收录诗人中 ${inView.length} 人在世</span></div><h2>${title}</h2>`;
  living.innerHTML=inView.map(renderRecord).join('')||'<p class="gap">此年没有收录在世的诗人。可拖动年轴，或点选上方诗人。</p>';
  living.scrollTop=0;
  for(let b of $('#moments').children)b.setAttribute('aria-current',Number(b.dataset.year)===yr);
  document.title='公元'+yr+'年 · 诗人地图 · 诗遇';
  listingFocus();
  if(reset)fit();else draw();
 }
 function listingFocus(){
  if(!focus)return;
  const row=living.querySelector('[data-row="'+focus+'"]');
  if(row)living.scrollTop+=row.getBoundingClientRect().top-living.getBoundingClientRect().top;
 }
 function moveTo(n,person='',reset=false,stop,ms=0){
  n=clamp(Math.round(n),trip?.birth??689,trip?.death??1210);
  if(n>858&&n<989)n=n<924?858:989;
  const changed=(n<989?'唐':'宋')!==era;
  yr=n;era=n<989?'唐':'宋';focus=person;
  if(trip)trip.choose(yr,stop);
  motion.prepare(ms);
  if(changed||reset)drawRuler();
  redraw(reset||changed);
 }
 function retain(){
  if(trip){
   history.replaceState(null,'',trip.link(trip.i,yr));return
  }
  const q=new URLSearchParams({year:yr});
  if(focus)q.set('focus',focus);
  previousView='#'+q;history.replaceState(null,'',previousView)
 }
 function route(q){
  pause();motion.clear();cancelAnimationFrame(frame);frame=0;
  const person=poets.find(p=>p.name===q.get('journey'));
  trip=person?makeJourney(person,life(person.name)):null;
  active=!!trip||q.has('year')||(!q.has('poet')&&!q.has('city'));
  document.body.classList.toggle('time-view',active);
  document.body.classList.toggle('in-journey',!!trip);
  $('#yearsMode').setAttribute('aria-pressed',active&&!trip);$('#peopleMode').setAttribute('aria-pressed',!active||!!trip);
  for(const [id,label] of [['#prevYear',trip?'上一站':'上一年'],['#nextYear',trip?'下一站':'下一年']]){
   $(id).setAttribute('aria-label',label);$(id).title=label
  }
  updatePlay(false);
  if(!active){
   lastMap=location.hash;
   $('#captionText').textContent='选取代表诗作的写作地点，连线仅示先后。画像为艺术想象。';
   $('#hint').textContent='点击地名，读历代作品';
   return false
  }
  if(trip){
   const i=Number(q.get('stop'))-1;
   const y=Number.parseInt(q.get('year'),10)||trip.events[i]?.[0]||trip.birth;
   $('#captionText').textContent='按生平记录连线，仅示行迹先后。虚线表示间隔缺年或时间、地点存疑。画像为艺术想象。';
   moveTo(y,trip.name,true,i);
   if(autoplay===trip.name){autoplay='';resume()}
  }else{
   $('#captionText').textContent='每人每年选一处代表地点，行踪未详时不落点。年龄按年差估算，画像为艺术想象。';
   moveTo(Number.parseInt(q.get('year'),10)||744,q.get('focus')||'',true);
   previousView=location.hash||'#year=744'
  }
  let saved=history.state?.atlas;
  if(saved&&saved.hash===location.hash){
   if(trip&&saved.previousView)previousView=saved.previousView;
   if(width===saved.width&&height===saved.height){zoom=saved.zoom;ox=saved.ox;oy=saved.oy;draw()}
   living.scrollTop=saved.top
  }
  return true
 }
 function gotoYear(n,person='',reset=false){
  pause();
  if(!active){
   const q=new URLSearchParams({year:n});if(person)q.set('focus',person);
   location.hash=q;return
  }
  moveTo(n,person,reset,undefined,trip?1150:820);retain()
 }
 function find(name){
  pause();
  if(trip)return;
  const row=inView.find(r=>r.name===name);
  if(!row){gotoYear(life(name).birth,name);return}
  focus=name;
  if(row.main){
   const [,,,,lon,lat]=row.main;
   const pos=screen(point(lon,lat));
   if(pos.x<85||pos.y<68||pos.x>width-85||pos.y>height-76){ox+=width/2-pos.x;oy+=height/2-pos.y}
  }
  living.querySelectorAll('[data-row]').forEach(el=>el.classList.toggle('chosen',el.dataset.row===name));
  listingFocus();drawRoster();draw();retain()
 }
 function dated(s){
  const [a,b]=s.year.match(/\d{3,4}/g)?.map(Number)||[];
  if(!a)return [];
  return Array.from({length:(b||a)-a+1},(_,i)=>a+i)
 }
 function begin(name){
  if(!byName.has(name))return;
  pause();
  if(trip&&trip.name===name){
   motion.clear();seek(0,0);resume();return
  }
  autoplay=name;
  location.hash=new URLSearchParams({journey:name,year:life(name).birth,stop:1})
 }
 function seek(i,duration=1100){
  i=clamp(i,0,trip.last);
  moveTo(trip.events[i][0],trip.name,false,i,duration);retain()
 }
 $('#switchPoet').onchange=()=>begin($('#switchPoet').value);
 function handle(b){
  if(b.dataset.journey){begin(b.dataset.journey);return true}
  if(trip){
   if(b.dataset.stop!==undefined){pause();seek(+b.dataset.stop);return true}
   if(b.id==='restartJourney'){begin(trip.name);return true}
   if(b.id==='exitJourney'||b.id==='yearsMode'){
    pause();location.hash=previousView||new URLSearchParams({year:yr,focus:trip.name});return true
   }
  }
  if(b.dataset.year){gotoYear(+b.dataset.year,b.dataset.person||focus);return true}
  if(b.dataset.era){if(b.dataset.era!==era)gotoYear(eras[b.dataset.era].home);return true}
  if(b.dataset.find){find(b.dataset.find);return true}
  if(b.id==='peopleMode'){
   if(active){pause();if(focus)openPoet(focus);else if(lastMap)location.hash=lastMap;else openPoet(era==='唐'?'李白':'苏轼')}
   else if(city)openPoet(previous||city.rows[0].poet.name,lastStep);
   return true
  }
  if(b.id==='yearsMode'){
   if(!active){
    if(city&&new URLSearchParams(location.hash.slice(1)).has('at')){cityBack();return true}
    if(seenYear&&previousView){location.hash=previousView;return true}
    const person=city?null:poet,report=person?.stops[step];
    const years=report?dated(report):[];
    const y=years.find(n=>life(person.name).events.some(r=>r[0]<=n&&r[1]>=n&&r[3]===report.city))||years[0];
    if(person)gotoYear(y||life(person.name).birth,person.name);
    else gotoYear(yr)
   }
   return true
  }
  return false
 }
 function updatePlay(on){
  play.querySelector('path').setAttribute('d',on?'M6 5h4v14H6zM14 5h4v14h-4z':'M7 4v16l13-8Z');
  play.title=on?'暂停演示':trip?'播放'+trip.name+'的行迹':'播放年代演示';play.setAttribute('aria-label',play.title);
 }
 function pause(){if(timer)motion.freeze();clearTimeout(timer);timer=0;updatePlay(false)}
 function advance(direction,playing=false){
  if(trip){
   const i=trip.i+direction;
   if(i<0||i>trip.last)return;
   const a=trip.events[trip.i],b=trip.events[i];
   const distance=Math.hypot(a[4]-b[4],a[5]-b[5]);
   const ms=distance===0?240:Math.min(1660,1020+distance*75);
   seek(i,playing?ms/Number(rate.value):ms);
   return
  }
  let next=yr+direction;
  if(next===859)next=989;
  if(next===988)next=858;
  // Manual stepping can still inspect every year, even a gap in the sources.
  if(playing)while(next<1210&&!chronicles.some(c=>c.birth===next||c.death===next||c.events.some(r=>r[0]<=next&&r[1]>=next)))next++;
  moveTo(next,focus,false,undefined,playing?1040/Number(rate.value):920);retain()
 }
 function resume(){
  const ended=()=>trip?trip.i===trip.last:yr>=1210;
  if(ended()&&!motion.remaining){
   if(trip){motion.clear();seek(0,0)}
   else {moveTo(989,'',true,undefined,700);retain()}
  }
  motion.resume();
  const loop=()=>{
   const significant=titles[yr]||inView.some(r=>r.birth===yr||r.death===yr);
   const wait=trip?(trip.i===0?1250:1520):(significant?2950:1600);
   function step(){
    if(motion.remaining){timer=setTimeout(step,Math.max(100,motion.remaining));return}
    if(ended()){pause();return}
    advance(1,true);loop()
   }
   timer=setTimeout(step,ended()?Math.max(16,motion.remaining):wait/Number(rate.value)+(trip?motion.remaining:0))
  };
  updatePlay(true);loop()
 }
 play.onclick=()=>timer?pause():resume();
 $('#nextYear').onclick=()=>{pause();advance(1)};
 $('#prevYear').onclick=()=>{pause();advance(-1)};
 rate.onchange=()=>{if(timer){pause();resume()}};
 range.onpointerdown=pause;
 range.oninput=()=>{
  pause();
  cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>{moveTo(+range.value,focus,false,undefined,380);frame=0});
 };
 range.onchange=()=>{cancelAnimationFrame(frame);frame=0;moveTo(+range.value,focus,false,undefined,680);retain()};
 input.onfocus=()=>{pause();input.select()};
 input.onchange=()=>{if(!input.value){input.value=yr;return}gotoYear(+input.value)};
 input.onkeydown=ev=>{if(ev.key==='Enter')input.blur()};
 window.addEventListener('pagehide',pause);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
 document.addEventListener('keydown',ev=>{
  if(!active||ev.ctrlKey||ev.metaKey||ev.altKey||ev.target.closest('input,select,button,a'))return;
  if(ev.code==='Space'){ev.preventDefault();play.click()}
  if(ev.key==='ArrowLeft'||ev.key==='ArrowRight'){ev.preventDefault();pause();advance(ev.key==='ArrowRight'?1:-1)}
 });
 return {get active(){return active},get journey(){return trip},get previousView(){return previousView},life,biography,handle,route,plot:()=>motion.plot(inView,focus,yr,trip),pause}
}

// Lay out static portrait pins around their reported locations. Leaders keep
// coincident points visible and readable, even when two poets met in one town.
function layoutYearPins(records,focus,year,trip){
 const towns=new Map();
 const dots=records.filter(row=>row.main).map(row=>{
  const [,,place,cityName,lon,lat,,approx]=row.main;
  const key=cityName+'/'+place;
  if(!towns.has(key))towns.set(key,screen(point(lon,lat)));
  return {...row,...towns.get(key),place,cityName,approx}
 }).filter(a=>a.x>=0&&a.y>=0&&a.x<width&&a.y<height);
 const boxes=[[0,0,185,95],[width-75,0,width,93],[width-74,height-162,width,height],[0,height-65,Math.min(width*.72,315),height]];
 // Keep the active label clear of prior stops in the single-poet view.
 const past=trip?trip.events.slice(0,trip.i).map(r=>screen(point(r[4],r[5]))):[];
 const intersects=([l,t,r,b],[x,y,u,v])=>l<u&&r>x&&b>y&&t<v;
 let labels='';
 const r=height<460?24:28,hh=r+18;
 for(const pin of dots){
  const {x,y,name,place,cityName,approx}=pin;
  const half=Math.max(42,(name.length+Math.min(place.length,5))*7.4+13);
  let best=null;
  for(let ring=0;ring<=7;ring++){
   for(let j=0;j<(ring?24:1);j++){
    const angle=(j/24)*Math.PI*2;
    const cx=Math.round(clamp(x+Math.cos(angle)*(ring*35+14),half+6,width-half-6));
    const cy=Math.round(clamp(y+Math.sin(angle)*(ring*35+14)-(ring?0:66),hh+5,height-hh-6));
    const rect=[cx-half-4,cy-hh-3,cx+half+4,cy+hh+4];
    const overlap=boxes.filter(b=>intersects(rect,b)).length;
    const covered=dots.filter(p=>intersects(rect,[p.x-5,p.y-5,p.x+5,p.y+5])).length;
    const nearby=past.filter(p=>intersects(rect,[p.x-9,p.y-9,p.x+9,p.y+9])).length;
    const dist=Math.hypot(cx-x,cy-y);
    const score=overlap*100000+covered*1000+nearby*110+dist+Math.abs(cx-x)*.04+(cy>y?5:0);
    if(!best||score<best.score)best={cx,cy,rect,score}
   }
   if(best.score<(trip?105:1000))break
  }
  const {cx,cy,rect}=best;
  boxes.push(rect);
  pin.cx=cx;pin.cy=cy;
 }
 for(const [name,lon,lat,water] of provinces){
  const {x,y}=screen(point(lon,lat)),rect=[x-46,y-18,x+46,y+18];
  if(x<52||y<24||x>width-52||y>height-24||boxes.some(b=>intersects(b,rect))||past.some(p=>Math.abs(p.x-x)<85&&Math.abs(p.y-y)<44))continue;
  boxes.push(rect);
  labels+=`<span class="regional ${water?'water':''}" style="left:${x}px;top:${y}px">${name}</span>`
 }
 if(dots.length<records.filter(row=>row.main).length)$('#hint').textContent='重置视野可查看全部人物';
 else if(trip)$('#hint').textContent=!trip.known?'行踪未详，保留前段行迹':trip.i<2?'按生平记录逐站播放':'点击沿途地名回看';
 else $('#hint').textContent=dots.length?'虚圈表示时间或地点存疑':'本年暂无可标注的地点'
 return {dots,regions:labels}
}
