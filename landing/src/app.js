import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
// The simulator's own models and materials, so the two always match.
import { tissue, boneMaterial, ensureAtlasLighting, fragmentShader as surface } from "../../src/scene/materials.ts";
import bodyUrl from "../../src/atlas-models/male.glb?url";
import organsUrl from "../../src/atlas-models/organs.glb?url";
import bonesUrl from "../../src/atlas-models/male-bones.glb?url";

const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const $=id=>document.getElementById(id);
const back=$('back'),gc=$('c'),front=$('front'),b=back.getContext('2d'),x=front.getContext('2d');
let gl=null;try{gl=new T.WebGLRenderer({canvas:gc,alpha:true,antialias:true})}catch(e){}
const ink3=a=>`rgba(245,245,247,${a})`; // text-coloured strokes on the canvas

// ---------- the body: anatomy meshes from the simulator ----------
// The body is projected the same way as the 2D overlay drawn on top of it, so the two stay aligned.
const HEIGHT=1.87/1.73,MID=.865; // model metres -> overlay units, centred on the body
const local=(px,py,pz)=>[px*HEIGHT,(py-MID)*HEIGHT,pz*HEIGHT];
const shared={ang:{value:0},S:{value:1},C:{value:new T.Vector2()},R:{value:new T.Vector2()},scan:{value:-9},cut:{value:2},mouse:{value:new T.Vector2()},lens:{value:0},lensR:{value:100}};
const vertexShader=`
  attribute vec4 _visibility;uniform float ang,S;uniform vec2 C,R;
  varying vec3 n,pos;varying float h,sky,relief,branchKind,accent;varying vec2 scr;
  void main(){
    float c=cos(ang),s=sin(ang);
    vec3 m=(modelMatrix*vec4(position,1.0)).xyz;
    vec3 p=(m-vec3(0.0,${MID},0.0))*${HEIGHT.toFixed(6)};
    vec3 q=vec3(p.x*c+p.z*s,p.y,p.z*c-p.x*s);
    vec3 w=normalize(mat3(modelMatrix)*normal);
    n=vec3(w.x*c+w.z*s,w.y,w.z*c-w.x*s);h=p.y;pos=m;
    sky=_visibility.x;relief=_visibility.w>.5?2.0*_visibility.y-1.0:0.0;
    branchKind=_visibility.w>.5?_visibility.z:0.0;accent=0.0;
    float k=4.0/(4.0-q.z);
    vec2 px=C+vec2(q.x,-q.y)*S*k;scr=px;
    gl_Position=vec4(px.x/R.x*2.0-1.0,1.0-px.y/R.y*2.0,-q.z*0.5,1.0);
  }`;
// Colours come from the simulator's own shaders; the page only adds its projection and boot reveal.
// Around the pointer the figure turns x-ray: bones brighten and the soft tissue thins (kind 0 skin, 1 organ, 2 bone).
const reveal=src=>src.replace('void main(){','uniform float cut,lens,lensR,kind;uniform vec2 mouse;varying float h;varying vec2 scr;\nvoid surfaceMain(){if(h>cut)discard;')+`
void main(){
  surfaceMain();
  float ray=lens*(1.0-smoothstep(lensR*.3,lensR,distance(scr,mouse)));
  if(kind>1.5){gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.80,.87,1.0),ray*.75);gl_FragColor.a=mix(gl_FragColor.a,min(1.0,gl_FragColor.a*4.5+.06),ray);}
  else if(kind>.5){gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(dot(gl_FragColor.rgb,vec3(.3,.6,.1)))*vec3(.85,.95,1.15),ray*.7);gl_FragColor.a*=1.0-ray*.65;}
  else{gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.62,.72,.95),ray*.35);}
}`;
const place=(material,extra,kind)=>{
  material.vertexShader=vertexShader;material.fragmentShader=reveal(material.fragmentShader);
  Object.assign(material.uniforms,{ang:shared.ang,S:shared.S,C:shared.C,R:shared.R,cut:shared.cut,mouse:shared.mouse,lens:shared.lens,lensR:shared.lensR,kind:{value:kind}},extra);
  return material;
};
// translucent skin, with a pale scan line
const shell=place(new T.ShaderMaterial({
  fragmentShader:surface.replace('uniform float age,strength;','uniform float age,strength,scan;').replace('#include <colorspace_fragment>',
    'float line=smoothstep(.045,.0,abs(h-scan));gl_FragColor.rgb+=vec3(.8,.81,.86)*line*.35;gl_FragColor.a+=line*.12;\n  #include <colorspace_fragment>'),
  uniforms:{tone:{value:new T.Color()},age:{value:0},solid:{value:false},bones:{value:false},female:{value:false},strength:{value:1}},
  transparent:true,depthWrite:false
}),{scan:shared.scan},0);
const bone=place(boneMaterial(),{},2);
bone.uniforms.alpha.value=.108;
// same opacity, glow and draw order as the simulator's anatomy view
const organ=name=>{
  const vessel=name==='Veins'||name==='Arteries';
  const opacity=name==='Liver'?.81:name==='Lungs'?.235:name==='Airways'?.36:vessel?.75:.91;
  const material=place(tissue(name),{},1);
  material.uniforms.opacity.value=opacity;material.uniforms.emission.value=vessel?.48:.028;
  material.depthWrite=opacity>.5;
  return[material,name==='Liver'?10:vessel?7:opacity>.5?5:3];
};

