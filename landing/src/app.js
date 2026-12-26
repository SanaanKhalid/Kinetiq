import { MESH } from "./model.js";

const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const $=id=>document.getElementById(id);
const back=$('back'),gc=$('c'),front=$('front'),b=back.getContext('2d'),x=front.getContext('2d'),gl=gc.getContext('webgl',{alpha:true,antialias:true});
// Unpack: vertex count, triangle count, then 16-bit positions and triangle indices
const buf=Uint8Array.from(atob(MESH),ch=>ch.charCodeAt(0)).buffer;
const [nv,nt]=new Uint32Array(buf,0,2);
const pos=Float32Array.from(new Int16Array(buf,8,nv*3),v=>v/30000);
const idx=new Uint16Array(buf.slice(8+nv*6),0,nt*3);
const nor=new Float32Array(nv*3);
for(let t=0;t<idx.length;t+=3){
  const [i,j,k]=[idx[t]*3,idx[t+1]*3,idx[t+2]*3];
  const u=[0,1,2].map(a=>pos[j+a]-pos[i+a]),v=[0,1,2].map(a=>pos[k+a]-pos[i+a]);
  const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
  for(const o of [i,j,k])for(let a=0;a<3;a++)nor[o+a]+=n[a];
}

let light=document.documentElement.dataset.mode==='light';
$('theme').setAttribute('aria-pressed',light);
$('theme').onclick=()=>{
  light=!light;
  document.documentElement.dataset.mode=light?'light':'dark';
  $('theme').setAttribute('aria-pressed',light);
  try{localStorage.setItem('theme',light?'light':'dark')}catch(e){}
};
const ink3=a=>`rgba(${light?'11,11,13':'245,245,247'},${a})`; // text-coloured strokes on the canvas

let prog,U,mesh,solid,wires,wireCount=0;
if(gl){
  const sh=(type,src)=>{const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(s));return s};
  prog=gl.createProgram();
  gl.attachShader(prog,sh(gl.VERTEX_SHADER,`
    attribute vec3 p,n;uniform float ang,S;uniform vec2 C,R;varying vec3 N;varying float h;
    void main(){
      float c=cos(ang),s=sin(ang);
      vec3 q=vec3(p.x*c+p.z*s,p.y,p.z*c-p.x*s);
      N=vec3(n.x*c+n.z*s,n.y,n.z*c-n.x*s);h=p.y;
      float k=4.0/(4.0-q.z);
      vec2 px=C+vec2(q.x,-q.y)*S*k;
      gl_Position=vec4(px.x/R.x*2.0-1.0,1.0-px.y/R.y*2.0,-q.z*0.5,1.0);
    }`));
  gl.attachShader(prog,sh(gl.FRAGMENT_SHADER,`
    precision mediump float;uniform float scan,wire,cut,light;varying vec3 N;varying float h;
    void main(){
      if(h>cut)discard;
      vec3 red=vec3(1.0,0.12,0.24);
      float edge=cut<0.95?smoothstep(0.07,0.0,cut-h):0.0;
      if(light>0.5){
        if(wire>0.5){gl_FragColor=vec4(0.0,0.0,0.0,0.13)+vec4(red*edge,edge);return;}
        vec3 m=normalize(N);
        float lit=max(dot(m,normalize(vec3(-0.45,0.6,0.65))),0.0),r=pow(1.0-abs(m.z),2.0);
        vec3 base=vec3(0.66,0.68,0.73)+vec3(0.2)*lit;
        base=mix(base,mix(vec3(0.2,0.2,0.24),red,smoothstep(0.35,0.95,r)*0.6),r*0.9);
        base=mix(base,red,smoothstep(0.045,0.0,abs(h-scan))*0.35+edge);
        float a=clamp(0.34+r*0.5,0.0,0.9);
        gl_FragColor=vec4(base*a,a);return;
      }
      if(wire>0.5){gl_FragColor=vec4(vec3(0.11),0.11)+vec4(red*edge,edge);return;}
      vec3 n=normalize(N);
      float key=max(dot(n,normalize(vec3(-0.45,0.6,0.65))),0.0);
      float rim=pow(1.0-abs(n.z),2.0);
      vec3 col=vec3(0.025,0.028,0.04)+vec3(0.62,0.66,0.74)*key*0.2;
      col+=mix(vec3(1.0),red,smoothstep(0.35,0.95,rim)*0.75)*rim*0.9;
      col+=vec3(0.08)*smoothstep(0.86,1.0,sin(h*430.0));
      col+=red*(smoothstep(0.045,0.0,abs(h-scan))*0.25+edge);
      col=min(col,1.0);
      gl_FragColor=vec4(col,max(0.3,max(col.r,max(col.g,col.b))))*0.75;
    }`));
  gl.linkProgram(prog);gl.useProgram(prog);
  const store=(target,data)=>{const o=gl.createBuffer();gl.bindBuffer(target,o);gl.bufferData(target,data,gl.STATIC_DRAW);return o};
  mesh=[['p',pos],['n',nor]].map(([name,data])=>[gl.getAttribLocation(prog,name),store(gl.ARRAY_BUFFER,data)]);
  const e=[];
  for(let t=0;t+5<idx.length;t+=6){const [p,q,r,s]=[idx[t],idx[t+1],idx[t+2],idx[t+5]];e.push(p,q,q,r,r,s,s,p)}
  wires=store(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(e));wireCount=e.length;
  solid=store(gl.ELEMENT_ARRAY_BUFFER,idx);
  U=Object.fromEntries(['ang','S','C','R','scan','wire','cut','light'].map(n=>[n,gl.getUniformLocation(prog,n)]));
  gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
}
const flat=gl?null:gc.getContext('2d'); // still picture if 3D is unavailable

