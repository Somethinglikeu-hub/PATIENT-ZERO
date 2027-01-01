'use strict';
/* boxes: everything you can touch. Materials are numbered */
const MT={PLAS:0,FLOOR:1,DUCT:2,WOOD:3,MARB:4,STONE:5,GLASS:6,IZNIK:7,PAINT:8,KILIM:9,GLOW:10,HOUSE:11,TARP:12,WATER:13,TILE:14,BRICK:15};
const ALB=[[.80,.79,.76],[.47,.455,.43],[.62,.64,.66],[.45,.30,.19],[.72,.70,.66],[.60,.55,.46],[.06,.09,.12],[.30,.45,.55],[1,1,1],[.45,.18,.12],[1,1,1],[1,1,1],[1,1,1],[.02,.06,.06],[.66,.34,.21],[.55,.33,.24]];
const BOX_VS=`attribute vec3 iA,iB;attribute vec4 iC,iD;varying vec3 P,vN,vO;flat varying vec3 vS;flat varying vec4 vC,vD;
void main(){vS=iB;vC=iC;vD=iD;vec3 u=position;vec3 q=u*iB;vec3 n=normal;if(iD.z>.5){float c=iD.z,lo=iD.w;float k=c<1.5?u.x:c<2.5?1.-u.x:c<3.5?u.z:1.-u.z;if(u.y>.5)q.y=iB.y*mix(lo,1.,k);if(n.y>.5){float rise=iB.y*(1.-lo);n=c<1.5?vec3(-rise/iB.x,1.,0.):c<2.5?vec3(rise/iB.x,1.,0.):c<3.5?vec3(0.,1.,-rise/iB.z):vec3(0.,1.,rise/iB.z);n=normalize(n);}}
 vO=q;P=iA+q;vN=n;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`;
const SURF=`
float gN(vec2 p){return texture2D(tN,p).r;}float gG(vec2 p){return texture2D(tN,p).g;}
vec3 kilim(vec2 p,vec2 s,float sd){vec2 q=floor(p/.045);float b=max(abs(p.x/s.x-.5),abs(p.y/s.y-.5))*2.,s2=fract(sd*17.3);vec3 A=sd<.35?vec3(.03,.13,.34):sd<.7?vec3(.50,.29,.04):vec3(.03,.27,.27),B=s2<.5?vec3(.74,.64,.44):vec3(.76,.72,.62),C=s2<.3?vec3(.03,.24,.27):s2<.7?vec3(.07,.05,.11):vec3(.55,.34,.05);
 vec2 m=abs(mod(q,18.)-9.);float d=m.x+m.y;vec3 c=d<3.?C:d<5.?B:d<9.?A:mod(d,4.)<2.?A*.7:C;vec2 e=abs(mod(q+9.,18.)-9.);if(e.x+e.y<4.)c=B;if(b>.8){vec2 t=mod(q,6.);c=abs(t.x-3.)+t.y<4.?B:C;if(b<.84||b>.96)c=A*.8;}return c;}
vec3 iznik(vec2 q,out float j){vec2 f=fract(q)-.5;float fw=max(fwidth(q.x),fwidth(q.y));float a=atan(f.y,f.x),r=length(f),e=max(fw,.01);vec3 bl=vec3(.012,.085,.42),tq=vec3(.01,.38,.44),wh=vec3(.76,.78,.75),t=wh;float pet=.30+.11*cos(a*8.);
 t=mix(t,bl,smoothstep(e,-e,r-pet));t=mix(t,wh,smoothstep(e,-e,r-pet+.06));t=mix(t,tq,smoothstep(e,-e,r-.2-.04*cos(a*8.+3.14)));t=mix(t,vec3(.78,.52,.08),smoothstep(e,-e,r-.085));float cr=length(abs(f)-.5);t=mix(t,bl,smoothstep(e,-e,cr-.2));t=mix(t,tq,smoothstep(e,-e,cr-.12));t=mix(t,wh,smoothstep(e,-e,cr-.05));
 j=smoothstep(.485-e,.492,max(abs(f.x),abs(f.y)))*(1.-smoothstep(.1,.5,fw));t=mix(t,mix(bl,wh,.5),smoothstep(.25,.8,fw));return t;}`;
