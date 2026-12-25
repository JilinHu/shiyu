'use strict';
// Scenes share the annual records and anthology IDs with the rest of the atlas.
// These are points of interest, never front lines or territorial boundaries.
const scenePlaces={
 临安:[120.15,30.25],范阳:[116.35,39.85],洛阳:[112.46,34.62],长安:[108.94,34.26],潼关:[110.25,34.55],
 相州:[114.35,36.1],蓟北:[116.35,39.85],汴京:[114.33,34.8],建康:[118.78,32.05],
 衡州:[112.61,26.9],永州:[111.61,26.23],朗州:[111.69,29.03],婺州:[119.65,29.08]
};
const topicBooks={
 anshi:{name:'安史之乱',names:['李白','杜甫','王维'],first:755,last:763,war:true,
  marks:[[755,'范阳起兵'],[756,'长安陷落'],[757,'收复两京'],[759,'天末怀友'],[763,'剑外闻捷']],
  scenes:{
   755:['范阳起兵，归路将断','范阳','冬天，安禄山在范阳起兵。沿着他南下的方向看，杜甫刚刚从长安赶到奉先，李白还在江南，王维往来于京城与辋川。'],
   756:['一城陷落，三人离散','长安','叛军攻破潼关，玄宗入蜀。杜甫被押进长安，王维被带往洛阳。远在庐山的李白，也将因一次选择卷进战局。',['洛阳','潼关','长安']],
   757:['两京收复，故人何在','长安','春天长安仍陷，入秋后唐军先后收复长安、洛阳。',['长安','洛阳']],
   758:['兵围相州','相州','秋天，唐军围攻相州。长安已经收复，往东的道路仍不太平。杜甫向东探亲，李白却沿长江西行。'],
   759:['天末，一封寄不出的信','相州','春天唐军在相州溃退，秋天洛阳再度失守。杜甫在秦州问李白近况，远方的友人已遇赦东归。',['相州','洛阳']],
   760:['洛阳与浣花溪','洛阳','史思明移军洛阳城。千里之外，杜甫在成都安顿下来。一首《江村》，写的尽是失而复得的日常。'],
   761:['洛阳城外，成都夜雨','洛阳','唐军进取洛阳失利，史朝义继而杀父自立。这一年王维去世，李白想要投军，杜甫在草堂听雨。'],
   762:['东都再复，诗仙辞世','洛阳','唐军与回纥援军击败史朝义，再次收复洛阳。李白在当涂病逝，终究没能等到战乱平息。'],
   763:['剑外忽传收蓟北','蓟北','史朝义兵败身亡，安史之乱平息。三人中只剩杜甫。他人在梓州，笔下却已穿过巴峡、巫峡，回到洛阳。']
  }},
 yongzhen:{name:'永贞革新',names:['柳宗元','刘禹锡'],first:804,last:816,
  marks:[[804,'同朝'],[805,'远谪'],[810,'愚溪'],[815,'衡阳别'],[816,'各一方']],
  scenes:{
   804:['同在御史台','长安','在各自走向南方之前，柳宗元和刘禹锡同在长安任职。十年后他们在诗里反复提起的那段日子，即将开始。'],
   805:['从长安到两座贬所','长安',chapters[805].world,['长安','朗州','永州']],
   810:['一条溪有了新名字','永州','柳宗元移居冉溪畔，给它取名愚溪。刘禹锡仍在朗州。把年轴拉到衡阳分别时，再读两人诗里的“十年”。',['朗州','永州']],
   815:['渡湘千里，又分歧','衡州',chapters[815].world],
   816:['一人柳州，一人连州','衡州','回看去年的岔路口。两个人同路到衡阳，分别后各去一座南方的城。']
  }},
 nandu:{name:'靖康南渡',names:['李清照','陆游'],first:1126,last:1135,
  marks:[[1126,'淄州'],[1127,'南渡'],[1129,'建康'],[1132,'临安'],[1135,'婺州']],
  scenes:{
   1126:['南渡前夕','汴京','李清照还与赵明诚生活在北方。陆游刚出生不久，幼年的行迹只有零星记录。'],
   1127:['汴京陷落，书卷南行','汴京',chapters[1127].world],
   1129:['建康，另一场离散','建康',chapters[1129].world],
   1132:['钱塘江两岸','临安','李清照回到临安，年幼的陆游随家避乱后在山阴一带读书。两人都在江南，现有记录并未说他们相见。'],
   1135:['双溪载不动的愁','婺州',chapters[1135].story]
  }}
};
// Compact captions keep all three lives in view. Select a portrait for the full record.
const warLives={
 755:['客居秋浦，把炉火和白发写入组诗。','归家探亲，得知幼子饿死。','往来长安与辋川，和裴迪唱和。'],
 756:['携家避居庐山，后入永王幕府。','安顿妻儿后被俘，在长安写《月夜》。','被俘送往洛阳，闻乐写下凝碧池诗。'],
 757:['年初随永王东下，兵败后在浔阳入狱。','春困长安，四月逃到凤翔。','因旧诗及弟弟求情，获从轻处置。'],
 758:['流放夜郎，途经江夏。','外放华州，岁末东行探亲。','重回朝廷，与贾至等人唱和早朝诗。'],
 759:['流放途中遇赦，秋登岳阳楼。','辞官西去，秋居秦州，入冬赴蜀。','在长安任职，渐升中书舍人。'],
 760:['顺江东下，再游庐山。','在浣花溪畔建起草堂。','升任尚书右丞，人称王右丞。'],
 761:['有意投军，途中因病折回。','安居草堂，春夜听雨。','临终前写信与亲友道别。'],
 762:['病中托付诗稿，卒于当涂。','离开成都，流寓梓州一带。'],
 763:[null,'在梓州听闻捷报，动了还乡的念头。']
};
const faceToFace=new Set([730,744,745,803,815,826,836,1061,1077,1084,1097,1100,1203]);
function encounterLinks(y,pair){
 const book=Object.entries(topicBooks).find(([,b])=>y>=b.first&&y<=b.last);
 const dual=pair?`<button data-duo="${pair}" data-at="${y}">对照${pair.join('与')}的行迹 ›</button>`:'';
 const other=parallelChapters[y]?.pair;
 const parallel=other?`<button data-duo="${other}" data-at="${y}">${other.join('与')} · ${parallelChapters[y].title} ›</button>`:'';
 const topic=book?`<button data-book="${book[0]}" data-at="${y}">进入专题 · ${book[1].name} ›</button>`:'';
 return dual||topic||parallel?`<div class="meetLinks">${dual}${parallel}${topic}</div>`:''
}

