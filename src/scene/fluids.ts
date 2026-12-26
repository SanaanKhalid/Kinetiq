import * as T from "three";
import { noise } from "./materials";

// The same bent rail drives the tracking camera, interior wall, fluid and
// attached vessels. Z decreases as the viewer advances through a chapter.
export const bend = (z: number) =>
  1.9 * Math.sin(z * 0.235) + 1.1 * Math.sin(z * 0.38);
export const rise = (z: number) => 1.3 * Math.cos(z * 0.28);
export const rail = `
  vec2 centre(float z){
    return vec2(1.9*sin(z*.235)+1.1*sin(z*.38),1.3*cos(z*.28));
  }
  vec2 slope(float z) {
    return vec2(.4465*cos(z*.235)+.418*cos(z*.38),-.364*sin(z*.28));
  }
`;

// A moving free surface beneath the tablet. Sloping wave fronts break up
// the reflections. Both the geometry and the fine ripples use chapter time.
export function gastricFluid() {
  const geo = new T.PlaneGeometry(15, 38, 94, 186);
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, 0, -12);
  const surface = new T.Mesh(
    geo,
    new T.ShaderMaterial({
      uniforms: { t: { value: 0 } },
      vertexShader: `
    uniform float t;
    varying vec3 p,view,waveNormal;
    ${rail}
    void main(){
      vec3 q=position;
      float u=q.x*1.7+q.z*1.28+13.*t;
      float w=q.x*3.6-q.z*2.6+t*18.;
      float h=q.z*.74+t*5.;
      q.y=-1.19+.104*sin(u)+.045*sin(w)+.14*sin(h);
      q.x+=centre(q.z).x;
      float dx=.1768*cos(u)+.162*cos(w);
      float dz=.13312*cos(u)-.117*cos(w)+.1036*cos(h);
      waveNormal=vec3(-dx,1.,-dz+dx*slope(q.z).x);
      p=q;
      vec4 mv=modelViewMatrix*vec4(q,1.);
      view=-mv.xyz;
      gl_Position=projectionMatrix*mv;
    }`,
      fragmentShader: `
    varying vec3 p,view,waveNormal;
    uniform float t;
    ${noise}
    void main(){
      vec3 a=dFdx(p),b=dFdy(p);
      vec3 N=normalize(waveNormal);
      vec3 q=vec3(p.x*3.,t*3.,p.z*3.);
      float detail=noise3(q)+.27*noise3(q*3.7);
      vec2 gradient=vec2(dFdx(detail),dFdy(detail));
      vec3 ripple=gradient.x*normalize(a)/max(length(a),.0001)
                 +gradient.y*normalize(b)/max(length(b),.0001);
      N=normalize(N-.024*ripple);
      vec3 V=normalize(cameraPosition-p),R=reflect(-V,N);
      float fresnel=pow(clamp(1.-abs(dot(N,V)),0.,1.),3.);
      float gleam=pow(max(0.,dot(R,normalize(vec3(.13,.46,-.94)))),12.);
      float strip=pow(max(0.,dot(R,normalize(vec3(-.44,.48,-.81)))),78.);
      float ring=.5+.5*cos(11.*R.x+2.4*sin(3.*R.z)+detail*.82);
      vec3 c=mix(vec3(.048,.004,.012),vec3(.24,.055,.019),detail*.55+ring*.28);
      c+=vec3(.31,.094,.038)*ring*fresnel+vec3(.92,.48,.24)*gleam*ring*ring;
      c+=vec3(.84,.93,1.)*strip*1.8+vec3(.13,.094,.086)*smoothstep(.3,.6,R.y);
      c=mix(c,vec3(.13,.012,.013),smoothstep(6.,16.,length(view)));
      gl_FragColor=vec4(c,.46+.46*fresnel);
    }`,
      transparent: true,
      side: T.DoubleSide,
      forceSinglePass: true,
    }),
  );
  surface.frustumCulled = false;
  return surface;
}

// A reusable cloud of clear, lit microbubbles, with a separate bright arc
// on the upper and lower film. Nothing is simulated between seeks.
export function bubbles(gastric: boolean) {
  const mesh = new T.InstancedMesh(
    new T.SphereGeometry(1, 14, 10),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `
    varying vec3 N,V;
    void main(){
      vec4 mv=modelViewMatrix*instanceMatrix*vec4(position,1.);
      N=normalMatrix*normal;
      V=-mv.xyz;
      gl_Position=projectionMatrix*mv;
    }`,
      fragmentShader: `
    varying vec3 N,V;
    void main(){
      vec3 n=normalize(N);
      float f=pow(1.-max(0.,dot(n,normalize(V))),2.8);
      float spot=pow(max(0.,dot(n,vec3(-.46,.64,.615))),58.);
      float arc=pow(max(0.,dot(n,vec3(.33,-.81,.48))),23.);
      vec3 color=vec3(.92,.52,.32)*f+vec3(1.2,1.06,.78)*(2.*spot+.84*arc)+vec3(.04,.003,.001);
      gl_FragColor=vec4(color,clamp(f+.11+spot*1.8+arc*.8,0.,1.)*(1.-smoothstep(7.,16.,length(V))));
    }`,
    }),
    gastric ? 106 : 42,
  );
  mesh.frustumCulled = false;
  mesh.renderOrder = 1;
  const dummy = new T.Object3D();
  function tick(t: number) {
    for (let i = 0; i < mesh.count; i++) {
      const a = i * 2.39996;
      const z = 3 - ((i * 0.618034) % 1) * 33;
      const u = (t * (0.77 + 0.16 * Math.sin(i)) + i * 0.38196) % 1;
      const r = gastric ? 3.5 : 2.38;
      dummy.position.set(
        bend(z) + r * Math.sin(a) + 0.08 * Math.cos(t * 17 + i),
        gastric
          ? -1.32 + 0.45 * u + 0.17 * Math.sin(z * 3 + t * 7)
          : rise(z) + 1.87 * Math.cos(a) + 0.14 * Math.sin(t * 12 + i),
        z,
      );
      const radius =
        (0.018 + 0.13 * ((i * 0.75488) % 1) ** 4) *
        Math.sin(Math.PI * u) ** 0.5;
      dummy.scale.setScalar(radius);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }
  return { mesh, tick };
}
