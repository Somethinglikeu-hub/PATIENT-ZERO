'use strict';
/* picture: one surface shader for everything, torch with shadow, reflections, haze, glow */
const T=THREE,V3=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),uv_=v=>({value:v});
const NL=10;
const U={uA:uv_(1),uB:uv_(1),uMx:uv_(new T.Vector2(1,1)),uT:uv_(0),uEye:uv_(V3()),uLP:uv_(Array.from({length:NL},()=>new T.Vector4())),uLC:uv_(Array.from({length:NL},()=>V3())),uFP:uv_(V3()),uFD:uv_(V3(0,0,-1)),uFC:uv_(V3()),uFM:uv_(new T.Matrix4()),tSh:uv_(null),uP:uv_([0,1,2,3].map(()=>new T.Vector4())),uPC:uv_([0,1,2,3].map(()=>V3())),uK:uv_([0,1,2].map(()=>new T.Vector4(0,0,0,0))),uFog:uv_(new T.Vector4(.01,.012,.016,.02)),uClip:uv_(new T.Vector4(0,0,0,1)),tNo:uv_(null),uBurn:uv_(0),uBleed:uv_(0),uRed:uv_(0),tRF:uv_(null),tRM:uv_(null),uRF:uv_(0),uRMn:uv_(new T.Vector4()),uRes:uv_(new T.Vector2(1,1)),uSh:uv_(1),uFlip:uv_(1)};
const LIGHT=`
uniform vec4 uLP[${NL}];uniform vec3 uLC[${NL}];uniform vec3 uFP,uFD,uFC;uniform mat4 uFM;uniform highp sampler2DShadow tSh;uniform vec4 uP[4];uniform vec3 uPC[4];uniform vec4 uK[3];uniform vec3 uEye;uniform float uT,uSh,uFlip;uniform vec4 uFog;
float cone(float c){/* torch lens: bright middle, ring, soft edge */float a=acos(clamp(c,-1.,1.));return 1.15*exp(-a*a*42.)+.42*smoothstep(.47,.36,a)+.10*exp(-pow((a-.33)*26.,2.))+.03*smoothstep(.75,.45,a);}
float torchSh(vec3 p){if(uSh<.5)return 1.;vec4 s=uFM*vec4(p,1.);if(s.w<=0.)return 0.;vec3 q=s.xyz/s.w;q.z-=.0012;if(any(greaterThan(abs(q.xy-.5),vec2(.5))))return 1.;float o=0.;for(int i=0;i<4;i++)o+=textureLod(tSh,q+vec3((vec2(i&1,i>>1)-.5)*1.3/1536.,0.),0.);return o*.25;}
float dark(vec3 p){float k=1.;for(int i=0;i<3;i++)k*=1.-uK[i].w*smoothstep(9.,2.,distance(p,uK[i].xyz));return k;}
`;
const noiseTex=(()=>{const n=256,a=new Float32Array(n*n);let amp=1,tot=0;for(let s=8;s<=128;s*=2){const g=new Float32Array(s*s).map(()=>Math.random());for(let y=0;y<n;y++)for(let x=0;x<n;x++){const u=x/n*s,v=y/n*s,i=u|0,j=v|0;let f=u-i,h=v-j;f=f*f*(3-2*f);h=h*h*(3-2*h);const q=(a,b)=>g[(b%s)*s+a%s];a[y*n+x]+=amp*lerp(lerp(q(i,j),q(i+1,j),f),lerp(q(i,j+1),q(i+1,j+1),f),h)}tot+=amp;amp*=.55}const d=new Uint8Array(n*n*4);for(let i=0;i<n*n;i++){d[i*4]=d[i*4+1]=d[i*4+2]=a[i]/tot*255;d[i*4+1]=Math.random()*255;d[i*4+3]=255}const t=new T.DataTexture(d,n,n);t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t})();U.tNo.value=noiseTex;
const VS=`
attribute vec2 uv2;attribute vec4 cA,cB;varying vec3 vP,vN;varying vec2 vU,vU2;varying vec3 vA,vB;varying vec4 vS;
#ifdef TRIP
varying vec3 vR,vRN;
#endif
#include <skinning_pars_vertex>
void main(){vec3 transformed=position;vec3 objectNormal=normal;
#ifdef TRIP
vR=position;vRN=normal;
#endif
#ifdef USE_SKINNING
#include <skinbase_vertex>
#include <skinnormal_vertex>
#include <skinning_vertex>
#endif
vec4 w=modelMatrix*vec4(transformed,1.);vP=w.xyz;vN=mat3(modelMatrix)*objectNormal;vU=uv;vU2=uv2;vA=cA.rgb*cA.rgb;vB=cB.rgb*cB.rgb;gl_Position=projectionMatrix*viewMatrix*w;vS=gl_Position;}`;
const FS=`precision highp float;varying vec3 vP,vN;varying vec2 vU,vU2;varying vec3 vA,vB;varying vec4 vS;
uniform sampler2D tA,tN,tNo,lA,lB,tRF,tRM;uniform float uA,uB,uBurn,uBleed,uRed,uRF,uSpec,uEm,uRgh,uBump;uniform vec2 uMx,uRes;uniform vec4 uClip,uRMn;uniform vec3 uAmb[6],uTint;uniform float uScl,uBlk;
#ifdef TRIP
varying vec3 vR,vRN;
#endif
${LIGHT}
vec3 cube(vec3 n){vec3 q=n*n;return q.x*(n.x>0.?uAmb[0]:uAmb[1])+q.y*(n.y>0.?uAmb[2]:uAmb[3])+q.z*(n.z>0.?uAmb[4]:uAmb[5]);}
float ggx(vec3 n,vec3 v,vec3 l,float r,float f0){vec3 h=normalize(v+l);float a=r*r,a2=a*a,nh=max(dot(n,h),0.),nl=max(dot(n,l),0.),nv=max(dot(n,v),.05),vh=max(dot(v,h),0.);float d=nh*nh*(a2-1.)+1.;float D=a2/(3.1416*d*d+1e-6);float k=(r+1.);k=k*k/8.;float G=1./((nl*(1.-k)+k)*(nv*(1.-k)+k));float F=f0+(1.-f0)*pow(1.-vh,5.);return min(D*G*F*.25*nl,12.);}
vec3 pert(vec3 N,vec3 p1,vec3 p2,vec2 a,vec2 b,vec3 nt){vec3 Tt=p2*a.x+p1*b.x,Bt=p2*a.y+p1*b.y;float im=inversesqrt(max(max(dot(Tt,Tt),dot(Bt,Bt)),1e-20));vec2 nb=(nt.xy*2.-1.)*uBump;return normalize(Tt*im*nb.x+Bt*im*nb.y+N*sqrt(max(1.-dot(nb,nb),.1)));}
void main(){if(dot(uClip,vec4(vP,1.))<0.)discard;
 vec3 P=vP,Vd=uEye-P;float dist=length(Vd);Vd/=dist;vec3 N=normalize(vN);if(gl_FrontFacing!=(uFlip>0.))N=-N;vec3 Ng=N;
 #ifdef EMIT
  vec3 col;float k=1.;
  #if EMIT==1
   k=uA*dark(P);col=vec3(1.,.62,.30)*(1.6+2.2*pow(max(dot(N,Vd),0.),2.))*k+vec3(.02,.016,.012);if(uRed>0.)col=mix(col,vec3(1.,.05,.02)*3.*k,uRed);
  #elif EMIT==2
   col=vec3(.16,.75,.5)*1.1*uB;
  #elif EMIT==3
   /* window: wet glass, night sky, street lamp */vec2 w=vU*vec2(3.,5.);float n=texture2D(tNo,vU*vec2(1.2,.35)+vec2(0.,uT*.05)).r,m=texture2D(tNo,vec2(vU.x*3.,vU.y*.5+uT*.35)).r;float dr=smoothstep(.55,.72,m)*.6+n*.4;vec2 o=vU+(n-.5)*.12;col=mix(vec3(.010,.018,.034),vec3(.035,.06,.11),smoothstep(0.,1.,o.y))*(.7+dr*.9);col+=vec3(.9,.5,.2)*.10*exp(-dot(o-vec2(.7,.35),o-vec2(.7,.35))*26.);col=col*uB*1.4+uEm*vec3(.5,.65,1.);
  #elif EMIT==4
   float s=fract(sin(dot(floor(vU*vec2(220.,170.)),vec2(12.98,78.2))+floor(uT*24.)*7.1)*43758.5);col=vec3(.5,.62,.7)*(s*.9+.15)*(.8+.2*sin(vU.y*500.))*uEm*(1.-.6*dot(vU-.5,vU-.5)*3.);if(uEm<.01)col=vec3(.004);
  #else
   float f=texture2D(tNo,vU*.8+vec2(0.,-uT*.5)).r;col=vec3(1.,.32,.06)*(f*3.)*.9;
  #endif
  float fe=1.-exp(-uFog.w*dist);col=mix(col,uFog.rgb,fe);gl_FragColor=vec4(col,1.);return;
 #endif
 vec4 tx;vec3 nt;
 #ifdef TRIP
 vec3 tw=pow(abs(normalize(vRN)),vec3(5.));tw/=tw.x+tw.y+tw.z;vec2 ux=vR.zy/uScl,uy=vR.xz/uScl,uz=vR.xy/uScl;vec3 nx=texture2D(tN,ux).rgb,ny=texture2D(tN,uy).rgb,nz=texture2D(tN,uz).rgb;tx=texture2D(tA,ux)*tw.x+texture2D(tA,uy)*tw.y+texture2D(tA,uz)*tw.z;nt=nx*tw.x+ny*tw.y+nz*tw.z;tx.a=1.;
 #else
 tx=texture2D(tA,vU);nt=texture2D(tN,vU).rgb;
 #endif
 #ifdef CUT
 if(tx.a<.35)discard;
 #endif
 vec3 al=pow(tx.rgb,vec3(2.2))*uTint;float ro=clamp(nt.b*uRgh,.05,1.);
 /* bumps, axes from screen derivatives */
 vec3 dp1=dFdx(P),dp2=dFdy(P);vec3 p2=cross(dp2,N),p1=cross(N,dp1);
 #ifdef TRIP
 al*=vA*1.4;vec3 N0=N;N=vec3(0.);{vec2 a=dFdx(ux),b=dFdy(ux);N+=tw.x*pert(N0,p1,p2,a,b,nx);a=dFdx(uy);b=dFdy(uy);N+=tw.y*pert(N0,p1,p2,a,b,ny);a=dFdx(uz);b=dFdy(uz);N+=tw.z*pert(N0,p1,p2,a,b,nz);}N=normalize(N);
 #else
 N=pert(N,p1,p2,dFdx(vU),dFdy(vU),nt);
 #endif
 /* uneven dirt over large areas, so repeats do not show */
 vec3 an=abs(Ng);vec2 wq=an.y>.5?P.xz:(an.x>.5?P.zy+Ng.x*3.7:P.xy+Ng.z*5.3);
 #ifdef TRIP
 wq=vR.xy*2.;
 #endif
 float g1=texture2D(tNo,wq*.13).r,g2=texture2D(tNo,wq*.43+.3).r;al*=.62+.76*mix(g1,g2,.4);ro=clamp(ro+(g2-.5)*.25,.05,1.);
 float em=0.;
 if(uBurn>0.){float b=texture2D(tNo,wq*.21+.17).r*.7+g2*.3+(P.y*.09)-.12;float c=smoothstep(1.-uBurn*.75,1.02-uBurn*.62,b+.22);float e=smoothstep(.0,.07,c)*smoothstep(.22,.07,c);al=mix(al,al*.22+.006,c);ro=mix(ro,.95,c);em=e*smoothstep(.42,.7,texture2D(tNo,wq*1.3+uT*.05).r)*smoothstep(.45,.9,uBurn);}
 if(uBleed>0.&&an.y<.5){float d=texture2D(tNo,vec2(wq.x*.9,.1)).r*1.5+texture2D(tNo,vec2(wq.x*3.1,.6)).r*.5;float y=2.75-uBleed*2.9*d;float w=smoothstep(.0,.03,P.y-y)*smoothstep(.56,.64,texture2D(tNo,vec2(wq.x*1.7,wq.y*.05)).r+.06);al=mix(al,vec3(.10,.004,.004),w*.93);ro=mix(ro,.12,w);}
 float dk=dark(P);vec3 ba,bb;
 #if defined(LMAP)
  vec3 a=texture2D(lA,vU2).rgb,b=texture2D(lB,vU2).rgb;ba=a*a*uMx.x;bb=b*b*uMx.y;
 #elif defined(DYN)
  ba=cube(N)*1.7;bb=vec3(0.);
 #else
  ba=vA*uMx.x;bb=vB*uMx.y;
 #endif
 #ifndef DYN
 ba*=uA*dk;if(uRed>0.)ba=mix(ba,vec3(dot(ba,vec3(.8)),0.,0.),uRed);bb*=uB;
 #endif
 vec3 base=ba+bb;float bl=dot(base,vec3(.34));
 /* real direction of the nearest lamps: bumps and highlights on top of the stored light */
 float s0=0.,s1=0.;vec3 sp=vec3(0.);float f0=mix(.04,.5,uSpec);
 for(int i=0;i<${NL};i++){if(uLP[i].w<=0.)break;vec3 L=uLP[i].xyz-P;float d2=dot(L,L)+.02;L*=inversesqrt(d2);float I=dot(uLC[i],vec3(.34))/d2;s0+=I*max(dot(Ng,L),0.);s1+=I*max(dot(N,L),0.);sp+=uLC[i]/d2*ggx(N,Vd,L,max(ro,.12),f0);}
 float oc=clamp(bl/(s0*.8+1e-4),0.,1.);
 #ifndef DYN
 float am=bl*.45+1e-4;base*=clamp((s1*oc+am)/(s0*oc+am),.35,1.8);
 #endif
 vec3 sc=mix(vec3(1.),al*2.2+.1,uSpec);vec3 c=al*base*(1.-uSpec*.6)+sp*3.1416*oc*sc;
 c+=sc*base*(1.-ro)*(1.-ro)*(.10+.5*uSpec)*(.3+.7*pow(1.-max(dot(N,Vd),0.),4.));
 /* torch */
 {vec3 L=uFP-P;float d2=dot(L,L);float d=sqrt(d2);L/=d;float k=cone(dot(-L,uFD));if(k>.002&&dot(uFC,vec3(1.))>.001){float s=torchSh(P+Ng*.012);k*=s/(1.+d2*.16)*smoothstep(26.,12.,d);float nl=max(dot(N,L),0.);c+=uFC*k*(al*nl*(1.-uSpec*.6)+sc*ggx(N,Vd,L,max(ro,.10),f0)*1.6);}}
 for(int i=0;i<4;i++){if(uP[i].w<=0.)continue;vec3 L=uP[i].xyz-P;float d2=dot(L,L);float w=clamp(1.-d2/(uP[i].w*uP[i].w),0.,1.);if(w<=0.)continue;L*=inversesqrt(d2);float nl=max(dot(N,L)*.75+.25,0.);vec3 I=uPC[i]*w*w/(d2+.15);c+=I*(al*nl+sc*ggx(N,Vd,L,max(ro,.15),f0));}
 #ifdef FLOORR
  if(uRF>0.&&Ng.y>.5){vec2 q=vS.xy/vS.w*.5+.5;q+=N.xz*.05;float bt=ro*ro*.05;vec3 r=vec3(0.);for(int i=0;i<8;i++){float a=float(i)*2.4+g2*6.;r+=textureLod(tRF,clamp(q+vec2(cos(a),sin(a)*1.6)*bt*sqrt(float(i)/8.),.002,.998),0.).rgb;}float F=.045+.75*pow(1.-max(dot(Vd,Ng),0.),4.);c+=r/8.*F*(1.-ro)*(1.-ro)*uRF*1.5;}
 #endif
 #ifdef MIRR
  if(uRMn.w>0.&&dot(Ng,uRMn.xyz)>.95){vec2 q=vS.xy/vS.w*.5+.5;float d=smoothstep(.35,.8,g1);c=mix(texture2D(tRM,q+(g2-.5)*.003).rgb*vec3(.80,.84,.80),c,.10+.35*d);}else c=al*base*.5+vec3(.004);
 #endif
 #ifdef WATER
  c=vec3(.002,.004,.004)+sp*6.+base*.05;{vec3 L=normalize(uFP-P);c+=uFC*cone(dot(-L,uFD))*ggx(normalize(N+(vec3(texture2D(tNo,P.xz*2.+uT*.03).r,1.,texture2D(tNo,P.zx*2.-uT*.03).r)-.5)*.1),Vd,L,.12,.04)*.5;}
 #endif
 c+=vec3(1.,.20,.03)*em*1.5;c*=1.-uBlk;
 float fg=1.-exp(-uFog.w*dist);c=mix(c,uFog.rgb*(.5+bl*3.),fg);
 c=max(min(c,vec3(120.)),vec3(0.));if(any(isnan(c)))c=vec3(0.);gl_FragColor=vec4(c,1.);}`;
