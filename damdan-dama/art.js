'use strict';
/* geometry for everything, and the instance pools that draw it */
const C=(r,g,b)=>[r,g,b];
const M4=new T.Matrix4(),Q4=new T.Quaternion(),E3=new T.Euler(),_p=V3(),_s3=V3();
function tf(g,x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=sx,sz=sx){g.applyMatrix4(M4.compose(_p.set(x,y,z),Q4.setFromEuler(E3.set(rx,ry,rz)),_s3.set(sx,sy,sz)));return g}
function paint(g,c){if(g.index)g=g.toNonIndexed();const n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++)a.set(c,i*3);g.setAttribute('color',new T.BufferAttribute(a,3));return g}
function join(list){const o=new T.BufferGeometry();for(const[k,w]of[['position',3],['normal',3],['color',3],['uv',2]]){let n=0;for(const g of list)n+=g.attributes.position.count;const a=new Float32Array(n*w);let p=0;for(const g of list){const s=g.attributes[k];if(s)a.set(s.array,p);else if(k=='color')a.fill(1,p,p+g.attributes.position.count*3);p+=g.attributes.position.count*w}o.setAttribute(k,new T.BufferAttribute(a,w))}return o}
const box=(c,w,h,d,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>paint(tf(new T.BoxGeometry(w,h,d),x,y+h/2,z,rx,ry,rz),c);
const cyl=(c,r0,r1,h,x=0,y=0,z=0,n=14,rx=0,rz=0)=>paint(tf(new T.CylinderGeometry(r1,r0,h,n),x,y+h/2,z,rx,0,rz),c);
const ball=(c,r,x,y,z,sx=1,sy=1,sz=1,n=14)=>paint(tf(new T.SphereGeometry(r,n,Math.ceil(n*.7)),x,y,z,0,0,0,sx,sy,sz),c);
const lathe=(c,pts,n=24)=>paint(new T.LatheGeometry(pts.map(p=>new T.Vector2(p[0],p[1])),n),c);
const unitBox=()=>tf(new T.BoxGeometry(1,1,1).toNonIndexed(),0,.5,0);
function prism(){const p=[],q=(...v)=>p.push(...v);const a=[-.5,0,.5],b=[.5,0,.5],c=[.5,0,-.5],d=[-.5,0,-.5],e=[0,1,.5],f=[0,1,-.5];
 q(...b,...c,...f,...b,...f,...e, ...d,...a,...e,...d,...e,...f, ...a,...b,...e, ...c,...d,...f);const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(p),3));g.setAttribute('uv',new T.BufferAttribute(new Float32Array(p.length/3*2),2));g.computeVertexNormals();return g}
