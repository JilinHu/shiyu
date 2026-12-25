'use strict';
const $=sel=>document.querySelector(sel);
const glyphs={
 map:'<path d="m2.5 5.5 6.3-2.7 6.4 2.7 6.3-2.7v15.7l-6.3 2.7-6.4-2.7-6.3 2.7ZM8.8 2.8v15.7m6.4-13v15.7"/>',
 play:'<circle cx="12" cy="12" r="9.4"/><path d="m10 8 6 4-6 4Z" fill="currentColor" stroke-width="1"/>',
 book:'<path d="M12 6.2C9 4 5 3.7 2 4.8v14.1c3.3-1.1 6.7-.7 10 1.5 3.3-2.2 6.7-2.6 10-1.5V4.8C19 3.7 15 4 12 6.2Zm0 0v14"/>',
 calendar:'<rect x="3" y="5" width="18" height="16" rx="2.5"/><path d="M7.5 3v4m9-4v4M3 10h18M7.5 14h.1m4.4 0h.1m4.4 0h.1M7.5 17.5h.1m4.4 0h.1"/>',
 today:'<rect x="3" y="5" width="18" height="16" rx="2.5"/><path d="M7.5 3v4m9-4v4M3 10h18M9 15.5l2 2 4-4"/>',
 search:'<circle cx="10.6" cy="10.6" r="7.3"/><path d="m16 16 5 5"/>',
 bookmark:'<path d="M5 4.5A2 2 0 0 1 7 2.5h10a2 2 0 0 1 2 2v17l-7-4.8-7 4.8Z"/>',
 copy:'<rect x="8.5" y="8.5" width="12.5" height="13" rx="2.3"/><path d="M15.5 5.5v-1a2 2 0 0 0-2-2h-9a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h1"/>',
 left:'<path d="m14.5 6-6 6 6 6"/>', right:'<path d="m9.5 6 6 6-6 6"/>',
 close:'<path d="m6 6 12 12M18 6 6 18"/>',
 leaf:'<path d="M19.7 3C14 6 4 3 4 13a7 7 0 0 0 7 7c10 0 10-12 8.7-17ZM2.5 21.5l12-12"/>',
 pen:'<path d="M4 20c2.4-6 7.7-11 13-14m-9 7C6 5 17 3 21.5 2Q21 12 15 14l-3-.4 1 1.8Q10 18 6 17"/>',
};
const icon=key=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.65" aria-hidden="true">${glyphs[key]}</svg>`;
document.querySelectorAll('[data-icon]').forEach(el=>{el.outerHTML=icon(el.dataset.icon)});
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const DAY=86400000, ZONE='Asia/Shanghai', anchor=Date.UTC(2026,11,17)/DAY;
const inChina=new Intl.DateTimeFormat('en-CA',{timeZone:ZONE,year:'numeric',month:'2-digit',day:'2-digit'});
function today(){
  const parts=Object.fromEntries(inChina.formatToParts(new Date()).map(v=>[v.type,v.value]));
  return Date.UTC(+parts.year,+parts.month-1,+parts.day)/DAY;
}
const mod=(n,m)=>(n%m+m)%m;
// Monday = 0. Date serials start on a Thursday (1970-01-01).
const weekday=n=>mod(n+3,7);
const isReadingDay=n=>Number.isInteger(n)&&n>=anchor&&weekday(n)<5;
const latestEdition=n=>n-Math.max(0,weekday(n)-4);
const previousEdition=n=>latestEdition(n-1);
const nextEdition=n=>n+(weekday(n)===4?3:1);
// The order of the anthology fixes the calendar. Each companion appears beside
// its host, without replacing one of the four daily readings.
const editions=POEMS.filter(p=>!p.readWith), perDay=4;
const companions=new Map(POEMS.filter(p=>p.readWith).map(p=>[p.readWith,p]));
function selectionFor(day){
  if (!isReadingDay(day)) return [];
  const elapsed=day-anchor;
  const weekends=Math.floor((elapsed+weekday(anchor))/7);
  const i=mod(elapsed-2*weekends,editions.length/perDay)*perDay;
  return editions.slice(i,i+perDay);
}
function available(n){return isReadingDay(n)&&n<=realDay}
function lunar(date){
  try{
    const formatter=new Intl.DateTimeFormat('zh-CN-u-ca-chinese',{month:'long',day:'numeric',year:'numeric',timeZone:'UTC'});
    if(formatter.resolvedOptions().calendar!=='chinese')return '';
    const parts=Object.fromEntries(formatter.formatToParts(date).map(p=>[p.type,p.value]));
    const n=parseInt(parts.day,10);
    const str=n===10?'初十':n===20?'二十':n===30?'三十':['初','十','廿'][Math.floor(n/10)]+'〇一二三四五六七八九'[n%10];
    return '农历'+(parts.yearName?parts.yearName+'年':'')+parts.month+str;
  }catch{return ''}
}
const get=id=>POEMS.find(p=>p.id===id);
let realDay=today(),day=latestEdition(realDay), cursor,view='';
const favKey='shiyu:saved:1';
function savedItems(){
  try{return new Set(JSON.parse(localStorage.getItem(favKey)||'[]').filter(id=>get(id)))}catch{return new Set()}
}
let saved=savedItems();
const panel=$('#panel'),body=$('.panel-body');
const gloss=$('#gloss');
let marked=null,pinned=false,hoverTimer;

