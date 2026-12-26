import * as T from "three";

// Older atlas exports have positions only. A missing normal makes every
// fragment look like a silhouette edge, turning the glass shell opaque.
export function ensureAtlasLighting(geometry: T.BufferGeometry) {
  if (!geometry.hasAttribute("normal")) geometry.computeVertexNormals();
  if (!geometry.hasAttribute("_visibility")) {
    // Use full visibility in the absence of baked occlusion.
    const count = geometry.getAttribute("position").count;
    geometry.setAttribute(
      "_visibility",
      new T.BufferAttribute(new Uint8Array(count * 4).fill(255), 4, true),
    );
  }
}

// The atlas stores unobstructed sky per vertex. It is baked on each organ
// independently so hiding an adjacent layer never leaves a phantom shadow.
export const vertexShader = `
 attribute vec4 _visibility;
 varying vec3 n, pos;
 varying float sky;
 void main(){
  n=normalMatrix*normal;
  pos=position;
  sky=_visibility.x;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`;
// Small, smoothly interpolated variation in tissue and specular response.
export const noise = `
 float hash(vec3 p){
  p=fract(p*.1031);
  p+=dot(p,p.zyx+31.32);
  return fract((p.x+p.y)*p.z);
 }
 float noise3(vec3 p) {
  vec3 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  vec3 a=vec3(1.,0.,0.);
  return mix(mix(mix(hash(i),hash(i+a.xyz),f.x),mix(hash(i+a.yxz),hash(i+a.xzy+a.yxz),f.x),f.y),
    mix(mix(hash(i+a.yzx),hash(i+a.xyz+a.yzx),f.x),mix(hash(i+a.yxz+a.yzx),hash(i+1.),f.x),f.y),f.z);
 }`;

// Studio lighting is camera-relative. Noise and detail are in atlas metres
// so the patterns stay fixed to the surface while orbiting or resizing.
const studio = `
  varying vec3 n,pos;
  varying float sky;
  const vec3 key=vec3(-.509,.72,.473);
  const vec3 softbox=vec3(-.384,.477,.79);
  const vec3 kicker=vec3(.858,.456,-.23);
  float power(float v,float expn){return pow(clamp(v,0.,1.),expn);}
  vec3 normalView(){return n*inversesqrt(max(dot(n,n),1.e-8));}
  float wrap(vec3 N){return max(0.,.23+.77*dot(N,key));}
  vec3 finish(vec3 color){
    // Compress bright reflections without bleaching the midtones.
    vec3 spill=max(vec3(0.),color-.66);
    return min(color,vec3(.66))+spill/(1.+spill*2.98);
  }
`;

