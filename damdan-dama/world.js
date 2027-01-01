'use strict';
/* the endless city: every roof, gap, obstacle and trick is generated ahead of the runner, always with one safe line through it */
const AIR=.75,JV=9.4,GR=25;
const speedAt=s=>11.2+8.3*(1-Math.exp(-s/2600));
const W={segs:[],end:0,lm:[],nextLM:70,last:'',cool:0,nz:0,flock:[],seedless:false};
const tri=u=>1-Math.abs(2*(u-Math.floor(u))-1);
const TINT=[[.78,.62,.42],[.72,.50,.33],[.62,.36,.26],[.74,.68,.56],[.50,.55,.54],[.66,.42,.36],[.80,.70,.50],[.42,.50,.47],[.60,.48,.38],[.70,.33,.20]];
const ONE=[1,1,1];
function put(seg,n,x,y,s,sx,sy=sx,sz=sx,ry=0,c=ONE,rx=0,rz=0){if(W.blind)return -1;const i=P[n].add(x,y,-s,sx,sy,sz,rx,ry,rz,c);if(i>=0)seg.inst.push([P[n],i]);return i}
const shade=(a,b=1)=>{const k=a*(1+R(-.12,.12));return[k*b,k,k]};
const fallOff=d=>ss(28,250,d)*36;

/* playable surface height */
function segH(g,x,s){const u=s-g.s0;switch(g.type){case'ridge':return g.y+g.A*tri((x-(g.cx-g.w/2))/g.P);case'cross':return g.y+g.A*tri(u/g.P);case'domes':{let h=g.y;for(const d of g.domes){const q=(x-d.x)**2+(s-d.s)**2;if(q<d.r*d.r){const R0=1.25*d.r;h=Math.max(h,g.y+Math.sqrt(R0*R0-q)-.75*d.r)}}return h}}return g.y}

function addSeg(type,gap,o={}){const s0=W.end+gap,v=speedAt(s0),pr=W.segs[W.segs.length-1];const g={type,s0,inst:[],coins:[],obs:[],rows:[],walls:[],domes:[],gap,pre:o.pre||'gap',...o};
 if(type=='ridge'){g.P=R(4.6,5.6);g.n=rnd()<.6?2:3;g.w=g.P*g.n;g.A=R(1,1.35);g.L=R(30,58)}
 else if(type=='cross'){g.P=R(9,12);g.n=Math.round(R(2.6,5.4));g.L=g.P*g.n;g.A=R(1.5,2.1);g.w=R(9,13)}
 else if(type=='domes'){g.w=R(11,15);g.L=R(34,58)}
 else if(type=='beam'){g.w=1.9;g.L=clamp(v*1.1,12,20)}
 else{g.w=R(9,14);g.L=R(34,62)}
 if(o.w)g.w=o.w;if(o.L)g.L=o.L;g.s1=s0+g.L;
 const ex=pr?pr.exit:0;if(o.cx===undefined){const room=Math.max(.2,g.w/2-1.7);g.cx=clamp((pr?pr.cx:0)+R(-6,6),ex-room,ex+room);if(type=='beam')g.cx=ex}
 if(g.y===undefined)g.y=!pr?20:o.dy===0?pr.y:clamp(pr.y+(o.dy||0),14,27);g.exit=g.cx;g.v=v;W.end=g.s1;W.segs.push(g);return g}

const obst=(g,x,s,hw,hd,y0,y1,kind)=>g.obs.push({x,s,hw,hd,y0,y1,kind});
function coin(g,x,y,s){const c={x,y,s};c.i=W.blind?-1:P.coin.add(x,y,-s,1,1,1,0,0,0,ONE);g.coins.push(c)}
function coinRun(g,xa,sa,xb,sb){const n=Math.floor((sb-sa)/2.1);for(let i=0;i<=n;i++){const k=n?i/n:0,s=mix(sa,sb,k),x=mix(xa,xb,ss(0,1,k));coin(g,x,segH(g,x,s)+.95,s)}}