const BOX_FS=`varying vec3 P,vN,vO;flat varying vec3 vS;flat varying vec4 vC,vD;
void main(){vec3 N=normalize(vN);vec3 g=abs(N);float sd=vD.x;int m=int(vC.w+.5);vec3 V=P-uEye;float L=length(V);V/=L;bool top=g.y>.5;
 vec3 tu=g.x>.5?vec3(0,0,1):vec3(1,0,0),tv=top?vec3(0,0,1):vec3(0,1,0);vec2 uv=vec2(dot(vO,tu),dot(vO,tv)),sz=vec2(dot(vS,tu),dot(vS,tv));float fw=max(length(dFdx(uv)),length(dFdy(uv)));float fi=1.-smoothstep(.012,.10,fw);vec2 w=uv+sd*vec2(37.,71.);
 vec3 a=vC.rgb;float r=.8,me=0.,H=0.;vec3 e=vec3(0.);float n1=gN(w*.11),n2=gN(w*.53+.37),gr=gG(w*1.9);
 if(m==0){float st=texture2D(tN,vec2(w.x*.22,w.y*.035)).b;a*=.90+.16*n1;if(!top){float dn=sz.y-uv.y;a*=1.-.18*smoothstep(.55,.88,st)*smoothstep(7.,.1,dn);a*=1.-.15*smoothstep(1.2,0.,uv.y)*n2;}vec2 q=uv/vec2(2.4,1.6);vec2 f=abs(fract(q)-.5);float j=max(smoothstep(.494-fw*.4,.497,f.x),smoothstep(.491-fw*.6,.496,f.y))*step(.5,fract(sd*3.7))*(1.-smoothstep(.05,.3,fw));a*=1.-.30*j;H=.0025*gr+.005*n2-.006*j;r=.78+.1*n2;}
 else if(m==1){if(top){vec2 q=w/1.2;vec2 f=abs(fract(q)-.5);float j=max(smoothstep(.488-fw*.6,.494,f.x),smoothstep(.488-fw*.6,.494,f.y))*(1.-smoothstep(.05,.3,fw));float t=h21(floor(q));a*=.84+.16*n1+.09*t*(1.-smoothstep(.2,.9,fw));float wet=smoothstep(.60,.72,n1+n2*.12);a*=1.-.42*wet;r=mix(.82,.13,wet);a*=1.-.32*j;vec2 ed=min(uv,sz-uv);a*=.84+.16*smoothstep(0.,.5,min(ed.x,ed.y));H=(-.006*j+.0022*gr+.002*n2)*(1.-wet);}else{a=vec3(.78,.76,.72)*(.86+.2*n1);float st=texture2D(tN,vec2(w.x*.22,w.y*.035)).b;a*=1.-.3*smoothstep(.5,.85,st);H=.004*n2;}}
 else if(m==2){float q=(sz.x>sz.y?uv.x:uv.y)/.62;float f=abs(fract(q)-.5);float j=smoothstep(.465-fw,.475,f);a*=.88+.14*n1;a*=1.-.3*j;H=-.008*j+.004*cos((sz.x>sz.y?uv.y:uv.x)*18.)*fi;r=.36+.25*n2;me=.55;}
 else if(m==3){bool al=sz.x>sz.y;vec2 q=al?uv.yx:uv;float id=floor(q.x/.19);float f=abs(fract(q.x/.19)-.5);float gn=texture2D(tN,vec2(q.x*1.1+id*.37,q.y*.07)).b;a*=(.62+.5*h11(id+sd*90.))*(.66+.6*gn);float j=smoothstep(.45-fw,.48,f)*(1.-smoothstep(.04,.2,fw));a*=1.-.72*j;H=-.008*j+.003*gn;r=.72;}
 else if(m==4){vec2 q=w/.9;vec2 i=floor(q);float ch=mod(i.x+i.y,2.);float ve=abs(gN(w*.33+n2*.16+i*.13)-.5);float vn=smoothstep(.05,.0,ve);a*=mix(.94,.58,ch*smoothstep(.9,.3,fw));a=mix(a,a*vec3(.52,.55,.6),vn*.55);vec2 f=abs(fract(q)-.5);float j=max(smoothstep(.490-fw*.6,.496,f.x),smoothstep(.490-fw*.6,.496,f.y))*(1.-smoothstep(.05,.3,fw));a*=1.-.4*j;H=-.002*j;r=.07+.16*n2;}
 else if(m==5){vec2 q=w/vec2(.92,.44);q.x+=.5*mod(floor(q.y),2.);vec2 f=abs(fract(q)-.5);float j=max(smoothstep(.472-fw,.492,f.x),smoothstep(.445-fw*2.,.485,f.y))*(1.-smoothstep(.06,.25,fw));a*=(.76+.3*h21(floor(q))*(1.-smoothstep(.2,.6,fw)))*(.80+.34*n1);a*=1.-.42*j;H=-.014*j+.008*n2+.003*gr;r=.86;}
 else if(m==6){vec2 q=uv/vec2(1.5,3.);vec2 i=floor(q),f=fract(q);vec2 ed=min(f,1.-f)*vec2(1.5,3.);float mu=1.-smoothstep(.035-fw,.045+fw,min(ed.x,ed.y));if(top){a=vec3(.5,.55,.58);r=.5;}else{float h=h21(i+sd*99.);a=mix(vec3(.02,.05,.075),vec3(.34,.36,.37),mu);r=mix(.03,.45,mu);me=mu*.3;H=.02*mu+.0006*gN(w*.2);e+=mix(vec3(1.,.66,.34),vec3(.35,.85,1.),step(.75,fract(h*9.)))*step(1.-.45*uNight,h)*uNight*(1.-mu)*.5;}}
 else if(m==7){float j;a=iznik((top?uv:vec2(uv.x,uv.y))/.5,j)*(.86+.18*h21(floor(uv/.5)+sd*9.));a*=1.-.35*j;H=-.003*j+.0008*n2;r=.08;}
 else if(m==8){a*=.92+.10*n1;float sc=smoothstep(.72,.8,texture2D(tN,w*.7).b);a=mix(a,a*.72,sc*.35*fi);H=.0012*gr;r=.34+.3*n2;}
 else if(m==9){a=kilim(uv,sz,sd)*(.80+.3*gr);r=.95;H=.003*gr;}
 else if(m==10){e+=vC.rgb*vD.w;a=vec3(.8);}
 else if(m==12){float s=step(.5,fract(uv.x/.9));a=mix(a,vec3(.82,.81,.77),s)*(.88+.16*n2);r=.9;H=.01*n2;}
 else if(m==13){vec2 q=P.xz;vec2 t1=vec2(uT*.014,uT*.009);float h1=gN(q*.11+t1),hx=gN(q*.11+t1+vec2(.006,0.)),hz=gN(q*.11+t1+vec2(0.,.006));float k1=gN(q*.31-t1*1.7),kx=gN(q*.31-t1*1.7+vec2(.006,0.)),kz=gN(q*.31-t1*1.7+vec2(0.,.006));N=normalize(vec3((h1-hx)*.55+(k1-kx)*.3,1.,(h1-hz)*.55+(k1-kz)*.3));a=vec3(.01,.07,.07);r=.02;}
 else if(m==14){/* clay tiles on slopes and wall tops */bool al=vD.z>.5?(vD.z<2.5):(vS.x<vS.z);vec2 q=al?uv.yx:uv;if(!top)q=uv;float p=q.x/.24,k=1.-smoothstep(.2,.7,fwidth(p)),c=cos(p*6.28318);float y=(al?uv.x:uv.y)/.36+.5*step(0.,c);float t=h21(vec2(floor(p*2.+.5),floor(y))+sd*77.);if(top){a*=mix(1.,.72+.5*t,max(k,.0));a=mix(a,a*vec3(1.25,1.18,1.1),step(.9,t)*k);a*=mix(1.,.5+.5*smoothstep(-1.,.2,c),k);a*=1.-.35*smoothstep(.10,0.,fract(y))*k;a*=.8+.3*n1;H=.028*c*k;}r=.8;}
 else if(m==15){vec2 q=w/vec2(.29,.095);q.x+=.5*mod(floor(q.y),2.);vec2 f=abs(fract(q)-.5);float j=max(smoothstep(.44-fw*3.,.47,f.x),smoothstep(.36-fw*8.,.43,f.y)),k=1.-smoothstep(.02,.07,fw);a*=mix(.95,mix(.72+.45*h21(floor(q)),1.,0.),k);a=mix(a,vec3(.62,.57,.5),j*.8*k);a*=.8+.3*n1;H=-.007*j*k;r=.9;}
 else if(m==11){/* houses: plaster, shutters, windows with real depth and a room behind */
  if(top){a=vec3(.52,.50,.47)*(.8+.3*n1);r=.9;}else{float st=texture2D(tN,vec2(w.x*.2,w.y*.03)).b;a*=.90+.15*n1;float dn=vS.y-vO.y;
  float ty=fract(sd*7.3);if(ty<.38){float b=vO.y/.21;float f=fract(b);a*=.86+.16*h11(floor(b)+sd*50.);a*=mix(1.,.58+.42*smoothstep(0.,.16,f),fi);H=-.012*f*fi;}else if(ty>.78){vec2 q=w/vec2(.29,.095);q.x+=.5*mod(floor(q.y),2.);vec2 f=abs(fract(q)-.5);float j=max(smoothstep(.44,.47,f.x),smoothstep(.36,.43,f.y));float ban=step(.42,fract(dn/1.3));vec3 bk=mix(vec3(.60,.35,.25)*(.8+.3*h21(floor(q))),vec3(.68,.62,.54),j*.8*fi);a=mix(vec3(.76,.71,.62)*(.88+.15*n1),bk,ban);H=-.005*j*ban*fi;}
  a*=1.-.28*smoothstep(.5,.85,st)*smoothstep(9.,.2,dn);vec2 ws=vec2(2.1+.5*fract(sd*5.1),3.15),wp=vec2(uv.x-(mod(sz.x,ws.x))*.5,dn-.5)/ws,i=floor(wp);vec2 c=(fract(wp)-vec2(.5,.50))*ws;bool ins=i.x>=0.&&i.x<floor(sz.x/ws.x)&&dn>.5;
  vec2 hs=vec2(.48,.84);vec2 q=abs(c)-hs;float aa=max(fw,.006);float fr=(1.-smoothstep(.12-aa,.12+aa,max(q.x,q.y)));float sill=(1.-smoothstep(-aa,aa,abs(c.x)-.72))*(1.-smoothstep(-aa,aa,abs(c.y-.93)-.05));float wn=1.-smoothstep(-aa,aa,max(q.x,q.y));
  if(ins){vec3 sc=fract(sd*9.1)<.4?vec3(.06,.26,.33):fract(sd*9.1)<.7?vec3(.10,.17,.30):vec3(.40,.45,.40);if(fract(sd*21.7)>.45){float s=(1.-smoothstep(-aa,aa,abs(abs(c.x)-.86)-.23))*(1.-smoothstep(-aa,aa,abs(c.y)-.84));a=mix(a,sc*(.72+.4*mix(.6,step(.35,fract(c.y/.075)),fi)),s);H+=.02*s;}
   a=mix(a,vec3(.80,.78,.73),max(fr,sill));H+=.018*fr;
   if(wn>.01){vec3 vl=vec3(dot(V,tu),-V.y,dot(V,-N));float dz=max(vl.z,.05);vec2 c2=c+vl.xy/dz*.16;vec2 q2=abs(c2)-hs;vec3 wa;float wr;if(max(q2.x,q2.y)>0.){wa=vec3(.66,.64,.6)*.62;wr=.9;}else{vec2 mb=abs(vec2(c2.x,c2.y+.22));float mu=1.-smoothstep(.028-aa,.03+aa,min(mb.x,mb.y));mu=max(mu,1.-smoothstep(.03,.045+aa,min(-q2.x,-q2.y)));float h=h21(i+floor(sd*911.)+g.x*31.);
     vec2 c3=c+vl.xy/dz*.55;float cu=step(.45,fract(h*7.))*smoothstep(.02,.04,abs(c3.x)-(.18+.25*fract(h*31.)));vec3 rm=mix(vec3(.025,.03,.035),vec3(.50,.47,.41)*(.7+.3*sin(c3.x*55.)),cu);float li=step(1.-.5*uNight,h);e+=li*mix(vec3(1.,.55,.2),vec3(1.,.78,.48),fract(h*17.))*(.25+.75*fract(h*51.))*(1.-mu)*(.5+.5*cu)*1.1*wn;wa=mix(rm,vec3(.74,.72,.67),mu);wr=mix(.05,.6,mu);}
    a=mix(a,wa,wn);r=mix(r,wr,wn);H*=1.-wn;}}}}
 if(m==11||m==5&&P.y<1.)e+=a*vec3(1.,.50,.18)*uNight*.55*exp(-max(P.y,0.)*.10);
 /* worn rounded edges */
 vec3 ds=min(vO,vS-vO)*(1.-g)+g*9.;float be=.022;if(vD.z<.5&&m!=13&&m!=10){vec3 k=smoothstep(be,0.,ds)*(1.-g);vec3 sg=sign(vO-vS*.5);if(sg.y<0.)k.y=0.;N=normalize(N+sg*k*.75*(1.-smoothstep(.01,.05,fw)));float md=min(ds.x,min(ds.y,ds.z));a*=1.+.10*smoothstep(be*1.3,0.,md)*fi;}
 if(m!=13&&!(vD.z>.5&&top&&m!=14))N=bump(P,N,H,L);
 /* red shows the way, and only when you are near */
 if(vD.y>.5){float k=smoothstep(34.,16.,distance(P,uMe));vec3 rd=vec3(.74,.012,.018)*(.9+.14*n1);a=mix(a,rd,k);r=mix(r,.34+.2*n2,k);me*=1.-k;e+=vec3(.5,.0,.004)*k*(.05+.10*uNight);}
 Sf s;s.a=max(a,.0);s.r=clamp(r,.03,1.);s.m=me;s.e=e;s.tr=(m==9||m==12)?.35:0.;s.wrap=0.;gl_FragColor=vec4(shade(P,N,s),1.);}`;
