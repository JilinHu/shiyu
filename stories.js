'use strict';
// The date selects a scene. A poem tagged as a later recollection need not
// have been written there. Only editorially identified pairs get a link.
const periods=[
 [689,'武周前后','长安与洛阳之间，朝廷的重心几度移动。看一看，后来写山水的诗人从哪里出发。'],
 [713,'开元年间','长安吸引各地士子前来求仕。有人赴京应试，有人往来山林，也有人远赴边塞。'],
 [742,'天宝年间','诗人们往来两京，也在梁宋、齐鲁结伴漫游。长安之外的驿路，串起了不少友谊。'],
 [755,'安史之乱','战事切断归路。有人留在陷落的城中，有人带着家人辗转西行。'],
 [764,'乱后重建','战乱平息，藩镇仍各据一方。故乡近在诗里，真要回去却并不容易。'],
 [805,'永贞革新之后','同在长安参与革新的一群人散落各州。读他们的赠答诗，留意诗里的地名与年数。'],
 [820,'中唐后期','州郡之间的调任，使老友在水路上相逢，又让他们在相隔千里的任所寄诗往来。'],
 [836,'晚唐','洛阳有一群年老的诗友。另一边，年轻的士子奔走长安，在科场和幕府间寻找出路。'],
 [989,'北宋前期','汴京是北宋的都城。各地读书人进京应举，又带着官职到各州县赴任。'],
 [1043,'庆历新政前后','怎样选官、怎样用人，成了朝廷争论的焦点。范仲淹与欧阳修先后离京，文章写到了地方。'],
 [1049,'北宋中期','科举把各地士子带到汴京。考官赏识一篇文章，可能由此结下一生的师友情谊。'],
 [1069,'熙宁变法以来','朝廷推行新法，士大夫的意见并不一致。循着地方任职的足迹，也能读到政见之外的交情。'],
 [1085,'元祐前后','朝廷对新法的态度发生变化。一批文人重聚汴京，往后又各自远行。'],
 [1094,'北宋后期','党争牵动着文人的去留。苏轼、黄庭坚等人先后远谪，诗信要走很远才能送到。'],
 [1102,'北宋末年','汴京的灯市、山东的藏书和碑帖，留在李清照日后回望北方的文字里。'],
 [1127,'靖康之变后','宋室南渡。随着人们渡江的，还有来不及细选的书卷、器物，以及对北方故乡的记忆。'],
 [1138,'临安与建康','宋高宗定都临安，建康为陪都。迎着江水往北看，汴京已经远在宋金对峙的另一边。'],
 [1142,'宋金对峙','宋金以淮水至大散关一线为界。隔着这条线，陆游在江南长大，辛弃疾在北方度过少年时代。'],
 [1161,'南宋的和与战','江淮和川陕都是宋金对峙的前线。朝廷在战与和之间转向，诗人也在军幕、州郡和田园间往返。'],
 [1203,'开禧北伐前后','朝廷再议北伐，老一辈诗人眼见战机与风险并存。镇江隔江北望，便是扬州。'],
 [1207,'南宋后期','北伐受挫，宋金再度议和。到了生命的最后几年，陆游还在惦念故土。']
];
const chapters={
 744:{title:'洛阳，李杜初逢',site:'洛阳',kind:'相识',pair:['李白','杜甫'],
  world:'天宝三载，李白离开长安的翰林院，东行到洛阳。杜甫还在四处漫游，尚未谋得官职。',
  story:'两人在洛阳相识，又结伴游梁宋，路上还有高适。第二年，杜甫写下他们同游东鲁的日常，夜里醉卧同被，白天携手去寻幽。',
  lines:[['杜甫','醉眠秋共被，携手日同行。','次年同游 · 与李十二白同寻范十隐居']],more:[745,759]},
 745:{title:'东鲁，最后一别',site:'兖州',kind:'惜别',pair:['李白','杜甫'],
  world:'天宝四载，两人重游东鲁。此后杜甫西赴长安求仕，李白继续漫游。',
  story:'鲁郡东石门的酒就要喝完了。李白问下回何时再能举杯，杜甫后来写诗也问起了这杯酒。两人此后再未相见。',
  lines:[['李白','何时石门路，重有金樽开？','鲁郡东石门送杜二甫'],['杜甫','何时一樽酒，重与细论文。','后来怀友 · 春日忆李白']],more:[744,759]},
 755:{title:'范阳起兵，归路将断',site:'范阳',at:[116.35,39.85],kind:'起兵',
  world:'天宝十四载冬，安禄山从范阳起兵，叛军南下，攻陷洛阳。安史之乱由此开始。',
  story:'就在这个冬天，杜甫从长安赶到奉先探家，进门才知道幼子已经饿死。李白的足迹还在江南秋浦一带，王维往来于长安和辋川。再往前走一年，看三人如何离散。',
  lines:[['杜甫','入门闻号啕，幼子饥已卒。','自京赴奉先县咏怀五百字']],more:[756,757,763]},
 756:{title:'长安城里的两轮月',site:'长安',kind:'陷落',
  world:'潼关失守，玄宗入蜀，长安陷落。王维被俘后送往洛阳，李白携家避居庐山。',
  story:'杜甫把妻儿安置在鄜州，独自投奔肃宗，途中被俘，押回长安。他从长安抬头看月，诗的第一句却把人带到妻子窗前。',
  lines:[['杜甫','今夜鄜州月，闺中只独看。','月夜','P5']],more:[755,757,763]},
 757:{title:'春望与两京收复',site:'长安',kind:'收复',
  world:'春天长安仍在叛军手中。到秋天，唐军才先后收复长安和洛阳。两京收复，战乱却还没有结束。',
  story:'把时钟拨回春天。杜甫困在长安，满城草木越是茂盛，越显出街巷荒芜。同年，卷入永王事件的李白在浔阳入狱。',
  lines:[['杜甫','国破山河在，城春草木深。','春望','A14']],more:[756,759,763]},
 759:{title:'秦州一阵风，吹向故人',site:'秦州',kind:'遥念',pair:['杜甫','李白'],apart:true,
  world:'安史之乱尚未平息。杜甫辞官西行，秋日寓居秦州。李白在流放途中遇赦，辗转到了洞庭湖畔。',
  story:'地图让我们同时看到两人的行踪，杜甫却未必知道友人是否平安。他写下“君子意如何”，紧跟着便问，鸿雁何时才能带来消息？',
  lines:[['杜甫','凉风起天末，君子意如何？','天末怀李白','H9']],more:[744,745,763]},
 763:{title:'在蜀中听见捷报',site:'梓州',kind:'平乱',
  world:'史朝义兵败身死，延续多年的安史之乱终于平息。收复失地的消息传到四川。',
  story:'杜甫人在梓州，心已经飞回洛阳。末联一口气穿过巴峡、巫峡、襄阳和洛阳。那是一条在心中跑完的回乡路。',
  lines:[['杜甫','剑外忽传收蓟北，初闻涕泪满衣裳。','闻官军收河南河北','A20']],more:[755,757]},
 805:{title:'从长安到两座贬所',site:'长安',kind:'同贬',pair:['柳宗元','刘禹锡'],apart:true,
  world:'顺宗即位后，王叔文等主持的永贞革新迅速失败。参与其中的柳宗元、刘禹锡相继被贬。',
  story:'一个去了永州，一个去了朗州。十年后，两人终于等到同一道召令。读他们在衡阳的诗，开头的“十年”都从这里算起。',
  lines:[['柳宗元','十年憔悴到秦京，谁料翻为岭外行。','十年后 · 衡阳与梦得分路赠别','MT14']],more:[815,826]},
 815:{title:'衡阳，渡湘之后各西东',site:'衡州',kind:'赠别',pair:['柳宗元','刘禹锡'],
  world:'两人奉召回长安，不久又一起南下赴任。到了衡阳，柳宗元往柳州，刘禹锡往连州。',
  story:'柳宗元的“十年”写尽辛苦，刘禹锡接过这两个字，添了一个“同”和一个“又”。好不容易同路，如今又要分开。',
  lines:[['柳宗元','十年憔悴到秦京，谁料翻为岭外行。','赠 · 衡阳与梦得分路赠别','MT14'],['刘禹锡','去国十年同赴召，渡湘千里又分歧。','答 · 再授连州至衡阳酬柳柳州赠别','MT05']],echo:'十年',more:[805,826]},
 826:{title:'扬州席上，二十三年',site:'扬州',kind:'唱和',pair:['白居易','刘禹锡'],
  world:'两位同年出生的诗人，一位从苏州北归，一位罢和州任归来。两条水路在扬州交汇。',
  story:'白居易替朋友算了一笔不平账。刘禹锡把对方结尾的“二十三年”接到开头，认下委屈，再把目光转向沉舟旁驶过的千帆。',
  lines:[['白居易','亦知合被才名折，二十三年折太多。','赠 · 醉赠刘二十八使君','MT03'],['刘禹锡','巴山楚水凄凉地，二十三年弃置身。','答 · 酬乐天扬州初逢席上见赠','J5']],echo:'二十三年',more:[815,836]},
 836:{title:'洛阳，又做了邻居',site:'洛阳',kind:'诗友',pair:['白居易','刘禹锡'],
  world:'刘禹锡分司东都，来到白居易久居的洛阳。中唐的州郡长官步入暮年，终于有了从容唱和的日子。',
  story:'扬州席上谈的是被耽误的岁月。到了晚年，白居易又写眼涩、腰酸，刘禹锡先承认自己也看不清书了，再请老友看看满天晚霞。',
  lines:[['刘禹锡','莫道桑榆晚，为霞尚满天。','晚年唱和 · 酬乐天咏老见示','P17']],more:[826]},
 1043:{title:'汴京，改革从用人开始',site:'汴京',kind:'同道',pair:['范仲淹','欧阳修'],
  world:'庆历三年，范仲淹参与执政，向仁宗呈上十条建议，从考核官员、选拔人才等方面着手改革。',
  story:'欧阳修在谏官任上支持改革。有人指责他们结党，次年他写下《朋党论》，问志同道合的人为何不能一起做事。再过两年，范仲淹在邓州写下《岳阳楼记》，篇末也在寻找同道。',
  lines:[['范仲淹','先天下之忧而忧，后天下之乐而乐','三年后 · 岳阳楼记','MT30']],more:[1057,1069]},
 1057:{title:'一张考卷，半生师谊',site:'汴京',kind:'知遇',pair:['欧阳修','苏轼'],
  world:'嘉祐二年，欧阳修主持礼部考试，提倡平实畅达的文章。来自眉山的苏轼、苏辙兄弟同科登第。',
  story:'欧阳修从考卷中认出了一个好作者。许多年后，苏轼登上老师在扬州建的平山堂，人已经不在，墙上的字迹却还像要飞动起来。',
  lines:[['苏轼','十年不见老仙翁，壁上龙蛇飞动。','后来怀师 · 西江月·平山堂','Z01']],more:[1043,1078,1084]},
 1069:{title:'汴京，新法与不同意见',site:'汴京',kind:'政见',pair:['王安石','苏轼'],
  world:'熙宁二年，王安石入参大政，青苗法等新法陆续推行。如何理财、如何减轻百姓负担，朝中争论不休。',
  story:'苏轼服丧期满回到汴京，此后多次陈述对新法的疑虑。这一年标出争论的起点。十五年后，两人在江宁重逢，谈起的却是诗与山水。',
  more:[1079,1084]},
 1078:{title:'一封诗信，越过千里',site:'大名府',kind:'寄诗',pair:['黄庭坚','苏轼'],apart:true,
  world:'元丰初，黄庭坚在大名府任职，苏轼出守徐州。地方官远隔州郡，书信和诗卷却可以往返。',
  story:'黄庭坚寄诗给苏轼，苏轼写诗作答。两人相识先从读彼此的文字开始。看看地图两端，这段交情起初隔着多远。',
  more:[1057,1079,1082]},
 1079:{title:'湖州，诗句成了罪证',site:'湖州',kind:'诗案',
  world:'御史从苏轼的诗文中摘出语句，指他讥讽朝政。苏轼在湖州被捕，押往汴京受审，史称乌台诗案。',
  story:'年底，苏轼获释，被贬为黄州团练副使。三年后，同一个人走在沙湖道上，写起了如何在风雨里赶路。',
  lines:[['苏轼','竹杖芒鞋轻胜马，谁怕？','三年后 · 定风波','C13']],more:[1069,1082,1084]},
 1082:{title:'黄州，江边的两种时间',site:'黄州',kind:'谪居',
  world:'乌台诗案之后，苏轼在黄州度过第三个年头。远离朝堂，他躬耕东坡，也常到江边游赏。',
  story:'春天的一场雨，走过一段路就停了。到了赤壁，眼前一江水却把他带回几百年前。把这两首词放在一起，看看他怎样安放自己的失意。',
  lines:[['苏轼','回首向来萧瑟处，归去，也无风雨也无晴。','沙湖 · 定风波','C13'],['苏轼','大江东去，浪淘尽，千古风流人物。','赤壁 · 念奴娇','C16']],more:[1079,1084]},
 1084:{title:'江宁，政见之外有山水',site:'江宁',kind:'拜访',pair:['苏轼','王安石'],
  world:'苏轼离开黄州，移往汝州，途中到江宁探访退居多年的王安石。距离新法推行已过十五年。',
  story:'这次见面，他们谈诗、说佛、相约出游。读王安石在江宁写给邻居的诗，仿佛能看见老宰相日常推门望见的两座青山。',
  lines:[['王安石','一水护田将绿绕，两山排闼送青来。','江宁旧居一带 · 书湖阴先生壁','MT23']],more:[1069,1082]},
 1127:{title:'汴京陷落之后，带什么走',site:'汴京',kind:'靖康之变',
  world:'徽、钦二帝被俘北去，北宋灭亡。赵构在应天府即位，南宋开始。人群带着家当向南迁徙。',
  story:'李清照带着一批书籍器物，经海州南下。地图上，一端是回不去的都城，一端是她途经的海州。多年以后，一场元宵灯会又把她带回北方。',
  lines:[['李清照','中州盛日，闺门多暇，记得偏重三五。','后来追忆 · 永遇乐·落日熔金','MT20']],more:[1129,1135]},
 1129:{title:'建康，另一场离散',site:'建康',kind:'避乱',
  world:'金兵南下，长江沿岸也难得安宁。李清照夫妻南渡后寓居建康，这一年赵明诚病逝。',
  story:'从前两人一同校书、辨认碑刻。此后，李清照要独自守护两人半生的收藏。沿时间轴向前走，她还要经过温州、越州和临安。',
  more:[1127,1135]},
 1135:{title:'金华，愁有多重',site:'婺州',kind:'流寓',
  world:'南渡已过八年。战事再起，李清照避居婺州，也就是今天的金华。',
  story:'听说双溪春光正好，她也想坐船去看看。一个“也拟”，一个“只恐”，船还未离岸，眼前已叠着几年来的丧乱与离别。',
  lines:[['李清照','只恐双溪舴艋舟，载不动许多愁。','武陵春·春晚','D2']],more:[1127,1129,1162]},
 1162:{title:'辛弃疾渡江南归',site:'建康',kind:'南归',
  world:'金兵大举南侵后，山东各地义军纷起。辛弃疾奉耿京之命南下联络宋廷，后来擒获叛徒张安国，归入南宋。',
  story:'江北是故乡，江南是他要去效力的地方。四十三年后再登京口，他仍能想起年轻时扬州路上的烽火。',
  lines:[['辛弃疾','壮岁旌旗拥万夫，锦襜突骑渡江初。','后来追忆 · 鹧鸪天','Z03']],more:[1172,1203,1205]},
 1172:{title:'南郑与滁州，两处前线',site:'南郑',kind:'边事',
  world:'宋金南北对峙。陆游进入王炎幕府，来到川陕前线。辛弃疾在东边出守滁州，招集流民，恢复耕种。',
  story:'一个在西，一个在东，两人用不同的办法守着边地。陆游离开南郑多年后，在《书愤》里把大散关的秋风和铁马一同写了回来。',
  lines:[['陆游','楼船夜雪瓜洲渡，铁马秋风大散关。','后来追忆 · 书愤','C6']],more:[1162,1203]},
 1203:{title:'绍兴，两位老友一间屋',site:'绍兴',kind:'相聚',pair:['陆游','辛弃疾'],
  world:'南宋朝廷酝酿北伐，辛弃疾出知绍兴府。陆游修史归来，也回到了山阴老家。',
  story:'两个人都写过金戈铁马，相聚时却有件极家常的事。辛弃疾看陆游住处简陋，几次想替他盖房，陆游一一谢绝。',
  lines:[['陆游','辛幼安每欲为筑舍，予辞之，遂止。','草堂 · 诗人自注']],more:[1172,1205,1210]},
 1205:{title:'京口，四十三年一回首',site:'京口',kind:'备战',
  world:'北伐在即，辛弃疾出守镇江。在北固亭上，隔江北望便是扬州方向。',
  story:'词里的“四十三年”可以在地图上倒着走。退回到他渡江南归的那一年，再回来看“元嘉草草”，就能读出老将对仓促出兵的担心。',
  lines:[['辛弃疾','四十三年，望中犹记，烽火扬州路。','永遇乐·京口北固亭怀古','E12']],more:[1162,1203,1210]},
 1210:{title:'山阴，最后一封家书',site:'山阴',kind:'遗愿',
  world:'开禧北伐失败，宋金重新议和。陆游在山阴走到了生命的尽头。',
  story:'年轻时写给朝廷的心愿，临终时交代给了儿子。将来若有收复中原的消息，别忘了在家祭时告诉他。',
  lines:[['陆游','王师北定中原日，家祭无忘告乃翁。','示儿','C2']],more:[1172,1203]}
};
const chapterYears=Object.keys(chapters).map(Number);
const periodAt=y=>periods.findLast(([start])=>start<=y);