/* obstacles in rows, far enough apart to read, with a lane kept open */
function fillRows(g,first){if(g.type=='beam')return;const v=g.v,step=v*mix(1.35,1.0,clamp(g.s0/5000)),hw=g.w/2-1;let s=g.s0+Math.max(8,v*(first?2.2:.95)),lane=clamp(W.segs.length>1?W.segs[W.segs.length-2].exit:0,g.cx-hw,g.cx+hw),ps=g.s0+3;const end=g.s1-v*.85;
 while(s<end){let t=rnd(),act=null;const nl=clamp(lane+R(-1,1)*Math.min(4.4,step*.34),g.cx-hw,g.cx+hw);
  if(g.type=='domes')t=Math.min(t,.5);if(g.type=='cross'&&t>.75)t=.3;
  if(t<.55){let any=0;const nS=Math.floor((g.w-1)/2.3);for(let i=0;i<nS;i++){const x=g.cx-g.w/2+.95+(i+.5)*(g.w-1.9)/nS;if(Math.abs(x-nl)<2.05||rnd()>.62)continue;any++;
    const y=segH(g,x,s),base=Math.min(y,segH(g,x-.5,s),segH(g,x+.5,s),segH(g,x,s-.5),segH(g,x,s+.5));
    if(rnd()<.66){obst(g,x,s,.55,.55,base-1,y+2.3,'tall');const k=R(.95,1.15);put(g,'chim',x,base-.05,s,k,R(.95,1.2)+(y-base)*.4,k,0,shade(1))}
    else if(g.type=='terrace'){obst(g,x,s,.62,.62,y-1,y+2.2,'tall');put(g,'tank',x,y,s,1,1,1,R(0,6),shade(1))}
    else{obst(g,x,s,.5,.5,base-1,y+1.9,'tall');put(g,'trim',x,base-.2,s,1,2+y-base,1,0,[.85,.8,.75]);put(g,'hip',x,y+1.75,s,1.35,.55,1.35)}}}
  else if(t<.8||g.type=='ridge'){act='slide';const top=g.type=='ridge'?g.y+g.A:g.y,y0=top+1.0;obst(g,g.cx,s,g.w/2,.1,y0,top+2.75,'soft');const n=Math.round(g.w/1.55);for(let i=0;i<n;i++){const w=g.w/n;put(g,'kilim',g.cx-g.w/2+(i+.5)*w,y0+R(.02,.14),s,w*.94,1.72,1)}
    for(const e of[-1,0,1]){if(e==0&&g.w<11)continue;const x=g.cx+e*(g.w/2-.05);put(g,'pole',x,g.y-.3,s+.06,.1,top+3-g.y+.3,.1,0,[.33,.2,.1])}put(g,'pole',g.cx-g.w/2-.2,top+2.78,s,.075,g.w+.4,.075,0,[.33,.2,.1],0,-PI/2)}
  else{act='jump';obst(g,g.cx,s,g.w/2,.22,g.y-1,g.y+.82,'low');put(g,'trim',g.cx,g.y-.1,s,g.w-.1,.82,.4,0,[.86,.72,.6]);put(g,'tile',g.cx,g.y+.68,s,.62,.2,g.w,PI/2);if(chance(.5))put(g,'cat',g.cx+R(-3,3),g.y+.86,s,1,1,1,R(0,6),pick([[.55,.3,.1],[.06,.055,.05],[.6,.57,.5],[.3,.28,.26]]))}
  g.rows.push({s,x:nl,act});
  if(chance(.8)){if(act=='jump'){for(let i=-3;i<=3;i++){const d=i*1.25;coin(g,mix(lane,nl,(i+3)/6),g.y+.95+1.5*(1-(i/3.6)**2),s+d)}}else coinRun(g,lane,Math.max(ps,s-step*.72),nl,s)}
  lane=nl;ps=s+2;s+=step*R(.95,1.35)}
 g.exit=lane}

/* what the roof looks like */
function dress(g){if(W.blind)return;const{cx,w,y,s0,s1,L}=g,sm=(s0+s1)/2;
 if(g.type=='beam'){put(g,'wood',cx,y-.14,sm,w,.14,L+1.6);for(const e of[-1,1])put(g,'pole',cx+e*(w/2+.02),y-.3,s0-.8,.07,L+1.6,.07,0,[.35,.36,.38],-PI/2);for(let s=s0+2;s<s1;s+=4)put(g,'pole',cx-w/2-.3,y-.26,s,.07,w+.6,.07,0,[.35,.36,.38],0,-PI/2);return}
 const c=pick(TINT);put(g,'wall',cx,-12,sm,w,y+12-.02,L,0,c);put(g,'trim',cx,y-.42,sm,w+.5,.32,L+.5,0,[1,.95,.9]);
 if(g.type=='ridge'){for(let i=0;i<g.n;i++){const x=cx-w/2+(i+.5)*g.P;put(g,'tile',x,y,sm,g.P,g.A,L+.5,0,shade(1));const n=Math.ceil(L/4);for(let k=0;k<n;k++)put(g,'ridge',x,y+g.A-.055,s0+(k+.5)*L/n,1,1,L/n/4);
   if(i)put(g,'trim',cx-w/2+i*g.P,y-.05,sm,.3,.12,L+.4,0,[.5,.52,.55]);
   for(const e of[-1,1]){const n2=2;for(const q of[s0-.2,s1+.2])for(let k=0;k<7;k++){const f=(k+.5)/7;put(g,'ridge',x+e*(g.P/2)*f,y+g.A*(1-f)-.03,q,.62,.62,.11,0,shade(.95),0,0)}}}
   for(const e of[-1,1]){const n=Math.ceil(L/4);for(let k=0;k<n;k++)put(g,'eave',cx+e*(w/2+.02),y+.02,s0+(k+.5)*L/n,1,1,L/n/4,e>0?0:PI,ONE,0,-.4)}}
 else if(g.type=='cross'){for(let i=0;i<g.n;i++){const s=s0+(i+.5)*g.P;put(g,'tile',cx,y,s,g.P+(i==0||i==g.n-1?.0:0),g.A,w+.5,PI/2,shade(1));const n=Math.ceil(w/4);for(let k=0;k<n;k++)put(g,'ridge',cx-w/2+(k+.5)*w/n,y+g.A-.06,s,1,1,w/n/4,PI/2);if(i)put(g,'trim',cx,y-.05,s0+i*g.P,w+.4,.13,.34,0,[.5,.52,.55])}
   for(const q of[[s0,1],[s1,-1]]){const n=Math.ceil(w/4);for(let k=0;k<n;k++)put(g,'eave',cx-w/2+(k+.5)*w/n,y+.02,q[0],1,1,w/n/4,q[1]*PI/2,ONE,0,-.35)}}
 else if(g.type=='domes'){put(g,'leadflat',cx,y-.3,sm,w+.3,.3,L+.3);for(const d of g.domes){put(g,'cap',d.x,y-.01,d.s,d.r,d.r,d.r,0,shade(1));put(g,'drum',d.x,y-.06,d.s,d.r+.12,.12,d.r+.12,0,[1,.97,.9])}}
 else{put(g,'floor',cx,y-.5,sm,w,.5,L,0,[1,1,1]);for(const e of[-1,1]){put(g,'trim',cx+e*(w/2-.12),y-.1,sm,.26,.62,L,0,[.9,.8,.7]);put(g,'trim',cx+e*(w/2-.12),y+.52,sm,.4,.09,L,0,[1,1,.95])}}
 /* clutter along both edges */
 const top=g.type=='terrace'?y+.6:y;for(const e of[-1,1])for(let s=s0+R(2,6);s<s1-2;s+=R(3.5,9)){const x=cx+e*(w/2-.14),t=rnd();if(t<.28)put(g,'dish',x,top,s,1,1,1,R(-.7,.7)+PI,shade(1));else if(t<.45)put(g,'ant',x,top,s,1,R(.8,1.2),1,R(0,3));else if(t<.68)put(g,'pots',cx+e*(w/2-.3),y+(g.type=='ridge'?.25:0),s,1,1,1,R(0,6),shade(1));else if(t<.76)put(g,'cat',x,top,s,1,1,1,R(0,6),pick([[.55,.3,.1],[.06,.055,.05],[.6,.57,.5]]));
   else if(t<.84){put(g,'pole',x,top-.1,s,.07,4.3,.07,0,[.6,.6,.6]);put(g,'flag',x+.04,top+2.9,s,1.9,1.27,1)}else if(t<.94&&g.type=='terrace')put(g,'ac',cx+e*(w/2-.65),y,s,1,1,1,e*-PI/2)}
 if(g.type=='terrace'&&chance(.7)){const s=R(s0+6,s1-5),e=pick([-1,1]);put(g,'table',cx+e*(w/2-1.35),y,s,1,1,1,R(0,6))}
 if(chance(.55))W.flock.push({s:R(s0+L*.35,s1-6),x:cx+R(-2,2),seg:g,n:Math.round(R(6,13))})}

