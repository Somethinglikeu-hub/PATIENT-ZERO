'use strict';
/* shared maths, time of day, and the one material factory every surface goes through */
const $=i=>document.getElementById(i),PI=Math.PI,TAU=PI*2;
const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,mix=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)},damp=(a,b,k,dt)=>mix(a,b,1-Math.exp(-k*dt));
let _s=1;const setSeed=s=>{_s=s>>>0};
const rnd=()=>{_s=(_s+0x6D2B79F5)>>>0;let t=_s;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296};
const R=(a,b)=>a+(b-a)*rnd(),chance=p=>rnd()<p,pick=a=>a[Math.floor(rnd()*a.length)];
const V3=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);

const U={uT:{value:0},uSun:{value:V3(0,1,0)},uSunC:{value:V3()},uZen:{value:V3()},uHor:{value:V3()},uGlow:{value:V3()},uNight:{value:0},uFog:{value:.0031}};

/* time of day: t, zenith, horizon, glow, sun colour, sun power, elevation, azimuth, ambient, night lights, exposure */
const DAY=[
[0,   [.085,.21,.46],[.80,.50,.29],[1.5,.66,.20],[1,.66,.36],5.2,17, 36,1.75,0,  1.0],
[.15, [.07,.11,.33], [.80,.30,.17],[1.8,.50,.12],[1,.42,.17],4.0, 6, 31,1.5,.45,1.08],
[.27, [.028,.05,.17],[.32,.15,.24],[.55,.15,.12],[1,.3,.15], 0, -4, 28,1.35,.95,1.35],
[.30, [.02,.035,.12],[.16,.10,.18],[.12,.08,.10],[.5,.66,1], 0, 36, 24,1.25,1, 1.5],
[.37, [.008,.016,.05],[.045,.06,.12],[.05,.07,.12],[.5,.66,1],1.6,40,22,.95,1, 1.55],
[.55, [.008,.016,.05],[.045,.06,.12],[.05,.07,.12],[.5,.66,1],1.6,46,-10,.95,1,1.55],
[.62, [.025,.045,.13],[.17,.12,.19],[.10,.07,.10],[.5,.66,1],0, 46,-16,1.25,1, 1.5],
[.65, [.05,.09,.24],[.45,.24,.27],[.9,.35,.2],  [1,.5,.33], 0, -3,-34,1.4,.8,1.25],
[.73, [.10,.19,.42],[.85,.47,.38],[1.3,.52,.28],[1,.56,.36],4.0,8,-36,1.6,.2,1.05],
[.84, [.085,.25,.58],[.56,.66,.76],[.7,.52,.28],[1,.84,.62],4.5,30,-38,1.6,0, .90],
[1,   [.085,.21,.46],[.80,.50,.29],[1.5,.66,.20],[1,.66,.36],5.2,17, 36,1.75,0,  1.0]];
const NOW={power:0,amb:1,exp:1};
function setDay(t){t=((t%1)+1)%1;let i=0;while(i<DAY.length-2&&DAY[i+1][0]<=t)i++;const a=DAY[i],b=DAY[i+1],k=(t-a[0])/(b[0]-a[0]),m=j=>mix(a[j],b[j],k),v=(u,j)=>u.value.set(mix(a[j][0],b[j][0],k),mix(a[j][1],b[j][1],k),mix(a[j][2],b[j][2],k));
 v(U.uZen,1);v(U.uHor,2);v(U.uGlow,3);v(U.uSunC,4);NOW.power=m(5);U.uSunC.value.multiplyScalar(NOW.power);
 const e=m(6)*PI/180,z=m(7)*PI/180;U.uSun.value.set(Math.sin(z)*Math.cos(e),Math.sin(e),-Math.cos(z)*Math.cos(e));NOW.amb=m(8);U.uNight.value=m(9);NOW.exp=m(10)}

