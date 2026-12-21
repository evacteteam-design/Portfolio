import { DEEP_FIELD } from "@/lib/island/assets";
import { BLACK_HOLE, FIELD_GRID, RINGED_PLANET, SUN, WORLD } from "@/lib/island/skills/sky";

/** Lens coordinates are in drawing-buffer pixels. The focal plane contains
 * the selectable skill stars. Gas, dust and light sources lie at different depths. */
export const SKY_VERTEX = `#version 300 es
in vec2 a;
void main() { gl_Position = vec4(a, 0., 1.); }`;

export const SKY_FRAGMENT = `#version 300 es
precision highp float;
out vec4 outColor;
uniform vec2 R,C,BH,SUN,EYE;
uniform float ZB,T,Q,BR;
uniform sampler2D field;
uniform float exposure;
float h(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
vec2 h2(vec2 p){return vec2(h(p),h(p+19.19));}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return s;}
float fbm3(vec2 p){float a=.5,s=0.;for(int i=0;i<3;i++){s+=a*n(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return s;}
vec3 stars(vec2 p,float g,float dens,float rs,float px,float sp){
 vec2 id=floor(p/g),f=fract(p/g);float hh=h(id);
 if(hh>dens)return vec3(0.);
 vec2 o=h2(id+7.7)*.7+.15;vec2 q=(f-o)*g;float d=length(q);rs=max(rs,px*.9);
 float br=exp(-d*d/(rs*rs));
 if(sp>.5&&hh<dens*.3){float lx=rs*8.;br+=.4*(exp(-abs(q.x)/(rs*.5)-abs(q.y)/lx)+exp(-abs(q.y)/(rs*.5)-abs(q.x)/lx))+.15*exp(-d/(rs*5.));}
 float tw=.91+.09*sin(T*(.67+hh*2.)+hh*60.);
 vec3 tint=mix(vec3(.75,.86,1.),vec3(1.,.8,.9),h(id+3.3));tint=mix(tint,vec3(1.,.95,.78),step(.82,h(id+9.1)));
 return tint*br*tw*(.55+.9*h(id+1.7));}
// A tilted gas giant. Project onto a sphere and intersect the view ray with
// the equatorial ring plane, so the near arc crosses the face and casts shade.
vec3 giant(vec2 screen, vec3 sky) {
  vec2 center = (vec2(${RINGED_PLANET.x}.,${RINGED_PLANET.y}.)-C)*${RINGED_PLANET.depth};
  vec2 p = (screen-center)/${RINGED_PLANET.r * RINGED_PLANET.depth};
  if (dot(p,p)>6.25) return sky;
  p = mat2(.949,.315,-.315,.949)*p;
  vec3 sun = normalize(vec3(-.84,-.54,.22));
  float r = length(p);
  float z = sqrt(max(0.,1.-r*r));
  float aa = 1./(ZB*${RINGED_PLANET.r * RINGED_PLANET.depth});
  if (r <= 1.+aa) {
    vec3 normal = vec3(p,z);
    float lat = p.y*.95-z*.312;
    float lon = atan(p.x,max(z,.001)) + T*.017;
    float turbulence = fbm(vec2(lon*5.,lat*48.));
    float bands = lat*120. + turbulence*2.;
    float clouds = .42 + .16*sin(bands) + .29*sin(bands*.22) + .10*sin(bands*2.9);
    vec3 albedo = mix(vec3(.34,.19,.10),vec3(1.,.87,.62),clamp(clouds+turbulence*.38,0.,1.));
    float day = dot(normal,sun);
    float ringShadow = (1.-smoothstep(.06,.115,abs(lat-.77))) * smoothstep(-.7,.4,p.x);
    vec3 surface = albedo*(.032+1.18*max(0.,day))*(1.-.48*ringShadow);
    surface += vec3(.05,.12,.22)*(.24+.65*pow(1.-z,3.));
    sky = mix(surface,sky,smoothstep(1.-aa,1.+aa,r));
  }
  float glow = exp(-abs(r-1.)*34.) * smoothstep(-.46,.82,dot(p,sun.xy));
  sky += vec3(1.,.75,.42)*glow*.52;
  vec2 ring = vec2(p.x,p.y/.312);
  float dRing = length(ring);
  if (dRing>1.21 && dRing<2.36 && (r>1. || p.y>0.)) {
    float phase = dRing*155.;
    float bands = .72+.18*sin(phase)+.08*sin(phase*2.7)+.05*sin(phase*.45);
    float gap = 1.-.94*(1.-smoothstep(.016,.032,abs(dRing-1.945)));
    float density = smoothstep(1.21,1.53,dRing)*(1.-smoothstep(2.22,2.36,dRing))*gap;
    float shade = 1.-.84*smoothstep(.0,.4,p.x)*(1.-smoothstep(.8,1.,abs(p.y+.5*p.x)));
    vec3 ice = mix(vec3(.52,.34,.22),vec3(1.,.91,.75),bands)*shade;
    sky = mix(sky,ice,density*bands);
  }
  return sky;
}
void main(){
 vec2 s=(gl_FragCoord.xy-.5*R)/ZB;s.y=-s.y;
 // The camera and the image plane move together at unit depth. This is
 // the shader equivalent of layerView for the atlas and the foreground.
 s-=EYE;
 vec2 d=s-(BH-C)*${BLACK_HOLE.depth};float r2=dot(d,d);float lr=BR*1.7;
 vec2 sl=s-d*(lr*lr)/max(r2,BR*BR*.55);
 float PX=1./ZB;
 // The distant photographic field moves slowly. A closer, finely ridged
 // veil occludes it independently, including around the gravitational lens.
 vec2 fuv = vec2(.62,.67) + (C*.18 + sl)/vec2(1740.,1160.);
 vec3 fieldRGB = texture(field,fuv).rgb;
 float edge = smoothstep(.0,.15,min(min(fuv.x,1.-fuv.x),min(fuv.y,1.-fuv.y)));
 vec2 gas = (C*.46 + sl)*.0034;
 float billow = fbm3(gas + vec2(.003,-.005)*T);
 float ridge = fbm(gas*2.4 + vec2(billow,-billow)*2.);
 float wisp = pow(1.-abs(ridge*2.-1.),5.)*smoothstep(.45,.8,billow);
 vec2 pb = C*.07+sl;
 float band = exp(-pow(abs(dot(pb,vec2(.52,.85)))/460.,2.));
 vec3 col = vec3(.003,.008,.022)+vec3(.03,.05,.12)*billow*band;
 col += (.23 + .77*edge) * exposure * pow(fieldRGB,vec3(1.43))*1.44;
 col *= 1.-.57*smoothstep(.55,.82,ridge);
 col += mix(vec3(.03,.13,.19),vec3(.23,.086,.09),billow) * wisp*.48;
 if (Q>1.5) {
   float veil = fbm3((C*.82+sl)*.006 + vec2(T*.008, -.4*T*.01) + 2.1*billow);
   float knots = smoothstep(.48,.86,veil);
   col *= 1.-.36*knots;
   col += vec3(.07,.19,.27)*knots*(wisp+.13);
 }
 vec3 st=stars(C*.16+sl,64.,.30,1.0,PX,0.)*.8+stars(C*.34+sl+11.,110.,.24,1.25,PX,0.)+stars(C*.62+sl+37.,170.,.16,1.6,PX,1.)*1.2;
 st+=stars(C*.11+sl+83.,38.,.32,.62,PX,0.)*.6;
 st+=stars(pb*1.3+5.,30.,.55*band,.8,PX,0.)*.7;
 // Three parallax planes behind the planetary artwork; the two nearest planes pass in front.
 st+=stars(C+sl/.48,440.,.7,2.3,PX/.48,0.)*.36;
 st+=stars(C+sl/.78,370.,.6,1.9,PX/.78,0.)*.48;
 st+=stars(C+sl/1.35,310.,.46,1.55,PX/1.35,1.)*.65;
 // One stable faint star per cell across the chart; evaluate only the cell under this pixel.
 vec2 cellSize=vec2(${WORLD.x * 2 / FIELD_GRID.columns},${WORLD.y * 2 / FIELD_GRID.rows});
 vec2 grid=(C+sl)/cellSize,cell=floor(grid);
 vec2 delta=(fract(grid)-(.18+.64*h2(cell+17.)))*cellSize;
 float luminosity=pow(h(cell+8.),12.);
 float intrinsic=.16+.24*luminosity, radius=max(intrinsic,PX*.52);
 float faint=exp(-dot(delta,delta)/(radius*radius))*(.035+.85*luminosity)*intrinsic*intrinsic/(radius*radius);
 st+=mix(vec3(.76,.84,1.),vec3(1.,.87,.71),h(cell+31.))*faint*(.85+1.6*band);
 col+=st*.76;
 // distant sun with anamorphic flare
 vec2 ds=s-(SUN-C)*${SUN.depth};float dl=length(ds);
 if(dl<1800.){float core=.5/(1.+pow(dl/16.,2.));float halo=exp(-dl/190.)*.55;float streak=exp(-abs(ds.y)/5.)*exp(-abs(ds.x)/560.)*.8;
  float ang=atan(ds.y,ds.x);float rays=pow(abs(sin(ang*7.+T*.04)),36.)*exp(-dl/590.)*.25;
  col+=(vec3(1.,.94,.84)*core*3.+vec3(1.,.66,.48)*halo+vec3(.55,.78,1.)*streak+vec3(1.,.86,.7)*rays+vec3(1.,.55,.3)*exp(-dl/900.)*.12)*(1.-smoothstep(1300.,1800.,dl));}
 vec2 u=d/BR;float r=length(u);
 if(abs(u.x)<2.5&&abs(u.y)>1.05&&abs(u.y)<16.){float ay=abs(u.y);float jw=.10+.03*ay;float jet=exp(-abs(u.x)/jw)*exp(-(ay-1.)/7.);
  jet*=smoothstep(1.05,1.4,ay)*(1.-smoothstep(13.,16.,ay))*(1.-smoothstep(2.,2.5,abs(u.x)));
  jet*=.55+.45*n(vec2(u.y*.9-T*2.*sign(u.y),u.x*5.));col+=mix(vec3(.5,.75,1.),vec3(.8,.6,1.),smoothstep(0.,8.,ay))*jet*.9;}
 if(r<7.){
  col+=vec3(1.,.6,.78)*.12/(r*r+.5)*smoothstep(.9,1.5,r)*(1.-smoothstep(6.,7.,r));
  vec2 e=vec2(u.x,u.y/.27);float re=length(e),an=atan(e.y,e.x);
  float rot=an-T*.5/(re*.7+.3);vec2 q=vec2(cos(rot),sin(rot))*re*1.7;
  float sn=n(q)*.55+n(q*2.3+4.)*.45;
  float m=smoothstep(1.55,1.95,re)*(1.-smoothstep(4.2,5.4,re));
  float heat=clamp(1.-(re-1.55)/3.4,0.,1.);
  vec3 dc=mix(vec3(.50,.22,.95),vec3(1.,.42,.30),smoothstep(0.,.55,heat));dc=mix(dc,vec3(1.,.93,.78),smoothstep(.5,1.,heat));
  float db=m*(.45+1.1*sn)*(1.+.6*cos(an+.7))*(.5+1.6*heat);
  float lens=exp(-pow(abs(r-1.38)/.2,2.))*(.35+.65*(1.-smoothstep(-.8,.2,u.y/max(r,.001))));
  vec3 lc=vec3(1.,.78,.62)*lens*(.7+.6*n(vec2(atan(u.y,u.x)*3.+T*.3,r*4.)));
  float hole=1.-smoothstep(.96,1.02,r);
  col=mix(col,vec3(0.),hole);
  float vis=max(step(0.,e.y),1.-hole);
  col+=dc*db*1.5*vis;col+=lc*1.2*(1.-hole);
  col+=vec3(1.,.95,.88)*exp(-pow(abs(r-1.05)/.035,2.))*1.1;
 }
 col*=mix(vec3(1.),vec3(1.12,.92,.86),exp(-r*.45));
 col=giant(s,col);
 col=1.-exp(-col*1.35);
 // film grade: teal-blue shadows, warm highlights, slightly richer color
 float lum=dot(col,vec3(.299,.587,.114));
 col=mix(col*vec3(.88,.98,1.1),col*vec3(1.08,1.,.92),smoothstep(.15,.75,lum));
 col=mix(vec3(lum),col,1.15);
 vec2 uv=(gl_FragCoord.xy-.5*R)/min(R.x,R.y);
 float radial=length(uv);
 col*=1.-.56*smoothstep(.30,.5,radial);
 // Two thin reflections from the curved glass shift against the barrel.
 vec2 tilt=vec2(EYE.x,-EYE.y)*ZB/min(R.x,R.y);
 vec2 ray=uv/max(radial,.001);
 float arc=dot(ray,normalize(vec2(-.62,.78)+tilt));
 float rim=length(uv+.085*tilt);
 float light=exp(-abs(rim-.456)*136.)+.18*exp(-abs(rim-.422)*110.);
 col+=vec3(.38,.73,1.)*light*.32*smoothstep(.42,.99,arc);
 col+=vec3(1.,.77,.5)*light*.17*smoothstep(.7,1.,-arc);
 col+=(h(gl_FragCoord.xy+T)-.5)/200.;
 outColor=vec4(col,1.);}`;

