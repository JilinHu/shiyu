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
  唐:{first:689,last:858,home:744,highlights:[[744,'李杜相逢'],[755,'安史之乱'],[759,'天末怀友'],[815,'衡阳送别'],[826,'扬州唱和']]},
  宋:{first:989,last:1210,home:1082,highlights:[[1057,'汴京知遇'],[1082,'东坡在黄州'],[1084,'江宁访友'],[1127,'靖康南渡'],[1203,'陆辛相聚']]}
 };
 let panel='story',filter='全部',series=null;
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
   inView=[{p,name,birth,death,main:known?events[i]:null,last:events[i]}];
   focus=name;return
  }
  inView=occupants().filter(p=>life(p.name).birth<=yr&&life(p.name).death>=yr).map(p=>{
   const {birth,death,events}=life(p.name);
   const here=events.filter(r=>r[0]<=yr&&r[1]>=yr);
   // One location is always tied to an attested interval. Never interpolate across gaps.
   const featured={744:'洛阳',805:'永州',815:'衡阳',826:'扬州',1084:'南京',1186:'杭州'}[yr];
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
  $('#legend').textContent='在世 '+inView.length+' 人';
  const title=chapters[yr]?.title||news.join(' · ')||periodAt(yr)[1];
  const detail=series?`<button id="endSeries" title="退出连播，恢复逐年演示">${filter} · ${series.indexOf(yr)+1}/${series.length}　结束连播 ×</button>`:`<span>收录诗人中 ${inView.length} 人在世</span>`;
  $('#yearIntro').innerHTML=`<div class="kicker">公元 ${yr} 年 ${detail}</div><h2>${title}</h2>`;
  $('#eraStamp').textContent=chapters[yr]?chapters[yr].site+' · '+chapters[yr].kind+' ›':periodAt(yr)[1]+' ›';
  renderPanel();
  for(let b of $('#moments').children)b.setAttribute('aria-current',Number(b.dataset.year)===yr);
  document.title='公元'+yr+'年 · 诗人地图 · 诗遇';
  if(reset)fit();else draw();
 }
 function renderPanel(){
  for(const [k,id] of [['story','storyTab'],['people','rosterTab'],['index','indexTab']])$('#'+id).setAttribute('aria-pressed',k===panel);
  const rows=inView.map(renderRecord).join('')||'<p class="gap">此年没有收录在世的诗人。可拖动年轴，或点选上方诗人。</p>';
  living.innerHTML=panel==='index'?chapterIndex(yr,filter):(panel==='story'?chapterText(yr):'')+rows;
  living.scrollTop=0;
  if(panel==='people')listingFocus()
 }
 living.addEventListener('change',ev=>{
  if(ev.target.id==='pairFilter'){filter=ev.target.value;renderPanel();$('#pairFilter').focus()}
 });
 function listingFocus(){
  if(!focus)return;
  const row=living.querySelector('[data-row="'+focus+'"]');
  if(row)living.scrollTop+=row.getBoundingClientRect().top-living.getBoundingClientRect().top;
 }
 function moveTo(n,person='',reset=false,stop,ms=0){
  if(series&&!series.includes(n))stopSeries();
  n=clamp(Math.round(n),trip?.birth??689,trip?.death??1210);
  if(n>858&&n<989)n=n<924?858:989;
  const changed=(n<989?'唐':'宋')!==era;
  if(!trip&&panel==='index')panel='story';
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
  if(series)q.set('series',filter);
  if(focus)q.set('focus',focus);
  if(panel==='people'&&!focus)q.set('panel','people');
  previousView='#'+q;history.replaceState(null,'',previousView)
 }
 function route(q){
  pause();stopSeries();motion.clear();cancelAnimationFrame(frame);frame=0;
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
   $('#captionText').textContent='每年选一处代表地点。行踪未详时保留上次记录，年龄按年差估算。画像为艺术想象。';
   panel=q.has('focus')||q.get('panel')==='people'?'people':'story';
   const start=Number.parseInt(q.get('year'),10)||744;
   const topic=q.get('series');
   if(topic&&['全部','诗人往来','时代变迁',...painted].includes(topic)&&panel==='story'){
    const selected=chapterSelection(topic);
    if(selected.length>1&&selected.includes(start)){filter=topic;series=selected;seriesControls()}
   }
   moveTo(start,q.get('focus')||'',true);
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
  pause();stopSeries();
  if(!active){
   const q=new URLSearchParams({year:n});if(person)q.set('focus',person);
   location.hash=q;return
  }
  moveTo(n,person,reset,undefined,trip?1150:820);retain()
 }
 function find(name){
  pause();
  if(trip)return;
  motion.resume();
  if(series){stopSeries();redraw()}
  panel='people';
  const row=inView.find(r=>r.name===name);
  if(!row){gotoYear(life(name).birth,name);return}
  focus=name;
  if(row.main||row.last){
   const [,,,,lon,lat]=row.main||row.last;
   const pos=screen(point(lon,lat));
   if(pos.x<85||pos.y<68||pos.x>width-85||pos.y>height-76){ox+=width/2-pos.x;oy+=height/2-pos.y}
  }
  renderPanel();drawRoster();draw();retain()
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
 function seriesControls(){
  for(const [id,prefix] of [['#prevYear','上一'],['#nextYear','下一']]){
   const label=prefix+(series?'则故事':'年');
   $(id).title=label;$(id).setAttribute('aria-label',label)
  }
  updatePlay(false)
 }
 function stopSeries(){
  if(series){series=null;seriesControls()}
 }
 function handle(b){
  if(b.dataset.journey){begin(b.dataset.journey);return true}
  if(b.id==='playChapters'){
   pause();series=chapterSelection(filter);seriesControls();
   panel='story';moveTo(series[0],'',true,undefined,920);retain();resume();return true
  }
  if(b.id==='endSeries'){
   pause();stopSeries();motion.resume();redraw();retain();return true
  }
  if(!trip&&b.dataset.panel){
   pause();motion.resume();panel=b.dataset.panel;
   if(series){stopSeries();redraw()}
   if(panel==='story'){focus='';drawRoster();draw()}
   renderPanel();retain();return true
  }
  if(!trip&&(b.dataset.chapter||b.dataset.year&&!b.dataset.person)){
   panel='story';gotoYear(+(b.dataset.chapter||b.dataset.year),'',true);return true
  }
  if(trip){
   if(b.dataset.stop!==undefined){pause();seek(+b.dataset.stop);return true}
   if(b.id==='restartJourney'){begin(trip.name);return true}
   if(b.id==='exitJourney'||b.id==='yearsMode'){
    pause();location.hash=previousView||new URLSearchParams({year:yr,focus:trip.name});return true
   }
  }
  if(b.dataset.year){if(b.dataset.person)panel='people';gotoYear(+b.dataset.year,b.dataset.person||focus);return true}
  if(b.dataset.era){if(b.dataset.era!==era){panel='story';gotoYear(eras[b.dataset.era].home)}return true}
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
  play.title=on?'暂停演示':trip?'播放'+trip.name+'的行迹':series?'播放故事':'播放年代演示';play.setAttribute('aria-label',play.title);
 }
 function pause(){if(timer)motion.freeze();clearTimeout(timer);timer=0;updatePlay(false)}
 function advance(direction,playing=false){
  if(series){
   const n=series[series.indexOf(yr)+direction];
   if(n) {moveTo(n,'',false,undefined,playing?1350/Number(rate.value):920);retain()}
   return
  }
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
  if(playing)while(next<1210&&!chapters[next]&&!chronicles.some(c=>c.birth===next||c.death===next||c.events.some(r=>r[0]<=next&&r[1]>=next)))next++;
  moveTo(next,focus,false,undefined,playing?1040/Number(rate.value):920);retain()
 }
 function resume(){
  const ended=()=>series?yr===series.at(-1):trip?trip.i===trip.last:yr>=1210;
  if(ended()&&!motion.remaining){
   if(series){moveTo(series[0],'',true,undefined,900);retain()}
   else if(trip){motion.clear();seek(0,0)}
   else {moveTo(989,'',true,undefined,700);retain()}
  }
  motion.resume();
  const loop=()=>{
   const significant=inView.some(r=>r.birth===yr||r.death===yr);
   const wait=series?16000:trip?(trip.i===0?1250:1520):(chapters[yr]&&panel==='story'?9500:significant?2950:1600);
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
 range.onpointerdown=()=>{pause();if(series){stopSeries();redraw()}};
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

const mapHubs=[
 // modern name, Tang/Song labels, lon, lat
 ['西安','长安','长安',108.94,34.26],
 ['洛阳','洛阳','洛阳',112.46,34.62],
 ['开封','汴州','汴京',114.33,34.8],
 ['成都','成都','成都',104.07,30.66],
 ['武汉','江夏','江夏',114.3,30.54],
 ['扬州','扬州','扬州',119.42,32.4],
 ['南京','金陵','江宁',118.78,32.05],
 ['杭州','杭州','杭州',120.15,30.25]
];
const overlaps=([l,t,r,b],[x,y,u,v])=>l<u&&r>x&&b>y&&t<v;

// Pack residents of one town as a single row. The portrait is the location
// marker. Hold a stationary group in its previous slot when neighbours move.
function placeResidents(dots,boxes,previous,trip,hubs){
 const groups=new Map();
 for(const pin of dots){
  const key=pin.cityName+'/'+pin.place;
  if(!groups.has(key))groups.set(key,[]);
  groups.get(key).push(pin)
 }
 const last=new Map((previous||[]).map(p=>[p.name,p]));
 const rows=Array.from(groups.values(),members=>{
  const {x,y}=members[0];
  const hub=hubs.find(h=>h.city===members[0].cityName&&Math.hypot(h.x-x,h.y-y)<12);
  const approach=p=>last.get(p.name)?.cx??x;
  members.sort((a,b)=>approach(a)-approach(b)||a.birth-b.birth||painted.indexOf(a.name)-painted.indexOf(b.name));
  const stays=members.every(p=>{
   const prev=last.get(p.name);
   return prev?.x===p.x&&prev.y===p.y&&prev.groupSize===members.length
  });
  return {x,y,members,stays,hub}
 });
 rows.sort((a,b)=>Number(b.stays)-Number(a.stays)||b.members.length-a.members.length||a.members[0].birth-b.members[0].birth);
 for(const {x,y,members,stays,hub} of rows){
  const half=32*members.length;
  let best;
  function tryRow(cx,cy){
   if(!trip){
    cx=Math.round(clamp(cx,half+3,width-half-3));
    cy=Math.round(clamp(cy,41,height-41))
   }
   const rect=[cx-half,cy-38,cx+half,cy+38];
   const cost=boxes.some(b=>overlaps(rect,b))?10000:0;
   const loss=Math.hypot(cx-x,cy-y-9)+cost;
   if(!best||loss<best.loss)best={cx,cy,rect,loss};
  }
  if(stays){
   const prev=last.get(members[0].name);
   tryRow(prev.cx+half-32,prev.cy)
  }
  if(!best||best.loss>=10000){
   if(hub&&!trip){
    tryRow(hub.l+19,hub.t-42);
    if(best.loss>=10000)tryRow(hub.l+19,hub.t+64)
   }
   if(!best||best.loss>=10000)tryRow(x,y+9);
   if(!trip&&best.loss>=10000){
    // Only the arriving group needs to look for an unoccupied position.
    for(let ring=1;ring<=22&&best.loss>=10000;ring++){
     for(let j=0;j<24;j++){
      const a=j*Math.PI/12;
      tryRow(x+Math.sin(a)*ring*8,y+9-Math.cos(a)*ring*8)
     }
    }
   }
  }
  members.forEach((pin,i)=>{
   pin.cx=best.cx-half+32+i*64;pin.cy=best.cy;
   pin.groupSize=members.length;pin.groupX=best.cx
  });
  boxes.push(best.rect)
 }
}

function placeName(x,y,w,boxes,required,resident){
 let best;
 const consider=(l,t)=>{
  l=Math.round(clamp(l,3,width-w-3));t=Math.round(clamp(t,3,height-25));
  const rect=[l-2,t-2,l+w+2,t+24];
  const loss=boxes.filter(b=>overlaps(b,rect)).length*10000+Math.hypot(l+w/2-x,t+11-y);
  if(!best||loss<best.loss)best={l,t,rect,loss}
 };
 if(resident){
  const {groupX,cy,groupSize}=resident;
  const half=32*groupSize;
  for(const [l,t] of [[groupX-w/2,cy+41],[groupX-w/2,cy-63],[groupX+half+3,cy-20],[groupX-half-w-3,cy-20]]){
   consider(l,t)
  }
  if(!required&&best.loss>=10000)return
 }else consider(x-w/2,y-11);
 for(let ring=1;best.loss>=10000&&ring<=(required?12:6);ring++){
  for(let i=0;i<16;i++){
   const a=i*Math.PI/8;
   consider(x-w/2+Math.sin(a)*ring*10,y-11+Math.cos(a)*ring*10)
  }
 }
 if(best.loss>=10000&&!required)return;
 boxes.push(best.rect);
 return best
}
function layoutYearPins(records,year,trip,previous){
 const towns=new Map(),chapter=trip?null:chapters[year];
 const dots=records.map(row=>{
  const [,,place,cityName,lon,lat,,approx]=row.main||row.last;
  const key=cityName+'/'+place;
  if(!towns.has(key))towns.set(key,screen(point(lon,lat)));
  const {x,y}=towns.get(key);
  return {...row,x,y,place,cityName,approx,unknown:!row.main,outside:x<0||y<0||x>=width||y>=height}
 });
 const boxes=[[0,0,205,116],[width-75,0,width,93],[width-74,height-162,width,height],[0,height-65,Math.min(width*.75,335),height]];
 const past=trip?trip.events.slice(0,trip.i).map(r=>screen(point(r[4],r[5]))):[];
 const southernNames=year>=1129?{'南京':'建康','杭州':'临安'}:{};
 const hubs=mapHubs.map(([city,tang,song,lon,lat])=>({city,name:southernNames[city]||(year<989?tang:song),...screen(point(lon,lat))}))
  .filter(p=>p.x>=0&&p.x<width&&p.y>=0&&p.y<height);
 // Core labels stay fixed in the era view. In solo playback the portrait
 // follows the route exactly, so city names yield to it instead.
 if(trip)placeResidents(dots,boxes,previous,trip,hubs);
 let html='',regions='',badge='';
 const site=chapter&&storyLocation(year,dots,hubs);
 for(const hub of hubs){
  const {x,y,city,name}=hub;
  const shift=city==='南京'?-20:city==='扬州'?20:city==='开封'?9:0;
  const {l,t}=placeName(x+shift,y,39,boxes,true);
  hub.l=l;hub.t=t;
  const desc=name+(name===city?'':'（今'+city+'）')+' · 按地点读诗';
  html+=`<button data-city="${city}" class="hub${name===chapter?.site?' featured':''}" style="left:${l}px;top:${t}px" title="${desc}" aria-label="${desc}"><span class="coreCity">${name}</span></button>`
 }
 const core={html,hubs};
 if(!trip)placeResidents(dots,boxes,previous,trip,hubs);
 if(site&&!hubs.some(h=>h.name===chapter.site)){
  const resident=dots.find(p=>p.place===chapter.site&&!p.unknown);
  const {l,t}=placeName(site.x,site.y,chapter.site.length*15+8,boxes,true,resident);
  badge=`<button data-panel="story" class="localName featured" aria-label="读故事 · ${chapter.title}" style="left:${l}px;top:${t}px">${chapter.site}</button>`
 }
 const stops=new Set([chapter?.site]);
 for(const pin of dots){
  const {x,y,place,cityName,unknown,outside}=pin;
  if(outside||unknown||stops.has(place)||hubs.some(c=>c.city===cityName&&Math.hypot(x-c.x,y-c.y)<12))continue;
  const pos=placeName(x,y,place.length*14+8,boxes,false,pin);
  if(!pos)continue;
  stops.add(place);
  regions+=`<span class="localName" style="left:${pos.l}px;top:${pos.t}px">${e(place)}</span>`
 }
 const cityBounds=boxes.slice();
 for(const [name,lon,lat,water] of provinces){
  const {x,y}=screen(point(lon,lat)),rect=[x-46,y-18,x+46,y+18];
  if(x<52||y<24||x>width-52||y>height-24||boxes.some(b=>overlaps(b,rect))||past.some(p=>Math.abs(p.x-x)<85&&Math.abs(p.y-y)<44))continue;
  boxes.push(rect);
  regions+=`<span class="regional ${water?'water':''}" style="left:${x}px;top:${y}px">${name}</span>`
 }
 const hint=$('#hint');
 if(dots.some(p=>p.outside))hint.textContent='点击重置，可查看全图';
 else if(chapter?.pair)hint.textContent=chapter.pair.join('与')+' · '+chapter.kind;
 else if(dots.some(p=>p.unknown))hint.textContent='问号表示上次有记录的地点';
 else if(trip)hint.textContent=trip.i<2?'按生平记录逐站播放':'点击沿途地名回看';
 else hint.textContent=dots.length?'虚圈表示时间或地点存疑':'本年没有收录在世的诗人';
 return {dots,regions,core,cityBounds,chapter,badge}
}
