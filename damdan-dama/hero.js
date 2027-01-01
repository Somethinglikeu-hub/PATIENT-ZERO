'use strict';
/* the runner: one smooth skinned body, posed entirely in code */
const BN=['hips','spine','chest','neck','head','shL','elL','haL','shR','elR','haR','thL','knL','ftL','thR','knR','ftR','tail'];
const BP={hips:[null,0,.98,0],spine:['hips',0,1.10,0],chest:['spine',0,1.27,0],neck:['chest',0,1.50,.01],head:['neck',0,1.58,0],shL:['chest',-.205,1.455,0],elL:['shL',-.225,1.18,0],haL:['elL',-.23,.925,0],shR:['chest',.205,1.455,0],elR:['shR',.225,1.18,0],haR:['elR',.23,.925,0],thL:['hips',-.095,.94,0],knL:['thL',-.1,.52,0],ftL:['knL',-.1,.10,.01],thR:['hips',.095,.94,0],knR:['thR',.1,.52,0],ftR:['knR',.1,.10,.01],tail:['hips',0,1.04,.1]};
function buildHero(scene){const pos=[],col=[],si=[],sw=[],uvs=[],idx=[],I=n=>BN.indexOf(n);
 const SUIT=[.040,.048,.070],SUIT2=[.032,.038,.055],SHIRT=[.80,.80,.78],SKIN=[.60,.36,.24],HAIR=[.035,.022,.016],SHOE=[.022,.014,.011],TIE=[.34,.015,.02];
 /* rings: [y,cx,cz,rx,rz,colour|fn,weights|fn,power] */
 function loft(rings,n=22){const b=pos.length/3;rings.forEach(r=>{const[y,cx,cz,rx,rz,c,w,pw=2]=r;for(let j=0;j<=n;j++){const a=j/n*TAU,sa=Math.sin(a),ca=Math.cos(a),k=Math.pow(Math.pow(Math.abs(sa),pw)+Math.pow(Math.abs(ca),pw),-1/pw);const x=cx+sa*k*rx,z=cz+ca*k*rz;pos.push(x,y,z);col.push(...(typeof c=='function'?c(x,y,z,a):c));const W=typeof w=='function'?w(x,y,z):w;let t=0;for(let q=0;q<4;q++){const e=W[q];si.push(e?I(e[0]):0);sw.push(e?e[1]:0)}uvs.push(j/n,y)}});
  for(let i=0;i<rings.length-1;i++)for(let j=0;j<n;j++){const p=b+i*(n+1)+j,q=p+n+1;rings[i+1][0]>rings[i][0]?idx.push(p,p+1,q,q,p+1,q+1):idx.push(p,q,p+1,q,q+1,p+1)}}
 const two=(a,b,y0,y1)=>(x,y)=>{const t=ss(y0,y1,y);return[[a,1-t],[b,t]]};
 /* jacket */
 const body=(x,y,z)=>{const t=ss(1.02,1.18,y),u=ss(1.2,1.34,y),tl=ss(1.08,.86,y)*ss(-.05,.06,z);const h=(1-t);return[['hips',h*(1-tl)],['tail',h*tl],['spine',t*(1-u)],['chest',t*u]]};
 const front=(x,y,z)=>z<-.03&&Math.abs(x)<(y-1.12)*.2?(Math.abs(x)<.019?TIE:SHIRT):SUIT;
 loft([[.80,0,.01,.165,.108,SUIT2,body],[.805,0,.012,.192,.132,SUIT,body],[.90,0,.01,.184,.126,SUIT,body],[.98,0,.006,.174,.118,SUIT,body],[1.07,0,0,.158,.106,SUIT,body],[1.15,0,0,.162,.108,front,body],[1.24,0,0,.178,.116,front,body],[1.33,0,.002,.194,.122,front,body,2.2],[1.40,0,.006,.204,.118,front,body,2.3],[1.455,0,.008,.196,.10,front,body,2.3],[1.49,0,.01,.145,.083,front,body],[1.515,0,.01,.085,.072,SUIT,[['chest',1]]],[1.535,0,.008,.070,.070,SUIT,[['chest',.6],['neck',.4]]]],32);
 loft([[1.48,0,.005,.066,.066,SHIRT,[['chest',.5],['neck',.5]]],[1.553,0,.002,.0635,.066,SHIRT,[['neck',1]]],[1.556,0,.002,.055,.057,SKIN,[['neck',1]]],[1.61,0,-.004,.053,.056,SKIN,[['neck',.3],['head',.7]]]]);
 /* head: skin, then hair grown from the same rings */
 const hc=(x,y,z,a)=>{const f=-z;return f>.02+.5*ss(1.745,1.79,y)||(y<1.665&&f>-.035)||y<1.60?SKIN:HAIR};const H=[['head',1]];
 loft([[1.575,0,-.03,.024,.035,SKIN,H],[1.585,0,-.03,.046,.058,SKIN,H],[1.61,0,-.018,.060,.078,hc,H],[1.645,0,-.008,.071,.092,hc,H],[1.68,0,-.002,.076,.099,hc,H],[1.715,0,.002,.079,.103,hc,H],[1.75,0,.003,.0795,.105,hc,H],[1.785,0,.004,.075,.100,hc,H],[1.815,0,.003,.063,.085,HAIR,H],[1.838,0,.001,.040,.058,HAIR,H],[1.848,0,0,.004,.006,HAIR,H]],26);
 loft([[1.655,0,-.098,.008,.008,SKIN,H],[1.668,0,-.106,.014,.016,SKIN,H],[1.70,0,-.1,.009,.011,SKIN,H],[1.72,0,-.094,.004,.005,SKIN,H]],8);
 for(const s of[-1,1]){const k=s<0?'L':'R',sh='sh'+k,el='el'+k,ha='ha'+k,th='th'+k,kn='kn'+k,ft='ft'+k;
  loft([[1.655,s*.079,.012,.007,.010,SKIN,H],[1.69,s*.084,.014,.011,.019,SKIN,H],[1.715,s*.083,.016,.008,.014,SKIN,H]],8);
  const aw=(x,y)=>{const t=ss(1.23,1.13,y),c=ss(1.44,1.50,y)*.45;return[[sh,(1-t)*(1-c)],[el,t],['chest',(1-t)*c]]};const X=y=>s*(.208+.022*ss(1.45,1.1,y));
  loft([[1.497,s*.168,.008,.010,.012,SUIT,aw],[1.490,s*.176,.008,.040,.046,SUIT,aw],[1.468,s*.191,.006,.060,.066,SUIT,aw],[1.43,s*.201,.003,.066,.072,SUIT,aw],[1.35,X(1.35),0,.059,.066,SUIT,aw],[1.26,X(1.26),0,.053,.058,SUIT,aw],[1.18,X(1.18),0,.050,.054,SUIT,aw],[1.10,X(1.1),0,.049,.051,SUIT,aw],[1.0,X(1),-.002,.043,.045,SUIT,aw],[.945,X(.95),-.003,.040,.042,SUIT,aw],[.944,X(.95),-.003,.033,.035,SHIRT,[[el,1]]],[.93,X(.95),-.003,.032,.034,SHIRT,[[el,.5],[ha,.5]]],[.929,X(.95),-.003,.024,.029,SKIN,[[ha,1]]],[.89,X(.95),-.006,.021,.038,SKIN,[[ha,1]]],[.85,X(.95),-.008,.021,.041,SKIN,[[ha,1]]],[.805,X(.95)-s*.004,-.004,.019,.036,SKIN,[[ha,1]]],[.775,X(.95)-s*.01,0,.014,.026,SKIN,[[ha,1]]],[.765,X(.95)-s*.01,0,.003,.006,SKIN,[[ha,1]]]],16);
  loft([[.885,s*.225,-.045,.010,.010,SKIN,[[ha,1]]],[.85,s*.22,-.056,.011,.013,SKIN,[[ha,1]]],[.82,s*.217,-.056,.006,.008,SKIN,[[ha,1]]]],8);
  const lw=(x,y)=>{const h=ss(.84,.99,y),t=ss(.585,.455,y);return[['hips',h],[th,(1-h)*(1-t)],[kn,t]]};
  loft([[1.03,s*.07,.005,.085,.10,SUIT2,lw],[.95,s*.083,.006,.094,.107,SUIT2,lw],[.86,s*.092,.004,.089,.099,SUIT2,lw],[.74,s*.096,0,.079,.087,SUIT2,lw],[.62,s*.098,-.002,.068,.075,SUIT2,lw],[.52,s*.1,-.003,.061,.067,SUIT2,lw],[.42,s*.1,.004,.058,.066,SUIT2,lw],[.30,s*.1,.008,.053,.060,SUIT2,lw],[.18,s*.1,.006,.050,.058,SUIT2,lw],[.095,s*.1,0,.051,.066,SUIT2,lw],[.094,s*.1,0,.03,.04,SHOE,lw]],18);
  const F=[[ft,1]];loft([[0,s*.102,-.055,.042,.135,SHOE,F,2.6],[.022,s*.102,-.055,.045,.140,SHOE,F,2.6],[.045,s*.102,-.045,.042,.126,SHOE,F,2.4],[.075,s*.101,-.012,.038,.086,SHOE,F],[.11,s*.1,.008,.036,.052,SHOE,F],[.14,s*.1,.01,.034,.044,SHOE,F]],20)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));g.setAttribute('skinIndex',new T.Uint16BufferAttribute(si,4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(sw,4));g.setIndex(idx);g.computeVertexNormals();
 const B={};const bones=BN.map(n=>{const[p,x,y,z]=BP[n],b=new T.Bone();b.name=n;const q=p?BP[p]:null;b.position.set(x-(q?q[1]:0),y-(q?q[2]:0),z-(q?q[3]:0));if(p)B[p].add(b);B[n]=b;b.rotation.order=n=='hips'?'YXZ':'XYZ';return b});
 const m=new T.SkinnedMesh(g,makeMat('hero',{vertexColors:true,roughness:.72,side:T.DoubleSide}));m.normalizeSkinWeights();m.castShadow=m.receiveShadow=true;m.frustumCulled=false;const pivot=new T.Group(),root=new T.Group();m.add(B.hips);m.updateMatrixWorld(true);m.bind(new T.Skeleton(bones));pivot.add(m);m.position.y=-.9;pivot.position.y=.9;root.add(pivot);scene.add(root);return{root,pivot,mesh:m,B,cur:{},ph:0,spin:0}}