/* the rest of the city on both sides */
function city(g,a,b){if(W.blind)return;const pr=W.segs[W.segs.length-2];let s=a;while(s<b-1){let d=Math.min(R(10,15),b-s);if(b-s-d<6)d=b-s;const m=s+d/2;
 for(const e of[-1,1]){let wl=g.walls.find(q=>q.side==e&&m>q.s0-2&&m<q.s1+2);let x=Math.max(e*(g.cx)+g.w/2,pr&&m<g.s0+4?e*pr.cx+pr.w/2:-1e9)+(wl?14:R(2.2,4.6));if(g.type=='beam'&&pr)x=e*pr.cx+pr.w/2+R(3,6);const edge=x;let k=0;
  while(x-e*g.cx<250){const far=x-e*g.cx,bw=R(9,15)*(1+far*.0045),X=e*(x+bw/2),dist=Math.abs(X-g.cx);x+=bw+(chance(.3)?R(2.5,5):R(0,.7));k++;
   if(W.lm.some(l=>Math.hypot(l.x-X,l.s-m)<l.r))continue;
   const near=dist<50;let y=g.y-fallOff(dist)+(k==1?(chance(.13)?R(1.5,5):R(-6.5,-1.2)):R(-6,2.5));const gapd=k==1&&chance(.3)?R(.5,2):R(.1,.8),dd=d-gapd,c=pick(TINT),base=-12-fallOff(dist)*.6;
   put(g,near?'wall':'fwall',X,base,m,bw-.05,y-base,dd,0,c);const t=rnd();
   if(t<.66){const al=chance(.5),h=(al?bw:dd)*R(.16,.24);put(g,near?'tile':'ftile',X,y-.02,m,(al?bw:dd)+.9,h,(al?dd:bw)+.9,al?0:PI/2,shade(R(.82,1.1)));
     if(near){const n=Math.ceil((al?dd:bw)/4);for(let q=0;q<n;q++){const o=((q+.5)/n-.5)*(al?dd:bw);put(g,'ridge',X+(al?0:o),y+h-.07,m+(al?o:0),1,1,(al?dd:bw)/n/4+.02,al?0:PI/2)}if(chance(.6))put(g,'chim',X+R(-.3,.3)*bw,y+.3,m+R(-.3,.3)*dd,R(.8,1),1.1,R(.8,1),0,shade(1));if(chance(.35))put(g,'dish',X+R(-.4,.4)*bw,y+.4,m+R(-.4,.4)*dd,1,1,1,PI+R(-.6,.6))}}
   else if(t<.8){put(g,near?'hip':'fhip',X,y-.02,m,bw+1,Math.min(bw,dd)*.24,dd+1,0,shade(R(.85,1.1)))}
   else if(t<.90&&dist<130){const r=Math.min(bw,dd)*.4;put(g,'trim',X,y-.1,m,bw+.4,.35,dd+.4,0,[1,.95,.88]);put(g,'drum',X,y+.2,m,r,1.1,r);put(g,'dome',X,y+1.25,m,r,r*.8,r,0,shade(1))}
   else if(near){put(g,'trim',X,y-.05,m,bw,.55,dd,0,[.95,.85,.72]);for(let q=0;q<4;q++){const px=X+R(-.38,.38)*bw,ps=m+R(-.38,.38)*dd;put(g,pick(['dish','ant','tank','pots','ac']),px,y+.5,ps,1,1,1,R(0,6),shade(1))}
     if(chance(.75)){const a0=X-bw*.38,lw=bw*.76,ls=m+R(-.2,.2)*dd;for(const q of[a0,a0+lw])put(g,'pole',q,y+.4,ls,.07,2.1,.07,0,[.5,.5,.5]);put(g,'pole',a0,y+2.4,ls,.02,lw,.02,0,[.7,.7,.7],0,-PI/2);for(let q=.5;q<lw-.5;q+=R(.9,1.4))put(g,'laundry',a0+q,y+2.4-R(1,1.5),ls,R(.6,.95),R(1,1.5),1,0,pick([[.75,.74,.7],[.6,.1,.08],[.12,.25,.45],[.75,.6,.25],[.7,.7,.72],[.15,.4,.35]]))}}
   if(k==1){/* market life at the foot of the alley */const ax=e*(edge-1.3);if(chance(.8)){put(g,'stall',ax,0,m,1,1,1,e*PI/2);put(g,'awn',ax-e*.3,2.75,m,3.5,1,2.6,PI/2,pick([[.6,.05,.04],[.04,.22,.36],[.65,.35,.05],[.05,.3,.18]]),0,.0)}for(let q=0;q<2;q++)put(g,pick(['man1','man2']),ax-e*R(0,1.5),0,m+R(-4,4),1,1,1,R(0,6),shade(R(.7,1.3)));
     const ly=Math.min(y,g.y)-R(2,5);for(let q=0;q<4;q++)put(g,'lamp',e*(edge-.4-q*.75),ly-Math.sin((q+.5)/4*PI)*.5,m,1,1,1,0,pick([[1,.45,.12],[1,.25,.08],[.25,.65,.8],[1,.7,.25],[.3,.75,.35]]))}}}
 s+=d}}

