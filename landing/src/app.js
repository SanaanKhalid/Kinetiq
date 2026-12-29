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
const shared={ang:{value:0},S:{value:1},C:{value:new T.Vector2()},R:{value:new T.Vector2()},scan:{value:-9},cut:{value:2}};
const vertexShader=`
  attribute vec4 _visibility;uniform float ang,S;uniform vec2 C,R;
  varying vec3 n,pos;varying float h,sky,relief,branchKind,accent;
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
    vec2 px=C+vec2(q.x,-q.y)*S*k;
    gl_Position=vec4(px.x/R.x*2.0-1.0,1.0-px.y/R.y*2.0,-q.z*0.5,1.0);
  }`;
// Colours come from the simulator's own shaders; the page only adds its projection and boot reveal.
const reveal=src=>src.replace('void main(){','uniform float cut;varying float h;\nvoid main(){if(h>cut)discard;');
const place=(material,extra)=>{
  material.vertexShader=vertexShader;material.fragmentShader=reveal(material.fragmentShader);
  Object.assign(material.uniforms,{ang:shared.ang,S:shared.S,C:shared.C,R:shared.R,cut:shared.cut},extra);
  return material;
};
// translucent skin, with a pale scan line
const shell=place(new T.ShaderMaterial({
  fragmentShader:surface.replace('uniform float age,strength;','uniform float age,strength,scan;').replace('#include <colorspace_fragment>',
    'float line=smoothstep(.045,.0,abs(h-scan));gl_FragColor.rgb+=vec3(.8,.81,.86)*line*.35;gl_FragColor.a+=line*.12;\n  #include <colorspace_fragment>'),
  uniforms:{tone:{value:new T.Color()},age:{value:0},solid:{value:false},bones:{value:false},female:{value:false},strength:{value:1}},
  transparent:true,depthWrite:false
}),{scan:shared.scan});
const bone=place(boneMaterial(),{});
bone.uniforms.alpha.value=.108;
// same opacity, glow and draw order as the simulator's anatomy view
const organ=name=>{
  const vessel=name==='Veins'||name==='Arteries';
  const opacity=name==='Liver'?.81:name==='Lungs'?.235:name==='Airways'?.36:vessel?.75:.91;
  const material=place(tissue(name),{});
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
const DOSE=[1,4,5,8,8];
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
  const keys=[homeFrame(true),
    narrow?closeUp(.9,.8,.5,.3):homeFrame(false),                   // how it works: the whole body
    narrow?closeUp(1.2,1.5,.5,.34):closeUp(1.17,1.75,.3,.54),   // research: the organs
    narrow?closeUp(1.6,2.1,.5,.34):closeUp(1.58,2.4,.7,.52),    // about: the head
    narrow?closeUp(.9,.8,.5,.3):closeUp(.865,.77,.27,.54)];    // faq: step back
  const goal=scrollPosition();
  scrolled=still||scrolled===null?(still?Math.round(goal):goal):scrolled+(goal-scrolled)*.12;
  const n=Math.min(Math.floor(scrolled),keys.length-2),f=Math.min(Math.max(scrolled-n,0),1),e=f*f*(3-2*f);
  const mix=k=>keys[n][k]+(keys[n+1][k]-keys[n][k])*e;
  return{S:mix('S'),cx:mix('cx'),cy:mix('cy')};
}
// Where the dose is, in stops. It starts already swallowed on the home screen.
function dosePosition(){
  const n=Math.min(Math.floor(scrolled),DOSE.length-2),f=clamp(scrolled-n);
  return DOSE[n]+(DOSE[n+1]-DOSE[n])*f;
}

function draw(){
  const booted=BOOT?Math.min(time/BOOT,1):1;
  const cut=booted<1?-.96+booted*1.93:2;
  const f0=frame(),ang=turn,cs=Math.cos(ang),sn=Math.sin(ang);
  // entering: fly toward the stomach
  const z=zoom*zoom*zoom,glide=zoom*zoom*(3-2*zoom),target=stops[3].p,trz=target[2]*cs-target[0]*sn,tx=target[0]*cs+target[2]*sn;
  const S=f0.S*(1+z*7);
  const cx=f0.cx+(W/2-tx*S-f0.cx)*glide,cy=f0.cy+(H/2+target[1]*S-f0.cy)*glide;
  const project=([px,py,pz])=>{const rx=px*cs+pz*sn,rz=pz*cs-px*sn,k=4/(4-rz);return[cx+rx*S*k,cy-py*S*k]};

  b.clearRect(0,0,W,H);
  for(const [u,v,w] of dust){
    const px=(u*W+Math.sin(time*.2+w*9)*18),py=((v-time*(.008+w*.012))%1+1)%1*H;
    b.fillStyle=w>.82?`rgba(255,31,61,${.35+w*.35})`:ink3(.14+w*.34);
    b.beginPath();b.arc(px,py,.85+w*.85,0,6.283);b.fill();
  }
  // one thin ring under the body
  b.strokeStyle=ink3(.6*booted);b.lineWidth=1.25;b.beginPath();b.ellipse(cx,cy+S*.94,S*.38,S*.061,0,0,6.283);
  b.shadowColor='rgba(230,234,245,.75)';b.shadowBlur=14;b.stroke();b.shadowBlur=0;

  if(gl){
    shared.ang.value=ang;shared.S.value=S;shared.C.value.set(cx,cy);shared.R.value.set(W,H);
    shared.cut.value=cut;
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
      // organs light up as the dose reaches them
      stops.forEach((s,n)=>{
        const near=Math.max(0,1-Math.abs(at-n)*1.25);
        if(!s.glow||!near)return;
        const [ox,oy]=project(s.p),r=s.glow*S*(1+near*.35),g=x.createRadialGradient(ox,oy,0,ox,oy,r);
        g.addColorStop(0,`rgba(255,176,30,${.6*near})`);g.addColorStop(1,'rgba(255,150,15,0)');
        x.fillStyle=g;x.beginPath();x.arc(ox,oy,r,0,6.283);x.fill();
      });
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
  if(!still){if(ready)time+=dt;turn+=dt*.32}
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