/* pose keys: joint angles in radians. Positive thigh and arm swing forward, knees bend negative, elbows bend positive */
const KEYS=['hy','hx','hry','hz','sp','cx','cy','cz','nx','sLx','sLz','eL','sRx','sRz','eR','tL','tLz','kL','fL','tR','tRz','kR','fR','px','pz','tail'];
function heroPose(h,p,dt){const t=U.uT.value,o={};for(const k of KEYS)o[k]=0;o.hy=.98;
 const sp=clamp(p.v/12,.5,1.7);h.ph+=dt*TAU*(1.05+.42*sp)*(p.v<1?0:1);const a=h.ph,s=Math.sin(a),c=Math.cos(a);
 const run=()=>{const A=.78+.16*sp;o.hy=.945+.05*Math.cos(2*a+.5);o.hx=-.10;o.hry=-.17*s;o.sp=-.10-.05*sp;o.cx=-.05;o.cy=.34*s;o.cz=.03*c;o.nx=.18;
  const leg=(s,c)=>[.24+A*s,-.28-1.5*Math.pow(Math.max(0,Math.sin(Math.atan2(s,c)+1.25)),1.5),.12-.45*Math.max(0,-s)];[o.tL,o.kL,o.fL]=leg(s,c);[o.tR,o.kR,o.fR]=leg(-s,-c);
  o.sLx=-.15-.95*s;o.sRx=-.15+.95*s;o.eL=1.45+.35*Math.max(0,-s);o.eR=1.45+.35*Math.max(0,s);o.sLz=-.16;o.sRz=.16;o.tail=.35+.2*Math.sin(2*a)};
 const st=p.pose||p.state;
 if(st=='idle'){o.hy=.975+.004*Math.sin(t*1.6);o.sp=-.02;o.cx=.01*Math.sin(t*1.6);o.nx=.02;o.cy=-.12;o.hry=.1;o.sLz=-.02;o.sRz=.05;o.eL=.30;o.eR=.34;o.sLx=.05;o.tLz=-.06;o.tRz=.10;o.tL=.05;o.kL=-.07;o.tail=.05+.05*Math.sin(t*2.1)}
 else if(st=='run')run();
 else if(st=='air'){const up=ss(-9,7,p.vy),d=1-up,f=Math.sin(t*9)*.12;o.sp=-.22-.1*d;o.nx=.15-.25*d;o.tL=mix(.75,1.25,up);o.kL=mix(-.55,-1.55,up);o.tR=mix(.25,-.72,up);o.kR=mix(-.35,-.85,up);o.fR=-.4;o.sLx=mix(.6,-.7,up)+f;o.sLz=mix(-1.25,-.55,up);o.eL=.6;o.sRx=mix(.7,1.65,up)-f;o.sRz=mix(1.2,.3,up);o.eR=.65;o.cy=-.2*up;o.tail=.8+.35*Math.sin(t*17);if(p.side){o.tL=.3}}
 else if(st=='slide'){o.hy=.28;o.hx=.72;o.sp=-.1;o.cx=-.16;o.nx=-.5;o.tL=.78;o.kL=-.12;o.fL=.25;o.tR=1.25;o.kR=-1.75;o.sLx=-.9;o.sLz=-.55;o.eL=.35;o.sRx=.75;o.sRz=.5;o.eR=.75;o.cy=.25;o.tail=-.5}
 else if(st=='roll'){o.hy=.56;o.sp=-.75;o.cx=-.55;o.nx=-.6;o.tL=2.05;o.tR=1.9;o.kL=-2.2;o.kR=-2.1;o.sLx=1.2;o.sRx=1.25;o.eL=1.3;o.eR=1.4}
 else if(st=='wall'){run();const w=p.wside;o.pz=w*.42;o.cz=-w*.22;if(w>0){o.sRx=.5;o.sRz=1.15;o.eR=.25}else{o.sLx=.5;o.sLz=-1.15;o.eL=.25}}
 else if(st=='zip'){const w=Math.sin(t*3)*.12;o.sLx=3.0;o.sRx=3.0;o.sLz=-.1;o.sRz=.1;o.eL=.25;o.eR=.25;o.hx=.12;o.sp=.05;o.nx=.1;o.tL=.55+w;o.kL=-.95;o.tR=-.1-w;o.kR=-.75;o.fL=o.fR=-.5;o.pz=w*.5;o.px=.22;o.tail=.7+.3*Math.sin(t*15)}
 else if(st=='mantle'){const k=p.mk||0;o.sp=-.5;o.sLx=mix(2.5,-.3,k);o.sRx=mix(2.5,-.1,k);o.sLz=-.25;o.sRz=.25;o.eL=mix(.3,.2,k);o.eR=.2;o.tL=mix(.3,1.9,k);o.kL=mix(-.8,-1.9,k);o.tR=-.2;o.kR=-.9;o.nx=.4}
 else if(st=='fall'){const f=t*11;o.sLx=1.6+Math.sin(f)*1.1;o.sRx=1.6+Math.sin(f+2)*1.1;o.sLz=-.9;o.sRz=.9;o.eL=.5;o.eR=.5;o.tL=.5+Math.sin(f+1)*.8;o.tR=.5-Math.sin(f+1)*.8;o.kL=-.9;o.kR=-.9;o.sp=.1;o.px=.5;o.tail=1}
 else if(st=='down'){o.hy=.22;o.px=-1.35;o.sp=-.1;o.nx=.3;o.sLx=2.6;o.sRx=.4;o.sLz=-.6;o.sRz=.9;o.eL=.9;o.eR=.8;o.tL=.25;o.kL=-.7;o.tR=-.05;o.kR=-.2}
 if(p.stum>0){const k=ss(0,.25,p.stum);o.sp-=.75*k;o.sLx=mix(o.sLx,1.3,k);o.sRx=mix(o.sRx,1.0,k);o.sLz-=.6*k;o.sRz+=.6*k}
 const k=dt>1?1:1-Math.exp(-dt*(st=='slide'||st=='roll'?20:st=='run'?19:13));const q=h.cur;for(const n of KEYS)q[n]=q[n]===undefined?o[n]:mix(q[n],o[n],k);
 const B=h.B,S=(b,x,y=0,z=0)=>B[b].rotation.set(x,y,z);B.hips.position.y=q.hy;S('hips',q.hx,q.hry,q.hz);S('spine',q.sp,q.cy*.4);S('chest',q.cx,q.cy,q.cz);S('neck',q.nx*.4,-q.cy*.6);S('head',q.nx*.7,-q.cy*.5);S('tail',-q.tail);
 S('shL',q.sLx,0,q.sLz);S('shR',q.sRx,0,q.sRz);S('elL',q.eL);S('elR',q.eR);S('haL',.15);S('haR',.15);S('thL',q.tL-q.hx*.0,0,q.tLz);S('thR',q.tR,0,q.tRz);S('knL',q.kL);S('knR',q.kR);S('ftL',q.fL);S('ftR',q.fR);
 if(h.spin>0){h.spin=Math.max(0,h.spin-dt/h.spinT);const e=h.spin;h.pivot.rotation.x=-TAU*(1-e)+(0);if(h.spin==0)h.pivot.rotation.x=0}else h.pivot.rotation.x=q.px;
 h.pivot.position.y=h.spin>0&&st=='roll'?.5:.9;h.mesh.position.y=-h.pivot.position.y;h.pivot.rotation.z=q.pz-clamp(p.vx/60,-.16,.16)*(st=='wall'?0:1);h.pivot.rotation.y=-clamp(p.vx/22,-.38,.38)}
