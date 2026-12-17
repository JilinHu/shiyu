'use strict';
const $=sel=>document.querySelector(sel);
const glyphs={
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
function pairFor(day){
  const pairs=POEMS.length/2, i=mod(day-anchor,pairs)*2;
  return [POEMS[i],POEMS[i+1]];
}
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
let realDay=today(),day=realDay, cursor,view='',back=null;
const favKey='shiyu:saved:1';
function savedItems(){
  try{return new Set(JSON.parse(localStorage.getItem(favKey)||'[]').filter(id=>get(id)))}catch{return new Set()}
}
let saved=savedItems();
const panel=$('#panel'),body=$('.panel-body');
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
function controls(p){
 return `<div class="tools">${tool('copy','copy','复制《'+esc(p.title)+'》原文',p.id)}${bookmark(p)}</div>`;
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
const author=p=>`<div class="byline"><span>${p.dynasty} <b>·</b> ${p.author}</span><i></i>${p.tag}</div>`;
const verseLines=p=>p.type==='诗'&&p.lines.length===2?p.lines.flatMap(l=>l.split(/(?<=[，。！？])/u).filter(Boolean)):p.lines;
function card(p){
  const rows=verseLines(p),width=Math.max(...rows.map(t=>t.length));
  const title=p.title.includes('·')?esc(p.title).replace('·','·<wbr>'):esc(p.title);
  return `<article class="poem ${width>16?'wide':width>9?'long':'short'} ${rows.length>4?'extended':''}" data-poem="${p.id}">
    ${art(p)}
    <div class="card-title"><h2 class="${p.title.length>=10?'compact':''}">${title}</h2>${controls(p)}</div>
    ${author(p)}
    <div class="original">${rows.map(t=>'<p>'+esc(t)+'</p>').join('')}</div>
    <button class="read" data-id="${p.id}" data-action="read" aria-label="查看《${esc(p.title)}》解读">${icon('book')}查看解读</button>
  </article>`
}
function renderDay(){
 const date=new Date(day*DAY),isToday=day===realDay;
 $('#date').innerHTML=`<time>${date.getUTCFullYear()}年${date.getUTCMonth()+1}月${date.getUTCDate()}日</time><span>星期${'日一二三四五六'[date.getUTCDay()]}</span>`;
 $('#lunar').textContent=lunar(date);
 $('#today').setAttribute('aria-current',isToday?'page':'false');
 $('#calendar').setAttribute('aria-current',isToday?'false':'page');
 $('.return').hidden=isToday;
 $('#cards').innerHTML=pairFor(day).map(card).join('');
}
function go(newDay){
 if(panel.open)panel.close();
 day=newDay;
 renderDay();
 window.scrollTo({top:0,behavior:'instant'});
}
function show(mode,html){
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
function reading(p){
 if(['search','saved'].includes(view))back={mode:view,query:$('#query')?.value,scroll:body.scrollTop,id:p.id};
 else back=null;
 const origin=back?`<button data-action="back" class="text-button">${icon('left')}${back.mode==='saved'?'我的收藏':'搜索结果'}</button>`:'<span class="type-title">诗词解读</span>';
 const lines=p.lines.map((line,i)=>`<div class="couplet"><p>${esc(line)}</p><div>${esc(p.meanings[i])}</div></div>`).join('');
 const notes=p.notes.map(([k,v])=>`<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('');
 show('reading',`<div class="dialog-bar">${origin}<div class="reader-tools">${controls(p)}${tool('close','close','关闭')}</div></div>
   <div class="reading-inner">
    <div class="read-title">${art(p)}<h2 id="panel-heading">${esc(p.title)}</h2>${author(p)}</div>
    <section><h3>逐句译文</h3>${lines}</section>
    <section><h3>字词注释</h3><dl>${notes}</dl></section>
    <section><h3>诗意赏析</h3><p>${esc(p.insight)}</p></section>
    <section class="scene"><h3>${icon('leaf')}何时吟诵</h3><p>${esc(p.scene).replace(/“([^”]+)”/g,'<strong>“$1”</strong>')}</p></section>
   </div>`)
}
function monthView(d){
 cursor=new Date(d*DAY);
 const y=cursor.getUTCFullYear(),m=cursor.getUTCMonth();
 const first=Date.UTC(y,m,1)/DAY,end=Date.UTC(y,m+1,1)/DAY;
 const pad=mod(new Date(first*DAY).getUTCDay()-1,7);
 const labels=[...'一二三四五六日'].map(w=>'<span>'+w+'</span>').join('');
 const days=Array.from({length:end-first},(_,i)=>{
  const n=i+first,label=pairFor(n).map(p=>'《'+esc(p.title)+'》').join(' ');
  return `<button data-action="day" data-id="${n}" ${i?'':'style="grid-column:'+(pad+1)+'"'} aria-label="${m+1}月${i+1}日 ${label}" title="${label}" aria-pressed="${n===day}" class="${n===realDay?'now':''}">${i+1}</button>`
 }).join('');
 show('calendar',`${bar('诗词日历')}<div class="calendar-box">
 <div class="month">${tool('prior-month','left','上个月')}<strong>${y}年${m+1}月</strong>${tool('next-month','right','下个月')}</div>
 <div class="grid-days">${labels}${days}</div>
 <div class="cal-foot">选择日期，读当天的两首诗词<button class="text-button" data-action="today">回到今天</button></div></div>`)
}
const normalize=t=>t.replace(/[\s。，、；·？！“”《》]/g,'').toLowerCase();
function listResults(){
 const f=view==='saved',q=normalize($('#query')?.value||'');
 const items=f?[...saved].reverse().map(get):POEMS.filter(p=>normalize(p.title+p.author+p.dynasty+p.type+p.tag+p.lines.join('')).includes(q));
 let html='';
 if(!items.length)html=`<div class="empty">${icon(f?'bookmark':'search')}<h3>${f?'还没有收藏':'没有找到相关诗词'}</h3><p>${f?'点一下诗词右上角的书签，就能在这里重读。':'试试别的诗名、作者或诗句。'}</p></div>`;
 else html=`<div class="count">共 ${items.length} 首${f?' · 收藏保存在当前浏览器中':''}</div>`+
 items.map(p=>`<div class="item">
 <button data-id="${p.id}" data-action="read"><strong>${esc(p.title)}</strong><span>${p.dynasty} · ${p.author}</span>
 <small>${esc(p.lines.find(l=>normalize(l).includes(q))||p.lines[0])}</small></button>${bookmark(p)}</div>`).join('');
 $('#results').innerHTML=html
}
function library(mode,query=''){
 show(mode,bar(mode==='search'?'搜索诗词':'我的收藏')+
 (mode==='search'?`<label class="find">${icon('search')}<input id="query" type="search" aria-label="搜索诗名、作者或诗句" placeholder="搜索诗名、作者或诗句" value="${esc(query)}" autocomplete="off"></label>`:'')+
 '<div id="results" aria-live="polite"></div>');
 $('#query')?.addEventListener('input',listResults);
 listResults()
}
panel.addEventListener('close',()=>{
 if(panel.open)return;
 view='';back=null;body.innerHTML='';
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
 const el=e.target.closest('[data-action]');
 if(!el){
 const card=e.target.closest('[data-poem]');
 if(card&&window.getSelection().isCollapsed)reading(get(card.dataset.poem));
 return
 }
 const {action,id}=el.dataset;
 switch(action){
  case 'prev':go(day-1);break;
  case 'next':go(day+1);break;
  case 'today':go(realDay);break;
  case 'calendar':monthView(day);break;
  case 'prior-month':case 'next-month':monthView(Date.UTC(cursor.getUTCFullYear(),cursor.getUTCMonth()+(action==='prior-month'?-1:1),1)/DAY);break;
  case 'day':go(+id);break;
  case 'search':case 'saved':library(action);break;
  case 'copy':copyPoem(get(id));break;
  case 'save':toggleFavorite(get(id));break;
  case 'read':reading(get(id));break;
  case 'close':panel.close();break;
  case 'back':{
   const prev=back;library(prev.mode,prev.query);body.scrollTop=prev.scroll;
   body.querySelector('[data-action="read"][data-id="'+prev.id+'"]')?.focus({preventScroll:true});break
  }
 }
});
function tick(){
 const next=today();
 if(realDay!==next){
  if(day===realDay)day=next;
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
renderDay();midnight();

// A second visit can use the same URL while the network is unavailable.
if (location.protocol === 'https:' && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js', {scope:'./'}).catch(() => {
      // Browsers that disable persistence still support the normal online reader.
    });
  });
}