const pairChoices=[
 ['李白','杜甫',744,'洛阳初逢'],
 ['白居易','元稹',803,'元白相识'],['李白','孟浩然',730,'黄鹤楼送别'],['苏轼','苏辙',1077,'徐州中秋'],
 ['杜甫','高适',761,'人日寄诗'],['李白','高适',744,'梁宋同游'],['苏轼','秦观',1100,'海康话别'],
 ['柳宗元','刘禹锡',815,'衡阳赠别'],
 ['白居易','刘禹锡',826,'扬州唱和'],['苏轼','王安石',1084,'江宁访友'],
 ['陆游','辛弃疾',1203,'山阴相聚'],['欧阳修','苏轼',1057,'汴京知遇']
];
const extraVerses={
 759:[['李白','云间连下榻，天上接行杯。','与夏十二登岳阳楼','MT01'],['杜甫','露从今夜白，月是故乡明。','月夜忆舍弟','A23']],
 760:[['杜甫','老妻画纸为棋局，稚子敲针作钓钩。','江村','H6']],
 810:[['柳宗元','孤舟蓑笠翁，独钓寒江雪。','永州时期 · 江雪','B16']]
};
const verseNotes={
 '与李十二白同寻范十隐居':'白天携手，醉后同被。杜甫把友谊写进两个人怎么度过一天。',
 '鲁郡东石门送杜二甫':'临别时还在问下一回何时能同饮。后来两人都在诗里惦记这杯酒。',
 '春日忆李白':'杜甫想再和李白对饮，一起细谈文章。一个“重”字，把眼前的思念牵回东鲁。',
 '自京赴奉先县咏怀五百字':'还没看清家中的情形，哭声已经传到门口。写到这里，路上所见的贫富悬殊落在了诗人自己家中。'
};

function yearRecord(p,life,y,site){
 const {birth,death,events}=life;
 const here=events.filter(r=>r[0]<=y&&r[1]>=y);
 const featured={730:'武汉',744:'洛阳',805:'永州',815:'衡阳',826:'扬州',1061:'郑州',1084:'南京',1097:'雷州',1100:'雷州',1186:'杭州'}[y];
 const main=here.find(r=>r[2]===site)||here.find(r=>r[3]===featured)||here.slice().sort((a,b)=>(a[1]-a[0])-(b[1]-b[0])||a[7]-b[7])[0];
 return {name:p.name,p,birth,death,main,here,last:events.findLast(r=>r[1]<y),next:events.find(r=>r[0]>y)}
}