function hip(){const p=[],q=(...v)=>p.push(...v);const a=[-.5,0,.5],b=[.5,0,.5],c=[.5,0,-.5],d=[-.5,0,-.5],e=[0,1,0];q(...a,...b,...e,...b,...c,...e,...c,...d,...e,...d,...a,...e);const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(p),3));g.setAttribute('uv',new T.BufferAttribute(new Float32Array(p.length/3*2),2));g.computeVertexNormals();return g}
/* a row of real half round tiles, one metre long along z */
function tileRow(r,len,n,taper){const l=[];for(let i=0;i<n;i++){const g=new T.CylinderGeometry(r*(taper?1:1),r*(taper?.84:1),len*1.12,10,1,true,0,PI);tf(g,0,0,0,0,0,0);tf(g,0,0,0,PI/2,0,0);tf(g,0,0,0,0,0,PI/2);const t=[.46+.18*((i*37%10)/10),.15+.09*((i*53%10)/10),.07];l.push(paint(tf(g,0,(i%2)*.006,(i+.5)*len-n*len/2),t))}return join(l)}
function eaveRow(){const l=[];const n=16,s=4/n;for(let i=0;i<n;i++){const t=[.48+.16*((i*37%10)/10),.15+.1*((i*53%10)/10),.07];const g=new T.CylinderGeometry(s*.36,s*.42,.34,8,1,false,0,PI);tf(g,0,0,0,0,0,PI/2);l.push(paint(tf(g,0,0,(i+.5)*s-2,0,0,0),t));l.push(box([.20,.10,.07],.3,.04,s,0,-.05,(i+.5)*s-2))}return join(l)}
function man(c1,c2){return join([cyl(c2,.11,.15,.8),cyl(c1,.2,.17,.62,0,.8),ball([.5,.3,.2],.12,0,1.58,0,1,1.15,1,8),ball([.05,.03,.03],.125,0,1.63,.02,1,1,1,8)])}
function bird(body,tip,s=1){const g=[ball(body,.1*s,0,0,0,.8,.8,1.9,8),ball(tip,.055*s,0,.06*s,-.2*s,1,1,1,8),paint(new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(new Float32Array([0,0,-.1,0,0,.1,.3,0,-.02, .3,0,-.02,0,0,.1,.5,0,.08, 0,0,.1,0,0,-.1,-.3,0,-.02, 0,0,.1,-.3,0,-.02,-.5,0,.08].map(v=>v*s)),3)),tip)];g[2].computeVertexNormals();g[2].setAttribute('uv',new T.BufferAttribute(new Float32Array(24),2));return join(g)}
const GOLD=C(.9,.62,.2),WHITE=C(.75,.72,.66),DARK=C(.05,.05,.055),STEEL=C(.36,.37,.38),BRICK=C(.44,.2,.12),PLAS=C(.58,.5,.4);
const alem=(x,y,z,s)=>[cyl(GOLD,.05*s,.03*s,1.6*s,x,y,z,8),ball(GOLD,.17*s,x,y+.5*s,z,1,1,1,10),ball(GOLD,.11*s,x,y+.95*s,z,1,1,1,10),paint(tf(new T.TorusGeometry(.2*s,.035*s,6,18,PI*1.5),x,y+1.75*s,z,0,0,-PI*.25-PI*.0),GOLD)];
function minaretStone(x,z,h){const r=1.15,p=[[r*1.9,0],[r*1.9,8],[r*1.5,10],[r,12]];for(const f of[.48,.72]){const y=h*f;p.push([r*.97,y-2.2],[r*1.25,y-1.6],[r*1.4,y-1.1],[r*1.85,y-.5],[r*1.95,y-.4],[r*1.95,y+.75],[r*1.8,y+.75],[r*1.8,y],[r*.9,y])}p.push([r*.88,h-1],[r*1.05,h-.6],[r*1.05,h]);const g=lathe([1,1,1],p,20);return tf(g,x,0,z)}
function mosque(){const S=[],L=[],W=[1,1,1],LC=[1,1,1];
 S.push(box(W,30,15,30),box(W,24,5,24,0,15),cyl(W,10.6,10.6,3.6,0,20,0,32));for(let i=0;i<24;i++){const a=i/24*TAU;S.push(box(W,.7,3.4,1,Math.sin(a)*10.7,20,Math.cos(a)*10.7,0,a));S.push(box([.05,.06,.08],1,2,.3,Math.sin(a+TAU/48)*10.55,20.8,Math.cos(a+TAU/48)*10.55,0,a+TAU/48))}
 const D=(r,x,y,z,sy=.86)=>L.push(paint(tf(new T.SphereGeometry(r,36,14,0,TAU,0,PI/2),x,y,z,0,0,0,1,sy,1),LC));
 D(10.7,0,23.4,0,.84);for(const[x,z]of[[1,0],[-1,0],[0,1],[0,-1]]){D(7.6,x*9.4,15.4,z*9.4,.82);S.push(cyl(W,7.7,7.7,1.6,x*9.4,14,z*9.4,28))}
 for(const x of[-1,1])for(const z of[-1,1]){D(3.2,x*11.6,17,z*11.6);S.push(cyl(W,3.2,3.2,2.2,x*11.6,15,z*11.6,16));S.push(cyl(W,1.5,1.5,5,x*9.3,19,z*9.3,8));D(1.6,x*9.3,24,z*9.3,1.2);
  const X=x*17,Z=z*19,h=z<0?50:44;S.push(minaretStone(X,Z,h));L.push(paint(tf(new T.ConeGeometry(1.45,8.5,20),X,h+4.2,Z),[.8,.85,.9]))}
 for(let s=-1;s<=1;s+=2)for(let i=0;i<3;i++)for(let j=0;j<6;j++){S.push(box([.05,.06,.08],1.3,2.2,.25,(j-2.5)*4.4,2+i*4.3,s*15));S.push(box([.05,.06,.08],.25,2.2,1.3,s*15,2+i*4.3,(j-2.5)*4.4))}
 const A=[...alem(0,32.2,0,2)];for(const x of[-1,1])for(const z of[-1,1])A.push(...alem(x*17,(z<0?50:44)+8.3,z*19,.9));return[join(S),join(L),join(A)]}
