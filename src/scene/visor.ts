import * as T from "three";

// A separate curved lens for the suited avatar. The reference surfaces
// have different temple widths and no modeled eyes. This accessory is
// attached in body coordinates and never appears in the anatomy views.
export function visor(female: boolean) {
  const geo = new T.PlaneGeometry(1, 1, 96, 16);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const u = 2 * pos.getX(i),
      v = pos.getY(i) + 0.5;
    const a = 1.97 * u;
    const temple = T.MathUtils.smootherstep(Math.abs(u), 0.42, 0.84);
    const bridge = 1 - T.MathUtils.smootherstep(Math.abs(u), 0, 0.2);
    const height = 0.046 - 0.031 * temple - 0.016 * bridge;
    const curve = 0.0048 * Math.sin(v * Math.PI);
    pos.setXYZ(
      i,
      ((female ? 0.09 : 0.083) + curve) * Math.sin(a),
      1.619 - 0.014 * temple - 0.002 * u * u - height * (1 - v),
      (0.106 + curve) * Math.cos(a) - 0.007,
    );
  }
  geo.computeVertexNormals();
  const lens = new T.Mesh(
    geo,
    new T.ShaderMaterial({
      side: T.DoubleSide,
      vertexShader: `
    varying vec3 N;
    varying vec2 st;
    void main(){
      st=uv;
      N=normalMatrix*normal;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
      fragmentShader: `
    varying vec3 N;
    varying vec2 st;
    void main(){
      vec3 R=reflect(vec3(0.,0.,-1.), normalize(N));
      float side=abs(st.x-.5)*2.;
      float horizon=smoothstep(.05,.32,R.y);
      float strip=exp(-pow(abs(R.y-.48+.12*R.x)*16.,2.));
      float edge=min(st.y,1.-st.y);
      float bevel=1.-smoothstep(.036,.067,edge);
      float led=smoothstep(.42,.61,side)*(1.-smoothstep(.68,.95,side));
      vec3 c=mix(vec3(.002,.008,.022),vec3(.035,.19,.285),horizon);
      c+=vec3(.12,.45,.62)*strip;
      c+=vec3(.2,.4,.48)*pow(max(dot(R,normalize(vec3(-.54,.44,.7))),0.),24.);
      c=mix(c,vec3(.016,.027,.05),bevel);
      c+=led*vec3(.13,.96,.82)*(1.-smoothstep(.04,.105,abs(st.y-.56)));
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`,
    }),
  );
  lens.renderOrder = 13;
  return lens;
}