function landmark(s){const e=chance(.5)?1:-1,g=W.segs[W.segs.length-1],gal=chance(.22),d=gal?R(50,75):R(66,105),x=(g?g.cx:0)+e*d,y=(g?g.y:20)-fallOff(d)-(gal?16:11);const l={x,s,r:gal?15:36,inst:[]};W.lm.push(l);if(W.blind)return;const k=gal?1:R(.95,1.1);if(gal){for(const n of['galS','galL','galA'])put(l,n,x,y,s,1)}else for(const n of['mosS','mosL','mosA'])put(l,n,x,y,s,k,k,k,0);
 put(l,'trim',x,y-40,s,(gal?22:44),40.1,(gal?22:50),0,[.8,.75,.68])}

function spanStreet(g,a,b,cx){if(W.blind)return;/* stalls and lanterns crossing the gap itself */const n=Math.floor((b-a)/4);for(let i=0;i<n;i++){put(g,'awn',cx+R(-5,5),R(3,4.5),a+(i+.5)*(b-a)/n,3.4,1,2.6,0,pick([[.6,.05,.04],[.04,.22,.36],[.65,.35,.05],[.05,.3,.18]]),R(-.15,.15));for(let q=0;q<2;q++)put(g,pick(['man1','man2']),cx+R(-7,7),0,R(a,b),1,1,1,R(0,6),shade(R(.7,1.3)))}
 if(b-a>4){const m=(a+b)/2,y=g.y-R(4,6);for(let q=0;q<9;q++)put(g,'lamp',cx-7+q*1.75,y-Math.sin((q+.5)/9*PI)*1.2,m,1,1,1,0,pick([[1,.45,.12],[1,.25,.08],[.25,.65,.8],[1,.7,.25]]))}}

