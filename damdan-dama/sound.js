'use strict';
/* all sound is made here: darbuka, bass and a plucked kanun in the Hicaz scale, plus footsteps and wind */
const SND={ctx:null,mute:false};
function sndStart(){if(SND.ctx){SND.ctx.resume();return}let c;try{c=SND.ctx=new(window.AudioContext||window.webkitAudioContext)()}catch{return}
 const out=c.createDynamicsCompressor();out.threshold.value=-14;out.ratio.value=5;const ma=SND.master=c.createGain();ma.gain.value=SND.mute?0:.8;ma.connect(out);out.connect(c.destination);
 const G=(v,d=ma)=>{const g=c.createGain();g.gain.value=v;g.connect(d);return g};SND.mus=G(.5);SND.fx=G(.75);
 const ir=c.createBuffer(2,c.sampleRate*1.6,c.sampleRate);for(let k=0;k<2;k++){const d=ir.getChannelData(k);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,3.2)}const rv=c.createConvolver();rv.buffer=ir;rv.connect(G(.20));SND.rev=rv;
 const nb=SND.noise=c.createBuffer(1,c.sampleRate*2,c.sampleRate);{const d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
 const wn=c.createBufferSource();wn.buffer=nb;wn.loop=true;const wf=SND.wf=c.createBiquadFilter();wf.type='bandpass';wf.frequency.value=400;wf.Q.value=.5;SND.wind=G(0,ma);wn.connect(wf);wf.connect(SND.wind);wn.start();
 /* plucked strings, one buffer per note */
 const SC=[0,1,4,5,7,8,10],hz=n=>146.83*Math.pow(2,(Math.floor(n/7)*12+SC[((n%7)+7)%7])/12);SND.hz=hz;SND.pl={};for(let n=-3;n<15;n++){const f=hz(n)*2,N=Math.round(c.sampleRate/f),L=Math.floor(c.sampleRate*1.3),b=c.createBuffer(1,L,c.sampleRate),d=b.getChannelData(0);for(let i=0;i<N;i++)d[i]=(Math.random()*2-1);for(let i=1;i<N;i++)d[i]=d[i]*.6+d[i-1]*.4;for(let i=N;i<L;i++)d[i]=(d[i-N]*.5+d[i-N+1<i?i-N+1:i-N]*.5)*.9965;SND.pl[n]=b}
 SND.t=c.currentTime+.1;SND.i=0;SND.mot=[];SND.lvl=0;setInterval(sndTick,40)}
function playBuf(b,t,g,rate=1,dest=SND.mus,rev=0){const c=SND.ctx,s=c.createBufferSource();s.buffer=b;s.playbackRate.value=rate;const a=c.createGain();a.gain.value=g;s.connect(a);a.connect(dest);if(rev){const r=c.createGain();r.gain.value=rev;a.connect(r);r.connect(SND.rev)}s.start(t);return s}
function burst(t,f,q,g,d,dest=SND.fx,type='bandpass'){const c=SND.ctx,s=c.createBufferSource();s.buffer=SND.noise;const fl=c.createBiquadFilter();fl.type=type;fl.frequency.value=f;fl.Q.value=q;const a=c.createGain();a.gain.setValueAtTime(g,t);a.gain.exponentialRampToValueAtTime(.0008,t+d);s.connect(fl);fl.connect(a);a.connect(dest);s.start(t,Math.random()*1.5,d+.05)}
function tone(t,f0,f1,g,d,type='sine',dest=SND.fx,lp=0){const c=SND.ctx,o=c.createOscillator();o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+d*.6);const a=c.createGain();a.gain.setValueAtTime(.0001,t);a.gain.linearRampToValueAtTime(g,t+.006);a.gain.exponentialRampToValueAtTime(.0008,t+d);if(lp){const f=c.createBiquadFilter();f.type='lowpass';f.frequency.value=lp;o.connect(f);f.connect(a)}else o.connect(a);a.connect(dest);o.start(t);o.stop(t+d+.05)}
function newMotif(){const m=[];let n=pick2([4,7,2]);const r=Math.random;for(let i=0;i<16;i++){const on=i%4==0?.9:i%2==0?.65:.3;if(r()<on){n+=pick2([-1,-1,1,1,-2,2,0]);n=Math.max(0,Math.min(11,n));m.push(n)}else m.push(null)}m[0]=pick2([0,4,7]);m[14]=1;m[15]=0;return m}
const pick2=a=>a[Math.floor(Math.random()*a.length)];
function sndTick(){const c=SND.ctx;if(c.state!='running')return;if(SND.t<c.currentTime-.3)SND.t=c.currentTime+.05;const st=60/124/4;
 while(SND.t<c.currentTime+.15){const i=SND.i%16,bar=Math.floor(SND.i/16),t=SND.t+(i%2?st*.06:0),L=SND.lvl,M=SND.mus;
  const D=(g)=>{tone(t,170,62,g,.3,'sine',M);burst(t,240,1,g*.35,.05,M)},K=g=>{burst(t,2600,2.2,g,.07,M);tone(t,820,610,g*.22,.06,'triangle',M)};
  if(i==0||i==8)D(.75);if(i==10&&bar%2)D(.45);if(i==2||i==6||i==12)K(.42);else if(L>.25&&i%2&&Math.random()<.55)K(.13);if(L>.5&&bar%4==3&&i>11)K(.3);if(L>.6&&i%4==2)burst(t,8200,1.5,.06,.05,M);
  const root=[0,0,3,1][Math.floor(bar/2)%4],bp=[0,,,0,,,4,,0,,,0,,7,,1];if(L>.1&&bp[i]!==undefined){const f=SND.hz(root+(bp[i]==7?7:bp[i]))/2;tone(t,f,f,.34,.19,'sawtooth',M,480+L*700)}
  if(SND.i%128==0){SND.A=newMotif();SND.B=newMotif()}const m=(Math.floor(bar/2)%4==3?SND.B:SND.A);if(L>.18&&m&&m[i]!=null&&bar%8!=7){const n=m[i]+(root==3?0:0);playBuf(SND.pl[n],t,.34,1,M,.5);if(L>.55&&i%4==0)playBuf(SND.pl[Math.min(14,n+2)],t+.012,.16,1,M,.5);if(i%4==2&&Math.random()<.3)playBuf(SND.pl[n],t+st*.5,.2,1,M,.4)}
  if(i==0&&bar%2==0&&L<.4){playBuf(SND.pl[0],t,.25,.5,M,.7);playBuf(SND.pl[4],t+.03,.18,.5,M,.7)}
  SND.t+=st;SND.i++}}