export const fragmentShader = `
 ${studio}
 uniform vec3 tone;
 uniform float age,strength;
 uniform bool solid,bones,female;

 // A single long-sleeved, woven suit follows both body poses. Use a
 // floating-point pixel width for the piping at every camera distance.
 float seam(float dist,float width){
   float aa=max(.0001,fwidth(dist));
   return 1.-smoothstep(width-aa,width+aa,abs(dist));
 }
 vec3 suit(vec3 N, float rim,float diffuse){
   vec3 p=pos;
   float side=abs(p.x);
   float collar=p.y-1.462+.027*smoothstep(.015,.089,p.z)+.15*side;
   // A cross-section midway between hip and wrist on each reference.
   float cuff=female ? p.y-.946-.64*(side-.365) : p.y-.889-.22*(side-.255);
   float sleeve=mix(female?.265:.19,female?.18:.157,smoothstep(.91,1.12,p.y));
   float arm=smoothstep(sleeve-.008,sleeve+.008,side)*smoothstep(.68,.71,p.y);
   float edge=side-(.075+.031*smoothstep(1.,1.29,p.y)+.047*smoothstep(1.28,1.43,p.y));
   float panels=smoothstep(-.002,.002,edge)*(1.-arm);
   vec3 fabric=mix(vec3(.006,.016,.047),vec3(.019,.074,.139),panels);
   float weave=dot(sin(p*2550.),vec3(.5,.35,.15));
   fabric*=1.+.115*weave*(1.-smoothstep(.0002,.00092,length(fwidth(p))));
   float yoke=p.y-1.299-.31*side;
   fabric*=.85+.23*smoothstep(-.04,-.023,yoke);
   fabric*=1.-.54*seam(yoke-.005,.004)*smoothstep(.05,.095,side);
   float accent=seam(yoke,.00145)*smoothstep(.04,.095,side);
   accent+=seam(edge,.00085)*(1.-arm)*smoothstep(.85,1.04,p.y)*(1.-smoothstep(-.025,0.,yoke));
   accent+=seam(collar+.012,.002)+arm*seam(cuff-.011,.0023);
   accent+=.55*seam(cuff-.022,.0011)*arm;
   accent+=.65*seam(p.y-.129-.11*side,.002);
   vec3 col=fabric*(.49+1.52*diffuse)+.032*power(dot(N,softbox),16.)+vec3(.032,.17,.32)*rim;
   col+=vec3(.048,.56,.65)*accent*(.4+diffuse);
   float exposed=max(smoothstep(-.001,.001,collar),arm*(1.-smoothstep(-.001,.001,cuff)));
   vec3 skin=tone*vec3(1.,.94,.91)*(.32+.98*diffuse)+.036*power(dot(N,softbox),26.);
   skin+=vec3(.14,.22,.28)*rim;
   // Soft, sculpted cap over the scalp instead of a clipped hair plane.
   float line=p.y-1.61-.059*tanh((p.z+.005)*19.)+.13*side;
   float cap=smoothstep(-.003,.003,line)*smoothstep(1.49,1.53,p.y);
   vec3 scalp=mix(vec3(.023,.021,.026),vec3(.19,.21,.22),age);
   skin=mix(skin,scalp*(.55+diffuse)+vec3(.08,.143,.18)*rim,cap);
   return mix(col,skin,exposed)*(.37+.63*sky);
 }
 void main(){
   vec3 N=normalView();
   float rim=power(1.-abs(N.z),2.2);
   float diffuse=wrap(N);
   float edge=power(dot(N,kicker),3.);
   float spot=power(dot(N,softbox),28.);
   if(solid){
     gl_FragColor=vec4(finish(suit(N,rim,diffuse)+edge*vec3(.104,.22,.27)),1.);
   }else{
     float glint=power(dot(N,vec3(-.82,.17,.54)),48.);
     float face=smoothstep(1.44,1.535,pos.y)*(1.-smoothstep(1.57,1.655,pos.y));
     float fresnel=power(1.-abs(N.z),4.);
     float groove=1.-sky;
     // Broad blue transmission and narrow cyan glints outline the shell.
     vec3 c=vec3(.002,.033,.127)+vec3(.018,.19,.35)*diffuse+vec3(.03,.22,.36)*spot;
     c+=vec3(.10,.81,1.45)*(rim+.62*edge)+vec3(.46,.93,1.)*(glint*.68+fresnel);
     c+=vec3(.10,.24,.29)*face*diffuse;
     float alpha=.041+.094*diffuse+.14*spot+.58*rim+.38*fresnel+.38*glint+.34*edge+face*.28;
     gl_FragColor=vec4(finish(c*(1.-.52*groove)),min(1.,alpha)*strength*(bones?.42:1.));
   }
   #include <colorspace_fragment>
 }`;

export function boneMaterial() {
  return new T.ShaderMaterial({
    uniforms: { alpha: { value: 0.11 } },
    vertexShader,
    transparent: true,
    depthWrite: false,
    fragmentShader: `
    ${studio}
    uniform float alpha;
    void main(){
      vec3 N=normalView();
      float rim=power(1.-abs(N.z),2.);
      float visibility=.19+.81*sky;
      vec3 c=vec3(.10,.27,.51)+vec3(.6,.75,.83)*wrap(N);
      c+=vec3(.17,.54,.77)*(rim+.65*power(dot(N,kicker),3.));
      c+=vec3(.24,.28,.36)*power(dot(N,softbox),16.);
      gl_FragColor=vec4(finish(c*visibility),alpha);
      #include <colorspace_fragment>
    }`,
  });
}

