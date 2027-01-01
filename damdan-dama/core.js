'use strict';
const $=i=>document.getElementById(i),PI=Math.PI,TAU=PI*2;
const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,mix=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)},damp=(a,b,k,dt)=>mix(a,b,1-Math.exp(-k*dt)),toward=(a,b,d)=>a<b?Math.min(b,a+d):Math.max(b,a-d);
const angd=(a,b)=>{let d=(b-a)%TAU;return d>PI?d-TAU:d<-PI?d+TAU:d};
const rng=s=>{s>>>=0;const f=()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296};f.r=(a,b)=>a+(b-a)*f();f.p=a=>a[Math.floor(f()*a.length)];f.c=p=>f()<p;return f};
const V3=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),uv_=v=>({value:v});
/* light moods: zenith, horizon, glow, sun, elevation, azimuth, night, exposure, haze */
const MOOD={
noon:[[.060,.215,.60],[.50,.70,.88],[.30,.28,.22],[3.9,3.55,3.05],44,38,0,1,.0010],
gold:[[.095,.20,.47],[.86,.56,.36],[1.0,.50,.18],[4.5,2.75,1.45],17,44,.12,.98,.0014],
night:[[.007,.016,.052],[.030,.055,.11],[.02,.03,.05],[.24,.35,.58],42,-30,1,1,.0018],
dawn:[[.16,.27,.56],[.95,.62,.58],[.8,.4,.3],[3.5,2.2,1.65],15,-46,.15,1.0,.0015]};
const DIM=[44,14,44],CELL=1.6;
const U={uT:uv_(0),uSun:uv_(V3(0,1,0)),uSunC:uv_(V3()),uZen:uv_(V3()),uHor:uv_(V3()),uGlow:uv_(V3()),uNight:uv_(0),uHaze:uv_(.001),uEye:uv_(V3()),uMe:uv_(V3()),
 tN:uv_(null),tBox:uv_(null),tGrp:uv_(null),nGrp:uv_(0),gi0:uv_(null),gi1:uv_(null),gi2:uv_(null),uOrg:uv_(V3()),
 sh0:uv_(null),sh1:uv_(null),sh2:uv_(null),sm0:uv_(new T.Matrix4()),sm1:uv_(new T.Matrix4()),sm2:uv_(new T.Matrix4()),
 uLP:uv_([...Array(6)].map(()=>new T.Vector4(0,-999,0,1))),uLC:uv_([...Array(6)].map(()=>V3())),uLA:uv_([...Array(6)].map(()=>V3())),uLB:uv_([...Array(6)].map(()=>V3())),uRT:uv_(1),uRA:uv_([V3(0,-999),V3(0,-999)]),uRB:uv_([V3(0,-999),V3(0,-999)])};
const mood={exp:1,cur:null};
function setMood(a,b,t){const A=MOOD[a],B=MOOD[b],v=(u,i)=>u.value.set(mix(A[i][0],B[i][0],t),mix(A[i][1],B[i][1],t),mix(A[i][2],B[i][2],t));v(U.uZen,0);v(U.uHor,1);v(U.uGlow,2);v(U.uSunC,3);const e=mix(A[4],B[4],t)*PI/180,z=mix(A[5],B[5],t)*PI/180;U.uSun.value.set(Math.sin(z)*Math.cos(e),Math.sin(e),-Math.cos(z)*Math.cos(e));U.uNight.value=mix(A[6],B[6],t);mood.exp=mix(A[7],B[7],t);U.uHaze.value=mix(A[8],B[8],t)}
/* one tiling noise picture, used by every surface: soft clouds, fine grain, streaks, cells */
function noiseTex(){const N=512,d=new Uint8Array(N*N*4),r=rng(9),lat=n=>{const a=new Float32Array(n*n);for(let i=0;i<a.length;i++)a[i]=r();return a};const samp=(a,n,m,x,y)=>{x*=n;y*=m;const i=Math.floor(x),j=Math.floor(y);let f=x-i,g=y-j;f=f*f*(3-2*f);g=g*g*(3-2*g);const q=(i,j)=>a[(j%n)*n%(n*n)+i%n];return mix(mix(q(i,j),q(i+1,j),f),mix(q(i,j+1),q(i+1,j+1),f),g)};
 const L=[4,8,16,32,64,128].map(n=>[n,lat(n)]),pts=[...Array(196)].map((_,i)=>[(i%14+r())/14,(Math.floor(i/14)+r())/14]);
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){const u=x/N,v=y/N,o=(y*N+x)*4;let c=0,w=.5;for(let k=0;k<5;k++){c+=w*samp(L[k][1],L[k][0],L[k][0],u,v);w*=.55}c/=1.06;
  const g=.5*samp(L[5][1],128,128,u,v)+.5*r();const s=.6*samp(L[4][1],64,4,u,v)+.4*samp(L[5][1],128,8,u,v);let a=9,b=9;const ci=Math.floor(u*14),cj=Math.floor(v*14);for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){const p=pts[((cj+j+14)%14)*14+(ci+i+14)%14];let dx=Math.abs(p[0]-u),dy=Math.abs(p[1]-v);dx=Math.min(dx,1-dx);dy=Math.min(dy,1-dy);const q=Math.hypot(dx,dy)*14;if(q<a){b=a;a=q}else if(q<b)b=q}
  d[o]=clamp(c*1.5-.25)*255;d[o+1]=g*255;d[o+2]=clamp(s)*255;d[o+3]=clamp(b-a)*255}
 const t=new T.DataTexture(d,N,N);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;return t}