export function prepareSky(gl: WebGL2RenderingContext, invalidate: () => void) {
  const program = gl.createProgram(), buffer = gl.createBuffer();
  if (!program || !buffer) throw new Error("Cannot allocate the telescope shader.");
  try {
    for (const [type, source] of [[gl.VERTEX_SHADER, SKY_VERTEX], [gl.FRAGMENT_SHADER, SKY_FRAGMENT]] as const) {
      const shader = gl.createShader(type);
      if (!shader) throw new Error("Cannot create the telescope shader.");
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader) || "Sky shader did not compile.");
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) || "Sky shader did not link.");
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, "a");
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
    const uniforms = Object.fromEntries(["R", "C", "BH", "SUN", "EYE", "ZB", "T", "Q", "BR", "exposure"].map(key => [key, gl.getUniformLocation(program, key)]));
    const texture = gl.createTexture();
    if (!texture) throw new Error("Cannot allocate the sky texture.");
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0,0,0,255]));
    const image = new Image();
    image.onload = () => {
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.uniform1f(uniforms.exposure, 1);
      invalidate();
    };
    image.src = DEEP_FIELD;
    return { uniforms, get fieldLoaded() { return image.complete; }, dispose: () => {
      image.onload = null;
      gl.deleteTexture(texture);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    } };
  } catch (error) {
    gl.deleteBuffer(buffer);
    gl.deleteProgram(program);
    throw error;
  }
}
