// Times in seconds. Semitones from the open string, touch, slide, harmonic.
// Long notes answer the voice in the spaces between the verses.
function filmMusic(cue,rate=24000){
 const scores={
  C5:[.38,0,.72, 2.67,12,.51,-2, 3.39,19,.24,0,1, 4.07,21,.24,0,1, 6.99,16,.57,2, 7.64,14,.35, 8.19,12,.45,
   10.93,7,.34, 11.57,9,.45,2, 12.7,0,.58, 14.31,12,.27,0,1, 15.12,19,.22,0,1, 16.33,21,.29,0,1,
   17.07,26,.33,0,1, 18.89,24,.22,0,1, 20.39,16,.51,-2, 21.31,14,.42, 21.83,12,.36, 23.68,7,.4,
   25.55,9,.62,2, 26.31,16,.31, 28.1,14,.35, 29.84,7,.57,-2, 30.48,0,.56, 32.73,12,.33,0,1, 33.57,19,.25,0,1,
   34.48,16,.42, 35.02,14,.33, 36.56,9,.4, 38.62,12,.58,2, 39.34,0,.58, 40.2,24,.19,0,1],
  G17:[.32,12,.48, 1.51,19,.3,0,1, 2.48,22,.36,0,1, 3.01,24,.35,0,1, 3.79,27,.28,0,1, 5.39,19,.39,
   6.93,15,.44,-3, 7.55,12,.42, 8.07,10,.33, 10.48,7,.61,3, 11.42,0,.68, 12.26,-5,.39,
   14.99,5,.53,-2, 15.95,7,.34, 17.49,10,.33, 18.67,12,.43,2, 20.38,5,.4,
   21.94,3,.47,-2, 22.69,0,.62, 24.46,-5,.36, 26.56,12,.34,0,1, 27.35,19,.25,0,1,
   30.29,15,.49,3, 31.09,10,.35, 32.76,7,.32, 34.67,5,.6,-2, 35.42,3,.39,
   38.08,0,.58, 39.42,7,.3, 41.03,12,.32,0,1, 41.63,0,.48],
  R0:[.28,-5,.69, 1.68,7,.39,-2, 2.86,12,.59, 3.26,15,.43, 3.69,17,.45, 4.16,19,.35,0,1, 5.76,0,.61,
   7.1,7,.53,3, 7.58,5,.42, 8.22,3,.56, 9.91,0,.35, 11.27,-5,.67, 11.81,0,.39, 12.19,5,.49,
   12.62,7,.5, 13.05,12,.54, 15.32,-5,.58, 16.15,7,.38, 16.56,12,.44, 16.96,15,.38, 17.4,19,.47,
   19.08,17,.38, 20.38,15,.61,-3, 20.9,12,.43, 21.71,7,.51, 22.34,0,.59,
   24.34,7,.32, 25.27,10,.54,3, 25.52,12,.46, 25.81,15,.45, 26.1,17,.38, 26.42,19,.38,
   27.13,7,.33, 28.08,-5,.65, 29.52,0,.53, 30.04,7,.56, 30.59,12,.4, 31.06,19,.51,0,1,
   33.23,15,.34, 34.34,17,.59,2, 34.86,15,.46, 35.35,12,.4, 37.26,7,.38, 38.63,0,.7, 39.14,19,.27,0,1],
  O11:[.38,7,.58, 2.34,14,.28,0,1, 3.11,19,.22,0,1, 5.5,16,.58,2, 6.17,14,.4, 6.95,9,.46,
   8.67,7,.3, 10.03,4,.53,-2, 10.68,2,.31, 11.2,0,.47, 13.14,7,.3, 14.56,9,.55,2,
   15.41,16,.3,0,1, 17.91,19,.37,0,1, 18.5,21,.25,0,1, 20.96,16,.53,-3, 21.7,14,.33,
   23.13,12,.32, 24.76,9,.58,2, 25.75,7,.37, 26.65,-3,.49, 28.38,4,.32,
   29.91,2,.56,-2, 30.69,0,.41, 32.36,9,.28, 34.26,12,.48,3, 35.02,14,.32,
   37.86,16,.46, 38.55,19,.23,0,1, 40.88,21,.34,0,1, 41.54,16,.28,0,1,
   43.17,9,.36, 44.93,7,.56,-2, 45.61,0,.55, 46.14,19,.18,0,1]
 };
 const notes=scores[cue.id],root={C5:146.832,G17:164.814,R0:130.813,O11:155.563}[cue.id];
 const {sin,exp,min,max,PI}=Math, a=new Float32Array(Math.round(rate*cue.duration)), wave=new Float32Array(16384);
 for(let j=0;j<16384;j++)wave[j]=sin(j*PI/8192);
 let seed=441+Math.round(root*30);
 const noise=()=>((seed=Math.imul(seed,1664525)+1013904223|0)/2147483648);
 // A slide is an optional integer -3..3. A following 1 indicates a harmonic.
 for(let q=0;q<notes.length;){
  const at=notes[q++],n=notes[q++],touch=notes[q++];
  const slide=Number.isInteger(notes[q])&&Math.abs(notes[q])<=3?notes[q++]:0;
  const harmonic=notes[q]===1;if(harmonic)q++;
  const off=Math.round(at*rate),hz=root*2**(n/12),start=rate*(.18+.04*noise());
  const partials=harmonic?[1,.13,.04]:[.88,.52,.25,.13,.08,.044,.018];
  for(let j=0;j<partials.length;j++){
   const h=j+1,step=16384*hz*h*(1+.000048*h*h)/rate;
   let phase=16384*(1+.07*noise()),gain=.35*touch*partials[j];
   const tau=(harmonic?1.05:1.25)/(1+.034*n+.48*j+.068*j*j);
   const damp=exp(-1/(tau*rate)),len=min(a.length-off,Math.ceil(rate*tau*7));
   const vibDepth=harmonic?.00012:.0019,slip=2**(-slide/12)-1,attackStep=1/(rate*(harmonic?.012:.004));
   let bend=0,attack=0,vib=0;
   for(let i=0;i<len;i++){
    if(i>start)bend=min(1,bend+1/(rate*.36));
    phase+=step*(1+slip*(1-bend*bend*(3-2*bend))+vibDepth*wave[(vib|0)&16383]);
    vib+=16384*4.1/rate;
    attack=min(1,attack+attackStep);
    a[off+i]+=gain*attack*wave[(phase|0)&16383];gain*=damp;
   }
  }
 }
 for(const lag of [.083,.139,.193,.281]){
  const d=new Float32Array(Math.round(rate*lag));
  let lp=0,p=0;
  for(let i=0;i<a.length;i++){
   lp+=.42*(d[p]-lp);d[p]=a[i]+.61*lp;a[i]+=.146*lp;
   if(++p===d.length)p=0;
  }
 }
 // Distant thunder rolls in several overlapping low resonances.
 const storm=cue.id==='R0';
 if(storm)for(const [at,power] of [[6,.92],[15.23,1],[28.1,.83]]){
  const s=Math.round(rate*at);
  let slow=0,low=0,mid=0,deep=0;
  for(let j=0;j<4.6*rate&&j+s<a.length;j++){
   const x=noise(),t=j/rate;
   low+=.026*(x-low);slow+=.018*(low-slow);deep+=.006*(slow-deep);mid+=.092*(x-mid);
   const roll=exp(-1.06*t)*(.85+.25*sin(9*t)+.15*sin(18*t));
   const hit=exp(-7*t),env=power*min(1,25*t,4.6-t);
   a[s+j]+=env*(2.1*roll*(slow-deep)+hit*(.17*(mid-low)+.54*(low-slow)));
  }
 }
 let l=0,m=0,h=0;
 for(let i=0;i<a.length;i++){
  let t=i/rate,x=noise();
  h+=.59*(x-h);m+=.12*(x-m);l+=.019*(m-l);
  const swell=.73+.09*sin(t*1.74)+.13*sin(.52*t+2.12)+.15*sin(.25*t);
  const wind=storm?1+1.45*min(1,max(0,(t-5)/9),max(0,(40-t)/9)):cue.id==='C5'?1-.63*min(1,max(0,(t-15)/7)):1;
  const rain=(.042*(m-l)+.015*(h-m)+.052*l)*swell*wind;
  const fade=min(1,t*1.4,(a.length-1-i)/(rate*2.25));
  a[i]=max(-.78,min(.78,a[i]+rain))*fade*fade*(3-2*fade);
 }
 return a;
}

function filmDuck(cue,samples,rate=24000){
 const out=new Float32Array(samples.length);
 const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
 let j=0;
 for(let i=0;i<out.length;i++){
  const t=i/rate;
  while(j<cue.windows.length&&t>=cue.windows[j][1]+.82)j++;
  let amount=0;
  for(let k=j;k<cue.windows.length&&cue.windows[k][0]-.4<t;k++){
   const w=cue.windows[k];
   amount=Math.max(amount,smooth((t-w[0]+.4)/.4)*smooth((w[1]+.82-t)/.82));
  }
  out[i]=samples[i]*(.76-.44*amount);
 }
 return out;
}