const ROOFS=['ridge','ridge','terrace','terrace','cross','domes'];
function grow(){const first=!W.segs.length;if(first){const g=addSeg('ridge',0,{y:20,cx:0,L:54,w:0});g.n=3;g.P=5.2;g.w=15.6;g.A=1.2;g.s0=-14;W.end=g.s1=42;g.L=56;g.exit=0;g.cx=0;landmark(118);W.lm[0].x||0;W.nextLM=330;g.rows=[];coinRun(g,0,14,0,38);dress(g);city(g,-30,g.s1);return}
 const pr=W.segs[W.segs.length-1],v=speedAt(W.end),J=v*AIR,diff=clamp(W.end/3500),a=W.end;let t=rnd(),kind='gap';
 if(W.cool>0)W.cool--;else if(W.end>150){if(t<.17)kind='zip';else if(t<.34)kind='wall';else if(t<.50)kind='awn';else if(t<.62)kind='beam'}if(kind!='gap')W.cool=1+(chance(.5)?1:0);
 if(W.end>=W.nextLM-200){landmark(W.nextLM+R(0,40));W.nextLM+=R(230,340)}
 let type=pick(ROOFS);if(type==pr.type&&chance(.7))type=pick(ROOFS);let g;
 if(kind=='beam'){const b=addSeg('beam',0,{dy:0,pre:'flat'});b.exit=b.cx;b.y=segH(pr,clamp(b.cx,pr.cx-pr.w/2,pr.cx+pr.w/2),pr.s1);dress(b);coinRun(b,b.cx,b.s0+1,b.cx,b.s1-1);spanStreet(b,b.s0,b.s1,b.cx);city(b,b.s0,b.s1);g=addSeg(type=='domes'?'terrace':type,0,{dy:0,pre:'flat'});g.y-=segH(g,clamp(b.cx,g.cx-g.w/2,g.cx+g.w/2),g.s0)-b.y}
 else if(kind=='zip'){const G=R(30,46);g=addSeg(type=='domes'?'terrace':type,G,{dy:-R(4,7),pre:'zip'});if(pr.y-g.y<3){g.y=pr.y-4}
  const x0=pr.exit,x1=clamp(x0+R(-2,2),g.cx-g.w/2+1.4,g.cx+g.w/2-1.4),y0=segH(pr,x0,pr.s1-2.2)+2.55,y1=segH(g,x1,g.s0+4)+2.75;const z=g.zip={s0:pr.s1-2.2,s1:g.s0+4,x0,x1,y0,y1};
  put(g,'pole',x0+.75,y0-3.2,z.s0-.6,.16,3.9,.16,0,[.3,.19,.1]);put(g,'pole',x0-.75,y0-3.2,z.s0-.6,.16,3.9,.16,0,[.3,.19,.1]);put(g,'pole',x0-.95,y0+.42,z.s0-.6,.13,1.9,.13,0,[.3,.19,.1],0,-PI/2);put(g,'pole',x1+.6,y1-3.4,z.s1+1.6,.16,4,.16,0,[.3,.19,.1]);put(g,'pole',x1-.6,y1-3.4,z.s1+1.6,.16,4,.16,0,[.3,.19,.1]);put(g,'pole',x1-.8,y1+.2,z.s1+1.6,.12,1.6,.12,0,[.3,.19,.1],0,-PI/2);
  const N=16;let px=x0,py=y0+.45,ps=z.s0-.6;for(let i=1;i<=N;i++){const q=zipAt(z,i/N),ns=i==N?z.s1+1.6:q.s;if(!W.blind){const dx=q.x-px,dy=q.y-py,ds=ns-ps,l=Math.hypot(dx,dy,ds);M4.identity();const e=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(V3(0,1,0),V3(dx/l,dy/l,-ds/l)),'YXZ');const i2=P.pole.add(px,py,-ps,.045,l+.02,.045,e.x,e.y,e.z,[.16,.15,.14]);if(i2>=0)g.inst.push([P.pole,i2]);
    if(i%2)put(g,'lamp',q.x,q.y-.25,ns,.8,.8,.8,0,pick([[1,.45,.12],[1,.25,.08],[.25,.65,.8],[1,.7,.25]]))}px=q.x;py=q.y;ps=ns}
  for(let i=2;i<12;i++){const q=zipAt(z,i/13);coin(g,q.x,q.y-1.2,q.s)}}
 else if(kind=='wall'){const G=J*R(1.3,1.55);const side=chance(.5)?1:-1;g=addSeg(type=='domes'?'terrace':type,G,{dy:R(-2,0),pre:'wall'});const wx=pr.exit+side*2.1;const need=Math.max(0,side>0?g.cx+g.w/2-(wx):(wx)-(g.cx-g.w/2));
  const wl={side,x:wx,s0:a-1.5,s1:g.s0-.3,top:Math.max(pr.y,g.y)+6.5};/* slide the next roof so the wall leads on to it */g.cx=wx-side*(g.w/2+.2);g.exit=g.cx;wl.s0=a+.3;g.walls.push(wl);const m=(wl.s0+wl.s1)/2,l=wl.s1-wl.s0;put(g,'wall',wx+side*5,-12,m,10,wl.top+12,l,0,pick(TINT));put(g,'iznik',wx+side*.9,pr.y-1.2,m,1.94,4.4,l+.06);put(g,'trim',wx+side*.9,pr.y-1.45,m,2.1,.28,l+.1);put(g,'trim',wx+side*.9,pr.y+3.2,m,2.1,.28,l+.1);put(g,'dome',wx+side*5,wl.top,m,4,3.2,Math.min(4,l/2));put(g,'trim',wx+side*5,wl.top-.3,m,10.5,.4,l+.5);
  for(let i=0;i<7;i++){const k=(i+.5)/7;coin(g,wx-side*.75,pr.y+1.7+.7*Math.sin(k*PI),mix(a+J*.3,g.s0-1.5,k))}}
 else if(kind=='awn'){const G=J*1.72;g=addSeg(type,G,{dy:R(-1.4,.3),pre:'awn'});const aw=g.awn={x:pr.exit,s0:a+J*.48,s1:a+J*1.36,y:pr.y-1.9,hw:2.7};const l=aw.s1-aw.s0,m=(aw.s0+aw.s1)/2;put(g,'awn',aw.x,aw.y,m,aw.hw*2,1,l,0,[.62,.045,.035]);put(g,'awn',aw.x,aw.y-.25,aw.s0-.02,aw.hw*2,1,.5,0,[.62,.045,.035],PI/2);put(g,'awn',aw.x,aw.y-.25,aw.s1+.02,aw.hw*2,1,.5,0,[.62,.045,.035],PI/2);for(const e of[-1,1])for(const q of[aw.s0,aw.s1])put(g,'pole',aw.x+e*aw.hw,-2,q,.14,aw.y+2.1,.14,0,[.35,.22,.12]);put(g,'wall',aw.x,-12,m,aw.hw*2-1,aw.y+12-2.2,l-.8,0,pick(TINT));
  for(let i=0;i<5;i++)coin(g,aw.x,aw.y+1.3+2.1*Math.sin((i+1)/6*PI),mix(m,g.s0,(i+.6)/5))}
 else{const up=chance(.35);const dy=up?R(.2,.9):-R(.3,3);const G=clamp(J*R(.34,mix(.5,.62,diff)),3,12)*(up?.85:1);g=addSeg(type,G,{dy});{const h0=segH(pr,pr.exit,pr.s1),x1=clamp(pr.exit,g.cx-g.w/2+1,g.cx+g.w/2-1);for(let i=0;i<20;i++){const q=JV*JV-2*GR*(segH(g,x1,g.s0)-h0-1);if(q>0&&v*(JV+Math.sqrt(q))/GR*.8>G)break;g.y-=.3}}if(chance(.7))for(let i=0;i<4;i++){const k=(i+.5)/4;coin(g,mix(pr.exit,clamp(pr.exit,g.cx-g.w/2+1,g.cx+g.w/2-1),k),mix(segH(pr,pr.exit,pr.s1),segH(g,pr.exit,g.s0),k)+1.2+1.3*Math.sin(k*PI),mix(a-1,g.s0+1,k))}}
 if(g.type=='domes'){for(let s=g.s0+6;s<g.s1-5;){const r=R(1.9,2.9),two=g.w>12.5&&chance(.6);if(two){g.domes.push({x:g.cx-g.w/4,s,r:Math.min(r,g.w/4-.3)},{x:g.cx+g.w/4,s,r:Math.min(r,g.w/4-.3)})}else g.domes.push({x:g.cx+R(-1,1)*(g.w/2-r-.3),s,r});s+=r*2+R(.6,3)}}
 fillRows(g);dress(g);if(g.gap>0)spanStreet(g,a,g.s0,pr.exit);city(g,a,g.s1);
 if(W.end>W.nz){W.nz=W.end+R(420,620);if(W.end>200){const r=g.rows[0]||{x:g.cx,s:g.s0+6},x=r.x,s=r.act=='slide'||r.act=='jump'?r.s+5:r.s;g.nazar={x,s,y:segH(g,x,s)+1.15};g.nazar.i=W.blind?-1:P.nazar.add(x,g.nazar.y,-s,1,1,1,0,0,0,ONE)}}}