const black1=new T.DataTexture(new Uint8Array([0,0,0,255]),1,1);black1.needsUpdate=true;const flatN=new T.DataTexture(new Uint8Array([128,128,140,255]),1,1);flatN.needsUpdate=true;const white1=new T.DataTexture(new Uint8Array([255,255,255,255]),1,1);white1.needsUpdate=true;
const MATS={},TEXS={};/* spec: how metallic */
const MP={brass:[.95,1],metal:[.5,1],marble:[.0,.9],glass:[.3,.25],white:[0,.9],mirror:[1,.2],black:[.05,1],uniform:[0,1],wood:[.02,1],tile:[0,1]};
const EM={glow:1,glowb:2,night:3,screen:4,fireglow:5};
function surface(name,o={}){const p=MP[name]||[0,1],d={};if(name=='marbleb')o={...o,bump:.25};if(EM[name])d.EMIT=EM[name];if(o.lm)d.LMAP=1;if(o.dyn)d.DYN=1;if(name=='marble'||name=='concf'||name=='tilef')d.FLOORR=1;if(name=='mirror')d.MIRR=1;if(name=='water')d.WATER=1;if(o.cut)d.CUT=1;if(o.trip)d.TRIP=1;const t=TEXS[name]||{};
 const m=new T.ShaderMaterial({defines:d,uniforms:{...U,lA:o.lA||uv_(black1),lB:o.lB||uv_(black1),tA:uv_(o.map||t.a||white1),tN:uv_(t.n||flatN),uSpec:uv_(p[0]),uRgh:uv_(p[1]*(o.rough||1)),uBump:uv_(o.bump===undefined?1:o.bump),uEm:uv_(0),uScl:uv_(o.scl||1),uBlk:uv_(0),uTint:uv_(new T.Color(...(o.tint||(name=='glass'?[.25,.25,.25]:name=='mirror'?[.3,.32,.32]:[1,1,1])))),uAmb:uv_([0,1,2,3,4,5].map(()=>V3()))},vertexShader:VS,fragmentShader:FS,side:o.side||T.DoubleSide});if(o.polyOff){m.polygonOffset=true;m.polygonOffsetFactor=-2;m.polygonOffsetUnits=-2}return m}