// Match complete words, including each recurrence, without altering the source
// string used for copying or searching. Prefer a longer term at the same offset.
function annotate(p,line){
 let html='',plainStart=0;
 for(let at=0;at<line.length;){
   let index=-1;
   p.notes.forEach(([word],i)=>{
     if(word && line.startsWith(word,at) && (index<0||word.length>p.notes[index][0].length))index=i;
   });
   if(index<0){at++;continue}
   const word=p.notes[index][0];
   html+=esc(line.slice(plainStart,at));
   html+=`<button type="button" class="marked" data-action="gloss" data-id="${p.id}" data-index="${index}" aria-label="${esc(word)}，查看注释" aria-expanded="false">${esc(word)}</button>`;
   at+=word.length;
   plainStart=at;
 }
 return html+esc(line.slice(plainStart))
}
// Let long lines wrap between clauses, keeping phrases and notes together.
function verse(p,line){
 return line.split(/(?<=[，。！？；])/u).map(part=>'<span class="clause">'+annotate(p,part)+'</span>').join('<wbr>');
}
function closeGloss(){
 clearTimeout(hoverTimer);
 if(!marked)return;
 marked.setAttribute('aria-expanded','false');
 marked.removeAttribute('aria-describedby');
 gloss.hidden=true;
 marked=null;
 pinned=false;
}
function openGloss(el,hold){
 closeGloss();
 if(!el.isConnected||el.closest('[hidden]'))return;
 const [word,text]=get(el.dataset.id).notes[Number(el.dataset.index)];
 marked=el;pinned=hold;
 el.setAttribute('aria-expanded','true');
 el.setAttribute('aria-describedby','gloss');
 (panel.open?panel:document.body).append(gloss);
 gloss.innerHTML=`<strong>${esc(word)}</strong>${esc(text)}`;
 gloss.hidden=false;
 const rect=el.getBoundingClientRect(),bubble=gloss.getBoundingClientRect();
 const center=(rect.left+rect.right)/2;
 const bounds=panel.open?panel.getBoundingClientRect():{left:0,right:document.documentElement.clientWidth,top:0,bottom:window.innerHeight};
 const left=Math.max(bounds.left+10,Math.min(center-bubble.width/2,bounds.right-bubble.width-10));
 const topLimit=bounds.top+(panel.open?$('.dialog-bar').offsetHeight:($('#reader').hidden?0:$('.reader-bar').offsetHeight));
 const above=rect.top-bubble.height-6;
 const below=above<topLimit+8 && rect.bottom+bubble.height+8<bounds.bottom;
 gloss.classList.toggle('below',below);
 gloss.style.left=left+'px';
 gloss.style.top=(below?rect.bottom+6:above)+'px';
 gloss.style.setProperty('--tip',Math.max(14,Math.min(bubble.width-14,center-left))+'px');
}
document.addEventListener('pointerover',e=>{
 if(e.pointerType!=='mouse'||pinned)return;
 const word=e.target.closest('.marked');
 if(!word&&e.target!==gloss&&!gloss.contains(e.target))return;
 clearTimeout(hoverTimer);
 if(word&&word!==marked)hoverTimer=setTimeout(()=>openGloss(word,false),135);
});
document.addEventListener('pointerout',e=>{
 if(e.pointerType==='mouse'&&!pinned&&e.target.closest('.marked,#gloss')){
   clearTimeout(hoverTimer);
   hoverTimer=setTimeout(closeGloss,120);
 }
});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&marked){e.preventDefault();closeGloss()}
 else if(e.key==='Tab')closeGloss();
});
document.addEventListener('scroll',closeGloss,true);
window.addEventListener('resize',closeGloss);
let timer;
function toast(message){
  clearTimeout(timer);
  let note=$('#notice');
  (panel.open?panel:document.body).append(note);
  note.textContent=message;
  note.classList.add('visible');
  timer=setTimeout(()=>note.classList.remove('visible'),2100)
}
function tool(action,glyph,label,id='',pressed=null){
 return `<button class="icon-btn" data-action="${action}" data-id="${id}" title="${label}" aria-label="${label}" ${pressed===null?'':'aria-pressed="'+pressed+'"'}>${icon(glyph)}</button>`
}
function bookmark(p){
 const yes=saved.has(p.id);
 return tool('save','bookmark',(yes?'取消收藏':'收藏')+'《'+esc(p.title)+'》',p.id,yes)
}
const films=new Set(['C5','G17','R0','O11']);
function filmLink(p){
 return films.has(p.id)?`<a class="watch" href="film/?poem=${p.id}" aria-label="看动画《${esc(p.title)}》">${icon('play')}看动画</a>`:'';
}
// Curated reading destinations. A scene may be a later recollection or
// historical context. Never infer that two writers met from a shared town.
const encounters=new Map();
function meet(ids,year,first,second){
 const pair=second?first+','+second:'';
 const topic=first==='安史之乱'?'anshi':first==='靖康南渡'?'nandu':'';
 const label=pair?first+'与'+second:first;
 const route=(pair?'pair='+encodeURIComponent(pair)+'&':topic?'topic='+topic+'&':'')+'year='+year;
 for(const id of ids.split(' '))encounters.set(id,{year,label,route})
}
meet('YU05',729,'孟浩然','王维');
meet('A4 MW04',730,'李白','孟浩然');
meet('YU01 YU02',745,'李白','杜甫');
meet('YU03',746,'李白','杜甫');
meet('P5 MW02',756,'安史之乱');
meet('A14 MW01',757,'安史之乱');
meet('MW03',758,'安史之乱');
meet('H9',759,'杜甫','李白');
meet('A23 MT01',759,'安史之乱');
meet('H6',760,'安史之乱');
meet('MW07',761,'杜甫','高适');
meet('A15',761,'安史之乱');
meet('A20',763,'安史之乱');
meet('MT14 MT05',815,'柳宗元','刘禹锡');
meet('MW05 MW06',815,'白居易','元稹');
meet('P3 YU04',817,'白居易','元稹');
meet('MT03 J5',826,'白居易','刘禹锡');
meet('P17',836,'白居易','刘禹锡');
meet('P1',840,'白居易','元稹');
meet('MW08 J12',1061,'苏轼','苏辙');
meet('C12',1076,'苏轼','苏辙');
meet('MW09 N11',1077,'苏轼','苏辙');
meet('YU06',1079,'苏轼','苏辙');
meet('C13 C16',1082,'东坡在黄州');
meet('Q0',1100,'苏轼','秦观');
meet('D2',1135,'靖康南渡');
meet('E12',1205,'辛弃疾登京口');
meet('C2',1210,'陆游留家书');