const zipAt=(z,k)=>({s:mix(z.s0,z.s1,k),x:mix(z.x0,z.x1,k),y:mix(z.y0,z.y1,k)+.45-Math.sin(k*PI)*1.1});
function drop(o){for(const[p,i]of o.inst)p.del(i);if(o.coins)for(const c of o.coins)if(c.i>=0)P.coin.del(c.i);if(o.nazar&&o.nazar.i>=0)P.nazar.del(o.nazar.i)}
function stream(s){while(W.end<s+(W.blind?160:500))grow();while(W.segs.length>2&&W.segs[1].s0<s-45){drop(W.segs.shift())}for(let i=W.lm.length;i--;)if(W.lm[i].s<s-90){drop(W.lm[i]);W.lm.splice(i,1)}W.flock=W.flock.filter(f=>f.s>s-60)}
function resetWorld(seed){for(const g of W.segs)drop(g);for(const l of W.lm)drop(l);Object.assign(W,{segs:[],end:0,lm:[],nextLM:70,cool:1,nz:150,flock:[]});setSeed(seed);stream(0)}

/* ---------- the runner's rules ---------- */
const pl={};const IN={x:0,jump:false,slide:false};
function resetPl(){Object.assign(pl,{x:0,y:20,s:4,v:0,vx:0,vy:0,state:'run',pose:'idle',t:0,jb:0,co:0,sb:0,slideT:0,rollT:0,stum:0,inv:0,nazar:1,gold:0,flow:0,score:0,dead:false,why:'',side:0,air0:0,seen:new Set(),go:false,vis:0});pl.y=groundAt(0,4,30).h;pl.vis=pl.y}
let EV=()=>{};
const segAt=s=>{for(const g of W.segs)if(s>=g.s0&&s<=g.s1)return g;return null};
const nextSeg=s=>{for(const g of W.segs)if(g.s0>s)return g;return null};
function groundAt(x,s,y){const g=segAt(s);let h=-99,seg=null;if(g&&Math.abs(x-g.cx)<=g.w/2+.35){h=segH(g,x,s);seg=g;for(const o of g.obs)if((o.kind=='low'||o.kind=='tall')&&y>=o.y1-.35&&Math.abs(x-o.x)<o.hw+.15&&Math.abs(s-o.s)<o.hd+.15)h=Math.max(h,o.y1)}return{h,seg}}
const addFlow=(f,msg)=>{pl.flow=Math.min(7.99,pl.flow+f);if(msg)EV('pop',msg)};
function fail(why){if(pl.dead)return;if(pl.nazar>0){pl.nazar--;pl.flow=0;EV('save',why);let g=segAt(pl.s);let s=pl.s+9;if(!g||g.type=='beam'||s>g.s1-9){g=W.segs.find(q=>q.s0+4>pl.s&&q.type!='beam');s=g.s0+4}const r=g.rows.find(q=>q.s>s-1)||{x:g.cx},x=clamp(r.x,g.cx-g.w/2+1,g.cx+g.w/2-1);pl.state='save';pl.t=0;pl.from=[pl.x,Math.max(pl.y,g.y-14),pl.s];pl.to=[x,segH(g,x,s)+.02,s];pl.T=clamp((s-pl.s)/22,.9,1.6);pl.inv=pl.T+2;return}
 pl.dead=true;pl.why=why;pl.t=0;pl.state=why=='fall'?'fall':'down';if(why!='fall'){pl.v=-2.5}EV('dead',why)}