const colors: Record<string, number> = {
  Brain: 0xf89a86,
  Heart: 0xc92236,
  Stomach: 0xfc8270,
  Intestines: 0xe37558,
  Pancreas: 0xffbe57,
  Arteries: 0xf62934,
  Veins: 0x1674fa,
  Liver: 0xa32034,
  Kidneys: 0xbf3544,
  Lungs: 0x427ca2,
  Airways: 0xa5d5e5,
  Esophagus: 0xf28a76,
  Spleen: 0x802443,
  Gallbladder: 0x60a687,
};

export function tissue(name: string) {
  const vessel = name === "Arteries" || name === "Veins";
  return new T.ShaderMaterial({
    transparent: true,
    defines: vessel ? { VESSEL: 1 } : {},
    uniforms: {
      albedo: { value: new T.Color(colors[name]) },
      opacity: { value: 1 },
      emission: { value: 0.06 },
      glass: { value: name === "Lungs" ? 1 : 0 },
      closeUp: { value: false },
      roughness: {
        value: name === "Brain" ? 0.68 : name === "Liver" ? 0.28 : 0.5,
      },
    },
    vertexShader,
    fragmentShader: `
    ${studio}
    uniform vec3 albedo;
    uniform mat4 modelViewMatrix;
    uniform bool closeUp;
    uniform float opacity,emission,glass,roughness;
    ${noise}
    // Perturb the view normal by the surface gradient of a band-limited
    // height field. No UV seams, no texture downloads or lookup tables.
    vec3 grain(vec3 N, float height,vec3 viewPosition){
      vec3 dx=dFdx(viewPosition),dy=dFdy(viewPosition);
      vec3 a=cross(dy,N),b=cross(N,dx);
      float det=dot(dx,a);
      vec3 slope=a*dFdx(height)+b*dFdy(height);
      return normalize(N-sign(det)*slope/max(abs(det),1.e-9));
    }
    void main(){
      vec3 N=normalView();
      float f=power(1.-abs(N.z),2.65);
      float edge=power(dot(N,kicker),2.9);
      #ifdef VESSEL
        float shine=power(dot(N,softbox),16.);
        vec3 c=albedo*(.18+emission+.95*wrap(N)+.42*edge);
        c+=vec3(.58,.67,.83)*shine*.44+vec3(.075,.17,.26)*f;
        c*=.32+.68*sky;
        gl_FragColor=vec4(finish(c),opacity);
      #else
        float mottle=noise3(pos*112.);
        float micro=noise3(pos*675.);
        float pore=.5;
        if(closeUp){
          float fade=1.-smoothstep(.00045,.0017,length(fwidth(pos)));
          pore=mix(.5,noise3(pos*1740.),fade);
          N=grain(N,.00026*mottle+.00019*micro+.000072*pore,(modelViewMatrix*vec4(pos,1.)).xyz);
        }
        float direct=wrap(N);
        float bounce=max(0.,-N.y);
        float broad=power(dot(N,softbox),19.);
        float wet=power(dot(N,softbox),mix(105.,49.,roughness));
        float catchlight=power(dot(N,vec3(.55,.21,.807)),89.);
        vec3 detail=mix(vec3(.76,.48,.43),vec3(1.24,1.41,1.62),.55*mottle+.31*micro+.14*pore);
        vec3 diffuse=vec3(.195,.092,.102)+vec3(1.18,.995,.91)*direct;
        diffuse+=vec3(.33,.081,.064)*bounce+vec3(.42,.54,.7)*edge;
        vec3 lit=albedo*detail*(diffuse+emission);
        vec3 radiance=vec3(.3,.60,.89)*edge*.55+vec3(.92,.89,.79)*(.10*broad+.64*wet);
        radiance+=vec3(.32,.44,.56)*catchlight;
        radiance*=.54+.68*micro;
        vec3 rim=mix(vec3(.36,.10,.049),vec3(.037,.42,.75),glass)*f;
        vec3 visibility=mix(vec3(.25,.09,.087),vec3(1.),sky);
        vec3 c=lit*visibility+(radiance+rim)*(.14+.86*sky);
        gl_FragColor=vec4(finish(c),opacity*(1.+glass*(1.44*f+.42*edge)));
      #endif
      #include <colorspace_fragment>
    }`,
  });
}