function encounterLink(p,source,base=p.id,peer=""){
 const scene=encounters.get(p.id);
 if(!scene)return '';
 const {label,year,route}=scene;
 const hint='遇 · '+label+' · '+year+' 年，查看'+(route.startsWith('pair=')?'双人行迹':'诗人地图');
 const href='atlas.html?v=19&origin='+base+'&edition='+day+'&source='+source+(peer?'&compare='+peer:'')+'#'+route;
 return `<a class="encounter-link" href="${esc(href)}" title="${hint}" aria-label="${hint}"><b aria-hidden="true">遇</b><span>${label}<small>${year} 年</small></span></a>`
}
function controls(p,inReader=false,base=p.id,peer=""){
 return `<div class="tools">${inReader?encounterLink(p,'reader',base,peer)+filmLink(p):''}${tool('copy','copy','复制《'+esc(p.title)+'》原文',p.id)}${bookmark(p)}</div>`;
}
function toggleFavorite(p){
 const adding=!saved.has(p.id);
 adding?saved.add(p.id):saved.delete(p.id);
 let message=adding?'已加入我的收藏':'已取消收藏';
 try{localStorage.setItem(favKey,JSON.stringify([...saved]))}catch{message+='，当前浏览器仅能临时保存'}
 refreshBookmarks();
 toast(message)
}
function refreshBookmarks(){
 document.querySelectorAll('[data-action="save"]').forEach(el=>el.outerHTML=bookmark(get(el.dataset.id)));
 if(view==='saved')listResults();
}
window.addEventListener('storage',e=>{if(!e.key||e.key===favKey){saved=savedItems();refreshBookmarks()}});
async function copyPoem(p){
 const content='《'+p.title+'》\n'+p.dynasty+' · '+p.author+'\n'+p.lines.join('\n');
 try{await navigator.clipboard.writeText(content);toast('已复制诗词原文')}
 catch{
   const ta=document.createElement('textarea');
   ta.value=content;ta.style='position:fixed;left:0;top:0;opacity:0';
   (panel.open?body:document.body).append(ta);
   ta.select();
   let ok=false;
   try{ok=document.execCommand('copy')}catch{}
   ta.remove();
   toast(ok?'已复制诗词原文':'请长按原文选择并复制')
 }
}
const art=p=>`<span class="painting art${p.art}" aria-hidden="true"></span>`;
const author=p=>`<div class="byline"><span>${p.dynasty} <b>·</b> ${p.author}</span><i></i>${p.type} · ${p.tag}</div>`;
const verseLines=p=>p.type==='诗'&&p.lines.length===2?p.lines.flatMap(l=>l.split(/(?<=[，。！？])/u).filter(Boolean)):p.lines;
// Calendar companions keep their original slots. Reading connections run
// both ways and can span several editions or a complete exchange of poems.
const readingPairs=new Map();
for(const [a,b,note] of PAIRS){
 for(const [from,to] of [[a,b],[b,a]]){
  if(!readingPairs.has(from))readingPairs.set(from,[]);
  readingPairs.get(from).push({id:to,note})
 }
}
function together(p){
 const list=readingPairs.get(p.id);
 if(!list)return '';
 const first=list[0],q=get(first.id);
 return `<button class="compare" data-action="pair" data-id="${q.id}" data-base="${p.id}" title="${esc(first.note)}" aria-label="对读${q.author}《${esc(q.title)}》">对读《${esc(q.title)}》${list.length>1?'<small>另 '+(list.length-1)+' 首</small>':''}${icon('right')}</button>`
}
function pairPage(p,selected){
 const list=readingPairs.get(p.id);
 if(!list)return '';
 const pick=list.find(r=>r.id===selected);
 const menu=list.map(r=>`<button data-action="switch-pair" data-id="${r.id}" aria-pressed="${r===pick}">${get(r.id).author}《${esc(get(r.id).title)}》</button>`).join('');
 if(!pick)return `<section class="related"><h2>关联对读</h2><div class="pair-menu">${menu}</div></section>`;
 const q=get(pick.id);
 function column(w){
  return `<section class="paired-work"><h2>${esc(w.title)}</h2>${author(w)}
   <div class="paired-lines">${w.lines.map(line=>'<p>'+verse(w,line)+'</p>').join('')}</div>
   <div class="pair-tools">${controls(w,true,p.id,q.id)}</div>
   <details><summary>逐句解读与吟诵场景</summary>
   ${w.lines.map((line,i)=>'<p class="pair-verse">'+esc(line)+'</p><p>'+esc(w.meanings[i])+'</p>').join('')}
   <h3>诗意赏析</h3><p>${esc(w.insight)}</p><h3>何时吟诵</h3><p>${esc(w.scene)}</p></details></section>`
 }
 return `<div class="pair-head">${art(p)}<h1 id="reading-title">诗词对读</h1><p>${esc(pick.note)}</p></div>
 <div class="pair-menu"><button data-action="switch-pair" data-id="">单读《${esc(p.title)}》</button>${menu}</div>
 <div class="paired">${column(p)}${column(q)}</div>`
}
function card(p){
  const excerpt=p.id==='MT30';
  const rows=excerpt?p.lines.slice(12,16):verseLines(p),width=Math.max(...rows.map(t=>t.length));
  const title=p.title.includes('·')?esc(p.title).replace('·','·<wbr>'):esc(p.title);
  return `<article class="poem ${width>16?'wide':width>9?'long':'short'} ${rows.length>8?'extended':''}" id="poem-${p.id}" data-poem="${p.id}">
    ${art(p)}
    <div class="card-title"><h2 class="${p.title.length>=13?'long-title':p.title.length>=10?'compact':''}">${title}${excerpt?'（节选）':''}</h2></div>
    <div class="card-meta">${author(p)}${controls(p)}</div>
    <div class="original">${rows.map(t=>'<p>'+verse(p,t)+'</p>').join('')}</div>
    <div class="card-actions">
      <button class="read" data-id="${p.id}" data-action="read" aria-label="查看《${esc(p.title)}》解读">${icon('book')}${excerpt?'查看全文与解读':'查看解读'}</button>
      ${encounterLink(p,"calendar")}${filmLink(p)}
      ${together(p)}
    </div>
  </article>`
}
function renderDay(){
 closeGloss();
 const works=selectionFor(day);
  const heading=works.some(p=>p.type==='文')?'一诗两词一文':'两诗两词';
  $('#heading-text').textContent=heading;
  if(!activeReader)document.title='诗遇 · '+heading;
 const weekend=weekday(realDay)>=5, isLatest=day===latestEdition(realDay);
 $('.prev').disabled=!available(previousEdition(day));
 $('.next').disabled=!available(nextEdition(day));
 const date=new Date(day*DAY);
 $('#date').innerHTML=`<time>${date.getUTCFullYear()}年${date.getUTCMonth()+1}月${date.getUTCDate()}日</time><span>星期${'日一二三四五六'[date.getUTCDay()]}</span>`;
 $('#lunar').textContent=lunar(date);
 $('#latest-label').textContent=weekend?'最近一期':'今日诗词';
 $('#today').setAttribute('aria-current',isLatest?'page':'false');
 $('.brand').setAttribute('aria-label',weekend?'诗遇，返回最近一期':'诗遇，返回今日');
 $('#weekend-note').hidden=!(weekend&&isLatest);
 $('#calendar').setAttribute('aria-current',isLatest?'false':'page');
 $('.return').hidden=isLatest;
 $('#return-label').textContent=weekend?'回到周五':'回到今天';
 $('#cards').innerHTML=available(day)?works.map(card).join(''):'<p class="not-started">诗词日历从 2026 年 12 月 17 日开始。</p>';
}
function go(newDay){
 if(!available(newDay))return;
 if(panel.open)panel.close();
 day=newDay;
 history.replaceState?.({...history.state,edition:day},'');
 renderDay();
 window.scrollTo({top:0,behavior:'instant'});
}
function show(mode,html){
 closeGloss();
 view=mode;
 panel.className=mode;
 body.innerHTML=html;
 if(!panel.open)panel.showModal();
 body.scrollTop=0;
 (body.querySelector('input')||body.querySelector('[data-action="close"]')).focus({preventScroll:true})
}
function bar(title){
 return `<div class="dialog-bar"><h2 id="panel-heading">${title}</h2>${tool('close','close','关闭')}</div>`
}
const home=$('#home'),reader=$('#reader');
let activeReader=null,changing=false;
if('scrollRestoration' in history)history.scrollRestoration='manual';