const scene=new T.Scene(),camera=new T.Camera();
let ready=false,still_points=null;
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
Promise.all([bodyUrl,organsUrl,bonesUrl].map(async url=>{
  const {scene:model}=await loader.loadAsync(url);
  model.traverse(o=>{
    if(!o.isMesh)return;
    ensureAtlasLighting(o.geometry);
    const skin=o.name==='Surface';
    if(skin)still_points=o.geometry.attributes.position;
    const [material,order]=skin?[shell,12]:o.name==='Skeleton'?[bone,2]:organ(o.name);
    o.material=material;o.frustumCulled=false;o.renderOrder=order;
  });
  scene.add(model);
})).catch(e=>console.error('The body model did not load.',e)).finally(()=>{ready=true});
const flat=gl?null:gc.getContext('2d'); // still picture if 3D is unavailable

// ---------- dose route, placed from the body's own cross-sections ----------
// [sideways (+ is the body's left), height 0 feet to 1 head, depth 0 back to 1 front, organ glow radius]
const stops=[
  [0,1.537,.092,.035],[0,1.49,-.005,0],[0,1.33,-.012,0],[.06,1.18,.075,.085],[.02,1.02,.06,.11],
  [-.06,1.19,.045,.1],[.03,1.29,.05,.075],[0,1.49,.01,0],[0,1.64,0,.1]
].map(([px,py,pz,glow])=>({p:local(px,py,pz),glow}));
const STEP=14,curve=[];
for(let i=0;i<stops.length-1;i++){
  const [a,c,d,e]=[stops[Math.max(i-1,0)],stops[i],stops[i+1],stops[Math.min(i+2,stops.length-1)]].map(s=>s.p);
  for(let j=0;j<STEP;j++){const f=j/STEP;
    curve.push([0,1,2].map(k=>.5*(2*c[k]+(d[k]-a[k])*f+(2*a[k]-5*c[k]+4*d[k]-e[k])*f*f+(3*c[k]-a[k]-3*d[k]+e[k])*f*f*f)));}
}
curve.push(stops[stops.length-1].p);

// ---------- state ----------
const BOOT=still?0:2.2;
// Scrolling moves the dose. One entry per section: the stop it rests at (throat, intestine, liver, brain, brain).
const DOSE=[1,4,5,8];
const LIT=[.9,2.9,3.9]; // how far the dose must be for each "How it works" step to light up
const steps=[...document.querySelectorAll('.steps li')];
steps[0]?.parentElement.classList.add('live');
const level=$('level');
const clamp=v=>Math.min(Math.max(v,0),1);
let W,H,time=still?BOOT+9:0,prev=null,turn=0,zoom=0;
let entryStarted = null;
const enter = $('enter');
const main = document.querySelector('main');

