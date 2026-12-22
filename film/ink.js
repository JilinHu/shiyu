/* All layers use the same 1440 x 720 world and absolute timeline, including after seeking. */
function paintFilm(cue,art,surface){
 const {lines,duration,id,title,author}=cue;
 const W=1440,H=720,{sin,cos,exp,PI,max,min,abs,pow}=Math,tau=2*PI;
 const clamp=x=>max(0,min(1,x)),ease=(x,a,b)=>{let p=clamp((x-a)/(b-a));return p*p*(3-2*p)},wrap=(a,b)=>(a%b+b)%b;
 let seed=472;const rnd=()=>((seed=1664525*seed+1013904223>>>0)/4294967296);
 const particles=Array.from({length:1550},()=>Array.from({length:7},rnd));
 function halo(c,x,y,rx,ry,rgb,amp){
  if(amp<=.003)return;
  c.save();c.translate(x,y);c.scale(rx,ry);
  let g=c.createRadialGradient(0,0,0,0,0,1)
  for(let [p,a] of [[0,1],[.27,.61],[.6,.16],[1,0]])g.addColorStop(p,'rgba('+rgb+','+(amp*a)+')')
  c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
 }
 const mist=surface(880,160),mc=mist.getContext('2d');
 for(let i=0;i<232;i++){const x=100+rnd()*680;halo(mc,x,68+sin(x*.018)*14+rnd()*30,50+56*rnd(),7+36*rnd(),'229,234,225',.069)}
 function curtain(c,t,strength,wind,zone=[0,0,W,H],power=1){
  let [x,y,w,h]=zone;if(strength<.001)return;
  c.save();c.beginPath();c.rect(x,y,w,h);c.clip()
  c.strokeStyle='#e6f6ff';
  const n=Math.floor(630*power);
  for(let i=0;i<n;i++){
   let [u,v,d,r,b,s,g]=particles[i];d=.18+.8*d*d
   let speed=485+1310*d+174*s,dx=wind+.039*sin(t*1.32+r)+.02*(v-.5);
   let px=x+wrap(u*(w+160)+wind*t*speed+16*sin(t+4*b),w+160)-90,py=y+wrap(v*(h+107)+t*speed,h+107)-27
   let len=(.12+d)*(12+29*b)*power;
   c.globalAlpha=strength*(.085+.19*r)*d;c.lineWidth=.45+1.25*d
   c.beginPath();c.moveTo(px,py);c.lineTo(px+dx*len,py+len);c.stroke()
  }
  c.restore()
 }
 function rings(c,t,box,num,scale=1){
  const [x,y,w,h]=box;
  c.save()
  for(let i=0;i<num;i++){
   let [u,v,z,r,b]=particles[i+890],a=wrap(t*(1.33+b)+z,1),px=x+u*w,py=y+v*h,rad=(.45+v)*scale*(.2+12*a);
   c.strokeStyle='#edf2eb';c.globalAlpha=(1-a)*(.16+.5*r);
   c.lineWidth=.9*(1-.63*a);c.beginPath();c.ellipse(px,py,rad,.16*rad,0,0,tau);c.stroke()
   if(a<.19){c.fillStyle='#e4efec';c.fillRect(px,py-2-3*sin(a*16),1.6,1.8)}
  }
  c.restore()
 }
 function blossom(c,t,count,autumn=false){
  c.save()
  for(let i=0;i<count;i++){
   const [u,v,z,s,r,b,a]=particles[i+1130],fall=29+z*66,phase=t*(1.1+a)+s*tau
   const y=wrap(v*910+fall*t+15*cos(phase),910)-90;
   const x=wrap(u*1650-(.6+z)*t*56+75*sin(phase*.64)+35*cos(y/87),1650)-106
   c.save();c.translate(x,y);c.rotate(phase+.54*cos(phase*1.4))
   const radius=(.32+z*z*1.4)*(3+r*4.9);
   c.scale(radius,radius*(.22+.68*abs(sin(phase*.86))))
   c.globalAlpha=.6+.37*b;c.fillStyle=autumn?(r<.5?'#b85529':'#efa641'):(r<.48?'#ffd1c5':r<.77?'#ffaba7':'#fff1e6')
   c.beginPath();c.moveTo(-1,0);c.bezierCurveTo(-.7,-.6,.1,-1.1,.92,-.1);c.quadraticCurveTo(1.16,.65,.38,.57);c.quadraticCurveTo(.05,.99,-1,0);c.fill()
   c.fillStyle=autumn?'#ffb86f':'#ffd8d7';c.beginPath();c.moveTo(-.95,0);c.quadraticCurveTo(-.35,-.8,.86,-.06);c.fill()
   c.restore()
  }c.restore()
 }
 function glints(c,t,x,y,w,h,gold){
  c.save();c.fillStyle=gold?'#ffe1a0':'#d6e7fb';
  for(let i=0;i<230;i++){
   let [a,b,d,f,k]=particles[500+i],p=t*(1.44+k)+f*tau,z=pow(b,1.5);
   c.globalAlpha=(.12+.67*d)*pow(max(0,sin(p+z*15)),5)
   c.beginPath();c.ellipse(x+a*w+sin(p)*8,y+z*h,(2+10*z)*k,.74+z*.72,-.05,0,tau);c.fill()
  }c.restore()
 }
 function lightning(c,t,at,px,size){
  let age=t-at;if(age<0||age>1.1)return;
  let a=.7*exp(-age*6)+.3*exp(-abs(age-.266)*21)
  c.save();c.globalAlpha=a*.36;c.fillStyle='#d9eaff';c.fillRect(0,0,W,H)
  c.globalAlpha=a;halo(c,px,94,495,400,'210,227,254',.9);
  c.shadowBlur=12;c.shadowColor='#dfefff';c.strokeStyle='#f5faff';
  function fork(x,y,n,d,b){
   c.lineWidth=d;c.beginPath();c.moveTo(x,y);let pts=[]
   for(let i=0;i<n;i++){
    let u=particles[(i+b*71)%400];x+=(u[0]-.44)*29*size+b*2.6;y+=(5+u[1]*10)*size;c.lineTo(x,y);pts.push([x,y])
   }c.stroke()
   if(!b){fork(...pts[9],12,1,1);fork(...pts[20],8,.8,3)}
  }
  fork(px,-3,37,2.3,0);c.restore()
 }
 function goose(c,t){
  let p=clamp((t-15.7)/7.6);if(!p||p>=1)return;
  c.save();c.translate(1460-1080*p,240-75*sin(p*PI)+22*sin(p*5));c.scale(1.07-.64*p,1.07-.64*p)
  c.rotate(sin(t*1.9)*.09);c.fillStyle='#232933';c.strokeStyle='#232933';
  c.beginPath();c.ellipse(0,0,13,4,0,0,tau);c.fill();
  c.lineWidth=3;c.beginPath();c.moveTo(-9,-1);c.quadraticCurveTo(-20,-5,-27,-3);c.stroke()
  c.beginPath();c.ellipse(-29,-3,5,2,0,0,tau);c.fill()
  for(let side of [-1,1]){
   let b=sin(t*7.2)*(.53+.43*sin(2.8*t)),tip=sin(t*7.2-.65),yy=side*14+15*b,xx=side*20
   c.beginPath();c.moveTo(-7,0);c.quadraticCurveTo(xx-13,yy-5,xx,yy);c.lineTo(xx*1.82+10,yy+side*15+tip*13);c.lineTo(xx+6,yy+6);c.lineTo(6,2);c.fill()
  }c.restore()
 }
 function steam(c,t){
  c.save();c.globalCompositeOperation='screen';
  for(let i=0;i<48;i++){
    let [u,v,d,a,r]=particles[i],p=wrap(v+t*(.16+.084*a),1);
    let x=1052+15*sin(p*7-t)+88*(u-.5)+p*46*cos(2*p+t*.94);
    halo(c,x,416-p*204,11+p*21,24+p*19,'254,249,219',.095*sin(p*3.14))
  }c.restore()
 }
 function garden(c,t){
  c.save();c.translate(0,720)
  for(let i=0;i<154;i++){
   const [u,v,d,b]=particles[i];let h=20+d*d*100,x=u*1440,dx=(.2+.45*sin(t*1.9+u*6)+v*.6)*h
   c.globalAlpha=.7;c.fillStyle=b<.38?'#b7b251':'#6d7e3e';
   c.beginPath();c.moveTo(x,0);c.quadraticCurveTo(x+dx*.14,-h*.8,x+dx,-h);c.quadraticCurveTo(x+dx*.14+8,-h*.7,x+4,0);c.fill()
  }
  c.restore()
 }
 const breaks=id==='C5'?[21.8]:id==='R0'?[21.9]:id==='G17'?[12.03,23.15]:[34.1];
 function shot(c,j,t){
   let a=breaks[j-1]||0,b=breaks[j]||duration,u=clamp((t-a)/(b-a)),h=art.height/(breaks.length+1)
   let z=1.015+(j%2?u:1-u)*(id==='R0'?.155:.108),sx=(W-W*z)*(.68+.14*sin(t*.215)),sy=(H-H*z)*(.53+.28*cos(t*.165))
   c.save();c.translate(sx,sy);c.scale(z,z);
   c.drawImage(art,4,h*j+5,art.width-8,h-10,0,0,W,H)
   if(id==='C5'){
    if(!j){
     let dark=1-ease(t,13,21)
     c.fillStyle='rgba(0,19,47,'+(.05+.29*dark)+')';c.fillRect(0,0,W,H)
     for(let [x,y,r] of [[921,540,70],[809,436,54],[655,661,48],[1063,605,55],[85,330,123]]){
      halo(c,x,y,r,r*1.3,'255,151,59',(.3+.3*dark)*(.87+.13*sin(4*t+x)))
     }
     curtain(c,t,.9-.72*ease(t,16,22),-.084,[315,0,1140,720]);
     rings(c,t,[694,446,121,274],57);
     blossom(c,t,11+Math.floor(19*ease(t,13,20)))
    }else{
     steam(c,t);halo(c,829,133,590,490,'255,222,156',.27+.17*sin(t*.54));
     for(let [u,v,d] of particles.slice(0,58)){c.globalAlpha=.34+.29*sin(t+d*8);c.fillStyle='#fff7c5';c.fillRect(460+u*843+sin(t*.7+u*32)*19,wrap(v*670-t*6,660),d*4,d*4)}
     c.globalAlpha=1;blossom(c,t,16)
    }
   }else if(id==='G17'){
    if(j===0){
     curtain(c,t,.8,-.043,[0,0,677,501],.78)
     for(let [x,y] of [[1341,177],[1291,251],[1398,329],[489,312],[608,322]]){
      let f=.72+.11*sin(y+7.1*t)+.11*sin(t*4.8+x);
      halo(c,x,y,129,166,'255,137,41',.5*f);halo(c,x+2*sin(t*8),y,14,28,'255,241,166',f)
     }
    }else if(j===1){
     c.drawImage(mist,922-t*31,304,1060,207);
     curtain(c,t,.89,-.3);rings(c,t,[28,491,873,245],104);rings(c,t,[890,551,548,182],45)
     glints(c,t,325,481,619,197,false);goose(c,t)
    }else{
     let dawn=ease(t,32,44)
     c.fillStyle='rgba(0,22,40,'+(.41-.39*dawn)+')';c.fillRect(0,0,W,H);
     halo(c,440,155,735,603,'255,215,154',dawn*.4)
     curtain(c,t,.98-.26*dawn,.021,[0,0,968,720],1.04);rings(c,t,[138,545,834,178],90,1.42);
     blossom(c,t,7,true)
    }
   }else if(id==='O11'){
    if(!j){
     curtain(c,t,.64,-.044,[377,0,531,720],.95);rings(c,t,[364,535,423,183],51)
     c.globalAlpha=.4;c.drawImage(mist,158+5*t,375,689,200);c.globalAlpha=1;
     halo(c,1064,126,121,165,'255,182,100',.28*(1-ease(t,7,14)));
     if(t>17)blossom(c,t-17,Math.floor(ease(t,17,28)*28))
    }else{
     halo(c,423,152,582,440,'255,235,173',.32+.14*sin(.625*t))
     garden(c,t);glints(c,t,91,517,473,198,true);blossom(c,t,59)
    }
   }else{
    let roll=ease(t,3.5,20);
    c.globalAlpha=.4;c.drawImage(mist,1400-((48*t)%2200),j?101:210,1220,365);c.globalAlpha=1
    if(!j){lightning(c,t,5.88,743,1);lightning(c,t,15.23,462,.81)}
    else{glints(c,t,368,389,326,183,true);lightning(c,t,28.1,831,.8);rings(c,t,[0,474,936,251],159,1.52)}
    curtain(c,t,.48+.52*roll,-.53-.15*sin(t*.83),[0,0,W,H],.71+roll*.97)
    if(j){
     for(let [a,v,r,z,d] of particles.slice(0,395)){
      let s=wrap(v+t*(.55+.92*r),1),x=522+970*a-326*s,y=761-4*s*(1-s)*(137+135*z)*(1+.37*sin(t*2.3+z))
      c.fillStyle='rgba(240,250,250,'+(.52*sin(s*3.1))+')';c.beginPath();c.ellipse(x,y,1+d*2,.6+d*1.67,0,0,tau);c.fill()
     }
    }
   }
   c.restore()
 }
 const ink=new Map();
 function character(ch){
  if(ink.has(ch))return ink.get(ch);
  const b=surface(168,168),d=b.getContext('2d');d.font='124px RainBrush';d.textBaseline='middle';d.textAlign='center';
  d.shadowColor='#111926';d.shadowBlur=9;d.shadowOffsetY=3;d.fillStyle='#fff4d9';d.fillText(ch,84,84)
  ink.set(ch,b);return b
 }
 const stamp=surface(74,189),ss=stamp.getContext('2d');
 ss.fillStyle='#a53620';ss.fillRect(2,2,70,185);ss.strokeStyle='#ffd9b1';ss.lineWidth=2;ss.strokeRect(6,6,62,177);
 ss.fillStyle='#fff0c8';ss.textAlign='center';ss.textBaseline='middle';ss.font='54px RainBrush';
 Array.from(author).forEach((ch,i)=>ss.fillText(ch,37,(i+.5)*176/author.length+6))
 const sets=(lines.length===8?[[0,1],[2,3],[4,5],[6,7]]:[[0,1],[2,3,4],[5,6],[7,8,9]]);
 function text(c,t){
  c.save();
  function col(str,x,y,s,at,a){
   let z=s*1.353;
   Array.from(str).forEach((ch,i)=>{
    let f=ease(t-at-i*.175,0,.54);
    if(f<.005)return;
    c.globalAlpha=a*f;c.drawImage(character(ch),x-z/2,y+i*s*1.08-z/2-5*(1-f),z,z)
   })
  }
  let intro=lines[0][0]-.5;
  if(t<intro){
    let a=1-ease(t,intro-.64,intro)
    let [l,r]=title.split('·');
    col(l,r?292:221,97,r?91:86,-.46,a)
    if(r)col(r,186,106,r.length>6?42:66,.24,a)
    c.globalAlpha=a*ease(t,.41,.99);c.drawImage(stamp,86,221,36,author.length===2?67:90)
  }
  sets.forEach((inds,i)=>{
   let at=lines[inds[0]][0]-.52,end=sets[i+1]?lines[sets[i+1][0]][0]-.52:duration+1
   if(t<at||t>end)return;
   let a=1-ease(t,end-.55,end),x=inds.length===3?343:265
   inds.forEach((v,j)=>{let [ts,s]=lines[v];col(s,x-91*j,74+26*j,s.length>7?62:71,ts-.51,a)})
   c.globalAlpha=ease(t,at+1.16,at+2.16)*a;c.drawImage(stamp,92,350,32,author.length===2?62:81)
  })
  c.restore()
 }
 const b=surface(W,H),alt=b.getContext('2d'),v=surface(W,H),vc=v.getContext('2d')
 let veil=vc.createLinearGradient(0,0,597,0);
 for(let [n,f] of [[0,.69],[.32,.55],[.64,.19],[1,0]])veil.addColorStop(n,'rgba(9,20,28,'+f+')');
 vc.fillStyle=veil;vc.fillRect(0,0,601,H);
 let vignette=vc.createRadialGradient(752,325,272,721,346,928);vignette.addColorStop(0,'#08162500');vignette.addColorStop(1,'#03091961');vc.fillStyle=vignette;vc.fillRect(0,0,W,H);
 return (c,t,words=true)=>{
  let n=breaks.filter(k=>t>=k+1.02).length;
  shot(c,n,t)
  if(n<breaks.length&&t>breaks[n]-1.02){shot(alt,n+1,t);c.globalAlpha=ease(t,breaks[n]-1.02,breaks[n]+1.02);c.drawImage(b,0,0);c.globalAlpha=1}
  if(words){c.drawImage(v,0,0);text(c,t)}
 }
}