// ---------- dose route, placed from the body's own cross-sections ----------
// [sideways (+ is the body's left), height 0 feet to 1 head, depth 0 back to 1 front, organ glow radius]
const stops=[
  [0,.894,.88,.035],[0,.84,.55,0],[.008,.73,.40,0],[.05,.655,.60,.085],[.015,.58,.66,.11],
  [-.055,.66,.58,.1],[.022,.72,.62,.075],[.02,.84,.55,0],[0,.945,.50,.1]
].map(([px,h,d,glow])=>{
  const y=(h-.5)*1.87;let lo=9,hi=-9;
  for(let i=0;i<nv*3;i+=3)if(Math.abs(pos[i+1]-y)<.02&&Math.abs(pos[i]-px)<.035){lo=Math.min(lo,pos[i+2]);hi=Math.max(hi,pos[i+2])}
  return{p:[px,y,lo+(hi-lo)*d],glow};
});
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
  if(gl)gl.viewport(0,0,gc.width,gc.height);else flat.setTransform(d,0,0,d,0,0);
}
// where the figure stands: beside the text on wide screens, above it on tall ones
function frame(){
  const narrow=W<1000||W<H;
  if(!narrow)return{S:H*.72/1.87,cx:W*.69,cy:H*.535};
  const top=76,textTop=document.querySelector('section.on').getBoundingClientRect().top;
  const tall=Math.max(textTop-top-24,160);
  return{S:tall/1.95,cx:W*.5,cy:top+tall*.49};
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
    b.fillStyle=w>.82?`rgba(255,31,61,${(light?.5:.35)+w*.35})`:ink3((light?.28:.14)+w*.34);
    b.beginPath();b.arc(px,py,.85+w*.85,0,6.283);b.fill();
  }
  // platform rings: solid, each with a small light circling against the body's turn
  [.25,.36,.47].forEach((r,i)=>{
    const rx=S*r,ry=rx*.16,y=cy+S*.94,a=time*(.6-i*.1)+i*2.1;
    b.strokeStyle=`rgba(255,31,61,${(.55-i*.14)*booted})`;b.beginPath();b.ellipse(cx,y,rx,ry,0,0,6.283);b.stroke();
    b.fillStyle=`rgba(255,31,61,${booted})`;b.beginPath();b.arc(cx+Math.cos(a)*rx,y+Math.sin(a)*ry,2.5,0,6.283);b.fill();
  });

  if(gl){
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);
    for(const [loc,o] of mesh){gl.bindBuffer(gl.ARRAY_BUFFER,o);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,3,gl.FLOAT,false,0,0)}
    gl.uniform1f(U.ang,ang);gl.uniform1f(U.S,S);gl.uniform2f(U.C,cx,cy);gl.uniform2f(U.R,W,H);gl.uniform1f(U.cut,cut);gl.uniform1f(U.light,light?1:0);
    gl.uniform1f(U.scan,booted<1?-9:1.1-((time*.07)%1)*2.2);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,solid);gl.uniform1f(U.wire,0);
    gl.colorMask(false,false,false,false);gl.depthFunc(gl.LESS);gl.drawElements(gl.TRIANGLES,idx.length,gl.UNSIGNED_SHORT,0);
    gl.colorMask(true,true,true,true);gl.depthFunc(gl.LEQUAL);gl.drawElements(gl.TRIANGLES,idx.length,gl.UNSIGNED_SHORT,0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,wires);gl.uniform1f(U.wire,1);gl.drawElements(gl.LINES,wireCount,gl.UNSIGNED_SHORT,0);
  }else{
    flat.clearRect(0,0,W,H);flat.fillStyle=ink3(.55);
    for(let i=0;i<nv*3;i+=3)flat.fillRect(cx+pos[i]*S,cy-pos[i+1]*S,1.2,1.2);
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
        g.addColorStop(0,`rgba(255,31,61,${.6*near})`);g.addColorStop(1,'rgba(255,31,61,0)');
        x.fillStyle=g;x.beginPath();x.arc(ox,oy,r,0,6.283);x.fill();
      });
      const trace=(list,style,width)=>{x.strokeStyle=style;x.lineWidth=width;x.beginPath();list.forEach(([u,v],n)=>n?x.lineTo(u,v):x.moveTo(u,v));x.stroke()};
      trace(pts,ink3(.2),1);
      x.shadowColor='#ff1f3d';x.shadowBlur=14;
      trace([...pts.slice(0,i+1),[hx,hy]],'#ff1f3d',2);
      x.fillStyle='#ff1f3d';x.beginPath();x.arc(hx,hy,5,0,6.283);x.fill();x.fill();
      x.shadowBlur=0;x.fillStyle='#fff';x.beginPath();x.arc(hx,hy,2,0,6.283);x.fill();
      x.strokeStyle=ink3(.85);x.lineWidth=1;
      for(let a=0;a<4;a++){const g=time*1.4+a*1.5708;x.beginPath();x.arc(hx,hy,13,g,g+.8);x.stroke()}
    }
  }
}

function tick(ms){
  const dt=prev===null?0:Math.min((ms-prev)/1000,.05);prev=ms;
  if(!still){time+=dt;turn+=dt*.32}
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
function route(){
  const id=['research','about'].includes(location.hash.slice(1))?location.hash.slice(1):'home';
  document.querySelectorAll('section').forEach(s=>s.classList.toggle('on',s.id===id));
  links.forEach(a=>a.hash==='#'+id?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
  ink(current());
}
addEventListener('hashchange', () => {
  resetEntry();
  route();
});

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

addEventListener('resize',()=>{size();route()});
size();route();
document.fonts.ready.then(()=>ink(current()));
if(!still)decode(document.querySelector('#home h1'));
requestAnimationFrame(tick);