async function loadTextures(gl){const a=await loadAsset('textures');await Promise.all(Object.entries(a.h).map(async([k,v])=>{const mk=async b=>{const t=new T.Texture(await image(b));t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;gl.initTexture(t);return t};TEXS[k]={a:await mk(v[0]),n:v[1]?await mk(v[1]):null}}));delete _as.textures}
const depthMat=new T.ShaderMaterial({vertexShader:`#include <skinning_pars_vertex>
void main(){vec3 transformed=position;
#ifdef USE_SKINNING
#include <skinbase_vertex>
#include <skinning_vertex>
#endif
gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(transformed,1.);}`,fragmentShader:'void main(){gl_FragColor=vec4(1.);}',side:T.DoubleSide});
function makeGfx(canvas){
 const gl=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',stencil:false});gl.outputColorSpace=T.LinearSRGBColorSpace;gl.toneMapping=T.NoToneMapping;gl.autoClear=false;gl.setClearColor(0,1);
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(72,1,.045,90);scene.matrixWorldAutoUpdate=true;
 const SR=1536,sh=new T.WebGLRenderTarget(SR,SR,{minFilter:T.NearestFilter,magFilter:T.NearestFilter});sh.depthTexture=new T.DepthTexture(SR,SR,T.UnsignedIntType);sh.depthTexture.compareFunction=T.LessEqualCompare;sh.depthTexture.minFilter=sh.depthTexture.magFilter=T.LinearFilter;U.tSh.value=sh.depthTexture;gl.setRenderTarget(sh);gl.clear();gl.setRenderTarget(null);const fc=new T.PerspectiveCamera(74,1,.12,30),BM=new T.Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1);
 const oc=new T.OrthographicCamera(-1,1,1,-1,0,1),qs=new T.Scene(),q=new T.Mesh(new T.PlaneGeometry(2,2));q.frustumCulled=false;qs.add(q);const QV='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';const mk=(u,f)=>new T.ShaderMaterial({uniforms:u,vertexShader:QV,fragmentShader:'precision highp float;varying vec2 v;\n'+f,depthTest:false,depthWrite:false}),draw=(m,t)=>{q.material=m;gl.setRenderTarget(t);gl.render(qs,oc)};const u=()=>uv_(null),v2=()=>uv_(new T.Vector2());
 const cU={tD:u(),nf:v2(),tf:v2()},DEP='uniform highp sampler2D tD;uniform vec2 nf,tf;float lz(vec2 p){float d=texture2D(tD,p).x;return nf.x*nf.y/(nf.y-d*(nf.y-nf.x));}';
 const mAO=mk({...cU,px:v2()},DEP+`uniform vec2 px;vec3 Q(vec2 p){float z=lz(p);return vec3((p*2.-1.)*tf*z,z);}void main(){vec3 p=Q(v);if(p.z>40.){gl_FragColor=vec4(1.);return;}vec3 a=Q(v+vec2(px.x,0.))-p,b=p-Q(v-vec2(px.x,0.)),c=Q(v+vec2(0.,px.y))-p,d=p-Q(v-vec2(0.,px.y));vec3 n=normalize(cross(abs(c.z)<abs(d.z)?c:d,abs(a.z)<abs(b.z)?a:b));ivec2 pc=ivec2(gl_FragCoord.xy)&3;int b4=((pc.x^pc.y)&1)*8+(pc.y&1)*4+(((pc.x^pc.y)>>1)&1)*2+((pc.y>>1)&1);float r0=float(b4)/16.*6.283,o=0.,rd=.30;for(int i=0;i<14;i++){float f=(float(i)+.5)/14.,an=r0+float(i)*2.3999;vec2 q=v+vec2(cos(an),sin(an))*sqrt(f)*min(vec2(.12),rd/(p.z*tf)*.5);vec3 s=Q(q)-p;float l=length(s);o+=max(dot(s/max(l,1e-4),n)-.1,0.)*smoothstep(rd*1.6,0.,l);}gl_FragColor=vec4(clamp(1.-o/14.*2.4,0.,1.));}`);
 const uIV=uv_(new T.Matrix4()),uCF=uv_(V3()),uHz=uv_(1);
 const mVol=new T.ShaderMaterial({uniforms:{...U,...cU,uIV,uCF,uHz},vertexShader:QV,depthTest:false,depthWrite:false,fragmentShader:'precision highp float;varying vec2 v;uniform sampler2D tNo;uniform float uA,uRed,uHz;uniform mat4 uIV;uniform vec3 uCF;'+DEP+LIGHT+`
 void main(){float z=lz(v);vec4 f=uIV*vec4(v*2.-1.,1.,1.);vec3 d=normalize(f.xyz/f.w-uEye);float L=min(z/max(dot(d,uCF),.2),24.);vec3 o=vec3(0.);
  /* halo of every lamp, exact integral along the view ray */for(int i=0;i<${NL};i++){if(uLP[i].w<=0.)break;vec3 q=uLP[i].xyz-uEye;float b=dot(q,d),h=sqrt(max(dot(q,q)-b*b,2e-3));o+=uLC[i]*(atan((L-b)/h)+atan(b/h))/h;}
  for(int i=0;i<4;i++){if(uP[i].w<=0.||i==0)continue;vec3 q=uP[i].xyz-uEye;float b=dot(q,d),h=sqrt(max(dot(q,q)-b*b,4e-3));o+=uPC[i]*.5*(atan((L-b)/h)+atan(b/h))/h;}
  o*=.0042;
  if(dot(uFC,vec3(1.))>.001){ivec2 pc=ivec2(gl_FragCoord.xy)&3;int b=((pc.x^pc.y)&1)*8+(pc.y&1)*4+(((pc.x^pc.y)>>1)&1)*2+((pc.y>>1)&1);float j=(float(b)+fract(uT*7.))/16.;j=fract(j);float s=0.,M=min(L,13.);for(int i=0;i<18;i++){float k=(float(i)+j)/18.;k*=k;vec3 P=uEye+d*M*k;vec3 l=P-uFP;float r=length(l);float c=cone(dot(l/max(r,1e-3),uFD));if(c<.01)continue;float n=textureLod(tNo,P.xz*.35+vec2(uT*.012,P.y*.4),0.).r;s+=c*torchSh(P)/(1.+r*r*.16)*sqrt(k)*2.*M/18.*(.35+n*n*2.4)*smoothstep(.15,.9,r);}o+=uFC*s*.0052;}
  gl_FragColor=vec4(o*uHz,1.);}`});
 const mPre=mk({t:u(),px:v2()},'uniform sampler2D t;uniform vec2 px;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec3 s=max(min(texture2D(t,v+px*(vec2(i&1,i>>1)*2.-1.)).rgb,vec3(30.)),vec3(0.));if(any(isnan(s)))s=vec3(0.);c+=s/(1.+max(s.r,max(s.g,s.b))*.25);}gl_FragColor=vec4(c*.25,1.);}');
 const mDn=mk({t:u(),px:v2()},'uniform sampler2D t;uniform vec2 px;void main(){vec3 c=texture2D(t,v).rgb*4.;for(int i=0;i<4;i++)c+=texture2D(t,v+px*(vec2(i&1,i>>1)*2.-1.)).rgb;gl_FragColor=vec4(c/8.,1.);}');
 const mUp=mk({t:u(),b:u(),px:v2()},'uniform sampler2D t,b;uniform vec2 px;void main(){vec3 c=vec3(0.);for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)c+=texture2D(t,v+px*vec2(i,j)).rgb*(i==0?2.:1.)*(j==0?2.:1.);gl_FragColor=vec4(mix(texture2D(b,v).rgb,c/16.,.6),1.);}');
 const mAd=mk({t:u(),p:u(),a:uv_(1)},'uniform sampler2D t,p;uniform float a;void main(){float s=0.,w=0.;for(int i=0;i<8;i++)for(int j=0;j<6;j++){vec2 q=(vec2(i,j)+.5)/vec2(8.,6.);float k=exp(-dot(q-.5,q-.5)*4.);s+=k*log(max(dot(texture2D(t,q).rgb,vec3(.3,.59,.11)),.003));w+=k;}float o=texture2D(p,vec2(.5)).r,n=exp(s/w);if(!(n>0.&&n<1e4))n=.05;if(!(o>0.&&o<1e4))o=n;gl_FragColor=vec4(mix(o,n,a));}');
 const fx={ex:uv_(1),br:uv_(1),fade:uv_(1),hurt:uv_(0),warp:uv_(0),tm:U.uT,gr:uv_(1),sat:uv_(1),flash:uv_(0),ao_:uv_(1),eyes:uv_(0)};
 const mF=mk({...cU,t:u(),a:u(),b:u(),vl:u(),ad:u(),px:v2(),vp:v2(),...fx},DEP+`uniform sampler2D t,a,b,vl,ad;uniform vec2 px,vp;uniform float ex,br,fade,hurt,warp,tm,gr,sat,flash,ao_,eyes;
 float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
 vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
 void main(){vec2 d=v-.5;float r2=dot(d,d);vec2 uv=v;if(warp>0.){uv+=vec2(sin(v.y*23.+tm*3.1),cos(v.x*19.+tm*2.7))*.0035*warp;float g=step(.985-.03*warp,h(vec2(floor(v.y*60.),floor(tm*18.))));uv.x+=g*warp*.02*(h(vec2(floor(tm*18.),3.))-.5);}vec2 o=d*r2*(.010+.05*warp);vec3 c=vec3(texture2D(t,uv+o).r,texture2D(t,uv).g,texture2D(t,uv-o).b);float z=lz(uv);
  if(ao_>.5){float s=0.,w=0.;for(int i=0;i<4;i++)for(int j=0;j<4;j++){vec2 p=uv+px*(vec2(i,j)-1.5)*1.5;float g=exp(-abs(lz(p)-z)*6.);s+=texture2D(a,p).r*g;w+=g;}c*=mix(1.,s/max(w,1e-3),.75);}
  vec3 f=vec3(0.);for(int i=0;i<4;i++)for(int j=0;j<4;j++)f+=texture2D(vl,uv+vp*(vec2(i,j)-1.5)).rgb;c+=f/16.;
  vec3 g=texture2D(b,uv).rgb;g=g/max(1.-max(g.r,max(g.g,g.b))*.23,.2);c=mix(c,g,.10);
  float av=texture2D(ad,vec2(.5)).r;c*=ex*clamp(.10/max(av*ex,.0005),.55,1.9);c*=1.-r2*(.95+hurt*1.2);
  float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,sat*mix(.72,1.04,smoothstep(.0,.12,l)));c=mix(c,c*vec3(.86,1.,1.10),smoothstep(.10,.0,l)*.6);
  c=aces(c*.85);c=pow(c,vec3(1./(2.2*br)));
  float n=h(gl_FragCoord.xy+fract(tm)*vec2(531.,317.))-.5;c+=n*.055*gr*(1.-.6*sqrt(clamp(l,0.,1.)));
  c=mix(c,vec3(.30,.0,.0)*c.r*2.,clamp(hurt*smoothstep(.05,.45,r2)*.9,0.,1.));c=mix(c,vec3(1.),flash);
  if(eyes>0.){float e=abs(d.y)*2./(max(.001,(1.-eyes))*(1.1-.9*d.x*d.x));c*=smoothstep(1.05,.8,e);}
  gl_FragColor=vec4(c*fade,1.);}`);
 let rt,ao,vol,bl=[],up=[],rf,rm,W=0,H=0,hq=2;const hf={type:T.HalfFloatType,depthBuffer:false};let aa=[new T.WebGLRenderTarget(1,1,hf),new T.WebGLRenderTarget(1,1,hf)],first=3;
 const rc=new T.PerspectiveCamera();
 function reflect(target,n,d){/* plane n.p=d */const M=new T.Matrix4().set(1-2*n.x*n.x,-2*n.x*n.y,-2*n.x*n.z,2*d*n.x,-2*n.x*n.y,1-2*n.y*n.y,-2*n.y*n.z,2*d*n.y,-2*n.x*n.z,-2*n.y*n.z,1-2*n.z*n.z,2*d*n.z,0,0,0,1);rc.projectionMatrix.copy(cam.projectionMatrix);rc.matrixAutoUpdate=false;rc.matrixWorldAutoUpdate=false;rc.matrixWorld.multiplyMatrices(M,cam.matrixWorld);
  /* three renders with winding, everything is double sided so mirrored winding is fine */rc.matrixWorldInverse.copy(rc.matrixWorld).invert();rc.projectionMatrixInverse.copy(cam.projectionMatrixInverse);const e=U.uEye.value.clone();U.uEye.value.setFromMatrixPosition(rc.matrixWorld);U.uClip.value.set(n.x,n.y,n.z,-d-.004);const a=U.uRF.value,b=U.uRMn.value.w;U.uRF.value=0;U.uRMn.value.w=0;const ta=U.tRF.value,tb=U.tRM.value;U.tRF.value=U.tRM.value=black1;U.uFlip.value=-1;gl.setRenderTarget(target);gl.clear();gl.render(scene,rc);U.uFlip.value=1;U.uRF.value=a;U.uRMn.value.w=b;U.tRF.value=ta;U.tRM.value=tb;U.uClip.value.set(0,0,0,1);U.uEye.value.copy(e)}
 return{gl,scene,cam,fx,uHz,hideInRefl:[],size(w,h,ql){W=w;H=h;hq=ql;[rt,ao,vol,rf,rm,...bl,...up].forEach(x=>x&&x.dispose());rt=new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,samples:ql>1?4:ql?2:0});rt.depthTexture=new T.DepthTexture(w,h,T.UnsignedIntType);const h_=k=>new T.WebGLRenderTarget(Math.max(2,w/k|0),Math.max(2,h/k|0),hf);ao=h_(ql>1?1.5:2);vol=h_(ql>1?2:3);bl=[2,4,8,16,32,64].map(h_);up=[2,4,8,16,32].map(h_);const hr=()=>new T.WebGLRenderTarget(w/2|0,h/2|0,{type:T.HalfFloatType});rf=hr();rm=hr();U.tRF.value=rf.texture;U.tRM.value=rm.texture;fx.ao_.value=ql?1:0},
 reset(){first=3},
 render(o){const c=cam;c.updateMatrixWorld();U.uEye.value.setFromMatrixPosition(c.matrixWorld);U.uRes.value.set(W,H);
  const torch=U.uFC.value.x>.001;if(torch&&U.uSh.value>.5){fc.position.copy(U.uFP.value);fc.up.set(0,1,0);if(Math.abs(U.uFD.value.y)>.97)fc.up.set(1,0,0);fc.lookAt(V3().copy(U.uFP.value).add(U.uFD.value));fc.updateMatrixWorld();U.uFM.value.copy(BM).multiply(fc.projectionMatrix).multiply(fc.matrixWorldInverse);scene.overrideMaterial=depthMat;for(const m of o.noShadow||[])if(m){m._v=m.visible;m.visible=false}gl.setRenderTarget(sh);gl.clear();gl.render(scene,fc);scene.overrideMaterial=null;for(const m of o.noShadow||[])if(m)m.visible=m._v}
  if(hq&&o.floorR){U.uRF.value=o.floorR;for(const m of this.hideInRefl)m.visible=false;reflect(rf,V3(0,1,0),0);for(const m of this.hideInRefl)m.visible=true}else U.uRF.value=0;
  if(hq&&o.mirror){const n=o.mirror.n;U.uRMn.value.set(n.x,n.y,n.z,1);if(o.body)o.body.visible=true;for(const m of this.hideInRefl)m.visible=false;reflect(rm,n,o.mirror.d);if(o.body)o.body.visible=false;for(const m of this.hideInRefl)m.visible=true;U.uRMn.value.w=1}else U.uRMn.value.w=0;
  gl.setRenderTarget(rt);gl.clear();gl.render(scene,c);const tf=Math.tan(c.fov*PI/360);cU.nf.value.set(c.near,c.far);cU.tf.value.set(tf*c.aspect,tf);cU.tD.value=rt.depthTexture;if(hq){mAO.uniforms.px.value.set(1/W,1/H);draw(mAO,ao)}
  uIV.value.copy(c.matrixWorld).multiply(c.projectionMatrixInverse);c.getWorldDirection(uCF.value);draw(mVol,vol);
  mPre.uniforms.t.value=rt.texture;mPre.uniforms.px.value.set(.5/W,.5/H);draw(mPre,bl[0]);for(let i=1;i<6;i++){mDn.uniforms.t.value=bl[i-1].texture;mDn.uniforms.px.value.set(1/bl[i-1].width,1/bl[i-1].height);draw(mDn,bl[i])}let s=bl[5];for(let i=4;i>=0;i--){mUp.uniforms.t.value=s.texture;mUp.uniforms.b.value=bl[i].texture;mUp.uniforms.px.value.set(1/s.width,1/s.height);draw(mUp,up[i]);s=up[i]}
  mAd.uniforms.t.value=bl[4].texture;mAd.uniforms.p.value=aa[0].texture;mAd.uniforms.a.value=first>0?1:1-Math.exp(-o.dt*1.4);draw(mAd,aa[1]);aa.reverse();first--;
  const F=mF.uniforms;F.t.value=rt.texture;F.a.value=ao.texture;F.b.value=up[0].texture;F.vl.value=vol.texture;F.ad.value=aa[0].texture;F.px.value.set(1/ao.width,1/ao.height);F.vp.value.set(1/vol.width,1/vol.height);draw(mF,null)}}}
