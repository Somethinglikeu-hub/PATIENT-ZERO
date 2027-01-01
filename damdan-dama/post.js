'use strict';
/* contact shadows, sun shafts, glow and the final colour grade. Everything stays sharp: nothing here blurs the picture itself */
function makePost(gl){const cam=new T.OrthographicCamera(-1,1,1,-1,0,1),sc=new T.Scene(),q=new T.Mesh(new T.PlaneGeometry(2,2));q.frustumCulled=false;sc.add(q);
 const VS='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';const mk=(u,f)=>new T.ShaderMaterial({uniforms:u,vertexShader:VS,fragmentShader:'varying vec2 v;\n'+f,depthTest:false,depthWrite:false});
 const u=()=>({value:null}),hf={type:T.HalfFloatType,depthBuffer:false};let rt,ao,bl=[],up=[],sh,w=0,h=0,msaa=4;
 const DEP=`uniform sampler2D tD;uniform vec2 nf;uniform vec2 tf;float lz(vec2 p){float d=texture2D(tD,p).x;return nf.x*nf.y/(nf.y-d*(nf.y-nf.x));}`;
 const mAO=mk({tD:u(),nf:{value:new T.Vector2()},tf:{value:new T.Vector2()},px:{value:new T.Vector2()}},DEP+`uniform vec2 px;
 vec3 P(vec2 p){float z=lz(p);return vec3((p*2.-1.)*tf*z,z);}
 void main(){vec3 p=P(v);if(p.z>120.){gl_FragColor=vec4(1.);return;}vec3 a=P(v+vec2(px.x,0.))-p,b=p-P(v-vec2(px.x,0.)),c=P(v+vec2(0.,px.y))-p,d=p-P(v-vec2(0.,px.y));
 vec3 n=normalize(cross(abs(c.z)<abs(d.z)?c:d,abs(a.z)<abs(b.z)?a:b));float r0=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))*6.283;float o=0.;float rad=mix(.75,1.6,smoothstep(8.,60.,p.z));
 for(int i=0;i<14;i++){float f=(float(i)+.5)/14.;float an=r0+float(i)*2.3999;vec2 of=vec2(cos(an),sin(an))*sqrt(f)*rad/(p.z*tf);vec3 s=P(v+of*.5)-p;float l=length(s);o+=max(dot(s/max(l,1e-4),n)-.12,0.)*smoothstep(rad*1.6,0.,l);}
 gl_FragColor=vec4(mix(clamp(1.-o/14.*3.1,0.,1.),1.,smoothstep(70.,120.,p.z)));}`);
 const mPre=mk({t:u(),px:{value:new T.Vector2()}},`uniform sampler2D t;uniform vec2 px;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec3 s=min(texture2D(t,v+px*(vec2(i&1,i>>1)*2.-1.)).rgb,vec3(14.));c+=s/(1.+max(s.r,max(s.g,s.b))*.25);}c*=.25;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.85,2.2,l),1.);}`);
 const mDn=mk({t:u(),px:{value:new T.Vector2()}},`uniform sampler2D t;uniform vec2 px;void main(){vec3 c=texture2D(t,v).rgb*4.;for(int i=0;i<4;i++)c+=texture2D(t,v+px*(vec2(i&1,i>>1)*2.-1.)).rgb;gl_FragColor=vec4(c/8.,1.);}`);
 const mUp=mk({t:u(),b:u(),px:{value:new T.Vector2()}},`uniform sampler2D t,b;uniform vec2 px;void main(){vec3 c=vec3(0.);for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)c+=texture2D(t,v+px*vec2(i,j)).rgb*(i==0?2.:1.)*(j==0?2.:1.);gl_FragColor=vec4(c/16.*.9+texture2D(b,v).rgb,1.);}`);
 const mSh=mk({tD:u(),t:u(),s:{value:new T.Vector3()}},`uniform sampler2D tD,t;uniform vec3 s;void main(){vec3 c=vec3(0.);vec2 d=(s.xy-v)*.62/26.;vec2 p=v+d*fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));float w=1.;for(int i=0;i<26;i++){p+=d;if(p.x>0.&&p.y>0.&&p.x<1.&&p.y<1.){float k=step(.99995,texture2D(tD,p).x);c+=min(texture2D(t,p).rgb,vec3(4.))*k*w;}w*=.955;}gl_FragColor=vec4(c/26.*s.z*smoothstep(1.1,.0,length(s.xy-v)),1.);}`);
 const mF=mk({t:u(),a:u(),b:u(),s:u(),tD:u(),nf:mAO.uniforms.nf,tf:mAO.uniforms.tf,px:{value:new T.Vector2()},ex:{value:1},k:{value:new T.Vector4()},tm:U.uT},DEP+`uniform sampler2D t,a,b,s;uniform vec2 px;uniform float ex,tm;uniform vec4 k;
 vec3 aces(vec3 c){mat3 A=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777),B=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);c=A*c;c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.4329510)+.238081);return clamp(B*c,0.,1.);}
 void main(){vec3 c=texture2D(t,v).rgb;if(k.x>0.){float z=lz(v),o=0.,w=0.;for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){vec2 p=v+px*2.*vec2(i,j);float g=exp(-abs(lz(p)-z)*3.);o+=texture2D(a,p).r*g;w+=g;}c*=mix(1.,o/max(w,1e-3),.85);}
 c+=texture2D(b,v).rgb*.11+texture2D(s,v).rgb;c*=ex;vec2 e=v-.5;c*=1.-dot(e,e)*.55;c=aces(c*1.25);
 float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.10);c=mix(c,c*c*(3.-2.*c),.22);c=pow(max(c,0.),vec3(1./2.2));c=mix(c,vec3(1.,.95,.88),k.y);c*=1.-k.z;
 c+=(fract(sin(dot(gl_FragCoord.xy+fract(tm)*61.,vec2(12.9898,78.233)))*43758.5453)-.5)/255.*1.5;gl_FragColor=vec4(c,1.);}`);
 const draw=(m,t)=>{q.material=m;gl.setRenderTarget(t);gl.render(sc,cam)};const kill=()=>{[rt,ao,sh,...bl,...up].forEach(x=>x&&x.dispose())};
 return{size(W_,H_,hi){w=W_;h=H_;msaa=hi?4:2;kill();rt=new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,samples:msaa});rt.depthTexture=new T.DepthTexture(w,h,T.UnsignedIntType);const H=(d)=>new T.WebGLRenderTarget(Math.max(2,w/d|0),Math.max(2,h/d|0),hf);ao=H(2);sh=H(4);bl=[2,4,8,16,32,64].map(H);up=[2,4,8,16,32].map(H)},
 render(scene,camera,o){gl.setRenderTarget(rt);gl.render(scene,camera);const tf=Math.tan(camera.fov*PI/360);mAO.uniforms.nf.value.set(camera.near,camera.far);mAO.uniforms.tf.value.set(tf*camera.aspect,tf);
  if(o.hi){mAO.uniforms.tD.value=rt.depthTexture;mAO.uniforms.px.value.set(1/w,1/h);draw(mAO,ao)}
  mPre.uniforms.t.value=rt.texture;mPre.uniforms.px.value.set(.5/w,.5/h);draw(mPre,bl[0]);for(let i=1;i<6;i++){mDn.uniforms.t.value=bl[i-1].texture;mDn.uniforms.px.value.set(1/bl[i-1].width,1/bl[i-1].height);draw(mDn,bl[i])}
  for(let i=4;i>=0;i--){const s=i==4?bl[5]:up[i+1];mUp.uniforms.t.value=s.texture;mUp.uniforms.b.value=bl[i].texture;mUp.uniforms.px.value.set(1/s.width,1/s.height);draw(mUp,up[i])}
  const sp=V3().copy(U.uSun.value).multiplyScalar(500).add(camera.position).project(camera);const on=sp.z<1&&Math.abs(sp.x)<1.9&&Math.abs(sp.y)<1.9;mSh.uniforms.s.value.set(sp.x*.5+.5,sp.y*.5+.5,on?o.shaft*ss(1.9,1.1,Math.max(Math.abs(sp.x),Math.abs(sp.y))):0);mSh.uniforms.tD.value=rt.depthTexture;mSh.uniforms.t.value=rt.texture;draw(mSh,sh);
  const f=mF.uniforms;f.t.value=rt.texture;f.a.value=ao.texture;f.b.value=up[0].texture;f.s.value=sh.texture;f.tD.value=rt.depthTexture;f.px.value.set(1/w,1/h);f.ex.value=NOW.exp;f.k.value.set(o.hi?1:0,o.flash||0,o.fade||0,0);draw(mF,null)}}}
