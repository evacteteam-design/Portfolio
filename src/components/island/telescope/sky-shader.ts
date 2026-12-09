import { BLACK_HOLE, FIELD_GRID, SUN, WORLD } from "@/lib/island/skills/sky";

/**
 * The night sky: a nebula, a Milky Way band, layered twinkling stars, a distant sun and a black hole that
 * bends the light around it. It is the same sky the original Pip page drew, ported to WebGL 2 so it can
 * sit behind the constellations. Positions are in world units; the camera centre and zoom arrive as uniforms.
 */
export const SKY_VERTEX = `#version 300 es
in vec2 a;
void main() { gl_Position = vec4(a, 0., 1.); }`;

export const SKY_FRAGMENT = `#version 300 es
precision highp float;
out vec4 outColor;
uniform vec2 R,C,BH,SUN;uniform float ZB,T,Q,BR;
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
 float tw=.72+.28*sin(T*(1.+hh*3.)+hh*60.);
 vec3 tint=mix(vec3(.75,.86,1.),vec3(1.,.8,.9),h(id+3.3));tint=mix(tint,vec3(1.,.95,.78),step(.82,h(id+9.1)));
 return tint*br*tw*(.55+.9*h(id+1.7));}
void main(){
 vec2 s=(gl_FragCoord.xy-.5*R)/ZB;s.y=-s.y;
 vec2 d=s-(BH-C)*${BLACK_HOLE.depth};float r2=dot(d,d);float lr=BR*1.7;
 vec2 sl=s-d*(lr*lr)/max(r2,BR*BR*.55);
 float PX=1./ZB;float tt=T*.012;
 vec3 col=mix(vec3(.005,.011,.032),vec3(.014,.028,.070),.5+.5*sin(s.y*.0012+s.x*.0007+C.x*.0002));
 vec2 p1=(C*.10+sl)*.0016;
 vec2 w=vec2(fbm3(p1+vec2(tt,0.)),fbm3(p1+vec2(5.2,1.3)-tt));
 float f1=fbm(p1+w*1.7);
 // Layered gas clouds form a concentrated nebula against darker open space.
 vec2 neb=C*.12+sl;vec2 cloudPos=(neb-vec2(260.,20.))/vec2(1000.,700.);
 float cloudRegion=exp(-dot(cloudPos,cloudPos)*1.1);
 vec2 pz=(C*.10+sl)*.0011;
 float z1=fbm3(pz+vec2(3.1,7.7)),z2=fbm3(pz*1.3+vec2(11.,2.)),z3=fbm3(pz*.8+vec2(21.,5.));
 vec3 cool=mix(vec3(.035,.10,.28),vec3(.06,.34,.52),smoothstep(.30,.58,z1));
 vec3 warm=mix(vec3(.18,.09,.30),vec3(.42,.17,.22),smoothstep(.30,.58,z2));
 col+=mix(cool,warm,smoothstep(.32,.60,z3))*smoothstep(.27,.75,f1)*(.18+.82*cloudRegion);
 vec2 p2=(C*.26+sl)*.0030+vec2(40.,13.);
 float f2=fbm(p2+fbm3(p2*.8+tt)*1.5);
 col+=mix(vec3(.02,.18,.35),vec3(.13,.52,.62),f2)*smoothstep(.32,.72,f2)*(.08+.27*cloudRegion);
 float ribbon=exp(-pow((neb.y+neb.x*.32+80.)/720.,2.));
 float cloud=smoothstep(.28,.65,f1*.6+f2*.55);
 col+=ribbon*cloud*cloudRegion*mix(vec3(.14,.20,.48),vec3(.48,.16,.28),smoothstep(.3,.6,z2))*.85;
 vec2 corePos=(neb-vec2(280.,40.))/vec2(700.,500.);float core=exp(-dot(corePos,corePos)*1.6);
 col+=mix(vec3(.42,.20,.65),vec3(.8,.35,.14),smoothstep(.35,.6,z2))*core*smoothstep(.3,.6,f1+f2*.35)*.65;
 float dustCloud=fbm(p2*2.2+vec2(f1*1.4,f2*1.8));
 float dustVein=smoothstep(.43,.62,dustCloud);
 col*=1.-max(ribbon*.22*smoothstep(.54,.75,f2),dustVein*core*.48);
 float coreStar=length(neb-vec2(380.,-130.));
 col+=vec3(.75,.72,1.)*(.25*exp(-coreStar/85.)+.55*exp(-coreStar/9.));
 if(Q>1.5){vec2 p3=(C*.5+sl)*.006+vec2(7.,70.);float detail=fbm3(p3+vec2(tt*.3,0.));
  float filaments=pow(1.-abs(2.*detail-1.),6.)*smoothstep(.25,.65,f2);
  col+=mix(vec3(.16,.42,.55),vec3(.48,.22,.46),z2)*filaments*.32*cloudRegion;
  col+=vec3(.5,.72,1.)*pow(1.-abs(2.*detail-1.),7.)*.18*smoothstep(.35,.7,fbm3(p3*.4+3.))*cloudRegion;}
 // galactic band: dense stars, glowing core, dust lane
 vec2 pb=C*.07+sl;float ba=dot(pb,vec2(.83,-.55)),bb=dot(pb,vec2(.55,.83))+260.*sin(ba*.0011);
 float band=exp(-pow(abs(bb)/560.,2.));float bn=fbm3(vec2(ba*.0028,bb*.004)+7.);
 col+=vec3(.42,.58,.90)*band*(.4+bn)*.2+vec3(1.,.82,.62)*pow(band,4.)*bn*.12;
 col*=1.-.55*band*smoothstep(.55,.8,fbm3(vec2(ba*.004+3.,bb*.009)));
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
 col+=st;
 // distant sun with anamorphic flare
 vec2 ds=s-(SUN-C)*${SUN.depth};float dl=length(ds);
 if(dl<1800.){float core=.5/(1.+pow(dl/16.,2.));float halo=exp(-dl/190.)*.55;float streak=exp(-abs(ds.y)/5.)*exp(-abs(ds.x)/560.)*.8;
  float ang=atan(ds.y,ds.x);float rays=pow(abs(sin(ang*7.+T*.04)),36.)*exp(-dl/800.)*.5;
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
 col=1.-exp(-col*1.35);
 // film grade: teal-blue shadows, warm highlights, slightly richer color
 float lum=dot(col,vec3(.299,.587,.114));
 col=mix(col*vec3(.88,.98,1.1),col*vec3(1.08,1.,.92),smoothstep(.15,.75,lum));
 col=mix(vec3(lum),col,1.15);
 vec2 uv=gl_FragCoord.xy/R-.5;col*=1.-.7*dot(uv,uv);
 col+=(h(gl_FragCoord.xy+T)-.5)/200.;
 outColor=vec4(col,1.);}`;

export function prepareSky(gl: WebGL2RenderingContext) {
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
    const uniforms = Object.fromEntries(["R", "C", "BH", "SUN", "ZB", "T", "Q", "BR"].map(key => [key, gl.getUniformLocation(program, key)]));
    return { uniforms, dispose: () => { gl.deleteBuffer(buffer); gl.deleteProgram(program); } };
  } catch (error) {
    gl.deleteBuffer(buffer);
    gl.deleteProgram(program);
    throw error;
  }
}