const GL_LIB=`
uniform vec3 uSun,uSunC,uZen,uHor,uGlow;uniform float uT,uNight,uFog;
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){return vn(p)*.52+vn(p*2.03+7.)*.27+vn(p*4.1+3.)*.14+vn(p*8.3)*.07;}
float fbm2(vec2 p){return vn2(p)*.5+vn2(p*2.03+7.)*.25+vn2(p*4.1+3.)*.15+vn2(p*8.3)*.1;}
vec3 skyB(vec3 d){float h=max(d.y,0.);vec3 c=mix(uHor,uZen,1.-exp(-h*3.6));float s=max(dot(d,uSun),0.);return c+uGlow*(pow(s,5.)*.5*exp(-h*2.4)+pow(s,40.)*.45);}
`;
/* per-surface GLSL. In: vO metres on the object, n0 object normal, vS size, vSd seed. Out: col, rg roughness, em light, gr bump slope, H bump height, tr translucency */
const WALL=`
 float u=abs(n0.x)>.5?vO.z:vO.x,v=vS.y-vO.y;vec2 uv=vec2(u+vSd*40.,v);float fw=max(fwidth(u),fwidth(v));
 float fine=1.-smoothstep(.02,.16,fw);float g=fbm(vec3(uv*.55,vSd*9.));
 if(n0.y>.5){col=mix(vec3(.30,.26,.22),vec3(.42,.35,.29),fbm2(vO.xz*.7+vSd*30.));rg=.95;}
 else{float st=fract(vSd*7.31);
 if(st<.28){float b=fract(v/1.05);float brick=smoothstep(.56,.58,b)*(1.-smoothstep(.97,.99,b));
  vec2 q=vec2(uv.x/.3+.5*mod(floor(v/.0875),2.),v/.0875);vec2 f=abs(fract(q)-.5);float mo=max(smoothstep(.40,.47,f.x),smoothstep(.32,.45,f.y))*fine;
  vec3 bc=mix(vec3(.42,.17,.09),vec3(.55,.27,.15),h21(floor(q)));bc=mix(bc,vec3(.5,.42,.34),mo);
  vec2 q2=vec2(uv.x/.7+.5*mod(floor(v/1.05),2.),b/.58);vec2 f2=abs(fract(q2)-.5);float j=max(smoothstep(.47,.49,f2.x),smoothstep(.44,.49,f2.y))*fine;
  vec3 sc=mix(vec3(.50,.43,.33),vec3(.64,.56,.44),h21(floor(q2)+floor(v/1.05)*7.))*(1.-.45*j);col=mix(sc,bc,brick);H=-.02*mix(j,mo*.6,brick);}
 else if(st<.5){float w=fract(v/.19);col*=.74+.3*h21(vec2(floor(v/.19),floor(uv.x/3.)));col*=mix(1.,.55+.45*smoothstep(0.,.18,w),fine);H=-w*.022*fine;}
 else{col*=.72+.55*g;float pe=smoothstep(.60,.64,g+.12*vn(vec3(uv*7.,1.))*fine);col=mix(col,vec3(.43,.25,.17)*(.7+.5*vn(vec3(uv*6.,2.))),pe*.8);H=-pe*.02+.004*vn(vec3(uv*14.,1.))*fine;}
 col*=1.-.38*smoothstep(.45,.9,fbm2(vec2(uv.x*2.6,v*.16)))*smoothstep(8.,0.,v);
 /* windows */
 vec2 ws=vec2(2.35,3.25);vec2 wp=vec2(uv.x,v-.55)/ws,id=floor(wp),f=fract(wp)-vec2(.5,.47);vec2 a=vec2(fw)/ws*.8+.004;
 float hw=.205,hh=.255;float arch=fract(vSd*13.7)>.6?.10:0.;float top=-hh+arch*(f.x*f.x)/(hw*hw);
 float inx=smoothstep(hw+a.x,hw-a.x,abs(f.x)),iny=smoothstep(hh+a.y,hh-a.y,f.y)*smoothstep(top-a.y,top+a.y,f.y);float win=inx*iny*step(0.,id.y);
 float fr=smoothstep(hw+.05+a.x,hw+.05-a.x,abs(f.x))*smoothstep(hh+.03+a.y,hh+.03-a.y,abs(f.y))*step(0.,id.y);
 if(fract(vSd*23.1)>.5){float sh=smoothstep(hw+.17+a.x,hw+.17-a.x,abs(f.x))*smoothstep(hh+a.y,hh-a.y,abs(f.y))*step(0.,id.y)*(1.-fr);vec3 shc=fract(vSd*5.7)>.5?vec3(.07,.2,.2):vec3(.22,.1,.05);col=mix(col,shc*(.7+.5*mix(.6,step(.5,fract(v/.09)),fine)),sh);}
 col=mix(col,vec3(.62,.57,.48)*(1.-.3*g),fr);H+=fr*.02*fine*(1.-win);
 float mull=max(smoothstep(.022+a.x,.022-a.x,abs(f.x)),smoothstep(.014+a.y,.014-a.y,abs(f.y+.06)));float gl=win*(1.-mull);
 col=mix(col,vec3(.018,.022,.028),gl);rg=mix(.92,.12,gl);
 float hs=h21(id+floor(vSd*977.)+(abs(n0.x)>.5?31.:0.));float lit=step(1.-.56*uNight,hs);
 vec3 lc=mix(vec3(1.,.50,.17),vec3(1.,.74,.42),fract(hs*17.));em+=lc*gl*lit*(.55+1.2*fract(hs*51.))*(.55+.45*smoothstep(-.3,.3,f.y));
 float ao=smoothstep(0.,vS.y,vO.y);col*=mix(.45,1.,ao*ao);}
`;
const KIND={
wall:WALL,
tile:`
 if(n0.y>.3){bool zx=abs(n0.z)>abs(n0.x);float u=(zx?vO.x:vO.z)+vSd*9.,sl=abs(zx?vO.z:vO.x)/n0.y;float p=u/.25,q=sl/.36;float fu=fwidth(p),fv=fwidth(q);float k=1.-smoothstep(.22,.75,fu),k2=1.-smoothstep(.2,.7,fv);
 float c=cos(p*6.28318);float cov=smoothstep(-.25,.25,c);float q1=q+.5*step(0.,c);float fq=fract(q1);vec2 id=vec2(floor(p*2.+.5),floor(q1));
 float r=h21(id+floor(vSd*300.)),r2=h21(id*1.7+9.);vec3 t=mix(vec3(.50,.155,.065),vec3(.66,.27,.12),r);t=mix(t,vec3(.30,.11,.07),step(.86,r2));t=mix(t,vec3(.70,.42,.25),step(.93,r));
 t=mix(vec3(.54,.195,.085),t,max(k,.25));
 float m=fbm(vec3(vO.xz*.42,vSd*20.)),m2=vn(vec3(vO.xz*5.,sl));
 t=mix(t,vec3(.34,.29,.17),smoothstep(.56,.74,m+m2*.1)*.6);t=mix(t,vec3(.16,.08,.06),smoothstep(.5,.2,m)*.45);
 t*=mix(1.,.42+.58*smoothstep(-1.,.15,c),k);t*=mix(1.,.5+.5*smoothstep(0.,.13,fq),k2);
 col=col*t*1.18;float dg=-.80*sin(p*6.28318)*k;gr=zx?vec3(dg,0.,0.):vec3(0.,0.,dg);vec3 D=zx?vec3(0.,-abs(n0.z),n0.y*sign(n0.z)):vec3(n0.y*sign(n0.x),-abs(n0.x),0.);gr+=D*(.22*k2*(fq>.9?-3.:1.));gr+=(vec3(m2,vn(vO*9.),vn(vO*9.+5.))-.5)*.2*k;rg=.82;}
 else{float b=vO.y/.0875;vec2 q=vec2(vO.x/.3+.5*mod(floor(b),2.),b);vec2 f=abs(fract(q)-.5);float fi=1.-smoothstep(.15,.6,fwidth(b));float mo=max(smoothstep(.4,.47,f.x),smoothstep(.3,.45,f.y));
 col=mix(vec3(.46,.24,.15),mix(mix(vec3(.38,.16,.09),vec3(.55,.28,.16),h21(floor(q))),vec3(.55,.47,.38),mo),fi);H=-.012*mo*fi;rg=.95;}`,
lead:`
 float an=atan(vO.x,vO.z)/6.28318;float seg=an*28.,fs=abs(fract(seg)-.5),fw=fwidth(seg);fw=fw>1.?0.:fw;float hh=vO.y/vS.y*7.;float off=.5*mod(floor(seg),2.);float fh=abs(fract(hh+off)-.5);
 float fl=step(.97,n0.y)*step(.01,abs(vS.x-vS.z));if(fl>.5){vec2 q=vO.xz/vec2(1.1,2.2);q.y+=.5*mod(floor(q.x),2.);fs=abs(fract(q.x)-.5);fh=abs(fract(q.y)-.5);}
 float se=smoothstep(.44-fw,.475,fs),sh=smoothstep(.465,.49,fh);float m=fbm(vO*.8+vSd*20.),m2=fl>.5?fbm2(vO.xz*.6):fbm2(vec2(an*60.,vO.y*.25));
 col*=mix(vec3(.25,.29,.33),vec3(.42,.46,.49),m)*(.78+.4*m2);col*=1.+.28*se-.25*sh;col=mix(col,vec3(.34,.38,.30),smoothstep(.62,.8,m)*.35);H=.008*se*(1.-smoothstep(.01,.05,fwidth(vO.y)+fw*.2));rg=.55+.3*m;`,
stone:`
 float u=abs(n0.x)>.7?vO.z:abs(n0.z)>.7?vO.x:atan(vO.x,vO.z)*4.;vec2 q=vec2(u/1.1,vO.y/.52);q.x+=.5*mod(floor(q.y),2.);vec2 f=abs(fract(q)-.5);float fi=1.-smoothstep(.15,.6,fwidth(q.y));
 float j=max(smoothstep(.46,.495,f.x),smoothstep(.43,.49,f.y))*fi;float m=fbm(vO*.35+vSd*9.);col*=mix(vec3(.50,.45,.37),vec3(.70,.64,.53),mix(.5,h21(floor(q)),fi*.7)*.6+m*.5);col*=1.-.35*j;
 col*=1.-.35*smoothstep(.5,.8,fbm2(vec2(u*1.3,vO.y*.12)));H=-.012*j;rg=.9;em+=col*vec3(1.,.58,.25)*uNight*.55*exp(-max(vO.y,0.)*.035);`,
floor:`
 vec2 q=vO.xz/.42+vSd*77.;vec2 f=abs(fract(q)-.5);float fi=1.-smoothstep(.12,.5,fwidth(q.x)+fwidth(q.y)*.5);float j=max(smoothstep(.45,.49,f.x),smoothstep(.45,.49,f.y))*fi;float m=fbm2(vO.xz*.5+vSd*50.),m2=fbm2(vO.xz*3.1);
 if(n0.y>.5){vec3 a=fract(vSd*3.3)>.5?vec3(.50,.25,.155):vec3(.47,.41,.34);col=a*(.72+.45*mix(.5,h21(floor(q)),fi));col=mix(col,vec3(.24,.19,.155),smoothstep(.48,.72,m)*.6);col*=1.-.4*j;H=-.008*j+.003*m2*fi;rg=mix(.9,.5,smoothstep(.55,.75,m));}
 else{col*=vec3(.6,.54,.45)*(.7+.5*fbm(vO*.9));rg=.95;}`,
prop:`float m=fbm(vO*2.2+vSd*30.);col*=.72+.5*m;H=.006*vn(vO*18.);rg=rg*(.85+.3*m);em+=col*EMI;`,
metal:`float m=fbm(vO*2.5+vSd*30.);col=mix(col*(.8+.35*m),vec3(.28,.12,.05),smoothstep(.62,.72,m)*.55);rg=.35+.4*m;`,
glow:`em+=col*(.25+4.2*uNight);`,
gold:`col*=vec3(1.,.50,.09);rg=.22;em+=col*.45;`,
nazar:`float d=length(vO.xy)/.42;col=d<.2?vec3(.01,.015,.04):d<.40?vec3(.10,.42,.80):d<.66?vec3(.9):vec3(.01,.06,.48);rg=.06;em+=col*.28;`,
kilim:`
 vec2 p=vec2((uv_.x-.5)*vS.x,(1.-uv_.y)*vS.y);float s1=vSd,s2=fract(vSd*17.3);vec2 q=floor(p/.055);vec2 b=abs(vec2(uv_.x-.5,uv_.y-.5))*2.;float bx=max(b.x,b.y);
 vec3 A=s1<.33?vec3(.50,.03,.03):s1<.66?vec3(.02,.09,.26):vec3(.55,.16,.03),B=s2<.5?vec3(.75,.58,.32):vec3(.72,.66,.54),C=s2<.3?vec3(.02,.26,.26):s2<.7?vec3(.06,.03,.10):vec3(.52,.30,.03);
 vec2 m=abs(mod(q,16.)-8.);float d=m.x+m.y;col=d<3.?C:d<5.?B:d<8.?A:mod(d,4.)<2.?A*.72:C;vec2 e=abs(mod(q+8.,16.)-8.);if(e.x+e.y<4.)col=B;
 if(bx>.74){vec2 t=mod(q,6.);col=abs(t.x-3.)+t.y<4.?B:C;if(bx<.78||bx>.95)col=A*.8;}col*=.82+.3*vn(vec3(p*60.,1.));rg=1.;tr=.35;`,
stripe:`float s=step(.5,fract((uv_.x)*vS.x/.9));col=mix(col,vec3(.82,.77,.66),s)*(.8+.3*fbm(vO*1.5+vSd*9.));rg=.95;tr=.5;`,
cloth:`col*=.85+.2*vn(vO*30.);rg=1.;tr=.55;`,
flag:`rg=.9;tr=.45;`,
iznik:`
 float u=abs(n0.x)>.5?vO.z:vO.x;vec2 q=vec2(u,vS.y-vO.y)/.62;vec2 i=floor(q),f=fract(q)-.5;float fi=1.-smoothstep(.1,.5,fwidth(q.x)+fwidth(q.y));float a=atan(f.y,f.x),r=length(f);
 float pet=.30+.11*cos(a*8.);vec3 bl=vec3(.01,.08,.40),tq=vec3(.01,.36,.42),wh=vec3(.72,.74,.70);vec3 t=wh;
 t=mix(t,bl,smoothstep(.02,0.,r-pet));t=mix(t,wh,smoothstep(.02,0.,r-pet+.07));t=mix(t,tq,smoothstep(.02,0.,r-.2-.04*cos(a*8.+3.14)));t=mix(t,vec3(.52,.05,.02),smoothstep(.02,0.,r-.085));
 vec2 c=abs(f)-.5;float cr=length(c);t=mix(t,bl,smoothstep(.02,0.,cr-.2));t=mix(t,tq,smoothstep(.02,0.,cr-.12));float j=smoothstep(.485,.495,max(abs(f.x),abs(f.y)));t*=1.-.5*j*fi;
 t=mix(mix(bl,wh,.45),t,max(fi,.15));col=t*(.85+.25*h21(i+vSd*50.));rg=.16;H=-.008*j*fi;`,
wood:`float u=vO.x/.22;float id=floor(u);col*=vec3(.40,.25,.14)*(.65+.6*h11(id+vSd*90.))*(.7+.5*vn(vec3(vO.x*22.,vO.y*22.,vO.z*1.3)));float j=smoothstep(.43,.49,abs(fract(u)-.5));col*=1.-.7*j;H=-.02*j;rg=.9;`,
cobble:`vec2 q=vW.xz/.5;q.x+=.5*mod(floor(q.y),2.);vec2 f=abs(fract(q)-.5);float fi=1.-smoothstep(.1,.5,fwidth(q.x)+fwidth(q.y));float j=smoothstep(.36,.49,max(f.x,f.y))*fi;
 col=vec3(.25,.215,.19)*(.7+.5*mix(.5,h21(mod(floor(q),997.)),fi));col*=1.-.55*j;H=-.02*j;rg=.7;`,
hero:`float w=vn(vO*260.);col*=.86+.25*w;rg=rg*(vO.y<.1?.35:1.);`,
plain:``};
const MOVE={
spin:`float ca=cos(uT*3.+ip_.z*.35),sa=sin(uT*3.+ip_.z*.35);transformed.xz=mat2(ca,-sa,sa,ca)*transformed.xz;transformed.y+=sin(uT*2.2+ip_.z*.3)*.06;vec3 nn_=normal;nn_.xz=mat2(ca,-sa,sa,ca)*nn_.xz;vNormal=normalize(normalMatrix*nn_);`,
hang:`transformed.z+=sin(uT*2.3+position.x*3.+ip_.z)*.10*(1.-position.y)*(1./max(sc_.z,.01));`,
flag:`float fl=position.x;transformed.z+=(sin(uT*5.-fl*5.+ip_.z)*.16+sin(uT*8.3-fl*9.)*.05)*fl;transformed.y-=fl*fl*.12;`,
flap:`float wg=abs(position.x);transformed.y+=wg*sin(uT*FLAP+ip_.x*3.)*.9;`,
crowd:`transformed.x+=sin(uT*.5+ip_.z*3.)*1.6;transformed.y+=abs(sin(uT*4.+ip_.x))*.05;`};
function makeMat(kind,o={}){const {move,emi=0,fogK=1,flap=18,...rest}=o;const m=new T.MeshStandardMaterial({roughness:.85,metalness:0,...rest});
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);
  const V=`varying vec3 vO,vN,vW,vA,vB,vC;varying vec2 uv_;flat varying vec3 vS;flat varying float vSd;`;
  s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>\n${V}\nuniform float uT;`).replace('#include <skinning_vertex>',`#include <skinning_vertex>
  #ifdef USE_INSTANCING
  mat3 im_=mat3(instanceMatrix);vec3 sc_=max(vec3(length(im_[0]),length(im_[1]),length(im_[2])),1e-5),ip_=instanceMatrix[3].xyz;
  #else
  mat3 im_=mat3(1.);vec3 sc_=vec3(1.),ip_=vec3(0.);
  #endif
  ${(MOVE[move]||'').replace('FLAP',flap.toFixed(1))}
  vS=sc_;vO=position*sc_;vN=normalize(normal/sc_);uv_=uv;vec3 hp_=fract(ip_*vec3(.1031,.1030,.0973));hp_+=dot(hp_,hp_.yzx+33.33);vSd=fract((hp_.x+hp_.y)*hp_.z);
  mat3 rt_=normalMatrix*mat3(im_[0]/sc_.x,im_[1]/sc_.y,im_[2]/sc_.z);vA=rt_[0];vB=rt_[1];vC=rt_[2];
  #ifdef USE_INSTANCING
  vW=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
  #else
  vW=(modelMatrix*vec4(transformed,1.)).xyz;
  #endif`);
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>\n${V}\n${GL_LIB}`)
  .replace('#include <color_fragment>',`#include <color_fragment>
  vec3 col=diffuseColor.rgb,em=vec3(0.),gr=vec3(0.);float rg=roughness,H=0.,tr=0.;vec3 n0=normalize(vN);{${KIND[kind].replace('EMI',emi.toFixed(2))}}diffuseColor.rgb=max(col,0.);`)
  .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(rg,.05,1.);')
  .replace('#include <normal_fragment_maps>',`
  {vec3 g=gr-n0*dot(gr,n0);normal=normalize(normal-(vA*g.x+vB*g.y+vC*g.z)*faceDirection);
  vec3 sx=dFdx(vViewPosition),sy=dFdy(vViewPosition);vec3 r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1);vec2 dH=clamp(vec2(dFdx(H),dFdy(H)),-.03,.03);
  vec3 sg=sign(dt)*(dH.x*r1+dH.y*r2);float bd=abs(dt);sg*=min(1.,.32*bd/max(length(sg),1e-12));sg*=1.-smoothstep(25.,70.,length(vViewPosition));vec3 nb=bd*normal+sg;if(dot(nb,nb)>1e-20)normal=normalize(mix(normal,normalize(nb),.8));}`)
  .replace('#include <emissivemap_fragment>',`totalEmissiveRadiance+=em+diffuseColor.rgb*vec3(1.,.5,.19)*uNight*.85*exp(-max(vW.y,0.)*.2)*smoothstep(-26.,0.,vW.y);`)
  .replace('#include <opaque_fragment>',`
  {vec3 Vd=normalize(cameraPosition-vW),Nw=inverseTransformDirection(normal,viewMatrix),r=reflect(-Vd,Nw);float ro=clamp(rg,.05,1.);vec3 F0=mix(vec3(.04),diffuseColor.rgb,metalness);
  vec3 F=F0+(max(vec3(1.-ro),F0)-F0)*pow(1.-max(dot(Nw,Vd),0.),5.);r.y=abs(r.y);outgoingLight+=skyB(normalize(r+Nw*ro*.5))*F*(1.-ro*.75);
  if(tr>0.)outgoingLight+=diffuseColor.rgb*uSunC*tr*.35*max(-dot(Nw,uSun),0.);}
  #include <opaque_fragment>
  {vec3 d=vW-cameraPosition;float L=length(d);d/=L;float f=1.-exp(-pow(L*uFog*${fogK.toFixed(3)},1.55));f*=mix(1.,.80,smoothstep(0.,60.,vW.y));d.y=max(d.y*.5,.012);gl_FragColor.rgb=mix(gl_FragColor.rgb,skyB(normalize(d)),f);}`)
  .replace('#include <fog_fragment>','');};
 m.customProgramCacheKey=()=>kind+'|'+move+'|'+emi+'|'+fogK+'|'+flap;return m}