const BOXM=6000;
class Boxes{constructor(scene){const g=this.g=new T.InstancedBufferGeometry(),b=new T.BoxGeometry(1,1,1).translate(.5,.5,.5);g.index=b.index;g.setAttribute('position',b.attributes.position);g.setAttribute('normal',b.attributes.normal);this.A={};for(const[k,n]of[['iA',3],['iB',3],['iC',4],['iD',4]]){const a=this.A[k]=new T.InstancedBufferAttribute(new Float32Array(BOXM*n),n);a.setUsage(T.DynamicDrawUsage);g.setAttribute(k,a)}
  const mt=mkMat(BOX_VS,BOX_FS,{pre:SURF});const m=this.m=new T.Mesh(g,mt);m.frustumCulled=false;m.userData.dm=new T.ShaderMaterial({vertexShader:BOX_VS,fragmentShader:'void main(){gl_FragColor=vec4(1.);}'});scene.add(m);
  this.bt=new T.DataTexture(new Float32Array(192*64*4),192,64,T.RGBAFormat,T.FloatType);this.gt=new T.DataTexture(new Float32Array(2*96*4),2,96,T.RGBAFormat,T.FloatType);U.tBox.value=this.bt;U.tGrp.value=this.gt}
 /* mods: lists with .boxes ; gi boxes go to the light scene as well */
 fill(mods){let n=0,q=0,gi=0;const{iA,iB,iC,iD}=this.A,bd=this.bt.image.data,gd=this.gt.image.data;for(const m of mods){const st=q,lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(const b of m.boxes){if(b.gone||n>=BOXM)continue;const a=b.a,c=b.b,s=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],al=b.c||ALB[b.m];if(!b.hide){iA.array.set(a,n*3);iB.array.set(s,n*3);iC.array.set([al[0],al[1],al[2],b.m],n*4);iD.array.set([b.sd,b.rv?1:0,b.rp||0,b.m==10?b.e||3:b.lo||0],n*4);n++;}
    if(!b.nogi&&q<4090&&s[1]>.06){const o=q*12;let t=al;if(b.rv)t=[.7,.02,.02];else if(b.m==11)t=[al[0]*.72,al[1]*.72,al[2]*.72];else if(b.m==9)t=[.3,.24,.17];else if(b.m==7)t=[.35,.48,.55];let tp=c[1];if(b.rp)tp=a[1]+s[1]*(b.lo*.5+.5)-.1;bd.set([a[0],a[1],a[2],b.m,c[0],tp,c[2],0,t[0],t[1],t[2],b.m==10?(b.e||3):0],o);for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],a[k]);hi[k]=Math.max(hi[k],c[k])}q++}}
   if(q>st&&gi<96){gd.set([...lo,st,...hi,q-st],gi*8);gi++}}
  this.g.instanceCount=n;for(const k in this.A)this.A[k].needsUpdate=true;this.bt.needsUpdate=this.gt.needsUpdate=true;U.nGrp.value=gi;this.n=n;this.q=q}}