function jumpStory(y){
 return `<button data-chapter="${y}" aria-current="${y===Number($('#yearField').value)}"><time>${y}</time><span>${e(chapters[y].title)}</span><i>›</i></button>`
}
function chapterSelection(filter){
 return chapterYears.filter(y=>{
  const c=chapters[y];
  return filter==='全部'||(filter==='诗人往来'?!!c.pair:filter==='时代变迁'?!c.pair:c.pair?.includes(filter)||c.lines?.some(([author])=>author===filter)||c.world.includes(filter)||c.story.includes(filter))
 });
}
function chapterIndex(year,filter){
 const options=['全部','诗人往来','时代变迁',...painted.filter(n=>chapterSelection(n).length)];
 const list=chapterSelection(filter);
 const groups=(year<989?['唐','宋']:['宋','唐']).map(era=>{
  const years=list.filter(y=>(y<989?'唐':'宋')===era);
  if(!years.length)return '';
  return `<h3>${era} · ${years.length} 则</h3>`+years.map(y=>{
   const c=chapters[y];
   return `<button data-chapter="${y}" aria-current="${y===year}"><time>${y}</time><span>${e(c.title)}<small>${c.pair?.join(' · ')||c.site}　${c.kind}</small></span><i>›</i></button>`
  }).join('')
 }).join('');
 return `<div class="chapterList"><div class="chapterFilter"><label for="pairFilter">按人物或主题</label><select id="pairFilter">${options.map(n=>`<option${filter===n?' selected':''}>${n}</option>`).join('')}</select></div>
 ${list.length>1?`<button id="playChapters">▶　按年代连播这 ${list.length} 则故事</button>`:''}${groups}</div>`
}
function chapterText(year){
 const c=chapters[year],[,period,intro]=periodAt(year);
 const near=[chapterYears.findLast(y=>y<year),chapterYears.find(y=>y>year)].filter(y=>y&&(y<989)===(year<989));
 if(!c)return `<section class="chapter overview"><h3>${period} · 时代背景</h3><p>${intro}</p><div class="chapterList">${near.map(jumpStory).join('')}</div></section>`;
 const pair=c.pair?.map(n=>`<button data-find="${n}" title="查看${n}当年的行踪">${portrait(n)}${n}</button>`).join(`<span class="tie${c.apart?' far':''}">${c.kind}</span>`);
 const lines=(c.lines||[]).map(([name,quote,label,id])=>{
  const text=c.echo?e(quote).replace(c.echo,'<mark>'+c.echo+'</mark>'):e(quote);
  const content=`<small><b>${name}</b>　${label}</small><span>${text}</span>`;
  return id?`<a class="verseLine" data-work="${id}" href="./?read=${id}&amp;from=atlas#year=${year}">${content}<i>解读 ›</i></a>`:`<div class="verseLine">${content}</div>`
 }).join('');
 return `<section class="chapter">
 <h3><b>${c.site}</b> ${period}${pair?'':' · '+c.kind}</h3><p>${c.world}</p>
 ${pair?'<div class="pair">'+pair+'</div>':''}
 ${lines?'<div class="verseLines">'+lines+'</div>':''}
 <p class="readingNote">${c.story}</p>
 <div class="chapterList"><h3>接着读</h3>${c.more.map(jumpStory).join('')}</div></section>`
}

