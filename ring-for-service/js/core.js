'use strict';
/* helpers and asset loading. Assets are scripts that call ASSET(name, header, base64), so the game also runs from a plain folder. */
const $=s=>document.querySelector(s),PI=Math.PI,clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),lerp=(a,b,t)=>a+(b-a)*t,smooth=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)},rnd=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0],wrap=a=>{a%=2*PI;return a>PI?a-2*PI:a<-PI?a+2*PI:a},damp=(a,b,k,dt)=>lerp(a,b,1-Math.exp(-k*dt));
const HASH=location.hash.slice(1),Q=Object.fromEntries(HASH.split('&').filter(Boolean).map(s=>{const i=s.indexOf('=');return i<0?[s,'1']:[s.slice(0,i),decodeURIComponent(s.slice(i+1))]}));
const _as={};function ASSET(n,h,b){_as[n]={h,b}}
const V_='?v='+(window.VERSION||1);
function loadAsset(n){return new Promise((ok,no)=>{if(_as[n])return ok(_as[n]);const s=document.createElement('script');s.src='assets/'+n+'.js'+(location.protocol=='file:'?'':V_);s.onload=()=>{s.remove();_as[n]?ok(_as[n]):no(Error('asset '+n))};s.onerror=()=>no(Error('asset '+n));document.head.append(s)})}
function bytes(b64){const s=atob(b64),a=new Uint8Array(s.length);for(let i=0;i<a.length;i++)a[i]=s.charCodeAt(i);return a}
async function gunzip(u8){return new Response(new Blob([u8]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()}
function image(b64,type='image/webp'){return new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=`data:${type};base64,`+b64})}
const store={get(k,d){try{const v=JSON.parse(localStorage.getItem('rfs_'+k));return v===null?d:v}catch(e){return d}},set(k,v){try{localStorage.setItem('rfs_'+k,JSON.stringify(v))}catch(e){}}};
