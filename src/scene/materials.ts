import * as T from "three";
import type { AtlasPart } from "./anatomy.ts";

// Older atlas exports have positions only. A missing normal makes every
// fragment look like a silhouette edge, turning the glass shell opaque.
export function ensureAtlasLighting(geometry: T.BufferGeometry) {
  if (!geometry.hasAttribute("normal")) geometry.computeVertexNormals();
  if (!geometry.hasAttribute("_visibility")) {
    // Use full visibility in the absence of baked occlusion.
    const count = geometry.getAttribute("position").count;
    const visibility = new Uint8Array(count * 4);
    for (let i = 0; i < visibility.length; i += 4) visibility[i] = 255;
    geometry.setAttribute(
      "_visibility",
      new T.BufferAttribute(visibility, 4, true),
    );
  }
}

// The same two tissue programs handle both overview and close-up. Select
// motion with a uniform so zooming never compiles an organ-specific shader.
const activity = {
  chest: 0,
  anchored: 1,
  cranial: 2,
  abdominal: 3,
  swallow: 4,
  gastric: 5,
  intestinal: 6,
  arterial: 7,
  venous: 8,
};
const motionByPart: Record<AtlasPart, number> = {
  Heart: activity.anchored,
  Lungs: activity.anchored,
  Airways: activity.anchored,
  Arteries: activity.arterial,
  Veins: activity.venous,
  Brain: activity.cranial,
  Esophagus: activity.swallow,
  Stomach: activity.gastric,
  Intestines: activity.intestinal,
  Liver: activity.abdominal,
  Gallbladder: activity.abdominal,
  Spleen: activity.abdominal,
  Pancreas: activity.abdominal,
  Kidneys: activity.abdominal,
};

const living = `
 // Cardiac phase, contraction, inhalation and illustration time.
 uniform vec4 life;
 uniform int activity;
 varying float accent;
 float easeIn(){return smoothstep(0.,.24,life.w);}
`;