// A point identifies the event, independently of the positions of the poets.
// Avoid inferring meetings from shared coordinates, especially in uncertain years.
function storyLocation(year,dots,hubs){
 const c=chapters[year];
 if(!c)return;
 const pt=c.at?screen(point(...c.at)):hubs.find(h=>h.name===c.site)||dots.find(d=>!d.unknown&&d.place===c.site);
 if(pt&&pt.x>0&&pt.y>0&&pt.x<width&&pt.y<height)return {x:pt.x,y:pt.y,c}
}
function siteMarker(site,boxes,ink){
 if(!site)return '';
 const {x,y,c}=site;
 const text=c.at?c.site+' · '+c.kind:c.kind,w=text.length*14+18;
 let label='';
 for(const [dx,dy] of [[-w/2,-41],[-w/2,16],[16,-12],[-w-16,-12],[12,15],[-w-12,15],[12,-39],[-w-12,-39]]){
  const l=x+dx,t=y+dy,rect=[l-2,t-2,l+w+2,t+26];
  if(l<3||t<3||l+w>width-3||t+26>height||boxes.some(b=>overlaps(b,rect))||ink.some(b=>overlaps(b,rect)))continue;
  boxes.push(rect);
  label=`<span style="left:${dx+12}px;top:${dy+12}px;width:${w}px">${text}</span>`;break
 }
 return `<button data-panel="story" aria-label="读故事 · ${c.title}" title="${c.site} · ${c.title}" style="left:${x}px;top:${y}px">${label}</button>`
}
function storyThread(c,dots){
 if(!c?.pair)return '';
 const [a,b]=c.pair.map(name=>dots.find(p=>p.name===name&&!p.unknown));
 if(!a||!b)return '';
 const d=c.apart?journeyCurve(a,b,1).d:`M${a.cx} ${a.cy} L${a.x} ${a.y} L${b.x} ${b.y} L${b.cx} ${b.cy}`;
 return `<g fill="none" stroke-linecap="round" opacity="${Math.min(a.alpha,b.alpha)}"><path d="${d}" stroke="#fdf0c5" stroke-width="4"/><path d="${d}" stroke="#a64328" stroke-width="2.3" ${c.apart?'stroke-dasharray="5 6"':''}/></g>`
}