const GL=`
precision highp float;precision highp int;precision highp sampler2D;precision highp sampler2DShadow;
uniform vec3 uSun,uSunC,uZen,uHor,uGlow,uEye,uMe,uOrg;uniform float uT,uNight,uHaze,uRT;
uniform sampler2D tN,tBox,tGrp,gi0,gi1,gi2;uniform int nGrp;uniform sampler2DShadow sh0,sh1,sh2;uniform mat4 sm0,sm1,sm2;
uniform vec4 uLP[6];uniform vec3 uLC[6],uLA[6],uLB[6];
const ivec3 DIM=ivec3(${DIM});const float CELL=${CELL.toFixed(2)};
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 skyB(vec3 d){float h=max(d.y,0.);vec3 c=mix(uHor,uZen,1.-exp(-h*3.1));float s=max(dot(d,uSun),0.);return c+uGlow*(pow(s,5.)*.5*exp(-h*1.6)+pow(s,48.)*.6);}
vec3 skyC(vec3 d){vec3 c=skyB(d);if(d.y>.01){vec2 p=d.xz/(d.y+.22)*.16+vec2(uT*.0011,0.);float n=textureLod(tN,p*.55,0.).r*.62+textureLod(tN,p*1.7+.3,0.).r*.28+textureLod(tN,p*4.1,0.).r*.10;float n2=textureLod(tN,(p+normalize(uSun.xz+1e-4)*.022)*.55,0.).r*.62+textureLod(tN,(p+normalize(uSun.xz+1e-4)*.022)*1.7+.3,0.).r*.28;
 float a=smoothstep(.52,.80,n)*smoothstep(.02,.22,d.y);float lit=clamp(.55+(n-.06-n2)*3.2,0.,1.);float s=max(dot(d,uSun),0.);vec3 cl=mix(mix(uZen,uHor,.7),uSunC*.30+uHor*.45,lit)+uSunC*.22*pow(s,8.);c=mix(c,cl,a*.85);}return c;}
vec2 ib(vec3 ro,vec3 i,vec3 a,vec3 b){vec3 p=(a-ro)*i,q=(b-ro)*i,m=min(p,q),x=max(p,q);return vec2(max(max(m.x,m.y),m.z),min(min(x.x,x.y),x.z));}
ivec2 bx(int i){return ivec2((i&63)*3,i>>6);}
/* the city as boxes, walked group by group: used for bounced light and reflections */
bool trace(vec3 ro,vec3 rd,float tm,bool any_,out float t,out vec3 n,out int id){vec3 ird=1./(rd+vec3(equal(rd,vec3(0.)))*1e-6);t=tm;id=-1;n=vec3(0.);
 for(int g=0;g<nGrp;g++){vec4 a=texelFetch(tGrp,ivec2(0,g),0),b=texelFetch(tGrp,ivec2(1,g),0);vec2 r=ib(ro,ird,a.xyz,b.xyz);if(r.x>r.y||r.y<0.||r.x>t)continue;int s=int(a.w),e=s+int(b.w);
  for(int i=s;i<e;i++){ivec2 c=bx(i);vec4 p=texelFetch(tBox,c,0);vec3 q=texelFetch(tBox,c+ivec2(1,0),0).xyz;vec2 h=ib(ro,ird,p.xyz,q);if(h.x<=h.y&&h.x>0.&&h.x<t){t=h.x;id=i;if(any_)return true;}}}
 if(id<0)return false;ivec2 c=bx(id);vec3 a=texelFetch(tBox,c,0).xyz,b=texelFetch(tBox,c+ivec2(1,0),0).xyz;vec3 q=(ro+rd*t-(a+b)*.5)/((b-a)*.5);vec3 k=abs(q);n=k.x>k.y&&k.x>k.z?vec3(sign(q.x),0.,0.):k.y>k.z?vec3(0.,sign(q.y),0.):vec3(0.,0.,sign(q.z));return true;}
vec3 ambFar(vec3 N){vec3 s=mix(uHor,uZen,.45)*.95;s=mix(s,vec3(dot(s,vec3(.33))),.38);vec3 g=(uSunC*max(uSun.y,.25)*.45+s*.6)*.42;return mix(g,s,N.y*.5+.5);}
uniform vec3 uRA[2],uRB[2];bool rin(vec3 p,int r){return all(greaterThan(p,uRA[r]))&&all(lessThan(p,uRB[r]));}
vec3 giAt(vec3 P,vec3 N){vec3 q=(P+N*.4)/CELL-.5;ivec3 b=ivec3(floor(q)),og=ivec3(uOrg);vec3 f=q-vec3(b);vec3 o=vec3(0.);float w=0.;
 for(int k=0;k<8;k++){ivec3 j=ivec3(k&1,(k>>1)&1,k>>2),i=b+j,l=i-og;if(any(lessThan(l,ivec3(0)))||any(greaterThanEqual(l,DIM)))continue;ivec3 m=((i%DIM)+DIM)%DIM;ivec2 t=ivec2(m.x+m.y*DIM.x,m.z);vec4 A=texelFetch(gi0,t,0);if(A.x<0.)continue;
  vec3 d=normalize((vec3(i)+.5)*CELL-P);float wn=max(.03,(dot(d,N)+.45)/1.45);vec3 tr=mix(1.-f,f,vec3(j));float ww=wn*wn*(tr.x*tr.y*tr.z+.008);{vec3 c=(vec3(i)+.5)*CELL;for(int r=0;r<2;r++)if(rin(P+N*.06,r)!=rin(c,r))ww*=.012;}vec4 B=texelFetch(gi1,t,0),C=texelFetch(gi2,t,0);
  o+=ww*max(A.xyz+vec3(A.w,B.xy)*N.x+vec3(B.zw,C.x)*N.y+C.yzw*N.z,0.);w+=ww;}
 vec3 e=abs((P/CELL-vec3(og))/vec3(DIM)-.5)*2.;float fa=smoothstep(1.,.86,max(e.x,max(e.y,e.z)));vec3 am=ambFar(N);return w>1e-9?mix(am,o/w,fa):am;}
vec3 lamps(vec3 P,vec3 N){vec3 c=vec3(0.);for(int i=0;i<6;i++){if(any(lessThan(P,uLA[i]))||any(greaterThan(P,uLB[i])))continue;vec3 d=uLP[i].xyz-P;float l=length(d);float a=max(1.-pow(l/uLP[i].w,4.),0.);c+=uLC[i]*a*a/(l*l+.35)*max(dot(d/l,N)*.85+.15,0.);}return c;}
float gB=.022;
float shOne(sampler2DShadow s,vec3 p,float r,float an){float o=0.;for(int i=0;i<9;i++){float f=(float(i)+.5)/9.,a=an+float(i)*2.39996;o+=textureLod(s,vec3(p.xy+vec2(cos(a),sin(a))*sqrt(f)*r,p.z),0.);}return o/9.;}
float shadow(vec3 P,vec3 N,float an){vec3 a=(sm0*vec4(P+N*gB+uSun*(gB-.022),1.)).xyz;vec3 d=abs(a-.5);if(max(d.x,max(d.y,d.z))<.485)return shOne(sh0,a,.0011,an);a=(sm1*vec4(P+N*(gB+.048),1.)).xyz;d=abs(a-.5);if(max(d.x,max(d.y,d.z))<.485)return shOne(sh1,a,.0008,an);a=(sm2*vec4(P+N*.25,1.)).xyz;d=abs(a-.5);if(max(d.x,max(d.y,d.z))<.49)return shOne(sh2,a,.0006,an);return 1.;}
vec3 boxAlb(int id){return texelFetch(tBox,bx(id)+ivec2(2,0),0).rgb;}
vec3 hitLight(vec3 P,vec3 N,int id){vec4 c=texelFetch(tBox,bx(id)+ivec2(2,0),0);return c.rgb*(giAt(P,N)+lamps(P,N)+uSunC*max(dot(N,uSun),0.)*shadow(P,N,0.))+c.rgb*c.w;}
vec3 refl(vec3 P,vec3 N,vec3 r,float L){float t;vec3 n;int id;if(uRT>.5&&L<70.&&trace(P+N*.03,r,90.,false,t,n,id)){vec3 h=P+r*t;return mix(hitLight(h,n,id),skyB(vec3(r.x,.03,r.z)),1.-exp(-t*uHaze*1.5));}vec3 g=giAt(P,N);float vis=smoothstep(.16,.62,dot(g,vec3(.33))/max(dot(ambFar(vec3(0.,1.,0.)),vec3(.33)),1e-4));return mix(g,r.y>0.?skyC(r):skyB(vec3(r.x,.02,r.z))*.7,vis);}
vec3 haze(vec3 c,vec3 P){vec3 d=P-uEye;float L=length(d);d/=L;float f=1.-exp(-pow(L*uHaze*1.9,1.35));d.y=max(d.y,.015);return mix(c,skyB(normalize(d)),f*.96);}
struct Sf{vec3 a;float r;float m;vec3 e;float tr;float wrap;};
vec3 shade(vec3 P,vec3 N,Sf s){vec3 V=uEye-P;float L=length(V);V/=L;float an=6.2832*fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));float nl=dot(N,uSun);float sh=nl>-s.wrap-s.tr?shadow(P,N*sign(nl+1e-4),an):0.;
 vec3 df=s.a*(1.-s.m);vec3 c=df*(giAt(P,N)+lamps(P,N));vec3 su=uSunC*sh;c+=df*su*max((nl+s.wrap)/(1.+s.wrap),0.);if(s.tr>0.)c+=df*su*s.tr*max(-nl,0.);
 vec3 H=normalize(V+uSun);float nh=max(dot(N,H),0.),nv=max(dot(N,V),1e-3),a2=max(s.r*s.r,.003);a2*=a2;float D=a2/pow(nh*nh*(a2-1.)+1.,2.);vec3 F0=mix(vec3(.04),s.a,s.m);vec3 F=F0+(1.-F0)*pow(1.-max(dot(H,V),0.),5.);float k=s.r*s.r*.5+.01;c+=su*max(nl,0.)*min(D*.25/((nv*(1.-k)+k)*(max(nl,0.)*(1.-k)+k)),60.)*F*.35;
 vec3 Fv=F0+(max(vec3(1.-s.r),F0)-F0)*pow(1.-nv,5.);vec3 r=reflect(-V,N);if(s.r<.34||s.m>.5)c+=refl(P,N,normalize(r),L)*Fv*(1.-s.r*.6);else c+=mix(giAt(P,normalize(N+r)),skyB(vec3(r.x,abs(r.y),r.z)),.15)*Fv*(1.-s.r*.5);
 return haze(c+s.e,P);}
vec3 bump(vec3 P,vec3 N,float H,float L){vec3 sx=dFdx(P),sy=dFdy(P);vec3 a=cross(sy,N),b=cross(N,sx);float d=dot(sx,a);vec3 g=sign(d)*(dFdx(H)*a+dFdy(H)*b);float bd=abs(d);g*=min(1.,.45*bd/max(length(g),1e-12))*(1.-smoothstep(18.,55.,L));return normalize(bd*N-g);}
`;
function mkMat(vs,fs,o={}){return new T.ShaderMaterial({uniforms:{...U,...(o.u||{})},vertexShader:vs,fragmentShader:GL+(o.pre||'')+fs,side:o.side||T.FrontSide,...(o.x||{})})}