// Two views share one clock, one set of annual positions and the same map.
function makeEncounter(q,life){
 const key=q.get('topic'),book=Object.hasOwn(topicBooks,key)?topicBooks[key]:null;
 const names=book?.names||q.get('pair')?.split(',');
 if(!names||(!book&&names.length!==2)||new Set(names).size!==names.length||!names.every(n=>life(n)))return null;
 const people=names.map(n=>poets.find(p=>p.name===n)),lives=names.map(life);
 const first=book?.first??Math.min(...lives.map(l=>l.birth)),last=book?.last??Math.max(...lives.map(l=>l.death));
 const stories=new Map();
 if(!book)for(const [y,c] of [...Object.entries(chapters),...Object.entries(parallelChapters)]){
  if(c.pair?.every(n=>names.includes(n)))stories.set(+y,c)
 }
 if(!book&&names.includes('杜甫')&&names.includes('高适')){
  stories.set(744,{...parallelChapters[744],pair:names,story:'年轻的杜甫和高适与李白同游梁宋。再往后看，等这两位朋友都到蜀中，写进信里的已是思乡和对来年的牵挂。'})
 }
 const meetings=[...stories.keys()].sort((a,b)=>a-b);
 const together=Math.max(...lives.map(l=>l.birth)),endTogether=Math.min(...lives.map(l=>l.death));

 const active=(l,y)=>y>=l.birth&&y<=l.death;
 const records=y=>people.flatMap((p,i)=>active(lives[i],y)?[yearRecord(p,lives[i],y,stories.get(y)?.site)]:[]);
 // Shared map anchors can represent several places. Compare the original
 // records, and never infer a personal meeting from proximity.
 const shared=rows=>rows.length===2&&rows[0].main&&rows[1].main&&rows[0].main[2]===rows[1].main[2]&&rows[0].main[3]===rows[1].main[3];
 const common=[];
 if(!book&&!meetings.length){
  let previous='';
  for(let y=together;y<=endTogether;y++){
   const rows=records(y),town=shared(rows)?rows[0].main[2]:'';
   if(town&&town!==previous)common.push([y,town+'同地']);
   previous=town
  }
 }
 const home=book?.first??meetings[0]??common[0]?.[0]??(together<=endTogether?together:first);
 const stops=new Set([first,last,...meetings,...common.map(r=>r[0])]);
 for(const l of lives)for(const r of l.events){stops.add(r[0]);stops.add(r[1]+1)}
 for(const l of lives){stops.add(l.birth);stops.add(l.death)}
 if(book)for(const y of Object.keys(book.scenes))stops.add(+y);
 const dates=[...stops].filter(y=>y>=first&&y<=last).sort((a,b)=>a-b);
 const milestones=meetings.map(y=>[y,stories.get(y).site+stories.get(y).kind]).concat(common);
 if(!book)for(const l of lives)milestones.push([l.birth,l.name+'生'],[l.death,l.name+'卒']);
 const highlights=book?.marks||milestones.slice(0,5).sort((a,b)=>a[0]-b[0]);
 const tracks=lives.map((l,i)=>{
  const route=[];
  for(let y=first;y<=last;y++){
   if(!active(l,y))continue;
   const {main}=yearRecord(people[i],l,y,stories.get(y)?.site);
   if(!main)continue;
   const {x,y:py}=mapPoint(main),prev=route.at(-1);
   if(prev&&prev.x===x&&prev.y===py){prev.until=y;continue}
   route.push({x,y:py,start:y,until:y,dash:!!(main[7]||prev?.approx||prev&&prev.until<y-1),approx:main[7]})
  }
  return route
 });
 const spec=book?{topic:key}:{pair:names.join(',')};
 let showTracks=q.has('tracks')?q.get('tracks')==='1':!book;
 const hash=(year,focus)=>'#'+new URLSearchParams({...spec,year,...(focus?{focus}:{}),
  ...(showTracks===!book?{}:{tracks:Number(showTracks)})});
 const title=book?.name||names.join('与');
 const degree=n=>'tone'+names.indexOf(n);
 const scene=y=>{
  if(!book)return stories.get(y)||null;
  const r=book.scenes[y];
  if(!r)return null;
  const [title,site,world,sites=[site]]=r;
  return {title,site,world,sites,at:scenePlaces[site],kind:book.name}
 };
 const wait=y=>book?(scene(y)?10000:4200):meetings.includes(y)?11500:common.some(r=>r[0]===y)?5800:2600;
 function bar(){
  const menu=(name,i)=>`<label class="pickPoet tone${i}">${portrait(name)}<select id="pick${i}" aria-label="第${i+1}位诗人">`+
    ['唐','宋'].map(d=>`<optgroup label="${d}">`+poets.filter(p=>p.era===d).map(p=>`<option ${p.name===name?'selected':''}>${p.name}</option>`).join('')+'</optgroup>').join('')+'</select></label>';
  const tools=book?Object.entries(topicBooks).map(([id,b])=>`<button class="bookPick" data-book="${id}" aria-pressed="${key===id}">${b.name}<small>${b.first}—${b.last}</small></button>`).join(''):
   menu(names[0],0)+'<span class="meetSeal">遇</span>'+menu(names[1],1)+
   '<select id="matchChoice" aria-label="精选相遇"><option value="">精选相遇</option>'+pairChoices.map(([a,b,y,label],i)=>`<option value="${i}">${a}与${b} · ${label}</option>`).join('')+'</select>';
  $('#encounterBar').innerHTML=tools+`<div class="viewActions"><button id="tracksSwitch" aria-pressed="${showTracks}">行迹线</button><button id="startEncounter">▷ 从头播放</button></div>`;
  if(!book){
   names.forEach((n,i)=>$('#pick'+i).onchange=ev=>{
    const next=names.slice();
    if(next[1-i]===ev.target.value)next.reverse();else next[i]=ev.target.value;
    location.hash=new URLSearchParams({pair:next.join(',')})
   });
   $('#matchChoice').onchange=ev=>{
    if(ev.target.value==='')return;
    const [a,b,y]=pairChoices[+ev.target.value];ev.target.value='';
    location.hash=new URLSearchParams({pair:a+','+b,year:y})
   }
  }
  $('#captionText').textContent=book?.war?'朱色晕染标示当年战事相关地点，不表示疆界或战线。每人每年取一处代表地点。':
   '每年选一处代表地点，虚线表示缺年或时间、地点存疑。同地不一定相见。';
 }
 function render(y,rows,focus,dated){
  const c=scene(y),same=shared(rows);
  const both=together<=endTogether;
  const encounter=!!c&&!book&&!c.apart&&faceToFace.has(y);
  const headline=c?.title||(same?'同在'+rows[0].main[2]:book?book.name+'之后':!both?'不同时代的两个人':rows.length===2?'同一年，两处人生':rows[0]?.name+'的行迹');
  const text=c?(book?c.world:c.story):same?'这一年，两人的行踪都指向这里。是否见过面，尚无确切记录。':!book&&!both?'两人生活的年代没有重叠。播放时会越过空白年代，先后展示两段人生。':'';
  $('#yearIntro').innerHTML=`<div class="kicker">${title}<span>公元 ${y} 年</span></div><h2>${encounter?'<em class="meetSeal">遇</em>':''}${headline}</h2>`;
  const next=highlights.find(([at])=>at>y);
  $('#eraStamp').textContent=next?'下一幕 · '+next[0]+' '+next[1]+' ›':'回看 · '+home+' 年 ›';
  $('#eraStamp').dataset.jump=next?.[0]||home;
  document.title=title+' · '+y+'年 · 诗遇';
  const chosen=book?chapters[y]:c;
  const verses=[...(chosen?.lines||[]),...(book||c?extraVerses[y]||[]:[])].filter(([n])=>names.includes(n));
  const lines=author=>verses.filter(([n])=>n===author).map(([n,line,label,id])=>{
   const note=verseNotes[label.split(' · ').at(-1)];
   const inner=`<small>${n} · ${label}${id?'　解读 ›':note?'　赏读 ﹀':''}</small><span>${line}</span>`;
   if(id)return `<a class="meetLine ${degree(n)}" data-work="${id}" href="./?read=${id}&amp;from=atlas${hash(y,focus)}">${inner}</a>`;
   if(note)return `<details class="meetLine ${degree(n)}"><summary>${inner}</summary><p>${note}</p></details>`;
   return `<div class="meetLine ${degree(n)}">${inner}</div>`
  }).join('');
  const cards=names.map((n,i)=>{
   const l=lives[i],row=rows.find(r=>r.name===n),r=row?.main;
   const place=r?(r[7]?'约在':'')+r[2]+(focus===n&&r[2]!==r[3]?' · 今'+r[3]:''):row?'行踪待考':y<l.birth?l.birth+' 年生':l.death+' 年卒';
   const action=!row&&book?'disabled':row?'data-find="'+n+'"':'data-year="'+(y<l.birth?l.birth:l.death)+'"';
   const age=!row?'':y===l.birth?'出生':y===l.death?'卒年':'约 '+(y-l.birth)+' 岁';
   const desc=book?.war&&row&&focus!==n?warLives[y][i]:!row?'':!r?'最后记录在 '+row.last[1]+' 年的'+row.last[2]+'。':row.here.map(s=>s[6]).join('');
   const links=r&&(!book?.war||focus===n)?row.p.stops.filter(s=>row.here.some(a=>a[3]===s.city)&&dated(s).includes(y)).flatMap(s=>s.works).filter(w=>!verses.some(v=>v[3]===w.id)).map(w=>`<a class="quickRead" data-work="${w.id}" href="./?read=${w.id}&amp;from=atlas${hash(y,focus)}">《${e(w.title)}》解读 ›</a>`).join(''):'';
   return `<section class="meetBio tone${i} ${focus===n?'chosen':''} ${row?'':'absent'}" data-row="${n}"><button ${action} aria-expanded="${focus===n}">${portrait(n)}<strong>${n}</strong><small>${age}</small><b>${place}</b></button>${desc?'<p>'+e(desc)+'</p>':''}${lines(n)}${links}</section>`
  }).join('');
  const bridge=book?names.slice(0,2):null;
  const related=book?.war&&y===757?'<button data-duo="李白,高适" data-at="757">同游梁宋的李白与高适，为何各在一方？ ›</button>':'';
  const link=book?`<button data-duo="${bridge}" data-at="${y}">对照${bridge.join('与')}的一生 ›</button>`:
   Object.entries(topicBooks).filter(([,b])=>names.every(n=>b.names.includes(n))).map(([id,b])=>`<button data-book="${id}" data-at="${y}">走进专题 · ${b.name} ›</button>`).join('');
  $('#living').innerHTML=`<div class="meetBody">${text?'<p class="meetStory">'+text+'</p>':''}${cards}<div class="meetLinks">${related}${link}</div></div>`;
  $('#living').scrollTop=0;
  if(focus){const row=$('#living').querySelector('[data-row="'+focus+'"]');if(row)row.scrollIntoView?.({block:'nearest'})}
  $('#legend').innerHTML=names.map((n,i)=>`<span class="routeKey tone${i}">${n}</span>`).join('');
  for(const b of $('#moments').children)b.setAttribute('aria-current',Number(b.dataset.year)===y)
 }
 return {book,names,title,first,last,home,hash,records,scene,render,bar,wait,dates,tracks,degree,
   ruler:{first,last,highlights,dates:highlights.map(r=>r[0])},get showTracks(){return showTracks},set showTracks(v){showTracks=v}}
}

