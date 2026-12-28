import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { creases, tissue, fragmentShader as surface } from "./materials.js";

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
  attribute float cavity;uniform float ang,S;uniform vec2 C,R;varying vec3 n,pos;varying float h,occlusion;
  void main(){
    float c=cos(ang),s=sin(ang);
    vec3 p=(position-vec3(0.0,${MID},0.0))*${HEIGHT.toFixed(6)};
    vec3 q=vec3(p.x*c+p.z*s,p.y,p.z*c-p.x*s);
    n=vec3(normal.x*c+normal.z*s,normal.y,normal.z*c-normal.x*s);h=p.y;pos=position;occlusion=cavity;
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
// The simulator's skin shader is blue; swap its colours for the page's white and grey.
const themed=[['.003,.07,.21','.025,.028,.04'],['.025,.23,.46','.14,.15,.17'],['.08,.32,.54','.34,.35,.38'],
  ['.14,.86,1.2','.9,.91,.95'],['.045,.6,1.','.55,.57,.62'],['.09,.28,.45','.18,.19,.22']]
  .reduce((src,[from,to])=>src.replace(`vec3(${from})`,`vec3(${to})`),surface);
// translucent skin, with a pale scan line
const shell=place(new T.ShaderMaterial({
  fragmentShader:themed.replace('uniform float strength;','uniform float strength,scan;').replace('#include <colorspace_fragment>',
    'float line=smoothstep(.045,.0,abs(h-scan));gl_FragColor.rgb+=vec3(.8,.81,.86)*line*.6;gl_FragColor.a+=line*.18;\n  #include <colorspace_fragment>'),
  uniforms:{tone:{value:new T.Color()},age:{value:0},solid:{value:false},bones:{value:false},strength:{value:1}},
  transparent:true,depthWrite:false
}),{scan:shared.scan});
const bone=place(new T.ShaderMaterial({
  fragmentShader:`varying vec3 n;void main(){
    float l=max(0.0,dot(normalize(n),normalize(vec3(-.5,.6,.65))));
    gl_FragColor=vec4(vec3(.89,.89,.92)*(.35+.65*l),.127);
    #include <colorspace_fragment>
  }`,uniforms:{},transparent:true,depthWrite:false
}),{});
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
// The page carries its own copy of the three models it draws.
const models=`${import.meta.env.BASE_URL.replace(/\/?$/,'/')}anatomy/`;
const loader=new GLTFLoader();
Promise.all(['male','organs','male-bones'].map(async file=>{
  const {scene:model}=await loader.loadAsync(models+file+'.glb');
  const meshes=[];model.traverse(o=>o.isMesh&&meshes.push(o));
  for(const o of meshes){
    const g=o.geometry,name=o.name;
    g.computeVertexNormals();
    const skin=name==='Surface';
    if(skin||name==='Skeleton')g.setAttribute('cavity',new T.BufferAttribute(new Float32Array(g.attributes.position.count).fill(1),1));
    else creases(g);
    if(skin)still_points=g.attributes.position;
    const [material,order]=skin?[shell,12]:name==='Skeleton'?[bone,2]:organ(name);
    const part=new T.Mesh(g,material);
    part.frustumCulled=false;part.renderOrder=order;
    scene.add(part);
  }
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
const BOOT=still?0:2.2,SPEED=.45,TRAVEL=(stops.length-1)/SPEED,CYCLE=TRAVEL+1;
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
function homeFrame(){
  const narrow=W<1000||W<H;
  if(!narrow)return{S:H*.77/1.87,cx:W*.67,cy:H*.54};
  const top=76,textTop=$('home').querySelector('h1').getBoundingClientRect().top+scrollY;
  const tall=Math.max(textTop-top-24,160);
  return{S:tall/1.95,cx:W*.5,cy:top+tall*.49};
}
// Put a height on the body (model metres) at a chosen spot on the screen.
function closeUp(height,size,sx,sy){
  const S=H*size/1.87;
  return{S,cx:W*sx,cy:H*sy+(height-MID)*HEIGHT*S};
}
const sections=[...document.querySelectorAll('section')];
let scrolled=null;
function scrollPosition(){ // 0 = home, 1 = research, 2 = about
  let n=0;
  while(n<sections.length-1&&scrollY>=sections[n+1].offsetTop)n++;
  const next=sections[n+1];
  return next?n+(scrollY-sections[n].offsetTop)/(next.offsetTop-sections[n].offsetTop):n;
}
function frame(){
  const narrow=W<1000||W<H;
  const keys=[homeFrame(),
    narrow?closeUp(1.2,1.5,.5,.34):closeUp(1.17,1.75,.3,.54),   // research: the organs
    narrow?closeUp(1.6,2.1,.5,.34):closeUp(1.58,2.4,.7,.52)];   // about: the head
  const goal=scrollPosition();
  scrolled=still||scrolled===null?(still?Math.round(goal):goal):scrolled+(goal-scrolled)*.12;
  const n=Math.min(Math.floor(scrolled),keys.length-2),f=Math.min(Math.max(scrolled-n,0),1),e=f*f*(3-2*f);
  const mix=k=>keys[n][k]+(keys[n+1][k]-keys[n][k])*e;
  return{S:mix('S'),cx:mix('cx'),cy:mix('cy')};
}

function draw(){
  const booted=BOOT?Math.min(time/BOOT,1):1;
  const cut=booted<1?-.96+booted*1.93:2;
  const f0=frame(),ang=turn,cs=Math.cos(ang),sn=Math.sin(ang);
  // entering: fly toward the stomach
  const z=zoom*zoom,target=stops[3].p,trz=target[2]*cs-target[0]*sn,tx=target[0]*cs+target[2]*sn;
  const S=f0.S*(1+z*7);
  const cx=f0.cx+(W/2-tx*S-f0.cx)*zoom,cy=f0.cy+(H/2+target[1]*S-f0.cy)*zoom;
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
  if(booted===1){
    const t=(time-BOOT)%CYCLE,pts=curve.map(project);
    {
      const at=Math.min(t*SPEED,stops.length-1);           // position in stops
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
    zoom = Math.min(Math.max(ms - entryStarted, 0) / 1300, 1);
    $('veil').style.opacity = Math.max((zoom - 0.55) / 0.45, 0);
    main.style.opacity = 1 - Math.min(zoom * 3, 1);
    if (zoom === 1) {
      entryStarted = null;
      location.assign(enter.href);
    }
  }
  draw();requestAnimationFrame(tick);
}

enter.addEventListener('click', event => {
  if (still || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  entryStarted ??= performance.now();
});

function resetEntry() {
  entryStarted = null;
  zoom = 0;
  $('veil').style.opacity = '';
  main.style.opacity = '';
  enter.style.translate = '';
}

addEventListener('pageshow', event => {
  if (event.persisted) resetEntry();
});
addEventListener('keydown', event => {
  if (event.key === 'Escape' && entryStarted !== null) resetEntry();
});

// sliding underline
const links=[...document.querySelectorAll('nav a')];
const ink=a=>{$('ink').style.left=a.offsetLeft+12+'px';$('ink').style.width=a.offsetWidth-24+'px'};
const current=()=>document.querySelector('nav a[aria-current]');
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

// title decodes on load
function decode(el){
  const word=el.textContent,glyphs='ABCDEFGHKLMNPRSTVXZ0123456789<>/';let n=0;
  const step=setInterval(()=>{
    n+=.34;el.textContent=[...word].map((c,i)=>i<n?c:glyphs[Math.random()*glyphs.length|0]).join('');
    if(n>=word.length){clearInterval(step);el.textContent=word}
  },45);
}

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
if(!still)decode(document.querySelector('#home h1'));
requestAnimationFrame(tick);