function sheetChange(change,card,toReader){
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 const bounds=card?.getBoundingClientRect();
 const visible=!!bounds&&bounds.top<window.innerHeight&&bounds.bottom>0;
 if(reduced){change();return}
 changing=true;
 const source=toReader?card:reader;
 const dest=toReader?reader:card;
 if(document.startViewTransition&&card&&(visible||!toReader)){
   source.style.viewTransitionName='sheet';
   const motion=document.startViewTransition(()=>{
     source.style.viewTransitionName='';
     change();
     dest.style.viewTransitionName='sheet';
   });
   motion.finished.finally(()=>{
     source.style.viewTransitionName='';
     dest.style.viewTransitionName='';
     changing=false;
   });
 }else{
   change();
   const box=toReader?bounds:card?.getBoundingClientRect();
   const start=box?`inset(${Math.max(0,box.top)}px ${Math.max(0,innerWidth-box.right)}px ${Math.max(0,innerHeight-box.bottom)}px ${Math.max(0,box.left)}px round 16px)`:'inset(8% 10% round 12px)';
   const el=toReader?reader:home;
   const frames=toReader?[{clipPath:start,opacity:.45,scale:'.93'},{clipPath:'inset(0% round 0px)',opacity:1,scale:'1'}]:[{opacity:.55},{opacity:1}];
   if(el.animate&&!panel.open)el.animate(frames,{duration:390,easing:'cubic-bezier(.25,.8,.25,1)'});
   changing=false;
 }
}
function reading(p,push=true,fromAtlas=false,peer='',swap=false){
 if(changing||(activeReader&&!swap))return;
 if(peer&&!readingPairs.get(p.id)?.some(r=>r.id===peer))peer='';
 closeGloss();
 const fromList=['search','saved'].includes(view);
 const state=swap?activeReader:{id:p.id,y:window.scrollY,fromAtlas,from:fromList?{mode:view,query:$('#query')?.value,onlyMeet:$('#onlyMeet')?.checked,scroll:body.scrollTop}:null};
 if(panel.open)panel.close();
 const source=fromList||fromAtlas?null:home.querySelector('[data-poem="'+(p.readWith||p.id)+'"]');
 const label=state.fromAtlas?'返回诗人地图':state.from?(state.from.mode==='saved'?'返回收藏':'返回搜索结果'):'返回诗词';
 const rows=p.lines.map((line,i)=>`<div class="verse-row"><p class="verse-source">${verse(p,line)}</p><p class="meaning">${esc(p.meanings[i])}</p></div>`).join('');
 const barMarkup=`<div class="reader-bar"><div class="wrap"><button class="text-button" data-action="return-reader">${icon('left')}${label}</button>${peer?"":controls(p,true)}</div></div>`;
 const solo=`
  <div class="sheet-heading">${art(p)}<h1 id="reading-title">${esc(p.title)}</h1>${author(p)}</div>
  <section class="parallel" aria-label="原文与逐句译文">
    <div class="translation-heading"><div><h2>原文</h2><span>悬停在带红点的字词上看注释，单击可固定</span></div><h2>逐句译文</h2></div>
    ${rows}
  </section>
  <section class="insight"><h2>${p.type==='文'?'文章赏析':'诗意赏析'}</h2><p>${esc(p.insight)}</p></section>
  <section class="scene"><h2>${icon('leaf')}何时吟诵</h2><p>${esc(p.scene).replace(/“([^”]+)”/g,'<strong>“$1”</strong>')}</p></section>
 `;
 const page=barMarkup+'<article class="sheet wrap">'+(peer?'':solo)+pairPage(p,peer)+'</article>';
 state.peer=peer;
 if(swap){
   reader.innerHTML=page;
   reader.scrollTop=0;
   reader.focus({preventScroll:true});
   const url=new URL(location.href);
   if(url.searchParams.has('read')){
    if(peer)url.searchParams.set('compare',peer);
    else url.searchParams.delete('compare')
   }
   history.replaceState({...history.state,peer},'',url);
   return
 }
 if(push){
   try{history.pushState({readingId:p.id,edition:day,peer},'')}catch{ /* Local files may not allow modifying history. */ }
 }
 activeReader=state;
 sheetChange(()=>{
   home.hidden=true;
   reader.innerHTML=page;
   reader.hidden=false;
   reader.scrollTop=0;
   reader.focus({preventScroll:true});
   document.title=p.title+' · '+p.author+' — 诗遇';
 },source,true);
}
function returnToList(){
 if(!activeReader)return;
 if(location.search){
   const url=new URL(location.href);
   if(url.searchParams.has('read')){
     url.searchParams.delete('read');
     url.searchParams.delete('compare');
     history.replaceState(null,'',url);
   }
 }
 closeGloss();
 const {from,id,y,peer}=activeReader;
 const host=get(id)?.readWith;
 const dest=from?null:home.querySelector('[data-poem="'+(host||id)+'"]');
 sheetChange(()=>{
   reader.hidden=true;
   home.hidden=false;
   reader.innerHTML='';
   activeReader=null;
   document.title='诗遇 · '+$('#heading-text').textContent;
   window.scrollTo({top:y,behavior:'instant'});
   if(from){
     library(from.mode,from.query,from.onlyMeet);
     body.scrollTop=from.scroll;
     body.querySelector('[data-action="read"][data-id="'+id+'"]')?.focus({preventScroll:true});
   }else dest?.querySelector(host||peer?'.compare':'.read')?.focus({preventScroll:true});
 },dest,false)
}
function exitReader(){
 if(!activeReader||changing)return;
 if(activeReader.fromAtlas){
  // Back reuses the map history entry, including its scroll and zoom. A copied
  // link or new tab has no such entry, so reconstruct the same map route.
  const atlas=new URL('atlas.html',location.href);
  const nav=window.navigation;
  const previous=nav?.entries()[nav.currentEntry.index-1]?.url||document.referrer;
  if(history.length>1&&previous&&previous.split(/[?#]/)[0]===atlas.href){
    history.back()
  }else{
    atlas.hash=location.hash;
    location.replace(atlas.href)
  }
  return
 }
 if(history.state?.readingId)history.back();
 else returnToList();
}
window.addEventListener('popstate',e=>{
 const p=get(e.state?.readingId);
 if(p)reading(p,false,false,e.state.peer);
 else returnToList()
});
document.addEventListener('keydown',e=>{
 if(!e.defaultPrevented&&e.key==='Escape'&&activeReader)exitReader()
});
function monthView(d){
 const latest=latestEdition(realDay);
 cursor=new Date(Math.max(anchor,Math.min(d,latest))*DAY);
 const y=cursor.getUTCFullYear(),m=cursor.getUTCMonth();
 const first=Date.UTC(y,m,1)/DAY,end=Date.UTC(y,m+1,1)/DAY;
 const pad=mod(new Date(first*DAY).getUTCDay()-1,7);
 const labels=[...'一二三四五六日'].map(w=>'<span>'+w+'</span>').join('');
 const days=Array.from({length:end-first},(_,i)=>{
  const n=i+first,place=i?'':'style="grid-column:'+(pad+1)+'"';
  if(weekday(n)>=5)return `<span class="rest" ${place} title="周末休刊" aria-label="${m+1}月${i+1}日，周末休刊">${i+1}</span>`;
  if(!available(n))return `<button disabled ${place} aria-label="${m+1}月${i+1}日，${n<anchor?'日历开始之前':'尚未到来'}">${i+1}</button>`;
   const group=selectionFor(n),extra=group.map(p=>companions.get(p.id)).find(Boolean);
   const label=group.map(p=>'《'+esc(p.title)+'》').join(' ')+(extra?'　对读《'+esc(extra.title)+'》':'');
  return `<button data-action="day" data-id="${n}" ${place} aria-label="${m+1}月${i+1}日 ${label}" title="${label}" aria-pressed="${n===day}" class="${n===latest?'now':''}">${i+1}</button>`
 }).join('');
 show('calendar',`${bar('诗词日历')}<div class="calendar-box">
 <div class="month">${first>anchor?tool('prior-month','left','上个月'):'<span></span>'}<strong>${y}年${m+1}月</strong>${end<=latest?tool('next-month','right','下个月'):'<span></span>'}</div>
 <div class="grid-days">${labels}${days}</div>
   <div class="cal-foot">周一至周五，每天四篇<button class="text-button" data-action="today">${latest===realDay?'回到今天':'回到周五'}</button></div></div>`)
}
const normalize=t=>t.replace(/[\s。，、；·？！“”《》]/g,'').toLowerCase();
function listResults(){
 const f=view==='saved',q=normalize($('#query')?.value||'');
 const onlyMeet=!f&&$('#onlyMeet')?.checked;
 const items=f?[...saved].reverse().map(get):POEMS.filter(p=>(!onlyMeet||encounters.has(p.id))&&normalize(p.title+p.author+p.dynasty+p.type+p.tag+p.lines.join('')+(encounters.get(p.id)?.label||'')).includes(q));
 let html='';
 if(!items.length)html=`<div class="empty">${icon(f?'bookmark':'search')}<h3>${f?'还没有收藏':'没有找到相关诗词'}</h3><p>${f?'点一下诗词右上角的书签，就能在这里重读。':'试试别的诗名、作者或诗句。'}</p></div>`;
 else html=`<div class="count">共 ${items.length} ${items.some(p=>p.type==='文')?'篇':'首'}${f?' · 收藏保存在当前浏览器中':''}</div>`+
 items.map(p=>`<div class="item">
 <button data-id="${p.id}" data-action="read"><strong>${esc(p.title)}</strong><span>${p.dynasty} · ${p.author}</span>
 <small>${esc(p.lines.find(l=>normalize(l).includes(q))||p.lines[0])}</small></button>${encounterLink(p,"reader")}${bookmark(p)}</div>`).join('');
 $('#results').innerHTML=html
}
function library(mode,query='',onlyMeet=false){
 show(mode,bar(mode==='search'?'搜索诗词':'我的收藏')+
 (mode==='search'?`<label class="find">${icon('search')}<input id="query" type="search" aria-label="搜索诗名、作者或诗句" placeholder="搜索诗名、作者或诗句" value="${esc(query)}" autocomplete="off"></label><label class="meet-filter"><input type="checkbox" id="onlyMeet" ${onlyMeet?"checked":""}>只看带「遇」的作品</label>`:'')+
 '<div id="results" aria-live="polite"></div>');
 $('#query')?.addEventListener('input',listResults);
 $('#onlyMeet')?.addEventListener('change',listResults);
 listResults()
}
panel.addEventListener('close',()=>{
 if(panel.open)return;
 closeGloss();
 view='';body.innerHTML='';
 const note=$('#notice');
 if(panel.contains(note)){note.classList.remove('visible');note.textContent='';document.body.append(note)}
});
panel.addEventListener('click',e=>{
 if(e.target===panel){
 const b=panel.getBoundingClientRect();
 if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)panel.close()
 }
});
document.addEventListener('click',e=>{
 if(e.target.closest('#gloss,a[href]'))return;
 const el=e.target.closest('[data-action]');
 if(el?.dataset.action==='gloss'){
  if(el===marked&&pinned)closeGloss();
  else openGloss(el,true);
  return;
 }
 if(marked){closeGloss();if(!el)return}
 if(!el){
 const card=e.target.closest('[data-poem]');
 if(card&&window.getSelection().isCollapsed)reading(get(card.dataset.poem));
 return
 }
 const {action,id}=el.dataset;
 switch(action){
  case 'prev':go(previousEdition(day));break;
  case 'next':go(nextEdition(day));break;
  case 'today':go(latestEdition(realDay));break;
  case 'calendar':monthView(day);break;
  case 'prior-month':case 'next-month':monthView(Date.UTC(cursor.getUTCFullYear(),cursor.getUTCMonth()+(action==='prior-month'?-1:1),1)/DAY);break;
  case 'day':go(+id);break;
  case 'search':case 'saved':library(action);break;
  case 'copy':copyPoem(get(id));break;
  case 'save':toggleFavorite(get(id));break;
  case 'read':reading(get(id));break;
  case 'pair':reading(get(el.dataset.base),true,false,id);break;
  case 'switch-pair':if(activeReader)reading(get(activeReader.id),false,false,id,true);break;
  case 'close':panel.close();break;
  case 'return-reader':exitReader();break;
 }
});
function tick(){
 const next=today();
 if(realDay!==next){
  if(day===latestEdition(realDay)||day>next)day=latestEdition(next);
  realDay=next;
  renderDay();
  if(view==='calendar')monthView(cursor.getTime()/DAY)
 }
}
document.addEventListener('visibilitychange',tick);
window.addEventListener('pageshow',tick);
function midnight(){
 tick();
 const wait=DAY-mod(Date.now()+8*3600000,DAY)+100;
 setTimeout(midnight,wait)
}
const initialEdition=history.state?.edition||(location.search&&Number(new URLSearchParams(location.search).get('edition')));
if(available(initialEdition))day=initialEdition;
renderDay();midnight();
if(location.search||history.state?.readingId){
 const params=new URLSearchParams(location.search),requested=get(params.get('read'))||get(history.state?.readingId);
 if(requested)reading(requested,false,params.get('from')==='atlas',history.state?.peer??params.get('compare')??'');
}

// A second visit can use the same URL while the network is unavailable.
if (location.protocol === 'https:' && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js', {scope:'./',updateViaCache:'none'}).catch(() => {
      // Browsers that disable persistence still support the normal online reader.
    });
  });
}
