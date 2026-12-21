import * as T from "three";
import {tau,type V} from "./art";

// Axial rings let the painted bands curve over the back. All pieces, including
// the forked tail, share one continuous bend measured from the head.
function tang(blue:boolean){
 const ink="#163653",ivory="#fff7ca",base=blue?"#1789d6":"#ff6926",
 fin=blue?"#ffc82d":"#ff9524",light=blue?"#74e3fc":"#ffad48";
 const pos:number[]=[], colors:number[]=[],idx:number[]=[];
 const tint=new T.Color();
 function vertex(v:V,c:string,k=1){
   pos.push(...v);
   colors.push(...tint.set(c).multiplyScalar(k).toArray());
   return pos.length/3-1;
 }
 function stripe(a:number[],b:number[],c:string){
    const start=pos.length/3;
    for(let j=0;j<16;j++){
      const u=j*tau/16,y=Math.cos(u);
      for(const [z,w,h] of [a,b]){
        vertex([w*Math.sin(u),y*h,z-.036*y*y],y<-.85?ivory:c,1+.21*y);
      }
      const i=start+2*j,n=start+2*((j+1)%16);
      idx.push(i,i+1,n,n,i+1,n+1);
    }
 }
 const rings=[
 [-.42,.034,.056],[-.31,.076,.104],[-.276,.096,.132],[-.211,.131,.184],[-.184,.146,.205],
 [-.036,.19,.26],[.057,.204,.267],[.083,.206,.269],[.17,.202,.255],[.192,.198,.244],
 [.3,.164,.204],[.409,.109,.123],[.454,.048,.076],[.47,0,0]
 ];
 const paint=blue?[fin,ink,light,ink,base,light,ink,fin,ink,base,base,light,light]:
 [base,ink,ivory,ink,base,base,ink,ivory,ink,base,base,light,light];
 paint.forEach((color,i)=>stripe(rings[i],rings[i+1],color));
 function fan(pivot:V,edge:V[],c:string){
   const i=vertex(pivot,c,.73);
   for(const point of edge)vertex(point,c,1.17);
   for(let j=1;j<edge.length;j++)idx.push(i,i+j,i+j+1);
 }
 for(const s of [-1,1]){
   fan([0,0,-.38],[[0,.055*s,-.4],[0,s*.187,-.608],[0,s*.167,-.68],[0,0,-.59]],fin);
   fan([s*.154,0,.043],[[s*.194,.045,.062],[s*.33,.063,-.071],[s*.374,.013,-.196],[s*.253,-.03,-.177],[s*.142,-.049,-.055]],fin);
   // Move the eyes up the cheeks so they read from the overhead camera.
   for(const [h,y,z,r,c] of [[.147,.074,.299,.082,ivory],[.175,.085,.311,.063,ink],[.201,.122,.332,.019,"#ffffff"]] as const){
     const globe=new T.SphereGeometry(r,9,7),v=globe.getAttribute("position");
     const start=pos.length/3;
     for(let i=0;i<v.count;i++)vertex([s*h+.74*v.getX(i),y+v.getY(i),z+v.getZ(i)],c);
     for(const i of globe.index!.array)idx.push(start+i);
     globe.dispose();
   }
 }
 fan([0,.18,.078],[[0,.237,.106],[0,.339,-.067],[0,.353,-.18],[0,.176,-.273],[0,.121,-.216]],light);
 const geo=new T.BufferGeometry();
 geo.setAttribute("position",new T.Float32BufferAttribute(pos,3));
 geo.setAttribute("color",new T.Float32BufferAttribute(colors,3));
 geo.setIndex(idx);
 geo.computeVertexNormals();
 return geo;
}

const coves=[
 [5.38,11.29,2.12,1.04,.67],[-6.38,12.75,1.76,2.26,-.52],
 [11.2,21.4,3.5,2.8,.41],[39,-3,4,2.4,-.34],
 [14,-59,2.6,3.4,.52],[-32,6,3,3.7,.4],[-53,-32,3,2.3,-.38]
];
const count=6;
export function fishPose(i:number,time:number,frame:T.Object3D){
 const [x,z,w,h,speed]=coves[Math.floor(i/count)];
 const j=i%count,beat=time*speed+2.22*i;
 const a=time*speed-.49*j+.096*Math.sin(beat*2);
 const rx=w+.4*Math.sin(3.9*i),rz=h+.39*Math.cos(2.65*i);
 frame.position.set(x+rx*Math.cos(a),-.213+.036*Math.cos(beat*4),z+rz*Math.sin(a));
 frame.rotation.set(.08*Math.cos(beat*3),Math.atan2(-rx*Math.sin(a)*speed,rz*Math.cos(a)*speed),.18*Math.sin(beat*2),"YXZ");
 frame.scale.setScalar(.83+.16*Math.cos(i*4.6));
 frame.updateMatrix();
}
export function reefFish(world:T.Scene){
 const clock={value:0};
 const mat=new T.MeshLambertMaterial({vertexColors:true,emissive:"#122331",side:T.DoubleSide,transparent:true,opacity:.89});
 mat.forceSinglePass=true;
 mat.onBeforeCompile=shader=>{
   shader.uniforms.uBeat=clock;
   shader.vertexShader="uniform float uBeat;\n"+shader.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
     float beat=uBeat*10.5+float(gl_InstanceID)*3.7;
     transformed.x+=.203*smoothstep(-.14,.66,-position.z)*sin(beat+position.z*4.8);
     transformed.y+=.072*smoothstep(.2,.38,abs(position.x))*sin(beat*.55);`);
 };
 const school=coves.length*count;
 const meshes=[false,true].map(blue=>{
   const mesh=new T.InstancedMesh(tang(blue),mat,school/2);
   mesh.renderOrder=2;
   mesh.frustumCulled=false;
   mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
   world.add(mesh);
   return mesh;
 });
 const frame=new T.Object3D();
 return (time:number)=>{
   clock.value=time;
   for(let i=0;i<school;i++){
      fishPose(i,time,frame);
      meshes[i%2].setMatrixAt(i>>1,frame.matrix);
   }
   for(const m of meshes)m.instanceMatrix.needsUpdate=true;
 };
}