// The atlas stores unobstructed sky per vertex. It is baked on each organ
// independently so hiding an adjacent layer never leaves a phantom shadow.
// Blender exports set W to 1 and also supply convexity and vessel type.
export const vertexShader = `
 ${living}
 #ifdef BODY_SHELL
 uniform float soft;
 #endif
 attribute vec4 _visibility;
 varying vec3 n, pos;
 varying float sky,relief,branchKind;
 #ifdef VESSEL
   uniform float emission;
 #endif
 // A rounded leading edge followed by a longer, softer tail.
 float crest(float phase){
   float t=fract(phase+.15);
   return smoothstep(0.,.15,t)*(1.-smoothstep(.15,.41,t));
 }
 // Bend the reflected light with the contraction. The slope is the
 // derivative of the two smoothstep segments in crest, projected onto
 // the surface tangent. No normal map or fragment derivatives required.
 void compress(inout vec3 p,vec3 direction,float phase,float depth){
   accent=easeIn()*crest(phase);
   p-=normal*(depth*accent);
   float t=fract(phase+.15);
   float ramp=t<.15 ? .15 : -.26;
   float u=clamp((t-(t<.15 ? 0. : .41))/ramp,0.,1.);
   float slope=easeIn()*6.*u*(1.-u)/ramp;
   vec3 tangent=direction-dot(direction,normal)*normal;
   n=normalMatrix*(normal+tangent*(depth*slope));
 }
 void main(){
  n=normalMatrix*normal;
  pos=position;
  sky=_visibility.x;
  relief=_visibility.w>.5 ? 2.*_visibility.y-1. : 0.;
  branchKind=_visibility.w>.5 ? _visibility.z : 0.;
  vec3 p=position;
  #ifdef BODY_SHELL
    // Use the profile to vary abdominal depth without scaling the skull,
    // extremities or internal organs by the same percentage.
    float abdomen=soft*smoothstep(.67,.97,p.y)*(1.-smoothstep(1.08,1.41,p.y))*(1.-smoothstep(.13,.21,abs(p.x)));
    p.x*=1.+.47*abdomen;
    p.z*=1.+abdomen;
    n=normalMatrix*(normal/vec3(1.+.47*abdomen,1.,1.+abdomen));
  #endif
  accent=0.;
  if(life.w>0.){
    #ifdef VESSEL
      // An illustrative pressure front, using distance as a cheap proxy
      // for path length. The softer venous accents return to the chest.
      float r=length(p-vec3(.017,1.335,.023));
      bool artery=activity==${activity.arterial};
      accent=easeIn()*crest(life.x-.21+r*(artery?-2.5:2.1));
      if(artery)p+=normal*(.00034*accent*(1.-smoothstep(.13,.53,r)));
    #else
      if(activity==${activity.chest}){
        // Raise the ribs and sternum while keeping shoulders, spine,
        // limbs and the seam at the base of the neck stationary.
        float ribs=life.z*smoothstep(.96,1.23,p.y)*(1.-smoothstep(1.33,1.48,p.y));
        ribs*=1.-smoothstep(.124,.204,abs(p.x));
        float front=smoothstep(-.076,.075,p.z);
        p+=ribs*vec3(.027*p.x,.0038*front,.0064*front);
      }else if(activity>=${activity.abdominal}){
        // Diaphragm excursion tracks the lower lung margin. Taper
        // towards the pelvis and upper esophagus.
        float diaphragm=smoothstep(.94,1.14,p.y)*(1.-smoothstep(1.23,1.36,p.y));
        p.y-=.0052*life.z*diaphragm;
        // Broad, slow compression waves, with no per-frame mesh uploads.
        if(activity==${activity.swallow}){
          compress(p,vec3(0.,2.64,0.),life.w*.28-(1.47-p.y)*2.64,.00155);
        }else if(activity==${activity.gastric}){
          float phase=life.w*.235-(1.215-p.y)*3.4-(.09-p.x)*3.3;
          compress(p,vec3(3.3,3.4,0.),phase,.0035);
        }else if(activity==${activity.intestinal}){
          float bend=39.*p.x+24.*p.z;
          float phase=life.w*.31-(1.15-p.y)*6.+.17*sin(bend);
          compress(p,vec3(6.63*cos(bend),6.,4.08*cos(bend)),phase,.0013);
        }
      }
    #endif
  }
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  #ifdef VESSEL
    // Isolated vessels can project to less than a pixel across. A small
    // screen-space stroke keeps their silhouette legible at body scale.
    if(emission>.25){
      vec2 size=vec2(projectionMatrix[0][0],projectionMatrix[1][1]);
      vec2 stroke=n.xy*inversesqrt(max(dot(n,n),1.e-8));
      gl_Position.xy+=stroke*size*(.00124/max(size.x,size.y));
    }
  #endif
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
  varying float sky,relief,branchKind;
  const vec3 key=vec3(-.509,.72,.473);
  const vec3 softbox=vec3(-.384,.477,.79);
  const vec3 ribbon=vec3(.763,.194,.616);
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
 ${noise}
 uniform vec3 tone;
 uniform float age,strength;
 uniform bool solid,bones,female;

 // The bodysuit and visor share the metallic edge of the atlas blue.
 // All distances below are in the reference pose, before profile fitting.
 float seam(float d,float width){
   float aa=max(.0001,fwidth(d)*.84);
   return (1.-smoothstep(width-aa,width+aa,abs(d)))*min(1.,1.45*width/aa);
 }
 float stroke(vec2 p,vec2 a,vec2 b){
   vec2 v=b-a;
   return length(p-a-v*clamp(dot(p-a,v)/dot(v,v),0.,1.));
 }
 // Embroidered Kinetiq pulse using the same proportions as mark.svg.
 float emblem(vec2 p) {
   vec2 a=abs(p)-vec2(16.);
   float d=max(max(a.x,a.y),.7071*(a.x+a.y+7.));
   float outline=abs(d);
   if(p.x>-5. && p.y>1.)outline=24.;
   float wave=min(stroke(p,vec2(-10,4),vec2(-3,4)),stroke(p,vec2(-3,4),vec2(2,-7)));
   wave=min(wave,stroke(p,vec2(2,-7),vec2(8,15)));
   wave=min(wave,stroke(p,vec2(8,15),vec2(13,4)));
   wave=min(wave,stroke(p,vec2(13,4),vec2(19,4)));
   return seam(min(wave,outline),1.87);
 }
 vec3 suit(vec3 N,float rim,float diffuse){
   vec3 p=pos;
   float side=abs(p.x);
   float arc=sqrt(p.x*p.x+.00034);
   float collar=p.y-1.482+.022*smoothstep(.014,.09,p.z)+.17*arc;
   float cuff=female ? p.y-.946-.64*(side-.365) : p.y-.889-.22*(side-.255);
   float sleeve=mix(female?.265:.19,female?.18:.157,smoothstep(.91,1.12,p.y));
   float arm=smoothstep(sleeve-.008,sleeve+.008,side)*smoothstep(.68,.71,p.y);
   float head=smoothstep(1.395,1.525,p.y);
   float exposed=max(smoothstep(-.001,.001,collar),arm*(1.-smoothstep(-.001,.001,cuff)));
   float pixel=length(fwidth(p));
   float cloth=1.-smoothstep(.001,.0038,pixel);
   float nap=1.-smoothstep(.00035,.0012,pixel);
   float fine=noise3(p*769.);
   float warp=noise3(p*126.);
   float light=power(dot(N,softbox),24.);
   float edge=power(dot(N,kicker),3.);
   float strip=power(dot(N,ribbon),32.);
   float shadow=clamp(.77+relief*.45+.28*sky,.46,1.14);
   // Swept chest yoke, stretch panels and raised shoulder insets.
   float waist=smoothstep(.94,1.24,p.y);
   float yoke=p.y-1.277-.415*arc;
   float edgeY=p.y-1.241-.424*arc;
   float core=side-(.073+.047*waist+.055*smoothstep(1.24,1.42,p.y));
   float inset=core-.022+.017*cos(14.*p.y);
   float panel=smoothstep(-.002,.002,core)*(1.-arm);
   float shoulder=smoothstep(1.15,1.30,p.y)*smoothstep(.118,.164,side);
   float stripe=side-.171+.072*cos((p.y-1.43)*6.)-.06;
   float front=smoothstep(.02,.068,p.z);
   float middle=smoothstep(.8,.96,p.y);
   float neck=1.-smoothstep(.016,.036,-collar);
   float gauntlet=arm*(1.-smoothstep(.135,.161,cuff+.03*cos(p.z*42.)));
   vec3 fabric=mix(vec3(.005,.011,.024),vec3(.013,.044,.078),panel);
   fabric=mix(fabric,vec3(.021,.047,.089),smoothstep(-.003,.001,yoke));
   fabric=mix(fabric,vec3(.006,.015,.027),neck);
   fabric=mix(fabric,vec3(.017,.049,.099),max(gauntlet,shoulder));
   float knurl=.45*sin(1470.*(side+.4*p.z)+1451.*p.y)*sin(p.y*1370.-963.*(side-.3*p.z));
   float stretch=.5*cos((p.y+arc*.25)*671.)+.5;
   fabric*=1.+.27*(fine-.5)*nap+.17*(warp-.5)+.48*knurl*cloth+.17*stretch*panel*cloth;
   // A groove and a thin reflected edge suggest seam depth even on the
   // lower-detail mesh. Keep the center clear around the chest emblem.
   float stop=smoothstep(.03,.065,side);
   float flank=(1.-arm)*(1.-smoothstep(-.033,-.016,yoke))*middle;
   float track=seam(yoke,.0058)*stop+seam(edgeY,.0028)*stop;
   track+=flank*(seam(core,.005)+seam(inset,.0025));
   track+=seam(collar+.016,.0056)+seam(cuff-.019,.0065)*arm;
   track+=seam(cuff-.04,.003)*gauntlet;
   track+=seam(cuff-.14+.03*cos(p.z*42.),.006)*arm;
   track+=seam(stripe,.005)*shoulder;
   float trim=seam(yoke+.006,.001)*stop+flank*seam(core-.005,.0012);
   trim+=seam(edgeY-.003,.001)*stop+seam(cuff-.044,.0015)*gauntlet;
   vec3 col=fabric*(.2+1.62*diffuse+.18*shadow);
   col+=vec3(.06,.109,.153)*(.33+.67*diffuse)*power(dot(N,softbox),10.);
   col+=vec3(.054,.19,.31)*rim+vec3(.054,.22,.31)*edge;
   col+=vec3(.09,.23,.26)*strip*(.36+gauntlet+shoulder);
   col+=vec3(.04,.093,.103)*trim;
   col*=1.-.68*clamp(track,0.,1.);
   float accent=seam(yoke,.00168)*stop+.72*seam(collar+.016,.00186);
   accent+=flank*seam(core,.00105)*smoothstep(.9,1.065,p.y);
   accent+=seam(cuff-.019,.0025)*arm+.58*seam(cuff-.04,.00113)*gauntlet;
   accent+=.65*seam(p.y-.129-.11*side,.002);
   // Centered crest and luminous embroidery.
   vec2 badge=vec2(p.x,1.365-p.y)*840.;
   float mark=emblem(badge)*front*middle;
   float glow=exp(-dot(badge,badge)*.00151)*front*middle;
   col+=vec3(.002,.049,.055)*glow;
   col+=vec3(.13,.96,.9)*mark+vec3(.036,.61,.67)*accent*(.41+.63*diffuse);
   col*=.31+.69*sky;
   // Diffuse wrap lighting, a warm bounce at the jaw, and the shadow
   // beneath the edge of the immersive lens.
   float mask=smoothstep(.014,.073,p.z);
   float bridge=1.-smoothstep(.004,.023,side);
   float visor=p.y-1.573-.012*bridge;
   float castShadow=smoothstep(-.024,.002,visor)*(1.-smoothstep(.038,.055,visor))*head;
   float jaw=smoothstep(1.44,1.53,p.y);
   float cheek=exp(-pow(abs(side-.042)*33.,2.)-pow(abs(p.y-1.555)*39.,2.))*mask;
   vec3 skin=tone*(vec3(.17,.109,.103)+vec3(1.31,1.15,1.03)*diffuse);
   skin*=mix(vec3(1.),vec3(1.08,.93,.88),cheek);
   skin+=tone*vec3(.17,.067,.042)*max(0.,-N.y);
   float lips=p.y-(female?1.539:1.536)+.00092*cos(132.*p.x);
   float mouth=(1.-smoothstep(.012,.027,side))*mask*head;
   skin=mix(skin,skin*vec3(1.04,.67,.72),mouth*seam(lips,.0046));
   skin*=1.-.37*mouth*seam(lips,.00085);
   skin*=1.+.085*(warp-.5)+.16*(fine-.5)*nap;
   skin+=vec3(.16,.23,.28)*rim+vec3(.18,.31,.4)*edge+vec3(.12,.19,.18)*strip;
   skin+=vec3(.09,.071,.052)*light;
   skin*=1.-.42*castShadow;
   skin*=1.-.22*head*(1.-jaw);
   // Short brushed hair follows the hairline down behind each temple.
   float line=p.y-1.604-.056*tanh((p.z+.005)*19.)+.155*side;
   line+=.003*sin(p.x*71.+p.z*38.)+.003*(warp-.5)+.002*(fine-.5)*nap;
   float cap=smoothstep(-.005,.002,line)*smoothstep(1.49,1.53,p.y);
   float fibers=noise3(p*vec3(1060.,209.,554.)+warp*1.71);
   vec3 scalp=mix(vec3(.016,.013,.016),vec3(.17,.18,.186),age);
   scalp*=.42+1.2*diffuse;
   scalp+=vec3(.09,.145,.213)*(rim+edge+.5*strip+.18*light);
   scalp*=.75+.67*(fibers-.5)*cloth+.32*warp;
   skin=mix(skin,scalp,cap);
   return mix(col,skin*(.34+.66*sky),exposed)*shadow;
 }
 void main(){
   vec3 N=normalView();
   float rim=power(1.-abs(N.z),2.2);
   float diffuse=wrap(N);
   float edge=power(dot(N,kicker),3.);
   float spot=power(dot(N,softbox),28.);
   if(solid){
     gl_FragColor=vec4(finish(suit(N,rim,diffuse)),1.);
   }else{
     float glint=power(dot(N,vec3(-.82,.17,.54)),48.);
     float face=smoothstep(1.436,1.526,pos.y)*(1.-smoothstep(1.555,1.623,pos.y));
     float fresnel=power(1.-abs(N.z),4.);
     float groove=1.-sky;
     float outer=smoothstep(.139,.185,abs(pos.x));
     float reflection=power(dot(N,ribbon),36.);
     // Blue transmission, reflected studio strips and a cyan Fresnel edge.
     // Clear the sternum over the heart, with denser glass at the hands.
     vec3 c=vec3(.001,.037,.127)+vec3(.013,.163,.37)*diffuse+vec3(.07,.31,.46)*spot;
     c+=vec3(.017,.23,.32)*reflection;
     c+=vec3(.02,.72,1.56)*(rim+.56*edge)+vec3(.42,.95,1.15)*(glint*.69+fresnel);
     c+=vec3(.044,.235,.34)*face*diffuse;
     c+=vec3(.16,.31,.38)*max(0.,relief);
     float alpha=.034+.095*diffuse+.141*spot+.68*rim+.36*fresnel+.39*glint+.35*edge+.13*reflection+face*.35;
     float chest=smoothstep(1.09,1.22,pos.y)*(1.-smoothstep(1.35,1.46,pos.y));
     alpha*=1.-.61*chest*(1.-outer);
     alpha+=outer*(.033+.095*diffuse)+.18*max(0.,relief);
     alpha*=strength*(bones?.39:1.);
     gl_FragColor=vec4(finish(c*(1.-.62*groove)),min(.94,alpha));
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
    ${noise}
    uniform float alpha;
    void main(){
      vec3 N=normalView();
      float rim=power(1.-abs(N.z),2.);
      float visibility=.115+.885*sky;
      float arch=power(dot(N,kicker),3.);
      float glint=power(dot(N,softbox),18.);
      // Preserve the blue cast of the radiograph with an ivory key light
      // and a sliver of reflected light along the edge of each joint.
      vec3 c=vec3(.036,.105,.27)+vec3(.31,.61,.92)*wrap(N);
      if(alpha>.5){
        float pixel=length(fwidth(pos));
        float mottling=noise3(pos*97.);
        float pores=mix(.5,noise3(pos*526.),1.-smoothstep(.0006,.002,pixel));
        float keyLight=wrap(N);
        vec3 ivory=mix(vec3(.72,.8,.91),vec3(1.06,.98,.87),mottling);
        c=vec3(.023,.047,.11)+ivory*keyLight*(.19+.85*keyLight);
        c+=vec3(.033,.15,.31)*max(0.,-N.y);
        c*=(.74+.27*mottling+.28*pores)*(.91+.2*relief);
      }
      c+=vec3(.085,.32,.58)*(rim+.98*arch)+vec3(.16,.26,.39)*glint;
      c+=vec3(.32,.76,.99)*power(dot(N,ribbon),19.);
      gl_FragColor=vec4(finish(c*visibility),alpha);
      #include <colorspace_fragment>
    }`,
  });
}