const dust=Array.from({length:70},()=>[Math.random(),Math.random(),Math.random()]);
function size(){
  const d=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;
  for(const el of [back,gc,front]){el.width=W*d;el.height=H*d}
  b.setTransform(d,0,0,d,0,0);x.setTransform(d,0,0,d,0,0);
  if(gl){gl.setPixelRatio(d);gl.setSize(W,H,false)}else flat.setTransform(d,0,0,d,0,0);
}
// where the figure stands: beside the text on wide screens, above it on tall ones
function homeFrame(big){ // big: the landing view before any scrolling
  const narrow=W<1000||W<H;
  if(!narrow)return{S:H*(big?.783:.77)/1.87,cx:W*(big?.69:.67),cy:H*.54};
  const top=big?66:76,textTop=$('home').querySelector('h1').getBoundingClientRect().top+scrollY;
  const tall=Math.max(textTop-top-(big?34:24),160); // room between the ring and the title
  return{S:tall/(big?2.04:1.95),cx:W*.5,cy:top+tall*.49};
}
// Put a height on the body (model metres) at a chosen spot on the screen.
function closeUp(height,size,sx,sy){
  const S=H*size/1.87;
  return{S,cx:W*sx,cy:H*sy+(height-MID)*HEIGHT*S};
}
const sections=[...document.querySelectorAll('section')];
let scrolled=null;
function scrollPosition(){ // 0 = home, then one step per section
  let n=0;
  while(n<sections.length-1&&scrollY>=sections[n+1].offsetTop)n++;
  const next=sections[n+1];
  return next?n+(scrollY-sections[n].offsetTop)/(next.offsetTop-sections[n].offsetTop):n;
}
function frame(){
  const narrow=W<1000||W<H;
  const goal=scrollPosition();
  scrolled=still||scrolled===null?(still?Math.round(goal):goal):scrolled+(goal-scrolled)*.12;
  // Past the first screen the camera flies in and holds the dose at a chosen spot.
  const ang=still?0:scrolled*Math.PI*2/3,cs=Math.cos(ang),sn=Math.sin(ang);
  const u=Math.min(dosePosition()*STEP,curve.length-1.001),i=Math.floor(u);
  const [px,py,pz]=curve[i].map((v,k)=>v+(curve[i+1][k]-v)*(u-i));
  const rx=px*cs+pz*sn,k=4/(4-(pz*cs-px*sn));
  const follow=(size,sx,sy)=>{const S=H*size/1.87;return{S,cx:W*sx-rx*S*k,cy:H*sy+py*S*k}};
  // first screen: centred, framed from the waist up
  const near=H*1.12/1.87;
  const keys=[{S:near,cx:W*.5,cy:(narrow?70:84)+near*.94},
    narrow?follow(1.6,.5,.34):follow(1.9,.7,.48),     // library: beside the headline
    narrow?follow(1.75,.5,.32):follow(2.2,.3,.5),       // two medicines: the organs
    {S:near,cx:W*.5,cy:(narrow?70:84)+near*.94}];       // closing: centred and facing front, as at the start
  const n=Math.min(Math.floor(scrolled),keys.length-2),f=Math.min(Math.max(scrolled-n,0),1),e=f*f*(3-2*f);
  const mix=k=>keys[n][k]+(keys[n+1][k]-keys[n][k])*e;
  let S=mix('S'),cy=mix('cy');
  return{S,cx:mix('cx'),cy};
}
// Where the dose is, in stops. It starts already swallowed on the home screen.
function dosePosition(){
  const n=Math.min(Math.floor(scrolled),DOSE.length-2),f=clamp(scrolled-n);
  return DOSE[n]+(DOSE[n+1]-DOSE[n])*f;
}

// the x-ray spot follows a mouse or pen resting over the figure
const pointer={x:0,y:0,on:false};
addEventListener('pointermove',e=>{if(e.pointerType==='touch')return;pointer.x=e.clientX;pointer.y=e.clientY;pointer.on=!e.target.closest?.('a,button,header,footer')},{passive:true});
document.documentElement.addEventListener('pointerleave',()=>{pointer.on=false});