/* shaped things: domes, arches, lamps, trees. Drawn in batches, coloured per corner */
const DECO_VS=`attribute vec3 color;attribute vec3 iT;varying vec3 P,N0,vC,vO;varying vec2 vU;flat varying float vSd;uniform float uT;uniform float mv;
void main(){vC=color*iT;vU=uv;mat3 m=mat3(instanceMatrix);vec3 sc=vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2]));vec3 n=m*(normal/max(sc,1e-9));vec3 p=position;vec3 ip=instanceMatrix[3].xyz;vSd=fract(sin(dot(ip.xz,vec2(12.98,78.23)))*437.5);
 if(mv==1.)p.z+=sin(uT*2.1+p.x*4.+ip.z)*.09*(1.-p.y);if(mv==2.){p.z+=(sin(uT*5.-p.x*5.+ip.z)*.14+sin(uT*8.3-p.x*9.)*.05)*p.x;}if(mv==3.)p.y+=abs(p.x)*sin(uT*(8.+4.*vSd)+ip.x)*.7;
 vO=p*sqrt(sc);vec4 w=modelMatrix*instanceMatrix*vec4(p,1.);P=w.xyz;N0=mat3(modelMatrix)*n;gl_Position=projectionMatrix*viewMatrix*w;}`;
const DECO_FS=`varying vec3 P,N0,vC,vO;varying vec2 vU;flat varying float vSd;uniform vec4 pr;uniform float em,kd;uniform sampler2D map;
void main(){vec3 N=normalize(N0)*(gl_FrontFacing?1.:-1.);float L=distance(P,uEye);vec3 a=vC;float r=pr.x,H=0.;vec3 e=vec3(0.);float n1=gN(P.xz*.13+P.y*.11),n2=gN(P.xy*.6+P.z*.5);
 if(kd==1.){/* lead dome */float an=atan(vO.x,vO.z)/6.28318,sg=an*32.,fw=fwidth(sg);fw=fw>1.?.0:fw;float f=abs(fract(sg)-.5);float h=vO.y*1.1+.5*mod(floor(sg),2.);float j=smoothstep(.44-fw,.48,f),k=smoothstep(.47,.49,abs(fract(h)-.5));a*=.80+.28*n1;a*=1.+.22*j-.2*k;H=.012*j;r=.42+.2*n2;}
 else if(kd==2.){/* stone */vec2 q=vec2((abs(N.x)>.7?P.z:abs(N.z)>.7?P.x:atan(vO.x,vO.z)*3.)/1.1,P.y/.5);q.x+=.5*mod(floor(q.y),2.);vec2 f=abs(fract(q)-.5);float fi=1.-smoothstep(.15,.6,fwidth(q.y));float j=max(smoothstep(.46,.495,f.x),smoothstep(.43,.49,f.y))*fi;a*=(.84+.2*n1)*(1.-.3*j);H=-.008*j;}
 else if(kd==3.){/* painted bazaar vault */vec2 q=vU;const vec2 VR=vec2(12.,2.);vec2 c=abs(fract(q*VR)-.5);float d=c.x+c.y*.9;vec3 oc=vec3(.82,.72,.48),bl=vec3(.035,.16,.42),tq=vec3(.02,.36,.38),cr=vec3(.84,.79,.66);a=mix(cr,oc,smoothstep(.30,.31,d));a=mix(a,bl,smoothstep(.02,.0,abs(d-.30)-.022));vec2 f=fract(q*VR)-.5;float an=atan(f.y,f.x),ra=length(f);a=mix(a,tq,smoothstep(.01,-.01,ra-.13-.045*cos(an*8.)));a=mix(a,cr,smoothstep(.01,-.01,ra-.05));float b=min(vU.x,1.-vU.x);a=mix(a,bl,smoothstep(.055,.05,b));a=mix(a,cr,smoothstep(.012,.008,abs(b-.05)));a*=.86+.2*n1;r=.7;}
 else if(kd==4.){a*=iz2(vU*vec2(8.,2.));r=.1;}
 else if(kd==5.){a=texture2D(map,vU).rgb;}
 else if(kd==6.){a=kilim(vU*vec2(1.5,2.1),vec2(1.5,2.1),vSd);}
 else if(kd==7.){/* clay roof */vec2 q=vU;float p=q.x/.24,k=1.-smoothstep(.2,.7,fwidth(p)),c=cos(p*6.28318);float y=q.y/.36+.5*step(0.,c);float t=h21(vec2(floor(p*2.+.5),floor(y))+vSd*77.);a*=mix(1.,.72+.5*t,k);a=mix(a,a*vec3(1.25,1.18,1.1),step(.9,t)*k);a*=mix(1.,.5+.5*smoothstep(-1.,.2,c),k);a*=1.-.35*smoothstep(.1,0.,fract(y))*k;a*=.8+.3*n1;H=.028*c*k;r=.8;}
 else a*=.90+.16*n2;
 if(em>0.)e=vC*em*mix(.35,1.,uNight);if(pr.z>0.){float k=smoothstep(34.,16.,distance(P,uMe))*pr.z;a=mix(a,vec3(.74,.012,.018),k);}
 N=bump(P,N,H,L);Sf s;s.a=a;s.r=r;s.m=pr.y;s.e=e;s.tr=pr.w;s.wrap=0.;gl_FragColor=vec4(shade(P,N,s),1.);}`;