// A shared shader keeps the atlas to two tissue programs. Organ-specific
// controls describe the surface, independent of the dose or patient data.
//                     tint, pattern, gloss, vascular markings, grain scale
const tissuePalette: Record<string, [number, number, number, number, number]> =
  {
    Brain: [0xf4a794, 1, 0.47, 0.76, 1.02],
    Heart: [0xdd293b, 2, 0.82, 0.76, 1.08],
    Stomach: [0xf47f68, 3, 0.79, 0.86, 1.1],
    Intestines: [0xe57558, 3, 0.66, 0.56, 1.17],
    Pancreas: [0xe8ab60, 4, 0.52, 0.26, 1.29],
    Arteries: [0xff3346, 0, 0.84, 0, 1.0],
    Veins: [0x2b80fa, 0, 0.84, 0, 1.0],
    Liver: [0xab2834, 5, 0.94, 0.39, 0.77],
    Kidneys: [0xbf3340, 5, 0.91, 0.67, 1.09],
    Lungs: [0x6295b9, 6, 0.39, 0.47, 0.81],
    Airways: [0xc9deda, 7, 0.58, 0.28, 1.0],
    Esophagus: [0xeb836f, 2, 0.72, 0.41, 1.15],
    Spleen: [0x92345b, 5, 0.87, 0.49, 1.11],
    Gallbladder: [0x78ab6e, 3, 0.92, 0.64, 1.64],
  };

