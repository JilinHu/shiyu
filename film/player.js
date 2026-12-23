'use strict';
const $=s=>document.querySelector(s);
const requested=new URLSearchParams(location.search).get('poem');
const cue=Object.hasOwn(tales,requested)?tales[requested]:tales.C5;
const {duration,id,title,author,lines}=cue;
const chapters={C5:['京华','春雨','分茶','归心'],R0:['惊雷','黑风','鼓催','琼瑰'],G17:['歌楼','客舟','僧庐','天明'],O11:['春衫','空巷','眉黛','故园']}[id];
const index=lines.length===8?[0,2,4,6]:[0,2,5,7];
const starts=index.map(k=>lines[k][0]-.52);
const canvas=$('canvas'),ctx=canvas.getContext('2d',{alpha:false}),player=$('main'),begin=$('#begin'),play=$('#play'),time=$('#time'),sound=$('#sound'),reader=$('#read'),words=$('#lyrics'),buttons=[...document.querySelectorAll('nav button')];
const surface=(w,h)=>{let x=document.createElement('canvas');x.width=w;x.height=h;return x};
time.max=duration;
document.title=$('header strong').textContent=author+' · '+title;
$('#detail').href='../?read='+id;
// A film opened from the map reader should not add another reader on top.
if(document.referrer&&history.length>1){
 const originPage=new URL(document.referrer);
 if(originPage.origin===location.origin&&originPage.searchParams.get('read')===id&&originPage.searchParams.get('from')==='atlas'){
  $('#detail').onclick=ev=>{
   if(!ev.metaKey&&!ev.ctrlKey&&!ev.shiftKey&&!ev.altKey){ev.preventDefault();history.back()}
  };
 }
}
canvas.textContent=lines.map(a=>a[1]).join('，');
if(document.referrer&&new URL(document.referrer).origin===location.origin&&history.length>1)$('#back').onclick=e=>{if(!e.ctrlKey&&!e.metaKey){e.preventDefault();history.back()}};
buttons.forEach((b,i)=>{
 b.textContent=chapters[i];b.title=lines.slice(index[i],index[i+1]).map(a=>a[1]).join('，');
 const m=document.createElement('i');m.style.left=starts[i]*100/duration+'%';$('.track').append(m);
});
async function start(){
 const art=new Image();art.src=id+'.avif';
 const ac=new AudioContext(),fetchVoice=fetch(id+'.ogg').then(r=>r.arrayBuffer()).then(d=>ac.decodeAudioData(d)).catch(()=>null);
 await Promise.all([art.decode(),document.fonts.load('124px RainBrush',title)]);
 const draw=paintFilm(cue,art,surface);
 draw(ctx,3.05);
 const samples=filmMusic(cue);
 function makeBuffer(raw){const b=ac.createBuffer(1,raw.length,24000);b.copyToChannel(raw,0);return b}
 const music=makeBuffer(samples),soft=makeBuffer(filmDuck(cue,samples)),voice=await fetchVoice;
 let t=0,base=0,muted=false,spoken=!!voice,letters=true,playing=false,scrubbing=false,raf,hide,last=-1,nodes=[];
 if(!voice){reader.disabled=true;reader.textContent='朗诵未载入';reader.setAttribute('aria-pressed','false')}
 function refresh(){
  draw(ctx,t===0&&!playing?3.05:t,letters);
  $('.track').style.setProperty('--pos',t*100/duration+'%');time.value=t;
  const k=Math.floor(t);
  if(k!==last){$('#clock').textContent='00:'+String(k).padStart(2,'0')+' / 00:'+duration;last=k}
  let i=starts.filter(a=>a<=t).length-1;
  buttons.forEach((e,j)=>{if(e.getAttribute('aria-current')!==String(i===j))e.setAttribute('aria-current',i===j)});
 }
 function idle(){
  player.classList.remove('quiet');clearTimeout(hide);
  if(playing)hide=setTimeout(()=>player.classList.add('quiet'),2100)
 }
 function stopAudio(){
  const now=ac.currentTime;
  for(let [node,gain] of nodes){
   gain.gain.cancelScheduledValues(now);gain.gain.setTargetAtTime(0,now,.008);
   node.stop(now+.04)
  }
  nodes=[]
 }
 function addTrack(buffer,when,volume){
  const node=ac.createBufferSource(),gain=ac.createGain();
  node.buffer=buffer;node.connect(gain);gain.connect(ac.destination);
  gain.gain.setValueAtTime(0,when);gain.gain.linearRampToValueAtTime(volume,when+.022);
  node.onended=()=>{node.disconnect();gain.disconnect()};
  node.start(when,t);nodes.push([node,gain])
 }
 function tick(){
  if(!playing||scrubbing)return;
  t=Math.max(0,ac.currentTime-base);
  if(t>=duration){set(false,duration);return}
  refresh();raf=requestAnimationFrame(tick)
 }
 function set(on,to=t){
  cancelAnimationFrame(raf);stopAudio();playing=on;t=Math.max(0,Math.min(to,duration));
  if(on){
   if(t>=duration)t=0;
   if(ac.state!=='running')ac.resume().catch(()=>set(false));
   begin.hidden=true;
   const when=ac.currentTime+.025;base=when-t;
   if(!muted)addTrack(spoken?soft:music,when,spoken?1:.82);
   if(spoken)addTrack(voice,when,1);
   raf=requestAnimationFrame(tick)
  }
  let label=on?'暂停':t===duration?'重播':'播放';
  play.title=label+'（空格）';play.setAttribute('aria-label',label);
  play.querySelector('path').setAttribute('d',on?'M6 4h4v16H6z M14 4h4v16h-4z':'M7 4.6 19.5 12 7 19.4Z');
  refresh();idle()
 }
 function full(){
  if(document.fullscreenElement)document.exitFullscreen();else player.requestFullscreen?.().catch(()=>{});
  document.activeElement?.blur();idle()
 }
 begin.textContent='▶  播放';begin.disabled=false;
 begin.onclick=play.onclick=canvas.onclick=()=>set(!playing);
 $('#start').onclick=()=>set(true,0);
 buttons.forEach((b,i)=>b.onclick=()=>set(true,starts[i]));
 time.oninput=()=>{if(!scrubbing){scrubbing=true;stopAudio();cancelAnimationFrame(raf)}t=+time.value;refresh();idle()};
 time.onchange=()=>{scrubbing=false;set(playing&&t<duration,+time.value)};
 words.onclick=()=>{letters=!letters;words.setAttribute('aria-pressed',letters);words.title=letters?'隐藏诗句':'显示诗句';refresh()};
 reader.onclick=()=>{spoken=!spoken;reader.setAttribute('aria-pressed',spoken);reader.title=spoken?'关闭合成朗诵（R）':'开启合成朗诵（R）';set(playing)};
 sound.onclick=()=>{muted=!muted;sound.setAttribute('aria-pressed',!muted);sound.title=muted?'开启配乐（M）':'关闭配乐（M）';set(playing)};
 $('#full').onclick=full;document.onfullscreenchange=()=>{$('#full').title=document.fullscreenElement?'退出全屏':'全屏（F）';idle()};
 document.addEventListener('keydown',e=>{
   if(e.altKey||e.ctrlKey||e.metaKey)return;
   if(e.code==='Space'){e.preventDefault();set(!playing)}
   if(e.code==='KeyF')full();
   if(e.code==='KeyM')sound.click();
   if(e.code==='KeyR')reader.click();
   if(e.code==='ArrowRight'||e.code==='ArrowLeft'){
    e.preventDefault();let v=Math.max(0,Math.min(t+(e.code==='ArrowRight'?3:-3),duration));set(playing&&v<duration,v)
   }
 });
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing)set(false)});
 player.onpointermove=idle;
 set(ac.state==='running'&&!document.hidden&&!matchMedia('(prefers-reduced-motion: reduce)').matches);
}
start().catch(e=>{console.error(e);begin.textContent='画卷载入失败，点击重试';begin.disabled=false;begin.onclick=()=>location.reload()})
