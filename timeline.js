'use strict';
// Portrait positions belong to the painting, independently of the roster order.
const painted=['李白','杜甫','白居易','王维','刘禹锡','李商隐','孟浩然','柳宗元','苏轼','陆游','辛弃疾','李清照','欧阳修','王安石','黄庭坚','范仲淹','元稹','高适','苏辙','秦观'];
function portrait(name){
 const k=painted.indexOf(name);
 if(k>=16)return `<span class="portrait" aria-hidden="true" style="background-image:url(art/peers.webp);background-size:200% 200%;background-position:${k%2*100}% ${Math.floor((k-16)/2)*100}%"></span>`;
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
 yearCity.onchange=()=>{if(yearCity.value){pause();openCity(yearCity.value);yearCity.value=''}};
 const range=$('#yearRange'),input=$('#yearField'),play=$('#playYears'),rate=$('#rate'),living=$('#living');
 let active=false,yr=744,era='唐',focus='',inView=[],timer=0,lastMap=null,frame=0,seenYear=false;
 const motion=makeMapMotion();
 let lens=null,trip=null,autoplay='',previousView='';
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
  inView=lens?lens.records(yr):occupants().filter(p=>life(p.name).birth<=yr&&life(p.name).death>=yr).map(p=>yearRecord(p,life(p.name),yr));
  if(!inView.some(r=>r.name===focus))focus='';
  inView.sort((a,b)=>Number(b.birth===yr)-Number(a.birth===yr)||Number(b.death===yr)-Number(a.death===yr)||a.birth-b.birth)
 }
 function drawRuler(){
  const {first,last,highlights,dates}=lens?.ruler||trip?.ruler||eras[era],span=last-first;
  range.max=last;range.min=first;
  input.min=trip||lens?first:689;input.max=trip||lens?last:1210;
  let marks=[],stops=[first];
  const interval=lens?(span<=12?1:span>180?60:10):trip?10:20,margin=lens?interval*.65:trip?5:13;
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
  const area=place+(main&&focus===name&&main[2]!==main[3]?' · 今'+e(main[3]):'');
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
  if(!trip&&!lens){drawRoster();cityOptions(yearCity,yr,'按地点读诗')}
  const bounds=lens?.ruler||trip?.ruler||eras[era];
  range.value=input.value=yr;
  range.setAttribute('aria-valuetext',era+'，公元'+yr+'年');
  $('#yearTrack').style.setProperty('--cur',100*(yr-bounds.first)/(bounds.last-bounds.first)+'%');
  $('#yearDynasty').textContent=yr>858&&yr<989?'公元':era;$('#yearNumber').textContent=yr;
  if(lens){
   lens.render(yr,inView,focus,dated);
   if(reset)fit();else draw();
   return
  }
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
 living.addEventListener('click',ev=>{if(lens&&ev.target.closest('summary'))pause()});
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
  n=clamp(Math.round(n),lens?.first??trip?.birth??689,lens?.last??trip?.death??1210);
  if(!lens&&n>858&&n<989)n=n<924?858:989;
  const changed=(n<989?'唐':'宋')!==era;
  if(!trip&&panel==='index')panel='story';
  yr=n;era=n<989?'唐':'宋';focus=person;
  if(trip)trip.choose(yr,stop);
  motion.prepare(ms);
  if(changed||reset)drawRuler();
  redraw(reset||changed);
 }
 function retain(){
  if(lens){history.replaceState(null,'',lens.hash(yr,focus));return}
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
  lens=!trip&&!q.has('city')&&!q.has('poet')?makeEncounter(q,life):null;
  $('#eventWash').dataset.paint=$('#eventWash').innerHTML='';
  document.body.classList.toggle('encounter',!!lens);
  document.body.classList.toggle('is-topic',!!lens?.book);
  $('#compareMode').setAttribute('aria-pressed',!!lens&&!lens.book);
  $('#topicMode').setAttribute('aria-pressed',!!lens?.book);
  active=!!lens||!!trip||q.has('year')||(!q.has('poet')&&!q.has('city'));
  document.body.classList.toggle('time-view',active);
  document.body.classList.toggle('in-journey',!!trip);
  $('#yearsMode').setAttribute('aria-pressed',active&&!trip&&!lens);$('#peopleMode').setAttribute('aria-pressed',!active||!!trip);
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
  if(lens){
   panel='story';lens.bar();
   moveTo(Number.parseInt(q.get('year'),10)||lens.home,q.get('focus')||'',true);
   retain()
  }else if(trip){
   const i=Number(q.get('stop'))-1;
   const y=Number.parseInt(q.get('year'),10)||trip.events[i]?.[0]||trip.birth;
   $('#captionText').textContent='邻近地点合并显示，连线仅示行迹先后。虚线表示间隔缺年或时间、地点存疑。画像为艺术想象。';
   moveTo(y,trip.name,true,i);
   if(autoplay===trip.name){autoplay='';resume()}
  }else{
   $('#captionText').textContent='每年一处，邻近地点合并显示。行踪未详时保留上次记录，年龄按年差估算。画像为艺术想象。';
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
   const pos=screen(mapPoint(row.main||row.last));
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
  if(b.id==='compareMode'||b.dataset.duo){
   if(b.id==='compareMode'&&lens&&!lens.book)return true;
   const name=trip?.name||(!active&&!city?poet?.name:focus);
   const match=pairChoices.find(([a,c])=>a===name||c===name);
   const pair=b.dataset.duo||(match?match.slice(0,2):name?[name,'李白']:['李白','杜甫']).toString();
   pause();location.hash=new URLSearchParams({pair,...(b.dataset.at?{year:b.dataset.at}:{})});return true
  }
  if(b.id==='topicMode'||b.dataset.book){
   if(b.id==='topicMode'&&lens?.book)return true;
   const topic=b.dataset.book||'anshi',book=topicBooks[topic],y=Number(b.dataset.at)||yr;
   const at=y>=book.first&&y<=book.last?y:book.first;
   if(lens?.book===book){if(yr!==at)gotoYear(at);return true}
   pause();location.hash=new URLSearchParams({topic,year:at});return true
  }
  if(lens){
   if(b.id==='yearsMode'){pause();location.hash=new URLSearchParams({year:yr});return true}
   if(b.id==='peopleMode'){pause();openPoet(focus||lens.names[0]);return true}
   if(b.id==='startEncounter'){pause();motion.clear();moveTo(lens.first,'',true);retain();resume();return true}
   if(b.id==='tracksSwitch'){
    lens.showTracks=!lens.showTracks;b.setAttribute('aria-pressed',lens.showTracks);retain();draw();return true
   }
   if(b.id==='eraStamp'){gotoYear(+b.dataset.jump);return true}
   if(b.dataset.panel){pause();$('#living').scrollTop=0;return true}
   if(b.dataset.year){gotoYear(+b.dataset.year);return true}
   if(b.dataset.find){pause();motion.resume();focus=focus===b.dataset.find?'':b.dataset.find;redraw();retain();return true}
  }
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
  play.title=on?'暂停演示':lens?'播放'+lens.title:trip?'播放'+trip.name+'的行迹':series?'播放故事':'播放年代演示';play.setAttribute('aria-label',play.title);
 }
 function pause(){if(timer)motion.freeze();clearTimeout(timer);timer=0;updatePlay(false)}
 function advance(direction,playing=false){
  if(lens){
   const y=playing?lens.dates.find(y=>y>yr):yr+direction;
   if(y>=lens.first&&y<=lens.last){moveTo(y,'',false,undefined,playing?1150/Number(rate.value):820);retain()}
   else if(y!==undefined)motion.resume();
   return
  }
  if(series){
   const n=series[series.indexOf(yr)+direction];
   if(n) {moveTo(n,'',false,undefined,playing?1350/Number(rate.value):920);retain()}
   return
  }
  if(trip){
   const i=trip.i+direction;
   if(i<0||i>trip.last)return;
   const a=mapArea(trip.events[trip.i]),b=mapArea(trip.events[i]);
   const distance=Math.hypot(a.lon-b.lon,a.lat-b.lat);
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
  const ended=()=>lens?yr>=lens.last:series?yr===series.at(-1):trip?trip.i===trip.last:yr>=1210;
  if(ended()&&!motion.remaining){
   if(lens){motion.clear();moveTo(lens.first,'',true);retain()}
   else if(series){moveTo(series[0],'',true,undefined,900);retain()}
   else if(trip){motion.clear();seek(0,0)}
   else {moveTo(989,'',true,undefined,700);retain()}
  }
  motion.resume();
  const loop=()=>{
   const significant=inView.some(r=>r.birth===yr||r.death===yr);
   const wait=lens?lens.wait(yr):series?16000:trip?(trip.i===0?1250:1520):(chapters[yr]&&panel==='story'?9500:significant?2950:1600);
   function step(){
    if(motion.remaining){timer=setTimeout(step,Math.max(100,motion.remaining));return}
    if(ended()){pause();return}
    advance(1,true);loop()
   }
   // Leave time to read the destination even after a long leg.
   const duration=wait/Number(rate.value);
   const delay=trip?duration+motion.remaining:Math.max(duration,motion.remaining+450/Number(rate.value));
   timer=setTimeout(step,ended()?Math.max(16,motion.remaining):delay)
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
 return {get active(){return active},get journey(){return trip},get previousView(){return previousView},life,biography,handle,route,plot:()=>motion.plot(inView,focus,yr,trip,lens),pause}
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
// Display only. The roster, historical notes and work links keep the exact stop.
// Use fixed centres so zooming or another poet arriving cannot split a region.
const mapAreas=new Map(mapHubs.map(([city,,,lon,lat])=>[city,{city,lon,lat}]));
for(const [city,lon,lat] of [
 ['江油',104.7,31.8],['襄阳',112.14,32.04],['九江',116,29.71],
 ['济宁',116.78,35.55],['渭南',109.57,34.68],['上饶',117.97,28.45],
 ['青州',118.48,36.68],['兴化',119.85,32.91],['济南',117.12,36.68]
])mapAreas.set(city,{city,lon,lat});
for(const [centre,...nearby] of [
 ['西安','咸阳','蓝田'],['成都','崇州'],['上饶','铅山'],
 ['青州','昌乐'],['兴化','东台'],['济南','济南章丘']
]){
 for(const city of nearby)mapAreas.set(city,mapAreas.get(centre))
}
// Nearby variants of the same town share a centre, but widely separated
// sites in the same modern prefecture can still have distinct stops.
function mapArea([,,,city,lon,lat]){
 return mapAreas.get(city)||{city,lon,lat}
}
function mapPoint(event){
 const {lon,lat}=mapArea(event);
 return point(lon,lat)
}

const overlaps=([l,t,r,b],[x,y,u,v])=>l<u&&r>x&&b>y&&t<v;

// A visible town owns a label and a single anchor. Keep core labels fixed
// even in years when nobody is there. Other towns avoid settled residents.
function townLabel(p,w,boxes,side,prior){
 const local=!p.city;
 const {x,y}=p;
 let best;
 const check=(ax,ay,dir)=>{
  const [dx,dy]={left:[-w-6,-11],right:[6,-11],up:[-w/2,-28],down:[-w/2,6]}[dir];
  const l=Math.round(ax+dx),t=Math.round(ay+dy);
  const rect=[Math.min(l-1,ax-5),Math.min(t-1,ay-5),Math.max(l+w+1,ax+5),Math.max(t+23,ay+5)];
  if(rect[0]<1||rect[1]<1||rect[2]>width-1||rect[3]>height-1)return;
  const loss=boxes.filter(b=>overlaps(b,rect)).length*10000+Math.hypot(x-ax,y-ay)+(dir===side?0:1)
   +(local&&(dir==='up'||dir==='down')?14:0);
  if(!best||loss<best.loss)best={x:ax,y:ay,l,t,rect,dir,loss}
 };
 if(prior)check(prior.x,prior.y,prior.dir);
 if(!best||best.loss>=10000){
  for(let ring=0;ring<=14;ring++){
   for(let i=0;i<(ring?16:1);i++){
    const a=i*Math.PI/8,ax=Math.round(x+ring*8*Math.sin(a)),ay=Math.round(y+ring*8*Math.cos(a));
    for(const dir of ['left','right','down','up'])check(ax,ay,dir)
   }
   if(best&&best.loss<(ring+1)*8)break
  }
 }
 if(best)boxes.push(best.rect);
 return best
}

function reserveResident(p,cx,cy,boxes){
 p.cx=cx;p.cy=cy;
 boxes.push([cx-32,cy-38,cx+32,cy+38])
}

// Freeze each resident independently of arrivals or departures in that city.
// For a new location favour the old side of the town and a short guide.
function settleResidents(dots,boxes,last){
 const arrivals=dots.filter(p=>p.cx===undefined);
 const near=p=>last.get(p.name);
 const displacement=p=>near(p)?Math.hypot(near(p).x-p.x,near(p).y-p.y):Infinity;
 arrivals.sort((a,b)=>Number(a.unknown)-Number(b.unknown)||
  displacement(a)-displacement(b)||(near(a)?.cx??a.x)-(near(b)?.cx??b.x)||a.birth-b.birth);
 for(const p of arrivals){
  const {x,y}=p.anchor||p,prev=near(p);
  const peers=dots.filter(q=>p!==q&&p.anchor&&q.anchor===p.anchor);
  const neighbour=peers.find(q=>q.cx!==undefined);
  let best;
  const test=(cx,cy)=>{
   cx=Math.round(clamp(cx,35,width-35));cy=Math.round(clamp(cy,41,height-41));
   const rect=[cx-32,cy-38,cx+32,cy+38];
   const conflicts=boxes.filter(b=>overlaps(rect,b)).length;
   const distance=Math.hypot(cx-x,cy-y);
   // Penalize long guides as well as exaggerated moves between close towns.
   let loss=conflicts*10000+distance+Math.max(0,distance-70)*2;
   if(prev){
    const travel=Math.hypot(cx-prev.cx,cy-prev.cy);
    const delta=Math.hypot(p.x-prev.x,p.y-prev.y);
    loss+=.22*travel+.85*Math.max(0,travel-delta-8);
    if(travel<5&&delta>5)loss+=30;
    if(delta<65)loss+=1.2*Math.max(0,travel-delta-15);
   }
   if(!neighbour&&peers.length&&cx===x-32&&Math.abs(cy-y)===46)loss-=16;
   if(neighbour&&neighbour.cy===cy&&Math.abs(neighbour.cx-cx)===64)loss-=24;
   if(!conflicts&&p.anchor){
    // Keep the guide on the clear side of the city name.
    const dir=p.anchor.dir,dx=cx-x,dy=cy-y;
    const along=({left:-dx,right:dx,up:-dy,down:dy})[dir];
    const across=Math.abs(dir==='left'||dir==='right'?dy:dx);
    if(along>0&&across<along*2)loss+=52;
    for(let k=1;k<8;k++){
     const u=k/8,tx=x+dx*u,ty=y+dy*u;
     if(boxes.some(b=>b!==p.anchor.rect&&overlaps(b,[tx-1,ty-1,tx+1,ty+1]))){loss+=45;break}
    }
   }
   if(!best||loss<best.loss)best={cx,cy,loss}
  };
  if(neighbour){
   test(neighbour.cx-64,neighbour.cy);test(neighbour.cx+64,neighbour.cy)
  }
  if(peers.length&&!neighbour){
   for(const dy of [-46,46])test(x-32,y+dy)
  }
  if(prev)test(prev.cx+p.x-prev.x,prev.cy+p.y-prev.y);
  for(let r=p.anchor?38:0;r<=214;r+=6){
   if(best&&best.loss<r-1)break;
   for(let i=0;i<24;i++){
    const a=i*Math.PI/12;
    test(x+Math.sin(a)*r,y-Math.cos(a)*r)
   }
  }
  reserveResident(p,best.cx,best.cy,boxes)
 }
}

function layoutYearPins(records,year,trip,previous,lens){
 const chapter=trip?null:lens?lens.scene(year):chapters[year];
 const dots=records.map(row=>{
  const stop=row.main||row.last;
  const [,,place,cityName,,,,approx]=stop;
  const {city:area,lon,lat}=mapArea(stop);
  const {x,y}=screen(point(lon,lat));
  return {...row,x,y,place,cityName,area,approx,unknown:!row.main,outside:x<0||y<0||x>=width||y>=height}
 });
 const boxes=[[0,0,205,116],[width-75,0,width,93],[width-74,height-162,width,height],[0,height-65,Math.min(width*.75,335),height]];
 const past=trip?trip.events.slice(0,trip.i).map(r=>screen(mapPoint(r))):[];
 const hubs=mapHubs.map(h=>({city:h[0],name:hubName(h,year),...screen(point(h[3],h[4]))}))
  .filter(p=>p.x>=0&&p.x<width&&p.y>=0&&p.y<height);
 const last=new Map((previous||[]).map(p=>[p.name,p]));
 if(trip)reserveResident(dots[0],dots[0].x,dots[0].y+9,boxes);
 let html='',regions='',badge='';
 const site=chapter&&storyLocation(year,dots,hubs,chapter);
 for(const hub of hubs){
  const {city,name}=hub;
  const side=({'武汉':'down','洛阳':'down','南京':'left','成都':'left','西安':'left'})[city]||'right';
  hub.label=townLabel(hub,39,boxes,side);
  const {l,t}=hub.label;
  const desc=name+' · 按地点读诗';
  html+=`<button data-city="${city}" class="hub${name===chapter?.site?' featured':''}" style="left:${l}px;top:${t}px" title="${desc}" aria-label="${desc}"><span class="coreCity">${name}</span></button>`
 }
 const core={html,hubs};
 const locals=new Map();
 if(!trip)for(const pin of dots){
  const prev=last.get(pin.name);
  if(prev&&prev.x===pin.x&&prev.y===pin.y)reserveResident(pin,prev.cx,prev.cy,boxes)
 }
 for(const pin of dots){
  const {x,y,area,unknown,outside}=pin;
  if(outside||unknown)continue;
  const hub=hubs.find(c=>c.city===area);
  if(hub){pin.anchor=hub.label;continue}
  const key=area+'/'+x+'/'+y;
  if(!locals.has(key)){
   const featured=chapter&&dots.some(d=>d.area===area&&d.place===chapter.site&&!d.unknown);
   const place=featured?chapter.site:pin.place;
   const prior=previous?.find(p=>p.x===x&&p.y===y&&p.area===area)?.anchor;
   const label=townLabel(pin,place.length*(featured?15:14)+8,boxes,'right',prior);
   locals.set(key,label);
   if(!featured)regions+=`<span class="localName" style="left:${label.l}px;top:${label.t}px">${e(place)}</span>`
  }
  pin.anchor=locals.get(key)
 }
 if(site&&!hubs.some(h=>h.name===chapter.site)){
  const resident=dots.find(p=>p.place===chapter.site&&p.anchor);
  const {l,t}=resident?.anchor||townLabel(site,chapter.site.length*15+8,boxes,'right');
  badge=`<button data-panel="story" class="localName featured" aria-label="读故事 · ${chapter.title}" style="left:${l}px;top:${t}px">${chapter.site}</button>`
 }
 if(!trip)settleResidents(dots,boxes,last);
 const cityBounds=boxes.slice();
 for(const [name,lon,lat,water] of provinces){
  const {x,y}=screen(point(lon,lat)),rect=[x-46,y-18,x+46,y+18];
  if(x<52||y<24||x>width-52||y>height-24||boxes.some(b=>overlaps(b,rect))||past.some(p=>Math.abs(p.x-x)<85&&Math.abs(p.y-y)<44))continue;
  boxes.push(rect);
  regions+=`<span class="regional ${water?'water':''}" style="left:${x}px;top:${y}px">${name}</span>`
 }
 const hint=$('#hint');
 if(dots.some(p=>p.outside))hint.textContent='点击重置，可查看全图';
 else if(lens)hint.textContent=chapter?chapter.site+' · '+chapter.kind:dots.some(p=>p.unknown)?'问号表示上次记录':'公元 '+year+' 年';
 else if(chapter?.pair)hint.textContent=chapter.pair.join('与')+' · '+chapter.kind;
 else if(dots.some(p=>p.unknown))hint.textContent='问号表示上次有记录的地点';
 else if(trip)hint.textContent=trip.i<2?'按生平记录逐站播放':'点击沿途地名回看';
 else hint.textContent=dots.length?'虚圈表示时间或地点存疑':'本年没有收录在世的诗人';
 return {dots,regions,core,cityBounds,chapter,badge}
}