function sfx(n,v=0){const c=SND.ctx;if(!c||c.state!='running')return;const t=c.currentTime;
 if(n=='step'){burst(t,900+Math.random()*700,1.2,.20,.05);burst(t,3200+Math.random()*900,3,.07,.035);tone(t,130,70,.12,.06)}
 else if(n=='jump'){burst(t,700,.8,.16,.16);}
 else if(n=='land'){const k=clamp(v/14,.25,1);tone(t,120,45,.5*k,.16);burst(t,1500,.8,.35*k,.12);burst(t+.03,3600,3,.14*k,.1)}
 else if(n=='roll'){tone(t,100,45,.4,.2);for(let i=0;i<4;i++)burst(t+i*.07,900+i*150,.9,.2,.1)}
 else if(n=='slide'){burst(t,2200,.7,.26,.6);burst(t,700,.6,.2,.5)}
 else if(n=='coin'){SND.cn=(t-(SND.ct||0)<.6?(SND.cn||0)+1:0);SND.ct=t;const s=[0,2,4,7,9,11,12,14],f=880*Math.pow(2,s[Math.min(7,SND.cn)]/12);tone(t,f,f,.13,.22,'triangle');tone(t+.045,f*1.5,f*1.5,.10,.3,'sine')}
 else if(n=='nazar'){[0,4,7,12].forEach((q,i)=>tone(t+i*.06,660*2**(q/12),660*2**(q/12),.16,.5,'sine'))}
 else if(n=='save'){for(let i=0;i<9;i++)tone(t+i*.014,2400+Math.random()*3800,1800,.10,.35,'triangle');burst(t,5200,1,.5,.35);tone(t,90,500,.3,.7,'sine')}
 else if(n=='dead'){tone(t,170,32,.8,.7);burst(t,500,.7,.6,.4)}
 else if(n=='stumble'){tone(t,140,55,.5,.2);burst(t,1100,1,.4,.18)}
 else if(n=='bounce'){tone(t,110,330,.45,.28);burst(t,500,.7,.35,.2)}
 else if(n=='wall'){burst(t,1300,.9,.25,.25)}
 else if(n=='zip'){burst(t,3800,5,.4,1.5);tone(t,420,900,.08,1.3,'sawtooth',SND.fx,1400)}
 else if(n=='birds'){for(let i=0;i<14;i++)burst(t+i*.045+Math.random()*.03,1100+Math.random()*900,1.4,.15*(1-i/16),.05)}}
function sndFrame(spd,lvl){const c=SND.ctx;if(!c||!SND.wind)return;const t=c.currentTime;SND.wind.gain.setTargetAtTime(clamp((spd-4)/17)**2*.16,t,.15);SND.wf.frequency.setTargetAtTime(280+spd*38,t,.2);SND.lvl=lvl}
function sndMute(){SND.mute=!SND.mute;if(SND.master)SND.master.gain.setTargetAtTime(SND.mute?0:.8,SND.ctx.currentTime,.03)}