function draw(){
  const booted=BOOT?Math.min(time/BOOT,1):1;
  const cut=booted<1?-.96+booted*1.93:2;
  const f0=frame();
  // scrolling turns the body: a third of a turn per section, facing front again at the end
  if(!still)turn=scrolled*Math.PI*2/3;
  const ang=turn,cs=Math.cos(ang),sn=Math.sin(ang);
  // entering: fly toward the stomach
  const z=zoom*zoom*zoom,glide=zoom*zoom*(3-2*zoom),target=stops[3].p,trz=target[2]*cs-target[0]*sn,tx=target[0]*cs+target[2]*sn;
  const S=f0.S*(1+z*7);
  const cx=f0.cx+(W/2-tx*S-f0.cx)*glide,cy=f0.cy+(H/2+target[1]*S-f0.cy)*glide;
  const project=([px,py,pz])=>{const rx=px*cs+pz*sn,rz=pz*cs-px*sn,k=4/(4-rz);return[cx+rx*S*k,cy-py*S*k]};

  // on the first screen the figure fades away below the waist, behind the words
  const away=clamp(Math.min(scrolled,sections.length-1-scrolled)); // fades again behind the closing words
  const mask=away<1?`linear-gradient(#000 ${42+away*60}%,transparent ${76+away*60}%)`:'';
  gc.style.maskImage=front.style.maskImage=mask;
  b.clearRect(0,0,W,H);
  // faint light behind the body, breathing slowly
  const breath=still?1:1+Math.sin(time*.7)*.06;
  const light=(lx,ly,r,flat,stops)=>{
    b.save();b.translate(lx,ly);b.scale(1,flat);
    const g=b.createRadialGradient(0,0,0,0,0,r);
    for(const [at,colour] of stops)g.addColorStop(at,colour);
    b.fillStyle=g;b.beginPath();b.arc(0,0,r,0,6.283);b.fill();b.restore();
  };
  light(cx,cy-S*.28,S*1.45*breath,1,[[0,`rgba(226,136,116,${.14*booted})`],[.4,`rgba(158,59,70,${.075*booted})`],[1,'rgba(100,35,60,0)']]);
  // soft, blurred circles drifting upward behind the figure
  for(const [u,v,w] of dust.slice(0,22)){
    // nearer circles are bigger and rush past faster as the page scrolls
    const depth=scrolled||0,px=u*W+Math.sin(time*.15+w*9)*24,py=((v-time*(.008+w*.012)-depth*(.15+w*w*.9))%1+1)%1*(H+160)-80;
    light(px,py,7+w*w*34,1,[[0,`rgba(${235+w*12|0},${163+w*56|0},${159+w*35|0},${.125+w*.085})`],[.45,`rgba(${228+w*15|0},${150+w*54|0},150,${.055+w*.038})`],[1,'rgba(228,150,145,0)']]);
  }

  if(gl){
    shared.ang.value=ang;shared.S.value=S;shared.C.value.set(cx,cy);shared.R.value.set(W,H);
    shared.cut.value=cut;
    const over=pointer.on&&booted===1&&Math.abs(pointer.x-cx)<S*.42&&Math.abs(pointer.y-cy)<S*.98;
    if(over){ // glide after the pointer, or jump to it when the spot is just appearing
      const ease=shared.lens.value<.05||still?1:.22;
      shared.mouse.value.x+=(pointer.x-shared.mouse.value.x)*ease;
      shared.mouse.value.y+=(pointer.y-shared.mouse.value.y)*ease;
    }
    shared.lens.value=still?+over:shared.lens.value+((over?1:0)-shared.lens.value)*.1;
    shared.lensR.value=Math.min(Math.max(S*.15,70),170);
    shared.scan.value=booted<1?-9:1.1-((time*.07)%1)*2.2;
    gl.render(scene,camera);
  }else{
    flat.clearRect(0,0,W,H);flat.fillStyle=ink3(.55);
    if(still_points)for(let i=0;i<still_points.count;i+=4){const[px,py]=local(still_points.getX(i),still_points.getY(i),0);flat.fillRect(cx+px*S,cy-py*S,1.2,1.2)};
  }

  x.clearRect(0,0,W,H);
  // the drug level curve draws itself as Research comes into view
  if(level)level.style.strokeDashoffset=1-clamp((scrolled-1.15)/.85);
  if(booted===1){
    const pts=curve.map(project);
    const at=dosePosition();                                 // position in stops
    steps.forEach((li,n)=>li.classList.toggle('lit',at>=LIT[n]));
    {
      const u=Math.min(at*STEP,pts.length-1.001),i=Math.floor(u),f=u-i,p=pts[i],q=pts[i+1];
      const hx=p[0]+(q[0]-p[0])*f,hy=p[1]+(q[1]-p[1])*f;
      const trace=(list,style,width)=>{x.strokeStyle=style;x.lineWidth=width;x.beginPath();list.forEach(([u,v],n)=>n?x.lineTo(u,v):x.moveTo(u,v));x.stroke()};
      trace(pts,ink3(.2),1);
      const done=[...pts.slice(0,i+1),[hx,hy]];
      x.shadowColor='#ff9d0f';x.shadowBlur=16;
      trace(done,'#ffb31f',3.2);
      x.shadowBlur=0;trace(done,'#ffef9a',1.3);
      x.shadowBlur=16;x.fillStyle='#ffbd2e';x.beginPath();x.arc(hx,hy,5,0,6.283);x.fill();x.fill();
      x.shadowBlur=0;x.fillStyle='#fff6cf';x.beginPath();x.arc(hx,hy,2.4,0,6.283);x.fill();
      x.strokeStyle=ink3(.85);x.lineWidth=1;
      for(let a=0;a<4;a++){const g=time*1.4+a*1.5708;x.beginPath();x.arc(hx,hy,13,g,g+.8);x.stroke()}
    }
  }
}

