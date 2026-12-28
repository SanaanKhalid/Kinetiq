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
    float band(float d,float w){
      float aa=max(.003,fwidth(d));
      return (1.-smoothstep(w-aa,w+aa,abs(d)))*min(1.,w/aa);
    }
    void main(){
      vec3 normal=normalize(N);
      vec3 R=reflect(vec3(0.,0.,-1.),normal);
      float side=abs(st.x-.5)*2.;
      float edge=min(st.y,1.-st.y);
      float facing=abs(normal.z);
      float sheen=pow(1.-min(1.,facing),2.);
      float h=R.y+.18*R.x-.078*R.z;
      float horizon=smoothstep(-.06,.06,h);
      float crown=pow(max(0.,dot(R,normalize(vec3(-.35,.69,.59)))),14.);
      // A band of overhead windows and a secondary soft card reflected
      // in the smoked silver coating, in camera space through the full orbit.
      float light=pow(max(0.,dot(R,normalize(vec3(.86,.25,.12)))),15.);
      float window=smoothstep(-.39,-.37,R.x)*(1.-smoothstep(.04,.054,R.x));
      window*=smoothstep(.072,.10,h)*(1.-smoothstep(.65,.67,h));
      float strip=band(h-.16,.018);
      float lower=band(h+.43,.026);
      vec3 c=mix(vec3(.004,.004,.006),vec3(.118,.12,.138),horizon);
      c+=vec3(.16,.16,.19)*crown+vec3(.08,.08,.09)*sheen;
      c+=vec3(.078,.078,.09)*lower+vec3(.22,.22,.24)*strip;
      c+=vec3(.4,.4,.45)*window*(.53+.41*h)+vec3(.4,.4,.42)*light;
      float temple=smoothstep(.43,.49,side+.042*st.y);
      vec3 frame=vec3(.016,.016,.019)+vec3(.044,.044,.052)*horizon;
      frame+=vec3(.28,.28,.31)*band(edge-.042,.019);
      frame+=vec3(.25,.25,.28)*band(st.y-.886,.014)*(.25+light+sheen);
      c=mix(c,frame,max(1.-smoothstep(.076,.091,edge),temple));
      float led=smoothstep(.43,.48,side)*(1.-smoothstep(.85,.89,side));
      c+=led*vec3(1.,.014,.047)*band(st.y-.55,.048);
      c+=led*vec3(.135,.002,.006)*band(st.y-.55,.18);
      c+=vec3(.59,.59,.61)*band(edge-.129,.008)*(1.-temple);
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`,
    }),
  );
  lens.renderOrder = 13;
  return lens;
}