function stumble(){if(pl.inv>0)return;pl.stum=.5;pl.v*=.55;pl.flow=0;EV('stumble')}
function jump(vy=JV){pl.state='air';pl.vy=vy;pl.jb=0;pl.co=0;pl.air0=pl.y;pl.slideT=0;pl.rollT=0;EV('jump')}
function step(dt){const p=pl;p.t+=dt;
 if(p.dead){p.vy-=GR*dt;p.y+=p.vy*dt;p.v=damp(p.v,0,p.state=='down'?3:.7,dt);p.s+=p.v*dt;if(p.state=='down'){const g=groundAt(p.x,p.s,p.y+1).h;if(p.y<g&&g>-50){p.y=g;p.vy=0}}return}
 for(const k of['jb','co','sb','stum','inv'])p[k]=Math.max(0,p[k]-dt);
 if(IN.jump){p.jb=.15;IN.jump=false}if(IN.slide){p.sb=.2;IN.slide=false}
 if(p.state=='save'){const k=clamp(p.t/p.T),[a,b]=[p.from,p.to];p.x=mix(a[0],b[0],ss(0,1,k));p.s=mix(a[2],b[2],k);p.y=mix(a[1],b[1],k)+Math.sin(k*PI)*Math.max(3.5,(b[1]-a[1])*.4+3);p.pose='air';p.vy=mix(9,-9,k);if(k>=1){p.state='run';p.v=speedAt(p.s)*.75;p.vy=0;p.vx=0;EV('land',6)}return}
 const tv=speedAt(p.s)*(p.slideT>0?1.06:1);p.v=p.v<tv?Math.min(tv,p.v+dt*(p.v<tv*.8?16:6)):damp(p.v,tv,2,dt);
 const ms=5.5+p.v*.24,ac=p.state=='air'?34:62;const tx=IN.x*ms;p.vx+=clamp(tx-p.vx,-ac*dt,ac*dt);
 if(p.state=='zip'){const z=p.zip;p.v=damp(p.v,speedAt(p.s)*1.35,2,dt);p.s+=p.v*dt;const k=(p.s-z.s0)/(z.s1-z.s0),q=zipAt(z,clamp(k));p.x=damp(p.x,q.x,12,dt);p.y=damp(p.y,q.y-2.08,18,dt);if(k>=1){p.state='air';p.vy=1.5;p.vx=0;addFlow(.8,'Zip line')}return}
 if(p.state=='mantle'){p.mk=clamp(p.t/.26);p.y=mix(p.my0,p.my1,ss(0,1,p.mk));p.s+=p.v*.42*dt;if(p.mk>=1){p.state='run';p.y=groundAt(p.x,p.s,p.y+1).h;p.vy=0;p.v*=.82}return}
 const ps=p.s;p.s+=p.v*dt;p.x+=p.vx*dt;
 for(const g of W.segs){if(g.s0-60>p.s)break;
  if(g.zip&&ps<=g.zip.s0+5&&p.s>=g.zip.s0-.3&&Math.abs(p.x-zipAt(g.zip,0).x)<2.4&&p.y<g.zip.y0+1.8&&p.y>g.zip.y0-4.5&&p.state!='zip'&&p.zip!==g.zip){p.state=p.pose='zip';p.zip=g.zip;p.slideT=p.rollT=0;EV('zip');return}
  for(const w of g.walls){if(p.s<w.s0-.3||p.s>w.s1+.2)continue;const lim=w.x-w.side*.34;const d=(p.x-lim)*w.side;if(d>-.32&&p.y<w.top&&(p.state=='air'||p.state=='wall')){p.x=lim;p.vx=Math.min(0,p.vx*w.side)*w.side;if(p.state!='wall'&&p.vy<7.5&&p.lw!==w){p.state='wall';p.lw=w;p.wside=w.side;p.vy=clamp(p.vy,1.5,3);p.wall=w;addFlow(.8,'Wall run');EV('wall')}}}
  if(g.awn&&p.state=='air'&&p.vy<0&&p.s>g.awn.s0-.6&&p.s<g.awn.s1+.6&&Math.abs(p.x-g.awn.x)<g.awn.hw+.5&&p.y<g.awn.y+.1&&p.y>g.awn.y-1.6){p.y=g.awn.y+.1;p.vy=14;p.air0=p.y;addFlow(.6,'Awning bounce');EV('bounce')}}
 if(p.state=='wall'){const w=p.wall;p.vy-=6.5*dt;p.y+=p.vy*dt;p.pose='wall';if(p.jb>0||p.s>w.s1-.2){const k=p.jb>0;jump(k?8.6:6.6);p.vx=-w.side*(k?6:4);p.side=-w.side;if(k)EV('kick')}else if(p.s<w.s1){checkFall();return}}
 const{h,seg}=groundAt(p.x,p.s,p.y);
 if(seg){const lim=seg.w/2-(seg.type=='beam'?.3:.95);if(p.state!='air'||p.y<h+.6)p.x=clamp(p.x,seg.cx-lim,seg.cx+lim)}
 if(p.state=='run'){const d=h-p.y;
  if(!seg||d<-.45){p.state='air';p.co=.11;p.vy=clamp(p.slope||0,-3,4);p.air0=p.y}
  else if(d>.85){ledge(h,seg)}
  else{p.slope=damp(p.slope||0,d/dt,12,dt);p.y=h;p.vy=0;
   if(p.slideT>0){p.slideT-=dt;if(IN.hold&&p.slideT<.12)p.slideT=.12}if(p.rollT>0)p.rollT-=dt;
   if(p.sb>0&&p.slideT<=0){p.slideT=.72;p.sb=0;EV('slide')}
   p.pose=p.rollT>0?'roll':p.slideT>0?'slide':'run'}}
 if(p.state=='air'){p.pose='air';p.vy-=GR*(p.vy>0&&!IN.held?1.55:1)*dt;if(p.sb>0){p.vy=Math.min(p.vy,-13);p.wantRoll=true;p.sb=0}p.y+=p.vy*dt;
  if(seg&&p.y<=h){const d=h-p.y;if(p.vy<=.5&&d<.75||d<.3){const hard=p.vy<-13.5;p.y=h;p.state='run';p.side=0;p.lw=null;if(hard||p.wantRoll||IN.hold){p.rollT=.46;EV('roll');if(hard&&p.wantRoll)addFlow(.4,'Clean roll')}else EV('land',-p.vy);p.wantRoll=false;p.vy=0;p.slope=0}else ledge(h,seg)}}
 if(p.jb>0&&(p.state=='run'||p.co>0&&p.state=='air')){const b=clamp(p.slope||0,0,3)*.35;jump(JV+b)}
 if(p.state!='zip'&&p.state!='mantle')hits();checkFall();
 p.flow=Math.max(0,p.flow-dt*.05*(1+p.flow*.3))}
