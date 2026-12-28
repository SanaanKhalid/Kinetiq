// The simulator materials this page was designed with (commit be01553), kept here so
// later changes to the simulator cannot alter or break the landing page.
import * as T from "three";
export function creases(geometry) {
    const idx = geometry.index;
    const { position, normal } = geometry.attributes;
    const values = new Float32Array(position.count);
    const weights = new Uint16Array(position.count);
    for(let i = 0; i < idx.count; i++){
        const a = idx.getX(i), b = idx.getX(i % 3 === 2 ? i - 2 : i + 1);
        const x = position.getX(b) - position.getX(a);
        const y = position.getY(b) - position.getY(a);
        const z = position.getZ(b) - position.getZ(a);
        values[a] += (x * normal.getX(a) + y * normal.getY(a) + z * normal.getZ(a)) / (Math.sqrt(x * x + y * y + z * z) + 1e-6);
        weights[a]++;
    }
    for(let i = 0; i < values.length; i++)values[i] = T.MathUtils.clamp(1 - 4 * values[i] / (weights[i] || 1), 0.18, 1.08);
    geometry.setAttribute("cavity", new T.BufferAttribute(values, 1));
}
export const vertexShader = `
 varying vec3 n;
 varying vec3 pos;
 #ifdef ORGAN
 attribute float cavity;
 varying float occlusion;
 #endif
 void main(){
  n=normalize(normalMatrix*normal);
  pos=position;
  #ifdef ORGAN
  occlusion=cavity;
  #endif
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`;
export const fragmentShader = `
 varying vec3 n;
 varying vec3 pos;
 uniform vec3 tone;
 uniform float age;
 uniform bool solid;
 uniform bool bones;
 uniform float strength;
 void main(){
  vec3 N=normalize(n);
  float rim=pow(1.-abs(N.z),2.0);
  float light=clamp(dot(N,normalize(vec3(-.55,.6,.65))),0.,1.);
  float spec=pow(max(dot(N,normalize(vec3(-.6,.4,1.))),0.),22.);
  if(solid){
    float y=pos.y;
    float sleeve=1.-smoothstep(.194,.224,abs(pos.x));
    bool suit=(y>.64 && y<1.435 && (sleeve>.1 || y>1.28)) || (y>.58 && y<.93 && abs(pos.x)<.2);
    vec3 color=suit?vec3(.026,.10,.18):tone;
    if(!suit && y>1.635 && pos.z<.045+(.055*sin(pos.y*7.))) color=mix(vec3(.045,.03,.024),vec3(.38),age);
    color=color*(.42+light*.8)+.09*spec+vec3(.14,.26,.34)*rim;
    gl_FragColor=vec4(color,1.);
  }else{
    float backLight=pow(max(dot(N,normalize(vec3(.98,.48,.08))),0.),5.);
    float face=smoothstep(1.44,1.54,pos.y)*(1.-smoothstep(1.58,1.65,pos.y));
    float fresnel=pow(1.-abs(N.z),3.);
    vec3 color=vec3(.003,.07,.21)+vec3(.025,.23,.46)*light+
      vec3(.08,.32,.54)*spec+vec3(.14,.86,1.2)*fresnel+vec3(.045,.6,1.)*backLight;
    color+=vec3(.09,.28,.45)*face*light;
    float opacity=.032+.097*light+.78*rim+.26*spec+.26*backLight+face*.18;
    gl_FragColor=vec4(color,opacity*strength*(bones?.51:1.));
  }
  #include <colorspace_fragment>
 }`;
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
const colors = {
    Brain: 0xff9981,
    Heart: 0xdc2937,
    Stomach: 0xff8678,
    Intestines: 0xe17760,
    Pancreas: 0xffbd50,
    Arteries: 0xff4141,
    Veins: 0x1e89ff,
    Liver: 0xb73437,
    Kidneys: 0xd34348,
    Lungs: 0x3979b1,
    Airways: 0xb5ddff,
    Esophagus: 0xff9176
};
export function tissue(name) {
    const vessel = name === "Veins" || name === "Arteries";
    return new T.ShaderMaterial({
        transparent: true,
        side: T.DoubleSide,
        forceSinglePass: true,
        defines: {
            ORGAN: 1
        },
        uniforms: {
            albedo: {
                value: new T.Color(colors[name])
            },
            opacity: {
                value: 1
            },
            emission: {
                value: vessel ? 0.35 : 0.06
            },
            glass: {
                value: name === "Lungs" ? 1 : 0
            }
        },
        vertexShader,
        fragmentShader: `
      varying vec3 n,pos;
      varying float occlusion;
      uniform vec3 albedo;
      uniform float opacity,emission,glass;
      ${noise}
      void main(){
        vec3 N=normalize(n);
        if(!gl_FrontFacing) N=-N;
        float l=max(0.,dot(N,normalize(vec3(-.48,.76,.45))));
        float f=pow(1.-abs(N.z),2.7);
        float b=pow(max(0.,dot(N,normalize(vec3(1.,.52,.12)))),4.);
        float detail=noise3(pos*180.)+.45*noise3(pos*850.);
        float wet=pow(max(0.,dot(N,normalize(vec3(-.44,.56,1.)))),35.);
        vec3 light=vec3(.26,.10,.128)+vec3(1.14,.94,.82)*l;
        vec3 color=albedo*((light+emission)*(.79+.28*detail)+.64*b);
        color+=vec3(.59,.55,.49)*wet*detail*detail+vec3(.055,.17,.29)*b;
        color+=mix(vec3(.41,.19,.12),vec3(.16,.54,.95),glass)*f;
        gl_FragColor=vec4(color*occlusion,opacity*(1.+glass*(1.9*f+.43*b)));
        #include <colorspace_fragment>
      }`
    });
}