function tick(ms){
  const dt=prev===null?0:Math.min((ms-prev)/1000,.05);prev=ms;
  if(!still&&ready)time+=dt;
  if (entryStarted !== null) {
    zoom = Math.min(Math.max(ms - entryStarted, 0) / 1400, 1);
    const dark = clamp((zoom - 0.5) / 0.45);
    $('veil').style.opacity = dark * dark * (3 - 2 * dark);
    fadePage(1 - clamp(zoom * 2.5));
    if (zoom === 1) {
      entryStarted = null;
      location.assign(enter.href);
    }
  }
  draw();requestAnimationFrame(tick);
}

// fetch the simulator's files once the page has settled, so it opens without a wait
addEventListener('load', () => setTimeout(async () => {
  if (new URL(enter.href).origin !== location.origin) return;
  const page = await fetch(enter.href).then(r => r.ok ? r.text() : '').catch(() => '');
  for (const [file] of page.matchAll(/\/assets\/[^"]+\.(?:js|css)/g)) {
    document.head.append(Object.assign(document.createElement('link'), { rel: 'prefetch', href: file }));
  }
}, 1500));

enter.addEventListener('click', event => {
  if (still || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  entryStarted ??= performance.now();
});

function fadePage(opacity) {
  for (const el of [main, document.querySelector('header'), document.querySelector('footer')]) el.style.opacity = opacity;
}

function resetEntry() {
  entryStarted = null;
  zoom = 0;
  $('veil').style.opacity = '';
  fadePage('');
  enter.style.translate = '';
}

addEventListener('pageshow', event => {
  if (event.persisted) resetEntry();
});
addEventListener('keydown', event => {
  if (event.key === 'Escape' && entryStarted !== null) resetEntry();
});

// sliding underline
const links=[...document.querySelectorAll('header nav a')];
// the underline hides on the home screen, which has no tab
const ink=a=>{const s=$('ink').style;s.opacity=a?1:0;if(a){s.left=a.offsetLeft+12+'px';s.width=a.offsetWidth-24+'px'}};
const current=()=>document.querySelector('header nav a[aria-current]');
for(const a of links){a.onpointerenter=a.onfocus=()=>ink(a);a.onpointerleave=a.onblur=()=>ink(current())}
let active=null;
function route(){
  const id=sections[Math.round(scrollPosition())].id;
  if(id===active)return;
  active=id;
  links.forEach(a=>a.hash==='#'+id?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
  ink(current());
}
addEventListener('scroll',route,{passive:true});
const seen=new IntersectionObserver(found=>found.forEach(f=>f.isIntersecting&&f.target.classList.add('seen')),{threshold:.35});
sections.forEach(el=>seen.observe(el));
addEventListener('hashchange', resetEntry);

if (!still) addEventListener('pointermove', event => {
  if (event.pointerType !== 'mouse' || !enter.offsetParent) return;
  const rect = enter.getBoundingClientRect();
  const [x = 0, y = 0] = getComputedStyle(enter).translate.split(' ').map(value => parseFloat(value) || 0);
  const dx = event.clientX - (rect.left - x + rect.width / 2);
  const dy = event.clientY - (rect.top - y + rect.height / 2);
  enter.style.translate = Math.abs(dx) < rect.width / 2 + 80 && Math.abs(dy) < rect.height / 2 + 80
    ? `${dx * 0.35}px ${dy * 0.45}px`
    : '0px 0px';
});

addEventListener('resize',()=>{size();active=null;route()});
size();route();
document.fonts.ready.then(()=>ink(current()));
requestAnimationFrame(tick);