function ledge(h,seg){const d=h-pl.y;if(d<2.0){pl.state='mantle';pl.pose='mantle';pl.t=0;pl.mk=0;pl.my0=pl.y;pl.my1=h;pl.vy=0;pl.slideT=pl.rollT=0;EV('mantle')}else if(pl.s-seg.s0<1.2){pl.s=seg.s0-.4;if(pl.nazar>0)fail('wall');else{pl.v=0;fail('fall')}}else{pl.y=h;pl.vy=0;pl.state='run'}}
function checkFall(){const g=segAt(pl.s)||nextSeg(pl.s);if(g&&pl.y<g.y-7.5)fail('fall')}
function hits(){const p=pl,g=segAt(p.s);if(!g)return;const low=p.slideT>0||p.rollT>0,top=p.y+(low?.8:1.72);
 for(const o of g.obs){const ds=Math.abs(p.s-o.s);if(ds>o.hd+1.2)continue;const dx=Math.abs(p.x-o.x),in_=ds<o.hd+.28&&dx<o.hw+.27;
  if(in_&&top>o.y0&&p.y<o.y1-.3&&!p.seen.has(o)){
   if(o.kind=='soft'){p.seen.add(o);stumble();EV('soft')}
   else if(o.kind=='low'){p.seen.add(o);if(p.inv<=0)stumble();p.state='air';p.vy=4.6;p.y=Math.max(p.y,o.y1-.25)}
   else{const pen=o.hw+.27-dx;if(p.inv>0)continue;if(pen<.42){p.x+=Math.sign(p.x-o.x||1)*pen;p.seen.add(o);p.v*=.9;EV('graze');addFlow(.25,'Too close')}else{p.seen.add(o);fail('hit');return}}}
  else if(p.s>o.s+o.hd&&!p.seen.has(o)){p.seen.add(o);if(o.kind=='soft'&&top<=o.y0+.1)addFlow(.35,'Under the kilims');else if(o.kind=='tall'&&dx<o.hw+.85&&p.y<o.y1)addFlow(.3,'Near miss');else if(o.kind=='low')addFlow(.15)}}}
function collect(){for(const g of W.segs){if(g.s0-50>pl.s)break;for(let i=g.coins.length;i--;){const c=g.coins[i];if(Math.abs(c.s-pl.s)<1&&Math.abs(c.x-pl.x)<1.15&&Math.abs(c.y-pl.y-.95)<1.5){pl.gold++;addFlow(.035);EV('coin',c);if(c.i>=0)P.coin.del(c.i);g.coins.splice(i,1)}}
  const z=g.nazar;if(z&&Math.abs(z.s-pl.s)<1.1&&Math.abs(z.x-pl.x)<1.3&&Math.abs(z.y-pl.y-1)<1.7){if(z.i>=0)P.nazar.del(z.i);g.nazar=null;pl.nazar=Math.min(3,pl.nazar+1);EV('nazar',z)}}}
/* a simple player that follows the safe line: used to prove every stretch can be finished, and for the title screen pictures */
function bot(){const p=pl,g=segAt(p.s)||nextSeg(p.s);if(!g)return;IN.held=true;IN.hold=false;let tx=g.exit;const r=g.rows.find(q=>q.s>p.s-.9);if(r)tx=r.x;const n=W.segs[W.segs.indexOf(g)+1];const d=g.s1-p.s;
 if(!r&&n){if(n.pre=='wall'&&d<p.v*.5)tx=g.exit+n.walls[0].side*(d<p.v*.12?3:0);else tx=g.exit}
 if(p.state=='air'&&p.s>g.s0-20){const w=g.walls[0];if(w&&p.s<w.s1-.5&&!segAt(p.s))tx=w.x;else if(g.awn&&p.s<g.awn.s1&&!segAt(p.s))tx=g.awn.x}
 IN.x=clamp((tx-p.x)*2.2,-1,1);if(p.state=='run'){if(r&&r.act=='jump'&&r.s-p.s<p.v*.24&&r.s>p.s)IN.jump=true;if(r&&r.act=='slide'&&r.s-p.s<p.v*.26&&r.s>p.s&&p.slideT<=0)IN.slide=true;if(n&&d<p.v*.045+.25&&n.pre!='flat'&&n.pre!='zip')IN.jump=true}}