// Paths use the town coordinates. Only a moving tip changes on each frame.
// Suppress repeated legs, retaining the most recent traversal of a route.
function encounterInk(lens,y,now,from,t){
 if(!lens.showTracks)return '';
 let svg='';
 lens.tracks.forEach((track,i)=>{
  const n=lens.names[i],p=now.find(d=>d.name===n);
  const shown=new Map();
  const through=t<1?Math.min(from,y):y;
  for(let k=1;k<track.length;k++){
   const a=track[k-1],b=track[k];
   if(b.start>through)break;
   const key=[a.x+','+a.y,b.x+','+b.y].sort().join('/');
   shown.delete(key);shown.set(key,[screen(a),screen(b),b.dash])
  }
  if(p?.moving){
   const fixed=track.findLast(a=>a.start<=through);
   if(fixed)shown.set('tip',[screen(fixed),p,!!p.approx||p.unknown])
  }
  const legs=[...shown.values()];
  const paths=legs.map(([a,b,dash],k)=>{
   const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);
   if(len<2)return '';
   const bend=(i===1?-1:1)*Math.min(.13,24/len);
   const d=`M${a.x} ${a.y} Q${a.x+dx/2-dy*bend} ${a.y+dy/2+dx*bend} ${b.x} ${b.y}`;
   return `<path d="${d}" opacity="${k===legs.length-1 ? .94 : k>=legs.length-3 ? .54 : .25}" ${dash?'stroke-dasharray="4 4"':''}/>`
  });
  svg+=`<g class="memoryPath tone${i}">${paths.join('')}</g>`
 });
 return svg
}
function eventWash(lens,y){
 const scene=lens?.book&&lens.scene(y);
 const coords=scene?.sites.map(s=>scenePlaces[s]).filter(Boolean)||[];
 const layer=$('#eventWash');
 const ink=coords.map(ll=>{
  const {x,y}=screen(point(...ll));
  return `<i style="left:${x}px;top:${y}px;width:${clamp(zoom*350,96,270)}px"></i>`
 }).join('');
 if(layer.dataset.paint!==ink){layer.dataset.paint=ink;layer.innerHTML=ink}
}
