import * as T from "three";
import { type Build } from "./art";
import { ground, margin, ramp } from "./trails";

const noise = `
float coastHash(vec2 p) {
 vec3 a=fract(vec3(p.xyx)*.1031);
 a += dot(a,a.yzx+33.33);
 return fract((a.x+a.y)*a.z);
}
float noise(vec2 p) {
 vec2 a=floor(p), b=fract(p); b=b*b*(3.-2.*b);
 return mix(mix(coastHash(a),coastHash(a+vec2(1,0)),b.x),mix(coastHash(a+vec2(0,1)),coastHash(a+1.),b.x),b.y);
}
`;
export function landscape(b: Build, boat: T.Group) {
  const { root } = b;
  const plane = new T.PlaneGeometry(100, 80, 356, 284).rotateX(-Math.PI / 2).translate(0, 0, -17);
  const pos = plane.getAttribute("position");
  const data = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      z = pos.getZ(i),
      y = ground(x, z);
    const edge = margin(x, z);
    pos.setY(i, y);
    data[3 * i] = edge;
    data[3 * i + 1] = ramp(0.35, 1.02, y + 0.1 * Math.cos(x * 1.64) + 0.08 * Math.sin(z * 2));
    data[3 * i + 2] = ramp(0.12, -3, z) * ramp(0.45, 3, x);
  }
  plane.computeVertexNormals();
  plane.setAttribute("land", new T.BufferAttribute(data, 3));
  const mat = new T.MeshStandardMaterial({ roughness: 1 });
  mat.onBeforeCompile = (s) => {
    s.vertexShader =
      "attribute vec3 land;varying vec3 vLand;varying vec3 localP;\n" +
      s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvLand=land;localP=position;");
    s.fragmentShader =
      `varying vec3 vLand; varying vec3 localP;` +
      noise +
      s.fragmentShader.replace(
        "#include <map_fragment>",
        `
   vec2 p=localP.xz;
   float dab=noise(p*.49)+.106*noise(p*2.6);
   float fleck=.18*(noise(p*2.)-.5)+.29*(noise(p*.66)-.5);
   vec3 greens=mix(vec3(.185,.525,.101),vec3(.332,.65,.116),smoothstep(.365,.414,dab));
   greens=mix(greens,vec3(.44,.718,.157),smoothstep(.723,.765,dab)*.65);
   vec3 beach=mix(vec3(.98,.624,.292),vec3(1.,.788,.417),smoothstep(.08,.28,localP.y+fleck*.38));
   vec3 bank=mix(beach,greens,smoothstep(.42,.49,vLand.y+fleck));
   vec3 road=mix(vec3(.84,.439,.201),vec3(1.,.688,.354),smoothstep(-.012,.19,-vLand.x+fleck));
   road=mix(beach,road,smoothstep(.1,.74,vLand.y));
   vec2 uv=(p+vec2(noise(p*1.5),noise(p*1.5+.7))*.081)*vec2(1.5,2.);
   vec2 stone=fract(uv)-.5;
   float spots=1.-smoothstep(.158,.184,length(stone*vec2(.82,1.52)));
   road=mix(road,vec3(1.,.856,.567),.81*spots*step(.814,coastHash(floor(uv))));
   float lm=smoothstep(-.06,.02,vLand.x+fleck);
   vec3 ground=mix(road,bank,lm);
   ground*=1.-.119*(1.-smoothstep(.03,.24,abs(vLand.x+fleck)))*lm;
   ground=mix(vec3(.102,.703,.64),ground,smoothstep(-.43,.026,localP.y));
   float slope=1.-abs((vec4(normalize(vNormal),0.)*viewMatrix).y);
   diffuseColor.rgb=mix(ground,vec3(.487,.356,.246),smoothstep(.143,.26,slope+fleck*.17)*lm);
  `,
      );
  };
  const terrain = new T.Mesh(plane, mat);
  terrain.receiveShadow = true;
  root.add(terrain);
  const time = { value: 0 },
    dusk = { value: 0 };

  // Shore depth follows the exact same height field as the paths.
  const water = new T.PlaneGeometry(2, 2, 300, 300).rotateX(-Math.PI / 2);
  const pts = water.getAttribute("position"),
    depth = new Float32Array(pts.count);
  for (let i = 0; i < pts.count; i++) {
    const stretch = (s: number) => s * (48 + 150 * s ** 12);
    const x = stretch(pts.getX(i)),
      z = stretch(pts.getZ(i)) - 10;
    pts.setXYZ(i, x, 0, z);
    depth[i] = -ground(x, z);
  }
  water.setAttribute("depthCoast", new T.BufferAttribute(depth, 1));
  const worldToBoat = { value: new T.Matrix4() };
  const sea = new T.Mesh(
    water,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { time, dusk, worldToBoat },
      vertexShader: `
  uniform mat4 worldToBoat;varying vec3 cockpit;
  uniform float time;attribute float depthCoast;varying float depth;varying vec3 point;
  void main(){
    point=position;
    float wave=.043*sin(position.z*2.9+position.x*.7+time*1.9)+.035*sin(position.z*1.3-position.x*.45+time*1.28);
    point.y=wave; depth=depthCoast+wave;
    cockpit=(worldToBoat*vec4(point,1.)).xyz;
    gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
  }`,
      fragmentShader:
        noise +
        `
   varying vec3 cockpit;
   varying float depth; varying vec3 point;uniform float time;uniform float dusk;
   float waves(vec2 p){
    float t=time*.66;
    return noise(p*vec2(1.,3.)+vec2(.27,t*.8))*.47+noise(p*vec2(2.,5.8)-t*.68)*.27
      +noise(p*vec2(4.2,10.)+t*.87)*.18+.08*noise(p*vec2(11.,25.)+vec2(-t,t));
   }
   void main(){
    // Follow the skiff's inner planking through pitch and roll. The mask
    // ends inside the solid sides, so the water still meets the outer hull.
    if(cockpit.y>.09 && abs(cockpit.z)<2.21){
      float station=cockpit.z/2.195;
      float halfBeam=.926-(station < 0.0 ? 0.87 : 0.418)*station*station;
      if(abs(cockpit.x)<halfBeam*(.784+.34*(cockpit.y-.09)))discard;
    }
    vec2 p=point.xz;
    float w=waves(p);
    float line=depth+.043*sin(p.x*2.6+time*1.7)+.227*(w-.46);
    float breaker=abs(line-.124-.067*sin(time*1.23+p.y*.79));
    float foam=1.-smoothstep(.026,.049,breaker);
    foam+=.71*(1.-smoothstep(.0,.048,abs(line-.298)))*smoothstep(.36,.51,w);
    vec3 c=mix(vec3(.065,.759,.684),vec3(.002,.469,.574),smoothstep(.17,1.45,depth+.52*w));
    c=mix(c,vec3(.013,.194,.441),smoothstep(1.4,6.,depth+1.28*noise(p*.214)));
    vec2 breeze=vec2(p.x*.94+p.y*.47,p.y*1.14-p.x*.57);
    float streak=noise(breeze*vec2(.61,6.23)+vec2(.11,-.59)*time);
    float glint=smoothstep(.817,.874,streak)*smoothstep(.32,.65,w);
    c+=vec3(.06,.096,.112)*smoothstep(.54,.57,w)+vec3(.041,.077,.104)*smoothstep(.782,.817,streak);
    c=mix(c,vec3(.91,1.,.96),clamp(foam+glint,0.,1.));
    c*=1.-.33*(1.-smoothstep(1.43,2.41,abs(p.x-.42)))*smoothstep(4.,7.,p.y)*(1.-smoothstep(16.,18.,p.y));
    c=mix(c,c*vec3(.34,.34,.49)+vec3(.193,.042,.027)*(glint+.42),dusk);
    gl_FragColor=vec4(c,clamp(.44+.56*foam+.48*glint+.55*smoothstep(.08,1.13,depth),.42,1.));
    #include <colorspace_fragment>
   }`,
    }),
  );
  sea.renderOrder = 1;
  root.add(sea);
  b.motion.push((t) => {
    boat.updateMatrix();
    worldToBoat.value.copy(boat.matrix).invert();
    time.value = t;
  });
  return dusk;
}
