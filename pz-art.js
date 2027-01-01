// PATIENT ZERO: the art layer. Contact shadows, light on the ground, weather, aftermath, lightning, comic panels.
// Everything here is only drawn. Nothing blocks, hurts, saves or changes a timer. game.js calls it through artFX.
// One ArtLayer per world, kept with the world, so blood and footprints are still there when you come back.
// Cyan and pink are left alone on purpose: they mean "counter now" and "scream coming".
'use strict';
(() => {
const hyp = Math.hypot, sat = v => clamp(+v || 0, 0, 1), smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, ease = (k, dt) => 1 - Math.exp(-k * dt);

/* ---------- what the map builders placed: cars, street windows, painted puddles ---------- */
let REC = null;
const hook = (n, f) => { const old = window[n]; if (typeof old === 'function') window[n] = f(old); }, _v = new V3(), _w = new V3();
const placed = (b, x, y, z) => { _v.set(x, y, z).applyMatrix4(b.base); const e = b.base.elements; return { x: _v.x, y: _v.y, z: _v.z, ry: Math.atan2(e[8], e[10]) }; };
hook('car', old => (b, x, z, ry, col, o = {}) => { if (REC) REC.cars.push({ x, z, ry, police: !!o.police, flat: !!o.flat }); return old(b, x, z, ry, col, o); });
hook('van', old => (b, x, z, ry) => { if (REC) REC.cars.push({ x, z, ry, van: 1 }); return old(b, x, z, ry); });
hook('fwin', old => (b, x, y, z, w, h, o = {}) => { if (REC) REC.wins.push({ ...placed(b, x, y, z), w, h, lit: !!o.lit }); return old(b, x, y, z, w, h, o); });
let GR = null; hook('puddle', old => (g, r, x, y, rx, ry, ...a) => { if (REC && GR) REC.puds.push({ x: GR[0] + x / 27, z: GR[1] + y / 27, rx: rx / 27, rz: ry / 27 }); return old(g, r, x, y, rx, ry, ...a); });
for (const n of ['cityGround', 'yardGround', 'wildGround']) hook(n, old => (r, X0, Z0, ...a) => { const was = GR; GR = n === 'cityGround' ? [X0 === undefined ? -36 : X0, Z0 === undefined ? -18 : Z0] : [X0, Z0]; try { return old(r, X0, Z0, ...a); } finally { GR = was; } });
const fill = f => (...a) => { const was = REC, w0 = a[0] && a[0].scene ? a[0] : null; REC = w0 ? (w0.rec || (w0.rec = { cars: [], wins: [], puds: [] })) : { cars: [], wins: [], puds: [] }; try { const w = f(...a); if (!w0 && w && w.scene) { const q = w.rec; w.rec = REC; if (q) for (const k in q) REC[k].push(...q[k]); } return w; } finally { REC = was; } };
for (const n of ['makeRural', 'makeCity', 'makeDistrict', 'makeHarbour', 'makeIsland', 'makeMetro', 'makeTarla', 'addBridge', 'extendCity', 'extendHarbour', 'extendIsland', 'raiseCity', 'raiseSquare', 'raiseHarbour', 'raiseIsland', 'addCityPlaces', 'addSquarePlaces', 'addIslandPlaces', 'dressCity', 'dressSquare', 'dressHarbour', 'dressIsland']) hook(n, fill);

/* ---------- shaders: every mark is one quad in a pool, so a whole street of marks is one draw ---------- */
const NOISE = `
float h1(float n){return fract(sin(n*12.9898)*43758.5453);}
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}`;
const OUT = `\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n#include <fog_fragment>\n`;
const QUAD_VS = `
#include <common>
#include <fog_pars_vertex>
attribute vec3 iPos;attribute vec4 iRot;attribute vec4 iCol;attribute vec4 iMeta;attribute vec4 iVel;attribute float iFlr;
uniform float uT;
varying vec2 vP;varying vec4 vC;varying float vKind,vSeed,vK;varying vec2 vS;
void main(){
  float age=uT-iMeta.z,k=iMeta.w>0.?age/iMeta.w:0.;
  vP=position.xy*2.;vC=iCol;vKind=iMeta.x;vSeed=iMeta.y;vK=k;vS=iRot.yz;
  vec4 mvPosition;
  if(iCol.a<.002||k>=1.||k<0.){gl_Position=vec4(2.,2.,2.,1.);return;}
  vec3 p=iPos+iVel.xyz*age;p.y-=.5*iVel.w*age*age;
  if(iVel.w>0.)p.y=max(p.y,iFlr+.03);
  vec2 q=position.xy*iRot.yz;float s=sin(iRot.x),c=cos(iRot.x),m=iRot.w;
  if(m<.5){p+=vec3(c,0.,-s)*q.x+vec3(s,0.,c)*q.y;mvPosition=viewMatrix*vec4(p,1.);}
  else if(m<1.5){mvPosition=viewMatrix*vec4(p,1.);mvPosition.xy+=vec2(c*q.x-s*q.y,s*q.x+c*q.y);}
  else if(m<2.5){p+=vec3(c,0.,-s)*q.x+vec3(0.,1.,0.)*q.y;mvPosition=viewMatrix*vec4(p,1.);}
  else{mvPosition=viewMatrix*vec4(p,1.);vec3 v=(viewMatrix*vec4(iVel.xyz-vec3(0.,iVel.w*age,0.),0.)).xyz;
    vec2 d=normalize(v.xy+vec2(1e-4));mvPosition.xy+=d*q.y+vec2(-d.y,d.x)*q.x;}
  gl_Position=projectionMatrix*mvPosition;
  #include <fog_vertex>
}`;
const QUAD_HEAD = `
#include <common>
#include <fog_pars_fragment>
uniform float uT,uRain,uPolice,uPulse,uFade,uWet;uniform vec3 uSky;
varying vec2 vP;varying vec4 vC;varying float vKind,vSeed,vK;varying vec2 vS;
${NOISE}
float ell(vec2 p,vec2 c,vec2 r){return length((p-c)/r);}
float seg(vec2 p,vec2 a,vec2 b){vec2 d=b-a;return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.));}
void main(){vec2 p=vP;float r=length(p),a=0.,an=atan(p.y,p.x);vec3 c=vC.rgb;int K=int(vKind+.5);vec2 w=p*vS*.5;
`;
const QUAD_END = `a*=vC.a*uFade;if(a<.004)discard;gl_FragColor=vec4(c,a);${OUT}}`;
const INK_FS = QUAD_HEAD + `
if(K==0){a=smoothstep(1.,.5,r);a=a*.7+.3*step(r,.72);}
else if(K==18){vec2 h=vS*.5,q=abs(w)-(h-.34);float d=length(max(q,0.))+min(max(q.x,q.y),0.);a=smoothstep(.34,-.06,d);a=a*.75+.25*step(d,.08);}
else if(K==19){float n=vn(p*3.+vSeed*9.),e=smoothstep(1.,.25,r+n*.35);a=e*(.5+.5*step(.4,vn(p*7.+vSeed*20.)));}
else if(K==1){float d=min(ell(p,vec2(0.,.3),vec2(.55,.6)),ell(p,vec2(0.,-.62),vec2(.42,.32)));a=step(d,1.)*(.7+.3*step(.4,fract(p.y*4.)))*smoothstep(1.,.55,vK);}
else if(K==2){vec2 u=p/max(r,.001);float e=.5+.3*vn(u*1.9+vSeed*9.)+.16*vn(u*6.+vSeed*31.);a=step(r,e);
  vec2 g=p*5.;vec2 i=floor(g);float h=h2(i+vSeed*17.);a=max(a,step(.72,h)*step(length(fract(g)-.5),.13+.3*(h-.72))*step(r,.96));
  c=mix(c,c*.45,smoothstep(e-.16,e,r));c=mix(c,c*.55,smoothstep(0.,.5,vK));a*=smoothstep(1.,.75,vK);}
else if(K==3){vec2 g=p*4.;vec2 i=floor(g);float h=h2(i+vSeed*13.);vec2 f=fract(g)-.5;a=step(.5,h)*step(abs(f.x)*(1.+h)+abs(f.y)*(2.5-h),.3+.25*h)*step(r,.95);c*=.55+.7*h;a*=vK>0.?smoothstep(1.,.8,vK):1.;}
else if(K==4||K==5){float n=vn(w*1.3+vSeed*19.)*.55+vn(w*3.1+vSeed*7.)*.2;float e=.25-r+n;float edge=K==4?.03:.3;a=smoothstep(0.,edge,e);
  float band=step(.62,vn(vec2(w.x*.5+w.y*1.6,vSeed*3.+uT*.05)));c=mix(c,uSky,.3+.34*band);
  if(K==4){c=mix(c*.35,c,smoothstep(.03,.07,e));
    if(uRain>.01){vec2 g=w*1.5;vec2 i=floor(g);float h=h2(i+vSeed),q=uT*(.8+.5*h)+h*9.;vec2 o=vec2(h1(h+floor(q)),h1(h*3.+floor(q)))*.4+.3;float d=length(fract(g)-o),t=fract(q);
      c+=uSky*.8*smoothstep(.035,0.,abs(d-t*.34))*(1.-t)*step(h,uRain*1.1);}
    a*=.82;}
  else a*=.16+.34*uWet;}
else if(K==6){float x=abs(abs(p.x)-.55),n=vn(w*2.+vSeed*5.);a=step(x,.23+.1*n)*(.55+.45*step(.45,fract(w.y*3.2+abs(p.x)*.9)))*smoothstep(1.,.82,abs(p.y))*(.6+.4*n);}
else if(K==7){float d=ell(p,vec2(0.,-.32),vec2(.42,.4));for(int i=0;i<4;i++){float f=float(i);vec2 b=vec2(-.3+f*.2,-.1),e=vec2(-.46+f*.3,.62+.14*sin((f+.6)*.95));d=min(d,seg(p,b,e)/.105);}
  d=min(d,seg(p,vec2(.3,-.35),vec2(.78,.05))/.12);a=step(d,1.)*(.45+.55*step(.33,vn(p*6.+vSeed*40.)));}
else if(K==8){vec2 g=p*6.;vec2 i=floor(g);float h=h2(i+vSeed*23.);vec2 f=fract(g)-.5;float t=h*6.28;f=vec2(cos(t)*f.x-sin(t)*f.y,sin(t)*f.x+cos(t)*f.y);
  a=step(.55,h)*step(abs(f.x)+f.y*.6,.2)*step(-.25,f.y)*step(r,.55+.45*h);c=mix(c,vec3(1.),step(.85,h));}
else if(K==10){float q=sqrt(vK);a=smoothstep(.09*(1.-vK)+.01,0.,abs(r-q*.94))*(1.-vK)*smoothstep(.12,.45,vn(p/max(r,.001)*3.+vSeed*9.));}
else if(K==11){float n=vn(p/max(r,.001)*1.6+vSeed*5.+r*1.6),v=abs(fract(an*1.43239+n*.9+r*.5)-.5);float wd=.11*(1.1-r);a=smoothstep(wd,wd*.45,v)*smoothstep(1.,.86,r)*smoothstep(.1,.2,r);
  c=mix(c*.45,c*1.35,uPulse*smoothstep(.25,0.,abs(fract(r-uPulse*.5)-.5)));}
else if(K==12){a=step(abs(r-.9),.045)*step(.3,fract(an*3.5))*(.6+.4*vn(p*14.));}
else if(K==13){a=step(abs(p.x),.55)*step(.45,fract(w.y*1.1))*(.6+.4*vn(w*9.));}
else if(K==14){a=step(min(abs(p.x-p.y),abs(p.x+p.y)),.17)*step(r,.95)*(.6+.4*vn(p*11.));}
else if(K==17){float n=vn(vec2(p.y*3.,vSeed*9.))-.5;a=step(abs(p.x-n*.9),.07*(1.-abs(p.y)));}
` + QUAD_END;
const GLOW_FS = QUAD_HEAD + `
if(K==9)a=pow(max(0.,1.-r),1.6);
else if(K==15){float q=max(0.,1.-r);a=q*.45+.24*step(.3,q)+.2*step(.62,q);a*=1.-.18*step(r,.98)*step(.72,fract((w.x-w.y)*3.))*step(q,.3);}
else if(K==16){float q=max(0.,1.-r),s=smoothstep(-.35,.35,p.x);a=q*(.5+.3*step(.4,q));c=mix(vec3(.95,.13,.1)*(1.-uPolice),vec3(.16,.3,1.)*uPolice,s);}
else if(K==18){float y=fract(w.y*.8+abs(p.x)*.5-uT*.25);a=step(y,.3)*step(abs(p.x),.9)*.9;}
else if(K==4){float n=vn(p*1.7+vSeed*19.)*.3,e=smoothstep(0.,.12,.78-r+n-.12);
  float s=smoothstep(.5,.78,vn(vec2(w.x*3.2+sin(w.y*5.+uT*.9)*.12,w.y*.55+vSeed*7.)));a=e*(.16+.5*s);
  if(uRain>.02){vec2 g=w*1.9,i=floor(g);float h=h2(i+vSeed),q=uT*(.9+.6*h)+h*9.;vec2 o=vec2(h1(h+floor(q)),h1(h*3.+floor(q)))*.4+.3;float d=length(fract(g)-o),t=fract(q);
    float k=smoothstep(.045,0.,abs(d-t*.36))*(1.-t)*step(h,uRain)*e;a+=k*.9;c=mix(c,vec3(.75,.85,.9),k);}}
else if(K==20){vec2 q=abs(fract(p*vec2(1.,1.)*.999+.5*0.)-.5);float pane=step(.07,abs(p.x))*step(.07,abs(p.y+.1));a=step(abs(p.x),.92)*step(abs(p.y),.92)*pane*(.75+.25*vn(p*2.+uT*.4));}
else if(K==21){float y=p.y*.5+.5,x=p.x/(.55+.45*(1.-y));float pane=step(.09,abs(x))*step(.06,abs(y-.52));a=step(abs(x),.95)*pane*y*(1.-y*.15)*.8;}
else if(K==22)a=(1.-abs(p.x))*(.7+.3*vn(vec2(p.y*9.,uT*.6)));
else if(K==19){float q=p.y*.5+.5;a=(1.-q)*smoothstep(q*.9+.06,q*.5,abs(p.x));}
` + QUAD_END;
const FX_FS = QUAD_HEAD + `
if(K==20){float s=an/3.14159,hd=mix(-.62,.62,smoothstep(0.,.45,vK)),tl=mix(-.62,.62,smoothstep(.2,1.,vK)),u=clamp((s-tl)/max(.01,hd-tl),0.,1.);
  float th=.2*u*(1.-vK)+.012,d=abs(r-.8);a=step(d,th)*step(tl,s)*step(s,hd);c=mix(vec3(.05,.05,.07),c,step(d,th*.66));}
else if(K==21){float n=floor((an+3.1416)*1.9099),h=h1(n+vSeed*50.),f=abs(fract((an+3.1416)*1.9099)-.5);float L=(.45+.55*h)*smoothstep(0.,.3,vK);
  float e=step(f,.34*(1.-r/max(L,.01)))*step(r,L)*step(smoothstep(.3,1.,vK)*L,r);a=e;c=mix(vec3(.05,.05,.07),c,step(f,.2*(1.-r/max(L,.01))));}
else if(K==22){a=step(r,.8);c*=.7+.3*step(p.x+p.y,0.);a*=smoothstep(1.,.85,vK);}
else if(K==23){a=step(abs(p.x)*1.2+abs(p.y+.2*p.x),.8);c*=.6+.4*step(0.,p.x);a*=smoothstep(1.,.8,vK);}
else if(K==24){float e=.62+.3*vn(p*2.2+vSeed*20.+vK);a=smoothstep(e,e-.22,r)*smoothstep(0.,.15,vK)*(1.-vK);c*=.8+.3*step(.1,p.y-p.x*.4);}
else if(K==25){a=step(abs(p.x),.9*(1.-abs(p.y)))*(1.-vK*vK);c=mix(c,vec3(1.,.95,.8),step(abs(p.x),.35));}
else if(K==27){vec2 q=p;q.x*=1.9;q.x+=.12*q.y;float s=vSeed;float d=ell(q,vec2(.1,.62),vec2(.2,.2));d=min(d,ell(q,vec2(0.,.16),vec2(.34,.42)));
  d=min(d,seg(q,vec2(-.3,.38),vec2(-.62-.25*s,-.34))/.1);d=min(d,seg(q,vec2(.32,.36),vec2(.56+.2*s,-.3+.5*s))/.1);d=min(d,seg(q,vec2(-.14,-.2),vec2(-.28,-.98))/.13);d=min(d,seg(q,vec2(.14,-.2),vec2(.26,-.98))/.13);
  a=step(d,1.);float e=min(length(q-vec2(.02,.64)),length(q-vec2(.2,.63)));c=mix(vec3(.012,.014,.022),vec3(1.,.93,.7),step(e,.05));a*=vC.a;}
else if(K==26){a=step(abs(p.x),.55*(1.-abs(p.y)))*step(smoothstep(.25,1.,vK)*2.-1.,p.y);c=mix(vec3(.05,.05,.07),c,step(abs(p.x),.3*(1.-abs(p.y))));}
` + QUAD_END;
const AIR_VS = `
#include <common>
#include <fog_pars_vertex>
attribute vec4 iSeed;attribute float iKind;
uniform float uT,uFloor,uWind,uLeafS,uFogA,uW[6];uniform vec3 uFocus;
varying vec2 vP;varying float vKind,vA,vH,vPap;
${NOISE}
void main(){
  vP=position.xy*2.;vKind=iKind;vH=iSeed.w;vPap=step(.5,fract(iSeed.z*13.))*step(1.01,uLeafS);vA=1.;vec4 mvPosition;
  float wt=uW[int(iKind+.5)];
  if(iSeed.w>=wt){gl_Position=vec4(2.,2.,2.,1.);return;}
  vec3 box=vec3(34.,7.,34.),v,b=iSeed.xyz;float s=.05,sy=1.;
  if(iKind<.5){v=vec3(uWind*.35,-.05,.12);s=.035+.03*b.y;vA=.5;}
  else if(iKind<1.5){v=vec3(uWind*1.3,-.55,.4);s=(.13+.08*b.x)*mix(1.,uLeafS,step(.5,fract(b.z*13.)));}
  else if(iKind<2.5){v=vec3(uWind*1.6,-15.,1.);box.y=11.;s=.018;sy=.75;vA=.42;}
  else if(iKind<3.5){v=vec3(0.);}
  else if(iKind<4.5){v=vec3(uWind*.45,0.,.1);box=vec3(46.,1.6,46.);s=6.5+5.*b.y;vA=uFogA;}
  else{v=vec3(uWind*.2,.5,0.);s=.05+.05*b.x;}
  vec3 o=uFocus-vec3(box.x*.5,0.,box.z*.5);o.y=uFloor;vec3 p;
  if(iKind>2.5&&iKind<3.5){float q=uT*1.9+iSeed.w*17.,n=floor(q),t=fract(q);p=vec3(h2(vec2(n,b.x*91.)),0.,h2(vec2(n*1.7,b.z*57.)))*vec3(26.,0.,26.)+uFocus-vec3(13.,0.,13.);p.y=uFloor+.06;s=.1+.16*t;vA=(1.-t)*.6;}
  else p=o+mod(b*box+v*uT-o,box);
  if(iKind<1.5)p+=vec3(sin(uT*.9+b.z*40.),.25*sin(uT*1.7+b.x*40.),cos(uT*.7+b.y*40.))*.3;
  vec2 e=abs(p.xz-uFocus.xz)/(box.xz*.5);if(iKind<2.5||iKind>3.5)vA*=smoothstep(1.,.8,max(e.x,e.y));
  if(iKind>3.5&&iKind<4.5)vA*=smoothstep(2.5,9.,length(p.xz-uFocus.xz));
  mvPosition=viewMatrix*vec4(p,1.);vec2 q=position.xy*s;
  if(iKind>1.5&&iKind<2.5){vec2 d=normalize((viewMatrix*vec4(v,0.)).xy);mvPosition.xy+=d*position.y*sy+vec2(-d.y,d.x)*q.x;}
  else if(iKind>.5&&iKind<1.5){float t=uT*(1.+b.x*2.)+b.y*9.;q.y*=.35+.65*abs(cos(t));mvPosition.xy+=vec2(cos(t*.6)*q.x-sin(t*.6)*q.y,sin(t*.6)*q.x+cos(t*.6)*q.y);}
  else mvPosition.xy+=q;
  gl_Position=projectionMatrix*mvPosition;
  #include <fog_vertex>
}`;
const AIR_FS = `
#include <common>
#include <fog_pars_fragment>
uniform vec3 uSky,uLeaf,uEmber;uniform float uFade,uCalm;
varying vec2 vP;varying float vKind,vA,vH,vPap;
void main(){float r=length(vP),a=vA;vec3 c=uSky;
  if(vKind<.5)a*=step(r,.8);
  else if(vKind<1.5){a*=step(abs(vP.x)*1.1+vP.y*vP.y*.9,.8);c=uLeaf*(.65+.5*fract(vH*7.));c*=.6+.4*step(.07,abs(vP.y));if(vPap>.5){a=vA*step(max(abs(vP.x)*1.35,abs(vP.y)),.9);c=vec3(.62,.6,.5)*(.75+.25*step(.3,fract(vP.y*4.)));}}
  else if(vKind<2.5)c=mix(uSky,vec3(.85),.4);
  else if(vKind<3.5){a*=step(abs(r-.75),.16)*step(-.1,vP.y+.35);c=mix(uSky,vec3(.9),.5);}
  else if(vKind<4.5)a*=pow(max(0.,1.-r),1.3);
  else{a*=step(r,.8);c=uEmber;}
  a*=uFade*uCalm;if(a<.004)discard;gl_FragColor=vec4(c,a);${OUT}}`;
const MIST_VS = `varying vec3 vW;varying float vZ;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vec4 v=viewMatrix*w;vZ=-v.z;gl_Position=projectionMatrix*v;}`;
const MIST_FS = `uniform float uT,uWind,uA;uniform vec3 uC,uFocus;varying vec3 vW;varying float vZ;${NOISE}
void main(){vec2 p=vW.xz*.16+vec2(uT*.11*uWind,uT*.035);float n=vn(p+vW.y*3.)*.6+vn(p*2.3-vec2(uT*.05,0.)+7.)*.3+vn(p*5.1+vec2(uT*.09,3.))*.1;
float d=length(vW.xz-uFocus.xz);float a=smoothstep(.34,.78,n)*uA*mix(.3,1.,smoothstep(1.5,7.,d))*smoothstep(27.,18.,d);if(a<.004)discard;gl_FragColor=vec4(uC,a);
#include <encodings_fragment>
}`;

/* ---------- pools ---------- */
const QG = g => { g.setAttribute('position', new THREE.Float32BufferAttribute([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; };
const lin = h => new THREE.Color(h).convertSRGBToLinear(), _k = new THREE.Color(), still = m => { m.frustumCulled = false; m.raycast = () => { }; return m; };
class Pool {
  constructor(S, clock, ranges, fs, uni, add, order) {
    let n = 0; this.clock = clock; this.r = {}; for (const k in ranges) { this.r[k] = { at: n, cap: ranges[k], i: 0 }; n += ranges[k]; } const g = QG(new THREE.InstancedBufferGeometry()); g.instanceCount = n;
    for (const [k, s] of [['iPos', 3], ['iRot', 4], ['iCol', 4], ['iMeta', 4], ['iVel', 4], ['iFlr', 1]]) { const a = this[k] = new THREE.InstancedBufferAttribute(new Float32Array(n * s), s); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); }
    const m = this.mesh = still(new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: QUAD_VS, fragmentShader: fs, uniforms: uni, fog: !add, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }))); m.renderOrder = order; S.add(m);
  }
  put(i, q) {
    _k.set(q.c || 0).convertSRGBToLinear(); this.iPos.setXYZ(i, q.x, q.y, q.z); this.iRot.setXYZW(i, q.ry || 0, q.w, q.h === undefined ? q.w : q.h, q.m || 0); this.iCol.setXYZW(i, _k.r, _k.g, _k.b, q.a); this.iMeta.setXYZW(i, q.k, q.s === undefined ? Math.random() : q.s, this.clock.value, q.life || 0);
    this.iVel.setXYZW(i, q.vx || 0, q.vy || 0, q.vz || 0, q.g || 0); this.iFlr.setX(i, q.f === undefined ? q.y : q.f); for (const k of ['iPos', 'iRot', 'iCol', 'iMeta', 'iVel', 'iFlr']) this[k].needsUpdate = true; return i;
  }
  add(name, q) { const r = this.r[name], i = r.at + r.i; r.i = (r.i + 1) % r.cap; return this.put(i, q); }
  stat(q) { const r = this.r.stat; if (r.i >= r.cap) return -1; return this.put(r.at + r.i++, q); }
  alpha(i, a) { if (i >= 0 && Math.abs(this.iCol.getW(i) - a) > .003) { this.iCol.setW(i, a); this.iCol.needsUpdate = true; } }
  wipe(name) { const r = this.r[name]; for (let i = r.at; i < r.at + r.cap; i++) this.iCol.setW(i, 0); r.i = 0; this.iCol.needsUpdate = true; }
}

/* air: dust, leaf, rain streak, splash, fog, ember. Streaks stay at 0, the game already has rain */
const MOOD = {
  rural: { air: [.55, 1, 0, 0, .22, 0], fog: '#cdd2c4', leaf: '#b5702c', sway: 1, glow: '#d8c49a', out: 1 }, tarla: { air: [.9, .8, 0, 0, .25, 0], fog: '#d9b27a', leaf: '#c79a4a', sway: 1.2, glow: '#e0c48c', out: 1 },
  city: { mist: .2, air: [.15, .6, 0, 1, .7, 0], fog: '#8ea2ab', leaf: '#8a5a34', paper: 1.9, sway: .9, glow: '#9fb4c6', out: 1, rain: 1 }, district: { mist: .2, air: [.15, .55, 0, 1, .7, 0], fog: '#94a3a8', leaf: '#8a5a34', paper: 1.9, sway: .8, glow: '#a6b6c2', out: 1, rain: 1 },
  harbour: { mist: .34, air: [0, .15, 0, 1, 1, 0], fog: '#a9bcbc', leaf: '#6d6a58', paper: 1.6, sway: 1.3, glow: '#9fb6b8', out: 1, rain: 1 }, island: { mist: .32, air: [.2, .1, 0, 1, 1, .8], fog: '#d3dcb8', leaf: '#8a8a50', sway: .8, glow: '#b8c6a6', out: 1, rain: 1, ember: '#dfe8b4' },
  metro: { air: [.6, .25, 0, 0, .7, 0], fog: '#5c5350', leaf: '#8a8672', paper: 1.8, sway: .2, glow: '#9aa6b0' }, shelter: { air: [.6, 0, 0, 0, 0, .18], fog: '#8a6a48', leaf: '#8a5a34', sway: .1, glow: '#ffc27a', ember: '#ffb04a' },
  kok: { mist: .2, air: [.2, 0, 0, 0, .6, 1], fog: '#6a2a34', leaf: '#5a1a28', sway: .4, glow: '#d08a86', ember: '#ff6a4a' }
};
for (const k of ['floor2', 'floor3', 'floor4']) MOOD[k] = { air: [.5, 0, 0, 0, .25, 0], fog: '#6a7a78', leaf: '#888888', sway: .1, glow: '#a8c4c0' };

class ArtLayer {
  constructor(w, o) {
    const S = w.scene, M = this.M = MOOD[w.name] || MOOD.city, low = this.low = o.low, n = low ? .45 : 1; this.w = w; this.calm = o.calm; this.seed = rng(w.name.length * 977 + w.name.charCodeAt(0)); this.t = this.air = 0; this.lit = []; this.spin = []; this.smoke = []; this.swing = []; this.signs = [];
    const U = this.u = { uT: { value: 0 }, uRain: { value: 0 }, uWet: { value: M.rain ? 1 : 0 }, uPolice: { value: .5 }, uPulse: { value: 0 }, uFade: { value: 1 }, uSky: { value: lin(M.fog) }, uWind: { value: 1 }, uFocus: { value: new V3() }, uFloor: { value: 0 }, uCalm: { value: 1 } };
    const uni = x => Object.assign({ fogColor: { value: new THREE.Color() }, fogNear: { value: 1 }, fogFar: { value: 2000 }, fogDensity: { value: 0 } }, U, x);
    const box = w.solids.length; this.ink = new Pool(S, U.uT, { stat: box + (w.trees || []).length + 260, foot: 90 * n | 0, blood: 90 * n | 0, debris: 44 * n | 0, misc: 16, actor: 30 }, INK_FS, uni(), false, 1);
    this.glow = new Pool(S, U.uT, { stat: 230, halo: 1 }, GLOW_FS, uni(), true, 2); this.fx = new Pool(S, U.uT, { fx: 240 * n | 0, sil: 6 }, FX_FS, uni(), false, 6);
    const caps = [90, 46, 1, 130, 16, 80].map(v => Math.ceil(v * n)), N = caps.reduce((a, b) => a + b), sd = new Float32Array(N * 4), kd = new Float32Array(N), r = this.seed; let j = 0;
    caps.forEach((c, k) => { for (let i = 0; i < c; i++, j++) { sd.set([r(), r(), r(), (i + .5) / c], j * 4); kd[j] = k; } }); const g = QG(new THREE.InstancedBufferGeometry()); g.instanceCount = N; g.setAttribute('iSeed', new THREE.InstancedBufferAttribute(sd, 4)); g.setAttribute('iKind', new THREE.InstancedBufferAttribute(kd, 1));
    this.au = uni({ uT: { value: 0 }, uW: { value: [0, 0, 0, 0, 0, 0] }, uLeaf: { value: lin(M.leaf) }, uLeafS: { value: M.paper || 1 }, uFogA: { value: .15 }, uEmber: { value: lin(M.ember || '#ff8a4a') } }); const am = still(new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: AIR_VS, fragmentShader: AIR_FS, uniforms: this.au, fog: true, transparent: true, depthWrite: false, side: THREE.DoubleSide }))); am.renderOrder = 5; S.add(am);
    this.mu = { uT: this.au.uT, uWind: U.uWind, uFocus: U.uFocus, uA: { value: 0 }, uC: { value: lin(M.fog) } }; this.fogC = lin(M.fog); this.mist = (M.mist || M.out) ? (low ? [.55] : [.35, .95]).map(y => { const m = still(new THREE.Mesh(new THREE.PlaneGeometry(58, 58), new THREE.ShaderMaterial({ vertexShader: MIST_VS, fragmentShader: MIST_FS, uniforms: this.mu, transparent: true, depthWrite: false }))); m.rotation.x = -Math.PI / 2; m.renderOrder = 4; m.userData.y = y; S.add(m); return m; }) : [];
    this.halo = this.glow.r.halo.at; this.P0 = null; this.foot = this.side = 0; this.redStep = 0; this.bloods = []; this.boltT = -99; this.boltN = 9; this.wind = 1; this.dress();
  }
  floor(x, z) { const y = this.w.floor(x, z); return Number.isFinite(y) ? y : 0; }
  free(x, z, r) { for (const o of this.w.solids) { if (o.off) continue; if (o.r ? hyp(x - o.x, z - o.z) < o.r + r : x > o.x0 - r && x < o.x1 + r && z > o.z0 - r && z < o.z1 + r) return false; } return !(this.w.things || []).some(q => hyp(q.x - x, q.z - z) < r + .7); }
  lamp(i, a, f, pool = this.glow) { if (i >= 0) this.lit.push({ i, a, f, pool }); return i; }

  /* ---------- fixed marks, worked out from the map itself ---------- */
  dress() {
    const w = this.w, M = this.M, r = this.seed, rec = w.rec || { cars: [], wins: [], puds: [] }, ink = this.ink, glow = this.glow, dark = '#07080d', carAt = (x, z) => rec.cars.some(c => hyp(c.x - x, c.z - z) < 1.5);
    // contact shadows: under everything that stands on the floor
    for (const o of w.solids) { if (w.name === 'tarla' && !o.r) continue;
      if (o.r) { if (o.r > 2.4 || carAt(o.x, o.z)) continue; const s = (o.r + .32) * 2.1, f = o.top === undefined ? this.floor(o.x, o.z) : this.floor(o.x + o.r + .3, o.z); this.lamp(ink.stat({ k: 0, x: o.x, y: f + .012, z: o.z, w: s, a: 0, c: dark }), .46, () => o.off ? 0 : 1, ink); continue; }
      const W = o.x1 - o.x0, D = o.z1 - o.z0; if (W > 40 || D > 40 || W * D > 420) continue; if (o.top !== undefined && o.top < .3) continue; const f = Math.min(this.floor(o.x0 - .35, (o.z0 + o.z1) / 2), this.floor(o.x1 + .35, (o.z0 + o.z1) / 2), this.floor((o.x0 + o.x1) / 2, o.z1 + .35));
      this.lamp(ink.stat({ k: 18, x: (o.x0 + o.x1) / 2, y: f + .012, z: (o.z0 + o.z1) / 2, w: W + .95, h: D + .95, a: 0, c: dark }), .44, () => o.off ? 0 : 1, ink);
    }
    for (const q of w.trees || []) if (q.g) this.lamp(ink.stat({ k: 0, x: q.x, y: this.floor(q.x, q.z) + .012, z: q.z, w: clamp((q.h || 5) * .34, 1.5, 3), a: 0, c: dark }), .34, () => q.fall ? 0 : 1, ink);
    // vehicles: shadow, oil, skid marks, glass, and the last light in the battery
    rec.cars.forEach((c, i) => {
      const s = Math.sin(c.ry), q = Math.cos(c.ry), y = this.floor(c.x, c.z) + .014, L = c.van ? 5.4 : 4.9, at = (f, x = 0) => ({ x: c.x + s * f + q * x, z: c.z + q * f - s * x });
      ink.stat({ k: 18, x: c.x, y, z: c.z, ry: c.ry, w: 2.75, h: L + .7, a: .62, c: dark }); ink.stat({ k: 6, ...at(-L * .5 - 3.1, (r() - .5) * .5), y, ry: c.ry + (r() - .5) * .16, w: 1.9, h: 6.6, a: .42, c: '#14161a' });
      ink.stat({ k: 19, ...at(1.2 + r(), .5), y: y + .002, w: 1.5 + r(), a: .5, c: '#101216' }); ink.stat({ k: 8, ...at(1.9, (r() - .5) * 1.6), y: y + .004, ry: r() * 6, w: 2.2, h: 1.7, a: .8, c: '#a9c4cf' });
      if (c.police) { glow.stat({ k: 16, x: c.x, y: y + .02, z: c.z, ry: c.ry, w: 11, h: 9, a: .5 }); for (const e of [-1, 1]) this.lamp(glow.stat({ k: 9, ...at(-.2, e * .28), y: y + 1.5, w: 1.7, m: 1, a: 0, c: e < 0 ? '#ff3a28' : '#3a78ff' }), .8, e < 0 ? () => 1 - this.u.uPolice.value : () => this.u.uPolice.value); }
      else if (c.van || i % 3 === 0) { const sick = r() * 9; for (const e of [-1, 1]) { const f = () => this.fail(sick + (e > 0 ? 0 : 2)) * (.5 + .5 * this.dark); this.lamp(glow.stat({ k: 19, ...at(L * .45 + 3.6, e * .62), y: y + .03, ry: c.ry, w: 3.4, h: 7.4, a: 0, c: '#ffe2a8' }), .5, f); this.lamp(glow.stat({ k: 9, ...at(L * .45, e * .62), y: y + .66, w: 1.3, m: 1, a: 0, c: '#fff0c8' }), .9, f); } }
    });
    // windows: somebody left the light on. Each throws its own shape on the pavement
    const lamps = []; rec.wins.forEach((q, i) => {
      const B = (w.blds || []).find(b => q.x > b.x0 - .3 && q.x < b.x1 + .3 && q.z > b.z0 - .6 && q.z < b.z1 + .6), T = (w.tall || []).find(u => hyp(u.x - q.x, u.z - q.z) < u.R + .8), up = () => (!B || !B.gf || B.gf.visible) && (!T || T.top.visible) ? 1 : 0, s = Math.sin(q.ry), c = Math.cos(q.ry), h = (i * 7919 % 13) / 13;
      if (q.lit || h < .45) { const f = () => up() * (q.lit ? .55 + .45 * this.dark : this.dark) * (h < .08 ? this.fail(i) : 1); this.lamp(glow.stat({ k: 20, x: q.x + s * .13, y: q.y, z: q.z + c * .13, ry: q.ry, w: q.w, h: q.h, m: 2, a: 0, c: '#e89a3c' }), .75, f); if (q.y < 3.2) this.lamp(glow.stat({ k: 21, x: q.x + s * 2.1, y: this.floor(q.x + s * 2, q.z + c * 2) + .03, z: q.z + c * 2.1, ry: q.ry + Math.PI, w: q.w * 2, h: 3.6, a: 0, c: '#f0a448' }), .42, f); lamps.push({ x: q.x + s, z: q.z + c, c: '#f0a448' }); }
      else if (q.y < 2.6) { const x = q.x + s * .7, z = q.z + c * .7; ink.stat({ k: 8, x, y: this.floor(x, z) + .02, z, ry: q.ry, w: q.w * 1.25, h: 1.1, a: .85, c: '#a9c4cf' }); }
    });
    // street lamps: the real point lights get a pool, a beam and a bulb
    const post = (L, base, size, c, key) => { if (!L) return; const p = L.position, y = this.floor(p.x, p.z), f = () => clamp(L.intensity / base, 0, 1.4) * (.45 + .55 * this.dark); this.lamp(glow.stat({ k: 15, x: p.x, y: y + .035, z: p.z, w: size, a: 0, c }), .34, f); this.lamp(glow.stat({ k: 9, x: p.x, y: p.y, z: p.z, w: 2.2, m: 1, a: 0, c }), .7, f); lamps.push({ x: p.x, z: p.z, c }); };
    if (M.rain || w.name === 'metro') { post(w.lamp, .8, 8, '#ffcf8a'); post(w.lampC, .8, 6, '#ffb050'); post(w.red, .8, 7, '#ff4630'); }
    for (const c of rec.cars) if (c.police) lamps.push({ x: c.x, z: c.z, c: '#8a6aff' });
    // painted puddles: they now carry the nearest light and answer the rain
    for (const q of rec.puds) { if (this.ink.r.stat.i > this.ink.r.stat.cap - 4) break; const L = lamps.map(l => [hyp(l.x - q.x, l.z - q.z), l]).sort((a, b) => a[0] - b[0])[0], near = L && L[0] < 9; if (this.floor(q.x, q.z) > .2) continue; glow.stat({ k: 4, x: q.x, y: this.floor(q.x, q.z) + .024, z: q.z, w: q.rx * 2.1, h: q.rz * 2.1, a: near ? .62 : .34, c: near ? L[1].c : M.fog }); }
    this[w.name] && this[w.name](r); if (M.rain) this.litter(r, rec); this.night = 0; this.dark = 0;
  }
  fail(k) { if (this.calm) return .8; const q = Math.sin(this.t * 1.3 + k * 3) + Math.sin(this.t * 2.9 + k); return .25 + .75 * smooth(-1.5, -.7, q); } // a lamp that is dying slowly, never a strobe

  /* ---------- things people dropped: same builder and ink as the rest of the map ---------- */
  litter(r, rec) {
    const w = this.w, b = new Builder(), spots = []; let n = 0; const rows = [...rec.cars.map(c => [c.x, c.z, 3.4]), ...(w.spawns || []).map(s => [s[0], s[1], 3])];
    for (const [cx, cz, R] of rows) { if (n > (this.low ? 7 : 15)) break; for (let q = 0; q < 7; q++) { const a = r() * TAU, x = cx + Math.sin(a) * R * (.75 + r() * .4), z = cz + Math.cos(a) * R * (.75 + r() * .4); if (!this.free(x, z, .75) || spots.some(s => hyp(s[0] - x, s[1] - z) < 5) || this.floor(x, z) > .12) continue; spots.push([x, z]); this.bundle(b, r, x, this.floor(x, z), z, n++); break; } }
    w.scene.add(b.done());
  }
  bundle(b, r, x, y, z, i) {
    const a = r() * TAU; b.base.compose(_v.set(x, y, z), new THREE.Quaternion().setFromAxisAngle(_w.set(0, 1, 0), a), new V3(1, 1, 1)); this.ink.stat({ k: 0, x, y: y + .014, z, w: 1.9, h: 1.6, a: .4, c: '#07080d' });
    const col = ['#7a4a34', '#4d5a70', '#8a6a3a', '#5d4250'][i % 4];
    if (i % 4 === 0) { b.rbox(.8, .16, .56, .05, 'cloth', col, [0, .09, 0]).rbox(.8, .1, .56, .05, 'cloth', col, [0, .3, -.38], [-1.15, 0, 0]).box(.66, .05, .42, 'cloth', '#d6cdb4', [0, .19, 0], [0, .1, 0]).box(.3, .07, .22, 'cloth', '#b3352a', [.1, .22, .05], [0, .5, 0]).box(.34, .03, .5, 'cloth', '#8fa3ad', [.72, .03, .3], [0, .7, 0]); }
    else if (i % 4 === 1) { for (const s of [0, 1]) b.rbox(.1, .09, .24, .03, 'flat', '#a23a30', [s * .3 - .1, .05, s * .22], [0, s * 1.4 + .3, 0]).ball(.05, 'flat', '#e9e0c8', [s * .3 - .1, .09, s * .22 - .06]); b.ball(.13, 'cloth', '#b08a58', [.5, .13, -.2]).ball(.09, 'cloth', '#b08a58', [.5, .3, -.17]).ball(.035, 'cloth', '#94713f', [.43, .38, -.17]).ball(.035, 'cloth', '#94713f', [.57, .38, -.17]).cyl(.03, .04, .16, 'cloth', '#b08a58', [.4, .07, -.06], [1.3, 0, .4], 6).cyl(.03, .04, .16, 'cloth', '#b08a58', [.58, .07, -.05], [1.3, 0, -.3], 6); }
    else if (i % 4 === 2) { b.rbox(.42, .5, .22, .08, 'cloth', col, [0, .13, 0], [1.4, 0, .2]).rbox(.3, .2, .1, .04, 'cloth', '#3b483f', [.02, .25, .08], [1.4, 0, .2]).cyl(.05, .05, .2, 'metal', '#9db0b4', [.44, .05, .1], [0, .4, Math.PI / 2], 9); for (let q = 0; q < 4; q++) b.box(.2, .008, .28, 'flat', q % 2 ? '#e4ddc6' : '#cfc7ad', [-.45 + q * .22, .012, .45 + Math.sin(q * 3) * .2], [0, q * 1.3, 0]); }
    else { b.box(1.2, .07, .2, 'wood', '#7d5a3c', [0, .06, 0], [0, .2, .04]).box(.9, .06, .18, 'wood', '#8d6b44', [.2, .11, .22], [0, -.5, -.05]).box(.07, .7, .07, 'wood', '#5e4632', [-.5, .08, -.3], [1.45, .3, 0]).box(.05, .6, .05, 'wood', '#5e4632', [.5, .07, -.25], [1.5, -.6, 0]); this.ink.stat({ k: 3, x, y: y + .018, z, w: 2, a: .8, c: '#6a5238' }); }
    b.at(0, 0, 0);
  }
  /* the swinging signs: hung on a pivot so the wind can have them */
  hang(x, y, z, ry, lines, bg, fg) { const g = new THREE.Group(), s = sign(1.35, .62, signText(bg, fg, lines)), b = new Builder(); b.box(1.5, .05, .05, 'metal', '#23282a', [0, .5, 0]).box(.02, .22, .02, 'flat', '#23282a', [-.5, .4, 0]).box(.02, .22, .02, 'flat', '#23282a', [.5, .4, 0]); const p = new THREE.Group(); p.position.y = .46; s.position.y = -.5; p.add(s); g.add(b.done(), p); g.position.set(x, y, z); g.rotation.y = ry; this.w.scene.add(g); this.swing.push({ p, k: x, g }); return g; }

  /* ---------- places ---------- */
  rural() {
    this.clouds(); const [X, Z] = RURAL.house, [A, B] = RURAL.wreck, y = this.floor(A, B) + .016, R = this.seed, ink = this.ink;
    ink.stat({ k: 19, x: A, y, z: B, w: 11, h: 9, a: .62, c: '#15110d' }); ink.stat({ k: 3, x: A + 2.5, y: y + .004, z: B + 2, w: 5, a: .8, c: '#4b4d4e' }); ink.stat({ k: 8, x: A + 1.5, y: y + .006, z: B + 2.6, w: 2.4, a: .7, c: '#a9c4cf' });
    this.lamp(this.glow.stat({ k: 15, x: A, y: y + .02, z: B, w: 10, a: 0, c: '#ff8a34' }), .3, () => (.4 + .6 * this.night) * (.85 + .15 * Math.sin(this.t * 5)));
    if (this.w.porch) { const p = this.w.porch.position; this.lamp(this.glow.stat({ k: 9, x: p.x, y: p.y, z: p.z, w: 2.6, m: 1, a: 0, c: '#ffb050' }), .75, () => .15 + .85 * this.night); this.lamp(this.glow.stat({ k: 15, x: p.x + .6, y: this.floor(p.x + .6, p.z + 4.4) + .03, z: p.z + 4.4, w: 8, a: 0, c: '#ffa040' }), .3, () => this.night); }
    this.smoke.push({ x: X + 9, y: 3, z: Z - 20, s: 4.4, n: 0 }, { x: X - 24, y: 3, z: Z - 12, s: 3.6, n: 1 });
  }
  tarla() { this.clouds(); this.smoke.push({ x: 16, y: 3, z: -34, s: 4.6, n: 0 }); }
  city() { this.hang(-9.4, 2.75, -5.35, 0, ['ECZANE'], '#2f6a58', '#f3efdc'); this.hang(5.4, 2.75, -5.35, 0, ['KAPALI'], '#a62a20', '#f3efdc'); }
  harbour() { // slack cables over the yard, and oil on the concrete
    const W = this.w, mk = (a, b, sag) => { const n = 20, p = []; for (let i = 0; i <= n; i++) { const t = i / n; p.push(new V3(lerp(a[0], b[0], t), lerp(a[1], b[1], t) - sag * 4 * t * (1 - t), lerp(a[2], b[2], t))); } const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 30, .035, 5), q = g.attributes.position, s = new Float32Array(q.count); for (let i = 0; i < q.count; i++) { const t = clamp(hyp(q.getX(i) - a[0], q.getZ(i) - a[2]) / hyp(b[0] - a[0], b[2] - a[2]), 0, 1); s[i] = 4 * t * (1 - t); } g.setAttribute('sw', new THREE.BufferAttribute(s, 1));
      const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uT: this.au.uT, uWind: this.u.uWind }, vertexShader: 'attribute float sw;uniform float uT,uWind;void main(){vec3 p=position;p.x+=sin(uT*1.1+p.z*.1)*.34*sw*uWind;p.z+=cos(uT*.83)*.22*sw*uWind;p.y+=sin(uT*1.7)*.1*sw*uWind;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}', fragmentShader: 'void main(){gl_FragColor=vec4(.07,.075,.08,1.);}' })); m.frustumCulled = false; W.scene.add(m); };
    mk([-6, 7.5, -9], [13, 8.5, -7], 1.8); mk([13, 8.5, -7], [30, 7, 2], 2.2); for (let i = 0; i < 9; i++) { const x = -22 + this.seed() * 48, z = -3 + this.seed() * 10; if (this.free(x, z, .6)) this.ink.stat({ k: 19, x, y: this.floor(x, z) + .014, z, w: 1.6 + this.seed() * 2.4, a: .42, c: '#101418' }); }
    for (const [x, z] of [[-10, 3], [12, 4], [26, 2]]) this.lamp(this.glow.stat({ k: 15, x, y: this.floor(x, z) + .03, z, w: 10, a: 0, c: '#e8c56a' }), .2, () => .55 + .45 * this.night);
  }
  island() { for (let i = 0; i < (this.low ? 12 : 26); i++) { const a = this.seed() * TAU, d = 4 + this.seed() * 20, x = Math.sin(a) * d, z = Math.cos(a) * d; if (!this.free(x, z, .5)) continue; const y = this.floor(x, z); this.ink.stat({ k: 19, x, y: y + .014, z, w: 4 + this.seed() * 3, a: .5, c: i % 2 ? '#5a5f34' : '#5a3448' }); this.lamp(this.ink.stat({ k: 11, x, y: y + .018, z, w: 3.6 + this.seed() * 2.6, a: 0, c: i % 2 ? '#7d8a3a' : '#8a3a55' }), .8, () => .75 + .25 * this.u.uPulse.value, this.ink); } }
  shelter() { this.lamp(this.glow.stat({ k: 9, x: 0, y: .05, z: 0, w: 15, a: 0, c: '#ff9a3c' }), .2, s => s.fuel > 0 ? .8 + .2 * Math.sin(this.t * 1.6) : 0); this.lamp(this.glow.stat({ k: 9, x: 0, y: 2.6, z: 0, w: 5.4, m: 1, a: 0, c: '#ffae4c' }), .3, s => s.fuel > 0 ? .85 + .15 * Math.sin(this.t * 1.6) : 0); }
  kok() { for (const [w, a, k] of [[28, .95, 0], [19, .7, 2.1]]) this.lamp(this.ink.stat({ k: 11, x: 0, y: .03 + k * .002, z: 0, ry: k, w, a: 0, c: '#b01f2c', s: .2 + k * .1 }), a, s => .5 + .16 * (s.phase || 1) + .2 * this.u.uPulse.value, this.ink); this.lamp(this.glow.stat({ k: 9, x: 0, y: .05, z: 0, w: 26, a: 0, c: '#b01c28' }), .26, s => (.35 + .2 * (s.phase || 1)) * (.7 + .5 * this.u.uPulse.value)); }
  metro(r) {
    const w = this.w, ink = this.ink, glow = this.glow;
    // eleven small hands on the last train, at the height of eleven children
    const a = -.02, nx = Math.sin(a), nz = Math.cos(a); w.hands = []; for (let i = 0; i < 11; i++) { const u = -2.6 + i * .5 + (r() - .5) * .16, h = .24 + r() * .05, T = w.tall.find(q => q.x === -36.6); const k = ink.stat({ k: 7, x: -36.6 + Math.cos(a) * u + nx * 1.31, y: 1.6 + (r() - .5) * .14, z: 1.35 - Math.sin(a) * u + nz * 1.31, ry: a + (r() - .5) * .1, w: h * (r() < .5 ? -1 : 1), h: h * 1.1, m: 2, a: .9, c: '#5e1a18', s: r() }); this.lamp(k, .92, () => T && T.top.visible ? 1 : 0, ink); w.hands.push(k); }
    // emergency lights, then the power coming back: strips, rails, and the way out, one after another
    const seq = (k, f) => s => f(smooth(0, .5, this.pow - k)), red = [[-44, -6], [-32, 2.6], [-20, -6], [-12, -3.2], [4, -3.2], [13, -3.2], [22, 2.4], [32, -6], [43, -6]];
    red.forEach(([x, z], i) => { this.lamp(glow.stat({ k: 15, x, y: this.floor(x, z) + .03, z, w: 8, a: 0, c: '#e02c1c' }), .5, () => (1 - .85 * smooth(0, 2, this.pow)) * (this.calm ? .85 : .74 + .26 * Math.sin(this.t * 1.5 + i))); });
    for (let i = 0; i < 9; i++) { const x = -40 + i * 10; this.lamp(glow.stat({ k: 15, x, y: .16, z: -.8, w: 11, h: 9, a: 0, c: '#ffe6b8' }), .36, seq(i * .22, v => v)); this.lamp(glow.stat({ k: 18, x: x + 2, y: .17, z: -.75, ry: Math.PI / 2, w: .7, h: 5, a: 0, c: '#ffc24a' }), .55, seq(2.4 + i * .2, v => v)); for (const z of [-3.6, -2.1]) this.lamp(glow.stat({ k: 22, x, y: .2, z, ry: Math.PI / 2, w: .16, h: 10, a: 0, c: '#ffe0a0' }), .5, seq(1.4 + i * .12, v => v)); }
    this.sparks = [[-26, 3.2, -4.9], [-6, 3.2, -4.6], [9, 3, -5], [30, 3.2, -4.9]].map(p => ({ p, n: 1 + r() * 5 })); for (let i = 0; i < 12; i++) { const x = -44 + r() * 88, z = -4 + r() * 6; ink.stat({ k: 19, x, y: .1, z, w: 2 + r() * 3, a: .4, c: '#0c0b0c' }); }
  }

  /* ---------- marks made by the fight ---------- */
  drops(k, n, p, a, sp, wide, c, size, life, g, m = 1) { if (this.low) n = Math.ceil(n / 2); for (let i = 0; i < n; i++) { const q = a + (Math.random() - .5) * 2 * wide, v = sp * (.35 + Math.random() * .65), s = size * (.6 + Math.random() * .8); this.fx.add('fx', { k, x: p.x, y: p.y, z: p.z, f: p.f, ry: Math.random() * 6, w: m === 3 ? s * .35 : s, h: m === 3 ? s * 3 : s, c, a: 1, m, life: life * (.6 + Math.random() * .4), vx: Math.sin(q) * v, vy: (.25 + Math.random() * .6) * sp * .6, vz: Math.cos(q) * v, g }); } }
  star(p, w, c = '#f3ead6') { this.fx.add('fx', { k: 21, x: p.x, y: p.y, z: p.z, ry: Math.random() * 6, w, c, a: 1, m: 1, life: .2 }); }
  ring(x, z, w, c, a = .7, life = .5) { this.ink.add('misc', { k: 10, x, y: this.floor(x, z) + .04, z, w, c, a, life }); }
  blood(x, z, a, w, h, c) { if (!this.freeMark(x, z)) return; this.ink.add('blood', { k: 2, x, y: this.floor(x, z) + .02 + Math.random() * .008, z, ry: a, w, h, c, a: .84 }); this.bloods.push([x, z]); if (this.bloods.length > 40) this.bloods.shift(); }
  freeMark(x, z) { return !this.w.solids.some(o => !o.off && o.top === undefined && !o.r && x > o.x0 && x < o.x1 && z > o.z0 && z < o.z1); }
  hit(e) { // {x,y,z,a,k,kill,big,soft,c}
    const f = this.floor(e.x, e.z), p = { x: e.x, y: e.y, z: e.z, f }, c = e.c || '#7d1420', hard = e.k === 'heavy' || e.k === 'spin' || e.k === 'kick', n = e.k === 'whirl' ? 4 : hard ? 12 : 8; if (e.k === 'whirl' && Math.random() < .5 && !e.kill) return;
    this.star(p, hard ? 1.7 : 1.15); this.drops(22, n, p, e.a, hard ? 6.5 : 4.5, .5, c, .1, .7, 11); const d = .5 + Math.random() * .8; this.blood(e.x + Math.sin(e.a) * d, e.z + Math.cos(e.a) * d, e.a, .7 + Math.random() * .5, 1.1 + Math.random() * .9, c);
    if (e.kill) { this.drops(22, 10, p, e.a, 7, .9, c, .13, .9, 11); this.blood(e.x + Math.sin(e.a) * 1.5, e.z + Math.cos(e.a) * 1.5, e.a, 1.9, 2.5, c); }
  }
  mark(k, x, z, a = 0) {
    const y = this.floor(x, z), p = { x, y: y + 1, z, f: y };
    if (k === 'boom') { this.ink.add('debris', { k: 19, x, y: y + .018, z, w: 6.5, a: .8, c: '#0e0c0b' }); this.ring(x, z, 9, '#ffd9a0', .9); this.star(p, 4.4, '#ffc26a'); this.drops(23, 16, p, 0, 8, Math.PI, '#3a342c', .2, 1.1, 12); this.drops(24, 7, p, 0, 2, Math.PI, '#4a423c', 1.7, 1.6, -.6); }
    else if (k === 'metal') { this.star(p, 1.8); this.drops(23, 12, p, a, 6, 1, '#6d7880', .17, .9, 12); this.drops(25, 7, p, a, 6, 1.1, '#ffb347', .09, .4, 9, 3); this.ink.add('debris', { k: 3, x: x + Math.sin(a) * .9, y: y + .022, z: z + Math.cos(a) * .9, w: 2, a: .9, c: '#6d7880' }); }
    else if (k === 'spark') { this.star(p, .9, '#ffcf7a'); this.drops(25, 7, p, a + Math.PI, 5, 1, '#ffb347', .08, .35, 9, 3); }
    else if (k === 'slam') { this.ring(x, z, 6, '#f3ead6', .6); this.ink.add('debris', { k: 17, x, y: y + .018, z, ry: a, w: 2.4, h: 3.4, a: .8, c: '#0c0b0e' }); this.drops(23, 8, { ...p, y: y + .2 }, 0, 5, Math.PI, '#6a6258', .14, .8, 12); }
    else if (k === 'me') { this.drops(22, 7, p, a, 4, .8, '#8c1620', .09, .7, 10); this.blood(x + Math.sin(a) * .5, z + Math.cos(a) * .5, a, .6, .9, '#7a1018'); }
  }
  /* cloud shadows crossing the fields */
  clouds() { this.cloud = [0, 1, 2].map(i => ({ i: this.ink.stat({ k: 19, x: 0, y: .05, z: 0, w: 15 + i * 4, h: 11 + i * 3, a: 0, c: '#0d1420', s: .2 + i * .3 }), x: i * 17, z: i * 11 })); }
  clean() { for (const k of ['foot', 'blood', 'debris', 'misc']) this.ink.wipe(k); this.fx.wipe('fx'); this.bloods.length = 0; this.pow = undefined; this.P0 = null; }

  /* ---------- lightning: one swell of light, and for a moment you see who is standing out there ---------- */
  bolt(P, yaw, near) {
    if (this.t - this.boltT < 8) return false; this.boltT = this.t; const up = yaw + Math.PI; let n = 0;
    for (let i = 0; i < 60 && n < 5; i++) { const a = up + (Math.random() - .5) * 2.6, d = 5.5 + Math.random() * 6, x = P.x + Math.sin(a) * d, z = P.z + Math.cos(a) * d; if (!this.free(x, z, .4) || near(x, z)) continue; const h = 1.9 + Math.random() * .5; this.fx.put(this.fx.r.sil.at + n++, { k: 27, x, y: this.floor(x, z) + h / 2, z, w: h * .62 * (Math.random() < .5 ? -1 : 1), h, c: '#000000', a: 1, m: 1, life: this.calm ? 1.6 : .75 }); } return true;
  }

  update(s) { // {dt, P, yaw, night, rain, fuel, ray, phase, actors, tell, step}
    const dt = clamp(s.dt || 0, 0, .1), w = this.w, M = this.M, P = s.P, calm = this.calm; this.t += dt; this.air += dt * (calm ? .4 : 1); this.u.uT.value = this.t; this.au.uT.value = this.air; this.night = s.night || 0; this.dark = M.rain ? .25 + .75 * smooth(.3, .9, this.night) : w.name === 'rural' || w.name === 'tarla' ? this.night : 1;
    const gust = calm ? .5 : 1 + .35 * Math.sin(this.t * .31) + .2 * Math.sin(this.t * .83); this.wind = this.u.uWind.value = M.sway * gust; this.u.uRain.value = s.rain; this.u.uFocus.value.set(P.x, P.y, P.z); this.u.uFloor.value = P.y; this.u.uPolice.value = calm ? .5 : smooth(.2, .8, .5 + .5 * Math.sin(this.t * 2.6)); this.u.uPulse.value = calm ? .5 : .5 + .5 * Math.sin(this.t * (1.3 + .45 * (s.phase || 1)));
    this.tell = lerp(this.tell || 0, s.tell ? 1 : 0, ease(s.tell ? 20 : 3, dt)); this.u.uCalm.value = (1 - .6 * this.tell) * (s.inside ? .25 : 1); this.au.uFogA.value = (M.mist || .16) * (w.name === 'rural' || w.name === 'tarla' ? .6 + .8 * this.night : 1); { const f = w.name === 'rural' || w.name === 'tarla' ? .12 + .5 * this.night : M.mist * 1.9; this.mu.uA.value = f * (this.low ? 1.25 : 1) * this.u.uCalm.value; this.mu.uC.value.copy(this.fogC).multiplyScalar(M.out ? 1 - .72 * this.night : .8); for (const m of this.mist) m.position.set(P.x, this.floor(P.x, P.z) * (P.y < .3 ? 1 : 0) + m.userData.y, P.z); } const W = this.au.uW.value; for (let i = 0; i < 6; i++) W[i] = M.air[i] * (i === 3 ? s.rain : i === 5 && w.name === 'kok' ? .4 + .2 * (s.phase || 1) : 1) * (calm && i !== 4 ? .5 : 1);
    this.pow = this.pow === undefined ? (s.ray ? 9 : 0) : clamp(this.pow + (s.ray ? dt : -9), 0, 9); this.slow = (this.slow || 0) - dt;
    for (const L of this.lit) if (L.pool !== this.ink || this.slow <= 0 || w.name === 'kok') L.pool.alpha(L.i, L.a * L.f(s)); if (this.slow <= 0) this.slow = .12;
    for (const q of this.swing) q.p.rotation.x = calm ? 0 : Math.sin(this.t * 1.7 + q.k) * .2 * this.wind + .05 * Math.sin(this.t * 4.1 + q.k);
    for (const q of this.smoke) if ((q.n -= dt) < 0) { q.n = this.low ? 1.6 : .85; this.fx.add('fx', { k: 24, x: q.x + Math.random() - .5, y: q.y, z: q.z, ry: Math.random() * 6, w: q.s * (.7 + Math.random() * .6), c: '#5a5a5e', a: .42, m: 1, life: 8, vx: this.wind * .6, vy: 1, vz: .1 }); }
    if (this.cloud) for (const q of this.cloud) { const X = ((q.x + this.air * 1.1 - P.x + 300) % 52) - 26 + P.x, Z = ((q.z + this.air * .35 - P.z + 300) % 40) - 20 + P.z, e = Math.max(Math.abs(X - P.x) / 26, Math.abs(Z - P.z) / 20); this.ink.iPos.setXYZ(q.i, X, .05, Z); this.ink.iPos.needsUpdate = true; this.ink.alpha(q.i, .3 * (1 - this.night) * smooth(1, .7, e)); }
    for (const q of this.sparks || []) if ((q.n -= dt) < 0) { q.n = (4 + Math.random() * 8) * (calm ? 2 : 1); if (hyp(q.p[0] - P.x, q.p[2] - P.z) < 16) { const p = { x: q.p[0], y: q.p[1], z: q.p[2], f: 0 }; this.drops(25, 11, p, 0, 2.6, Math.PI, '#ffb04a', .08, .9, 8, 3); this.star(p, .8, '#ffe0a0'); } }
    // the hero: shadow, a little lift of the ground around him, footprints, red ones after blood
    const A = this.ink.r.actor; let j = A.at; const shade = (x, y, z, r, a) => { if (j < A.at + A.cap) this.ink.put(j++, { k: 0, x, y: y + .03, z, w: r * 2.5, h: r * 2.1, a, c: '#06070c', s: .5 }); }, fl = this.floor(P.x, P.z); shade(P.x, fl, P.z, .5, .6 * clamp(1 - (P.y - fl) * .5, .2, 1));
    this.glow.put(this.halo, { k: 9, x: P.x, y: fl + .05, z: P.z, w: 5.4, a: (w.name === 'shelter' ? .05 : .09 + .09 * Math.max(this.dark, .2)), c: M.glow, s: .5 });
    for (const m of s.actors || []) if (!m.gone && m.R.root.visible && !m.node) shade(m.x, this.floor(m.x, m.z), m.z, .42 * (m.R.scale || 1) + .1, .5 * clamp(1 - (m.air || 0) * .35, .2, 1)); for (; j < A.at + A.cap; j++) this.ink.alpha(j, 0);
    if (!this.P0 || hyp(P.x - this.P0.x, P.z - this.P0.z) > 3) { this.P0 = { x: P.x, z: P.z }; return; } const dx = P.x - this.P0.x, dz = P.z - this.P0.z; this.foot += hyp(dx, dz); if (this.foot < .7) { if (this.foot > 0 && hyp(dx, dz) > .001) { this.P0.x = P.x; this.P0.z = P.z; this.dir = Math.atan2(dx, dz); } return; }
    this.foot = 0; this.P0.x = P.x; this.P0.z = P.z; if (!s.step || P.y > fl + .1) return; const a = this.dir = Math.atan2(dx, dz), sd = this.side = this.side > 0 ? -1 : 1, x = P.x + Math.cos(a) * .12 * sd, z = P.z - Math.sin(a) * .12 * sd; if (this.bloods.some(b => hyp(b[0] - x, b[1] - z) < .75)) this.redStep = 9;
    const soft = w.name === 'rural' || w.name === 'tarla' || w.name === 'island', red = this.redStep > 0; if (red) this.redStep--; if (w.name === 'shelter' && !red) return; const limp = s.hp < 40 && sd > 0; this.ink.add('foot', { k: 1, x, y: fl + .022, z, ry: a + sd * .1, w: s.beast ? .3 : .2, h: (s.beast ? .5 : .38) * (limp ? 1.5 : 1), c: red ? '#6a0e16' : soft ? '#2c2115' : '#10151a', a: red ? .25 + this.redStep * .07 : soft ? .5 : .32, life: red ? 90 : 40 });
    if (soft && s.run) this.fx.add('fx', { k: 24, x, y: fl + .12, z, w: .5, c: '#9a8260', a: .4, m: 1, life: .5, vy: .4, s: .3 });
  }
  get flash() { const q = this.t - this.boltT; return q < 0 || q > 2 ? 0 : this.calm ? .25 * Math.sin(Math.PI * q / 2) : Math.min(1, q / .1) * Math.exp(-Math.max(0, q - .14) * 2.8); }
}