const D={};
class Deco{constructor(scene,name,geo,o={}){const mx=o.max||200;this.max=mx;this.n=0;if(!geo.attributes.color)geo=paint(geo,[1,1,1]);this.it=new T.InstancedBufferAttribute(new Float32Array(mx*3),3);geo.setAttribute('iT',this.it);
  const u={pr:uv_(new T.Vector4(o.r??.7,o.m||0,o.rv||0,o.tr||0)),em:uv_(o.em||0),kd:uv_(o.kd||0),mv:uv_(o.mv||0),map:uv_(o.map||null)};const mt=mkMat(DECO_VS,DECO_FS,{u,side:o.two?T.DoubleSide:T.FrontSide,pre:SURF+'vec3 iz2(vec2 p){float j;return iznik(p,j)*(1.-.3*j);}'});
  const m=this.m=new T.InstancedMesh(geo,mt,mx);m.frustumCulled=false;m.count=0;if(!o.nc)m.userData.dm=new T.ShaderMaterial({uniforms:{uT:U.uT,mv:u.mv},vertexShader:DECO_VS,fragmentShader:'void main(){gl_FragColor=vec4(1.);}',side:T.DoubleSide});m.userData.near=!!o.near;scene.add(m);D[name]=this}
 put(d){if(this.n>=this.max)return;M4.compose(_p.set(d.x,d.y,d.z),Q4.setFromEuler(E3.set(d.rx||0,d.ry||0,d.rz||0,'YXZ')),_s3.set(d.sx||1,d.sy||d.sx||1,d.sz||d.sx||1)).toArray(this.m.instanceMatrix.array,this.n*16);this.it.array.set(d.c||[1,1,1],this.n*3);this.n++}
 end(){this.m.count=this.n;this.m.visible=this.n>0;this.m.instanceMatrix.needsUpdate=this.it.needsUpdate=true}}
function fillDeco(mods){for(const k in D)D[k].n=0;for(const m of mods)for(const d of m.deco)if(D[d.n])D[d.n].put(d);for(const k in D)D[k].end()}