function galata(){const s=lathe([1,1,1],[[8.6,0],[8.2,4],[8,30],[8.3,30.4],[8.3,31.2],[7.8,31.4],[7.6,38],[8.9,39],[8.9,40.1],[7,40.1],[6.9,46],[7.5,46.4],[7.5,47]],40);const w=[s];for(let k=0;k<5;k++)for(let i=0;i<14;i++){const a=i/14*TAU,r=k<4?8.02:7.0,y=k<4?6+k*6.4:41.3;w.push(box([.05,.05,.06],1.1,k<4?2:3.2,.3,Math.sin(a)*r,y,Math.cos(a)*r,0,a))}return[join(w),lathe([.85,.95,1.1],[[8.1,46.9],[4,54],[.5,61],[.1,64]],32),join(alem(0,63,0,1.5))]}

class Pool{constructor(scene,geo,mat,max,cast,recv,layer){const m=this.m=new T.InstancedMesh(geo,mat,max);m.frustumCulled=false;m.castShadow=cast;m.receiveShadow=recv;m.setColorAt(0,new T.Color(1,1,1));m.count=0;this.free=[];this.n=0;this.max=max;scene.add(m)}
 add(x,y,z,sx,sy,sz,rx,ry,rz,c){let i=this.free.length?this.free.pop():this.n<this.max?this.n++:-1;if(i<0){Pool.full=(Pool.full||0)+1;(Pool.who=Pool.who||{})[this.name]=(Pool.who[this.name]||0)+1;return -1}const m=this.m;M4.compose(_p.set(x,y,z),Q4.setFromEuler(E3.set(rx,ry,rz,'YXZ')),_s3.set(sx,sy,sz)).toArray(m.instanceMatrix.array,i*16);m.instanceColor.array.set(c,i*3);m.count=this.n;this.dirty=true;return i}
 del(i){this.m.instanceMatrix.array.fill(0,i*16,i*16+16);this.free.push(i);this.dirty=true}
 flush(){if(this.dirty){this.m.instanceMatrix.needsUpdate=this.m.instanceColor.needsUpdate=true;this.dirty=false}}}