/* ---------- comic panel: the real frame, cropped at the blow, inked and hung at the side for a moment ---------- */
let panelC = null, panelT = 0;
function comic(src, u, v, tint) {
  const c = panelC || (panelC = document.body.appendChild(Object.assign(document.createElement('canvas'), { id: 'comic', width: 520, height: 340 }))), g = c.getContext('2d'), I = '#0d0c0a', quad = [[26, 10], [512, 26], [492, 326], [8, 306]], path = () => { g.beginPath(); quad.forEach(q => g.lineTo(q[0], q[1])); g.closePath(); };
  const W = src.width, H = src.height, h = H * .34, w = h * 520 / 340, sx = clamp(u * W - w / 2, 0, W - w), sy = clamp(v * H - h * .55, 0, H - h); g.clearRect(0, 0, 520, 340); g.save(); path(); g.clip(); g.filter = 'contrast(1.5) saturate(1.45) brightness(1.45)'; g.drawImage(src, sx, sy, w, h, 0, 0, 520, 340); g.filter = 'none';
  g.globalCompositeOperation = 'multiply'; const q = g.createRadialGradient(260, 170, 70, 260, 170, 310); q.addColorStop(0, '#fff'); q.addColorStop(1, tint); g.fillStyle = q; g.fillRect(0, 0, 520, 340); g.fillStyle = 'rgba(13,12,10,.5)'; for (let y = 4, n = 0; y < 340; y += 8, n++) for (let x = n % 2 * 4; x < 520; x += 8) { const d = Math.hypot(x - 260, y - 170); if (d > 130) { g.beginPath(); g.arc(x, y, Math.min(3.6, (d - 130) / 40), 0, TAU); g.fill(); } }
  g.globalCompositeOperation = 'source-over'; g.fillStyle = I; for (let i = 0; i < 44; i++) { const a = i / 44 * TAU + Math.random() * .1, d = 165 + Math.random() * 60, k = .008 + Math.random() * .026; g.beginPath(); g.moveTo(260 + Math.cos(a) * d, 170 + Math.sin(a) * d * .7); g.lineTo(260 + Math.cos(a - k) * 420, 170 + Math.sin(a - k) * 420); g.lineTo(260 + Math.cos(a + k) * 420, 170 + Math.sin(a + k) * 420); g.fill(); } g.restore();
  g.lineJoin = 'miter'; g.strokeStyle = '#efe7cf'; g.lineWidth = 12; path(); g.stroke(); g.strokeStyle = I; g.lineWidth = 5; path(); g.stroke(); c.classList.add('on'); clearTimeout(panelT); panelT = setTimeout(() => c.classList.remove('on'), 900); return c;
}
window.PZArt = { create: (w, o) => w.art || (w.art = new ArtLayer(w, o)), comic, hidePanel() { if (panelC) panelC.classList.remove('on'); } };
})();