export function tissue(name: string) {
  const [tint, pattern, gloss, vascularity, scale] = tissuePalette[name];
  const vessel = name === "Arteries" || name === "Veins";
  return new T.ShaderMaterial({
    transparent: true,
    defines: vessel ? { VESSEL: 1 } : {},
    uniforms: {
      albedo: { value: new T.Color(tint) },
      opacity: { value: 1 },
      emission: { value: 0.06 },
      wave: { value: -1 },
      caution: { value: false },
      warningPulse: { value: 0 },
      glass: { value: name === "Lungs" ? 1 : 0 },
      closeUp: { value: false },
      activity: { value: motionByPart[name as AtlasPart] },
      // Portraits must also work before the animation clock binds.
      life: { value: new T.Vector4(0, 0, 0, 0) },
      pattern: { value: pattern },
      gloss: { value: gloss },
      vascularity: { value: vascularity },
      scale: { value: scale },
    },
    vertexShader,
    fragmentShader: `
    ${studio}
    ${living}
    uniform vec3 albedo;
    uniform mat4 modelViewMatrix;
    uniform bool closeUp;
    uniform int pattern;
    uniform float opacity,emission,glass,gloss,vascularity,scale;
    uniform float wave;
    uniform bool caution;
    uniform float warningPulse;
    ${noise}
    // The exported surface is in metres. Perturb its normal using the
    // gradient of the tissue height field in the same space as the lights.
    vec3 grain(vec3 N, float height,vec3 viewPosition){
      vec3 dx=dFdx(viewPosition),dy=dFdy(viewPosition);
      vec3 a=cross(dy,N),b=cross(N,dx);
      float det=dot(dx,a);
      vec3 slope=a*dFdx(height)+b*dFdy(height);
      return normalize(N-sign(det)*slope/max(abs(det),1.e-11));
    }
    // Thin translucent capillary markings. Fade at grazing angles and
    // small projected sizes to keep the surface stable under rotation.
    float branch(float d,float width){
      float aa=max(.0001,fwidth(d));
      return (1.-smoothstep(width-aa,width+aa,abs(d)))*min(1.,2.*width/aa);
    }
    vec3 vesselLight(vec3 N,vec3 pigment,float strength){
      float rim=power(1.-abs(N.z),2.25);
      float direct=wrap(N);
      vec3 c=pigment*(.12+strength+direct*(.39+.99*direct));
      c+=vec3(.28,.56,.98)*power(dot(N,kicker),4.)*.56;
      c+=vec3(.84,.92,1.)*power(dot(N,softbox),43.)*.58;
      c+=vec3(.12,.32,.72)*power(dot(N,ribbon),24.);
      c+=mix(pigment,vec3(.75,.88,1.),.28)*rim*.44;
      return c*(.39+.61*sky);
    }
    void main(){
      vec3 N=normalView();
      vec3 c;
      float alpha=opacity;
      #ifdef VESSEL
        c=vesselLight(N,albedo,emission);
        bool artery=activity==${activity.arterial};
        vec3 flux=artery?vec3(.96,.29,.21):vec3(.069,.46,.79);
        c+=flux*accent*(.51+.66*accent)*(wave>=0.?.34:1.);
        if(wave>=0.){
          // A travelling highlight on the actual vessel surface.
          float distanceFromChest=length(pos-vec3(.02,1.3,.04));
          float d=fract(distanceFromChest*2.4+(artery?-5.:5.)*wave+.5)-.5;
          c+=vec3(1.65,.72,.085)*exp(-d*d*94.);
        }
        // Keep the foreground organ clear in the full atlas where the
        // intercostal vessels, lungs and bronchi overlap.
        float chest=smoothstep(1.12,1.23,pos.y)*(1.-smoothstep(1.35,1.44,pos.y));
        if(opacity<.98)alpha*=1.-.21*chest*(1.-smoothstep(.11,.16,abs(pos.x)));
      #else
        float ridge=max(0.,relief);
        float recess=max(0.,-relief);
        vec3 q=pos*scale;
        // Warm scatter through the thin edge, dark red in deep folds.
        float cloud=noise3(q*69.);
        float fleck=.5;
        float pores=.5;
        vec3 pigment=albedo;
        float capillary=0.;
        if(closeUp){
          float px=length(fwidth(q));
          float aa=1.-smoothstep(.00034,.00122,px);
          float fine=1.-smoothstep(.00014,.00066,px);
          fleck=mix(.5,noise3(q*526.+cloud),aa);
          pores=mix(.5,noise3(q*1690.),fine);
          float height=.00034*cloud+.00018*fleck+.000082*pores;
          float bed=noise3(q*33.+vec3(1.9,3.14,2.8));
          float flow=noise3(q*39.+vec3(cloud*.44+.083*fleck))-.505;
          float tributary=noise3(q*84.+vec3(.62*cloud+.12*fleck))-.52;
          float taper=smoothstep(.33,.74,bed);
          float veins=branch(flow,.003+.008*taper)*taper;
          float web=branch(tributary,.018)*(1.-smoothstep(.015,.165,abs(flow)))*aa;
          capillary=vascularity*(.49*veins+.35*web);
          height+=.00014*capillary;
          if(pattern==1){
            // Softer folds with a warm cast in the sulci.
            pigment*=mix(vec3(.85,.44,.47),vec3(1.12,1.08,.99),sky);
            height*=.74;
          }else if(pattern==2 || pattern==3){
            // Twisting, longitudinal fibres on muscle and fine crisscross
            // bands on the serosa of the digestive tract.
            float fibre=noise3(vec3(q.x*722.,q.y*86.,q.z*535.)+1.7*cloud+2.2*bed);
            float streak=(fibre-.5)*aa;
            pigment*=1.+(pattern==2?.59:.29)*streak;
            height+=.00023*streak;
          }else if(pattern==4){
            // Gentle convex glandular lobules with pale highlights.
            float lobes=noise3(q*vec3(272.,369.,327.)+.41*cloud);
            float lobe=smoothstep(.13,.84,lobes);
            pigment*=mix(vec3(.86,.79,.73),vec3(1.12,1.2,1.17),lobe);
            height=height*.71+.00024*lobe;
          }else if(pattern==6){
            // Retain a soft, smooth pleural surface over fine spongy grain.
            height=height*.42+.00006*pores;
            pigment*=mix(vec3(.87,.91,.96),vec3(1.2,1.07,1.02),bed);
          }else if(pattern==5){
            // Fine mottling beneath an intact smooth capsule.
            pigment*=mix(vec3(.56,.54,.69),vec3(1.46,1.48,1.21),bed);
            height*=.61;
          }else if(pattern==7){
            // Soft cartilage bands along the trachea.
            float ring=cos(q.y*1250.+cloud*.83)*aa*smoothstep(1.255,1.36,pos.y);
            height+=.00032*ring;
            pigment*=1.+.14*ring;
          }
          N=grain(N,height/scale,(modelViewMatrix*vec4(pos,1.)).xyz);
        }
        float mottling=.44*cloud+.38*fleck+.18*pores;
        if(pattern==4||pattern==6) mottling=mix(.5,mottling,.49);
        pigment*=mix(vec3(.64,.39,.31),vec3(1.38,1.57,1.72),mottling);
        pigment=mix(pigment,pigment*vec3(.44,.18,.48)+vec3(.074,.002,.005),min(1.,capillary));
        float f=power(1.-abs(N.z),2.65);
        float edge=power(dot(N,kicker),3.7);
        float direct=wrap(N);
        float bounce=max(0.,-N.y);
        float broad=power(dot(N,softbox),15.);
        float wet=power(dot(N,softbox),mix(42.,121.,gloss));
        float catchlight=power(dot(N,ribbon),34.);
        vec3 diffuse=vec3(.072,.031,.036)+vec3(1.44,1.21,1.17)*direct*(.38+.73*direct);
        diffuse+=vec3(.37,.095,.054)*bounce*bounce+vec3(.42,.73,1.)*edge;
        vec3 lit=pigment*(diffuse+emission);
        vec3 radiance=vec3(.19,.42,.83)*edge*.58+vec3(1.,.86,.78)*(.108*broad+gloss*.73*wet);
        radiance+=vec3(.29,.58,.84)*catchlight*(.29+.48*gloss);
        radiance*=.39+.54*fleck+.39*pores;
        vec3 rim=mix(vec3(.39,.088,.043),vec3(.037,.42,.75),glass)*f;
        vec3 visibility=mix(vec3(.148,.048,.057),vec3(1.),sky);
        c=lit*visibility+(radiance+rim)*(.09+.91*sky);
        c*=(1.+.24*ridge-.53*recess);
        alpha*=1.+glass*(1.1*f+.37*edge);
        if(pattern==6 && opacity<.5){
          float sternum=1.-smoothstep(.024,.092,abs(pos.x));
          alpha*=1.-.45*sternum;
        }
        if(life.w>0.){
          // The travelling glints are illustrative. Keep them cooler
          // than the gold dose, and secondary to an active stage.
          float ambient=(wave>=0.||caution) ? .38 : 1.;
          if(activity==${activity.cranial}){
            // Draw a soft, branching ribbon of activity in object space.
            // Narrow strands fade below a pixel rather than shimmering.
            float field=noise3(q*55.+cloud*.38)-.51;
            float strand=branch(field,.021);
            float nodes=branch(cloud-.5,.038);
            float path=dot(q,vec3(4.3,6.7,6.1))+.21*cloud;
            float d=fract(path-life.w*.42+.5)-.5;
            float glint=exp(-d*d*109.);
            float halo=exp(-d*d*38.-field*field*47.);
            vec3 spark=vec3(.18,.98,1.58)*strand*glint;
            spark+=vec3(.79,1.,1.44)*nodes*halo;
            c+=ambient*easeIn()*(spark+vec3(.042,.16,.62)*halo)*(.42+.58*sky);
          }else{
            // A hint of colour where a wave compresses the tract, plus
            // blood perfusion in the fine surface vessels at close range.
            c+=ambient*vec3(.12,.043,.032)*accent;
            c+=vec3(.32,.06,.034)*life.y*capillary;
          }
        }
        // Local branches from the Blender close-up meshes carry their
        // artery or vein tag in the third packed channel.
        if(branchKind>.25){
          vec3 blood=branchKind>.75?vec3(.96,.053,.032):vec3(.057,.122,.37);
          c=vesselLight(N,blood,.08+.46*life.y);
        }
        if(wave>=0.){
          float d=fract(pos.y*6.-wave*3.+.5)-.5;
          float rimLight=1.-abs(N.z);
          c+=vec3(1.,.43,.065)*(.75*rimLight+.46*exp(-d*d*40.));
        }
      #endif
      if(caution){
        float contour=1.-abs(N.z);
        c+=vec3(1.,.34,.048)*(.095+.67*warningPulse+(.84+1.5*warningPulse)*contour*contour);
      }
      gl_FragColor=vec4(finish(c),min(1.,alpha));
      #include <colorspace_fragment>
    }`,
  });
}