const P={};
function buildPools(scene){const v={vertexColors:true},ds={side:T.DoubleSide};
 const add=(n,g,m,max,c=true,r=true)=>{if(m.vertexColors&&!g.attributes.color)g=paint(g,[1,1,1]);P[n]=new Pool(scene,g,m,max,c,r);P[n].name=n};
 const prop=makeMat('prop',v),metal=makeMat('metal',{...v,metalness:.35}),stone=makeMat('stone',v),lead=makeMat('lead',{...v,metalness:.08}),tile=makeMat('tile'),wall=makeMat('wall'),glow=makeMat('glow',v);
 add('wall',unitBox(),wall,420);add('fwall',unitBox(),wall,2600,false,false);add('tile',prism(),tile,420);add('ftile',prism(),tile,2400,false,false);add('fhip',hip(),tile,1200,false,false);add('hip',hip(),tile,200);
 add('floor',unitBox(),makeMat('floor'),160);add('trim',unitBox(),stone,1500);add('wood',unitBox(),makeMat('wood'),160);add('iznik',unitBox(),makeMat('iznik'),24);
 add('cap',tf(new T.SphereGeometry(1.25,40,12,0,TAU,0,Math.asin(.8)).toNonIndexed(),0,-.75,0),lead,160);add('dome',new T.SphereGeometry(1,28,12,0,TAU,0,PI/2).toNonIndexed(),lead,500);add('leadflat',unitBox(),lead,40);add('drum',tf(new T.CylinderGeometry(1,1,1,28).toNonIndexed(),0,.5,0),stone,520);
 add('ridge',tileRow(.15,.4,10,true),prop,1700);add('eave',eaveRow(),prop,700);
 const [ms,ml,ma]=mosque(),gold=makeMat('gold',v);add('mosS',ms,stone,7);add('mosL',ml,lead,7);add('mosA',ma,gold,7,false);const[gs,gl,ga]=galata();add('galS',gs,stone,3);add('galL',gl,lead,3);add('galA',ga,gold,3,false);
 /* roof furniture */
 add('chim',join([box(BRICK,1,1.9,1),box(PLAS,1.16,.14,1.16,0,1.9),box(BRICK,.92,.3,.92,0,2.04),cyl([.5,.2,.1],.15,.13,.5,-.2,2.34,0),cyl([.45,.17,.09],.15,.13,.62,.22,2.34,.05),box([.34,.16,.1],1.06,.09,1.06,0,.55),box([.34,.16,.1],1.06,.09,1.06,0,1.3)]),prop,260);
 add('tank',join([cyl([.50,.52,.54],.62,.62,1.35,0,.75,0,22),paint(tf(new T.SphereGeometry(.62,22,6,0,TAU,0,PI/2),0,2.1,0,0,0,0,1,.3,1),[.5,.52,.54]),...[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,z])=>box(STEEL,.07,.8,.07,x*.45,0,z*.45)),box(STEEL,1.1,.05,1.1,0,.72),cyl(DARK,.03,.03,1.9,.66,0,0,6),paint(tf(new T.TorusGeometry(.625,.02,5,24),0,1.15,0,PI/2),STEEL),paint(tf(new T.TorusGeometry(.625,.02,5,24),0,1.75,0,PI/2),STEEL)]),metal,90);
 const dishG=paint(tf(new T.SphereGeometry(.55,20,6,0,TAU,0,PI*.3),0,1.02,-.28,PI*.36,0,0),[.62,.62,.6]);add('dish',join([cyl(STEEL,.03,.03,.8,0,0,0,6),dishG,cyl(STEEL,.015,.015,.6,0,.72,-.3,5,-1.1),box(DARK,.09,.09,.12,0,.95,-.62)]),makeMat('prop',{...v,...ds,roughness:.5}),300);
 add('ac',join([box([.56,.56,.53],.95,.68,.38,0,.1),cyl(DARK,.25,.25,.03,-.15,.42,.19,20,PI/2),box(STEEL,.06,.1,.38,-.35),box(STEEL,.06,.1,.38,.35),paint(tf(new T.TorusGeometry(.25,.015,5,20),-.15,.44,.215),STEEL)]),prop,220);
 add('table',join([cyl([.45,.28,.12],.36,.36,.05,0,.5,0,18),...[0,1,2].map(i=>cyl(DARK,.02,.02,.52,Math.sin(i*2.1)*.24,0,Math.cos(i*2.1)*.24,6)),...[[-.8,.1],[.7,.45],[.25,-.8]].flatMap(([x,z],i)=>[box([[.5,.04,.03],[.02,.16,.3],[.5,.3,.03]][i],.4,.09,.4,x,.36,z),box([.3,.17,.08],.05,.36,.05,x-.15,0,z-.15),box([.3,.17,.08],.05,.36,.05,x+.15,0,z+.15),box([.3,.17,.08],.05,.36,.05,x+.15,0,z-.15),box([.3,.17,.08],.05,.36,.05,x-.15,0,z+.15)]),cyl([.62,.64,.66],.11,.07,.17,0,.55,0,12),cyl([.45,.07,.03],.035,.045,.1,.2,.55,.1,8),cyl([.45,.07,.03],.035,.045,.1,-.17,.55,.14,8)]),prop,90);
 const pot=(x,z,s,f)=>[cyl([.5,.2,.1],.13*s,.19*s,.34*s,x,0,z,10),...[0,1,2,3,4,5,6].map(i=>ball(i%3==0?f:[.07+.02*i,.17+.02*i,.05],.15*s,x+Math.sin(i*2.4)*.15*s,(.46+.055*i)*s,z+Math.cos(i*2.4)*.15*s,1,.8,1,6))];add('pots',join([...pot(0,0,1.1,[.6,.05,.07]),...pot(.48,.1,.8,[.65,.2,.35]),...pot(-.45,.07,.9,[.1,.22,.06])]),prop,260);
 add('ant',join([cyl(STEEL,.025,.018,2.9,0,0,0,6),...[0,1,2,3,4].map(i=>box(STEEL,.9-.12*i,.018,.018,0,2.1+.16*i,0))]),metal,300);
 add('pole',cyl([1,1,1],.5,.5,1,0,0,0,8),prop,420);
 add('cat',join([ball([1,1,1],.13,0,.17,.04,.85,1.25,1.15,10),ball([1,1,1],.09,0,.4,-.07,1,.92,.95,10),paint(tf(new T.ConeGeometry(.034,.075,4),-.048,.495,-.07),[1,.9,.85]),paint(tf(new T.ConeGeometry(.034,.075,4),.048,.495,-.07),[1,.9,.85]),paint(tf(new T.TorusGeometry(.13,.022,5,12,PI*1.1),.08,.05,.13,PI/2),[1,1,1]),cyl([1,1,1],.025,.02,.18,-.05,0,-.07,6),cyl([1,1,1],.025,.02,.18,.05,0,-.07,6)]),prop,70);
 /* things you interact with */
 add('coin',join([cyl([1,1,1],.27,.27,.055,0,-.027,0,24),paint(new T.TorusGeometry(.27,.035,6,24),[.8,.8,.8])].map((g,i)=>i?g:tf(g,0,0,0,PI/2))),makeMat('gold',{...v,metalness:.9,move:'spin'}),400,false);
 add('nazar',paint(tf(new T.SphereGeometry(.42,26,18),0,0,0,0,0,0,1,1,.34),[1,1,1]),makeMat('nazar',{move:'spin'}),14,false);
 add('kilim',new T.PlaneGeometry(1,1,16,6).translate(0,.5,0),makeMat('kilim',{...ds,move:'hang'}),260);
 add('laundry',new T.PlaneGeometry(1,1,8,4).translate(0,.5,0),makeMat('cloth',{...ds,move:'hang'}),420);
 add('awn',join([tf(new T.PlaneGeometry(1,1,14,10).toNonIndexed(),0,0,0,-PI/2)]),makeMat('stripe',ds),240);
 add('flag',new T.PlaneGeometry(1,1,16,4).translate(.5,.5,0),makeMat('flag',{...ds,map:flagTex(),move:'flag'}),90);
 add('lamp',join([ball([1,1,1],.16,0,0,0,1,1.25,1,10),cyl([.5,.3,.1],.05,.05,.08,0,.18,0,6)]),glow,700,false);
 const goods=[[.6,.1,.03],[.7,.42,.04],[.5,.28,.05],[.35,.04,.08],[.14,.3,.08],[.62,.5,.2]];add('stall',join([box([.3,.18,.1],3.2,.85,1.3),...goods.flatMap((c,i)=>[paint(tf(new T.ConeGeometry(.24,.34,10),-1.3+i*.52,1.02,.25),c),paint(tf(new T.ConeGeometry(.24,.34,10),-1.3+i*.52,1.02,-.3),goods[(i+3)%6])]),box([.25,.15,.08],.07,2.5,.07,-1.55,0,-.6),box([.25,.15,.08],.07,2.5,.07,1.55,0,-.6),box([.25,.15,.08],.07,2.2,.07,-1.55,0,.6),box([.25,.15,.08],.07,2.2,.07,1.55,0,.6)]),prop,260,false);
 add('man1',man([.35,.05,.05],[.05,.06,.1]),makeMat('prop',{...v,move:'crowd'}),260,false);add('man2',man([.5,.45,.36],[.12,.1,.08]),makeMat('prop',{...v,move:'crowd'}),260,false)}
function flagTex(){const c=document.createElement('canvas');c.width=768;c.height=512;const g=c.getContext('2d'),G=512;g.fillStyle='#d4071a';g.fillRect(0,0,768,512);g.fillStyle='#fff';g.beginPath();g.arc(G*.5,G/2,G*.25,0,TAU);g.fill();g.fillStyle='#d4071a';g.beginPath();g.arc(G*.5625,G/2,G*.2,0,TAU);g.fill();g.fillStyle='#fff';g.beginPath();const sx=G*.8208,r=G*.125;for(let i=0;i<5;i++){const a=PI+i*TAU*2/5;g.lineTo(sx+Math.cos(a)*r,G/2+Math.sin(a)*r)}g.fill('nonzero');const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t}
