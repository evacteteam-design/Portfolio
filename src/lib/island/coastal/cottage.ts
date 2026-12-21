import * as T from "three";
import {RoundedBoxGeometry} from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import {Build, type V,tau} from "./art";
import {ramp,type Point} from "./trails";

const cream="#fff0bf", cocoa="#773f30",ink="#473246", gold="#f9b348",trim="#d78a47",white="#fffaf0";
const paint=["#197480","#1e8490","#288996","#21808a","#329398","#176676"];
const spines=["#248694","#f6b546","#c95538","#c5dfb2","#ce6d44","#466581"];
export function cottage(b:Build){
 const box=(x:number,y:number,z:number,w:number,h:number,d:number,c:string)=>b.box([x,y,z],[w,h,d],c);
 const pad=(x:number,y:number,z:number,w:number,h:number,d:number,c:string,r=.1)=>b.put(new RoundedBoxGeometry(w,h,d,2,r),[x,y,z],c);
 const ring=(x:number,y:number,z:number,r:number,t:number,c:string)=>b.put(new T.TorusGeometry(r,t,6,32),[x,y,z],c);
 const block=(x:number,z:number,w:number,d:number,h=1)=>b.block(x,z,0,h,w/2,d/2);
 const plank=(x:number,y:number,z:number,w:number,h:number,d:number,c:string)=>b.box([x,y,z],[w,h,d],c,"marine",undefined,[.93,.13]);
 const paneMaterial=new T.MeshBasicMaterial({color:"#ffdc78"});
 const lit=(x:number,y:number,z:number,w:number,h:number,d:number)=>{
   const m=new T.Mesh(new T.BoxGeometry(w,h,d),paneMaterial);
   m.position.set(x,y,z);b.mount.add(m);
 };
 function flowers(x:number,y:number,z:number,width:number){
   box(x,y,z,width,.33,.43,"#984731");
   box(x,y+.15,z,width+.06,.1,.5,"#cd7147");
   for(let i=0;i<width*6;i++){
     const xx=x-width*.46+i*.154,yy=y+.32+.096*Math.sin(7.13*i);
     b.ball([xx,yy-.06,z],[.182,.17,.176],i%2?"#308764":"#6aa446");
     b.ball([xx,yy+.09,z+.095],[.095,.125,.105],[white,"#ff9061","#ffca41","#ef5d61"][i%4]);
   }
 }
 function windowAt(x:number,z:number,w:number){
   box(x,1.86,z,w+.26,1.98,.19,cocoa);
   lit(x,1.86,z,w,1.74,.226);
   for(const s of [-1,1]){
     box(x+s*w/2,1.86,z,.088,1.79,.28,cream);
     box(x,1.86+s*.87,z,w+.15,.096,.31,cream);
   }
   box(x,1.86,z,w,.077,.286,cream);
   for(const t of [-1,1])box(x+t*w/6,1.86,z,.079,1.78,.27,cream);
   box(x,.93,z,w+.38,.103,.41,trim);
 }
 function gable(x:number,y:number,z:number,w:number,h:number,c:string,turn=false){
   const shape=new T.Shape();shape.moveTo(-w,0);shape.lineTo(w,0);shape.lineTo(0,h);shape.closePath();
   b.put(new T.ExtrudeGeometry(shape,{depth:.12,bevelEnabled:false}),[x,y,z],c,undefined,undefined,[0,turn?Math.PI/2:0,0]);
 }
 // Overlapping rows, curved copper ridge caps and timber fascia.
 function roof(x:number,y:number,z:number,width:number,run:number,fall:number,turn=false){
    const slope=Math.atan2(fall,run), length=Math.hypot(run,fall);
    const pos=(u:number,v:number,h:number):V=>turn?[x+v,y+h,z-u]:[x+u,y+h,z+v];
    const rows=Math.ceil(length/.55),cols=Math.ceil(width/.87);
    for(const s of [-1,1]){
      const tilt:V=[s*slope,turn?Math.PI/2:0,0];
      b.box(pos(0,s*run/2,-fall/2),[width,.26,length],ink,undefined,tilt);
      for(let i=0;i<rows;i++){
        const t=(i+.5)/rows;
        const color=paint[Math.floor(b.random()*5)];
        for(let j=0;j<cols+(i%2);j++){
          const size=width/cols, edge=i%2&&(j===0||j===cols);
          const off=-width/2+(j+(i%2?0:.5))*size+(edge?(j===0?.25:-.25)*size:0);
          const shade=b.random()>.45?paint[Math.floor(b.random()*paint.length)]:color;
          b.put(new RoundedBoxGeometry(size*(edge?.5:1)-.012,.167,length/rows+.115,1,.065),pos(off,s*run*t,.198-fall*t),shade,undefined,undefined,[tilt[0]+s*.066,tilt[1],0]);
        }
      }
      for(const edge of [-1,1]){
        b.box(pos(edge*width*.5,s*run/2,-fall/2),[.195,.38,length+.215],cocoa,undefined,tilt);
        b.box(pos(edge*width*.5,s*run/2,.176-fall/2),[.21,.107,length+.236],cream,undefined,tilt);
      }
      b.rod(pos(-width/2,s*run,-fall-.06),pos(width/2,s*run,-fall-.06),.13,cocoa);
    }
    b.rod(pos(-width/2-.2,0,.214),pos(width/2+.2,0,.214),.208,"#105666",.208,undefined,18);
    for(let i=0;i<=cols;i++){
      const u=width*(i/cols-.5);
      b.rod(pos(u-.052,0,.214),pos(u+.052,0,.214),.226,i===0||i===cols?gold:"#3eaaa5",.226,undefined,18);
    }
 }
 box(10.7,.038,-18.3,11.64,.202,8.82,cocoa);
 for(let i=0;i<20;i++)plank(10.7,.15,-14.19-i*.431,11.36,.065,.429,i%2?cream:"#ffdaac");
 for(let i=0;i<5;i++)plank(10.7,.102-i*.023,-13.84+i*.333,3.55,.13,.33,cream);
 // Complete wall assemblies tuck away with their windows and trim.
 b.section("front",()=>{
   for(const s of [-1,1]){
     const x=10.7+s*3.44;
     box(x,1.77,-14,4.6,3.32,.21,cream);block(x,-14,4.6,.21,3.4);
     box(x,.44,-13.89,4.6,.53,.165,cocoa);
     windowAt(x,-13.911,2.35);
     flowers(x,.98,-13.612,2.47);
     for(const side of [-1,1]){
       const a=x+side*1.59;
       box(a,1.85,-13.811,.59,1.924,.147,"#1f736c");
       for(let i=0;i<6;i++)box(a,1.145+i*.275,-13.718,.52,.071,.077,"#4aa090");
     }
     box(10.7+1.184*s,1.78,-13.859,.236,3.36,.45,cocoa);
     box(10.7+s*1.578,2.21,-13.71,.296,.62,.311,ink);
     lit(10.7+s*1.578,2.21,-13.633,.25,.39,.31);
     b.rod([10.7+s*1.578,2.52,-13.71],[10.7+s*1.578,2.696,-13.71],.263,ink,.035);
   }
   box(10.7,3.1,-14,2.4,.839,.23,cocoa);
   box(10.7,3.394,-14,11.7,.21,.51,cocoa);
 });
 b.section("rear",()=>{
   box(10.7,1.77,-22.6,11.41,3.34,.229,cream);block(10.7,-22.6,11.41,.229,3.4);
   box(10.7,.42,-22.43,11.42,.47,.19,cocoa);
   box(10.7,3.37,-22.61,11.65,.216,.45,cocoa);
   windowAt(13.66,-22.446,3.7);
   for(const x of [5.37,9.71,11.26,15.91])box(x,1.85,-22.41,.146,3.25,.21,trim);
 });
 for(const s of [-1,1]){
   const x=10.7+s*5.7;
   b.section(s===-1?"west":"east",()=>{
     box(x,1.78,-18.3,.23,3.32,8.61,cream);block(x,-18.3,.23,8.61,3.43);
     box(x,.48,-18.3,.37,.58,8.84,cocoa);
     for(const z of [-14,-18.3,-22.6])box(x,1.79,z,.377,3.412,.349,cocoa);
     for(const z of [-16.02,-20.53]){
       box(x+s*.13,1.88,z,.22,1.96,2.46,cocoa);
       lit(x+s*.14,1.88,z,.24,1.719,2.252);
       for(const i of [-1,1])box(x+s*.16,1.88,z+i*.394,.248,1.732,.098,cream);
       box(x+s*.16,1.88,z,.25,.081,2.368,cream);
       box(x+s*.23,.914,z,.43,.146,2.62,trim);
     }
   });
 }
 b.section("roof",()=>{
   for(const s of [-1,1]){
     const x=10.7+s*5.74;
     gable(x-.06,3.39,-18.3,4.45,2.89,"#ebae69",true);
     box(x,3.391,-18.3,.277,.24,9.57,cocoa);
     b.rod([x,4.364,-18.31],[x+s*.22,4.364,-18.31],.64,cocoa,.64,undefined,24);
     b.rod([x+s*.23,4.364,-18.31],[x+s*.245,4.364,-18.31],.477,"#ffe591",.477,undefined,24);
     box(x+s*.26,4.364,-18.31,.05,1,.078,cocoa);
     box(x+s*.26,4.364,-18.31,.05,.078,1,cocoa);
   }
   roof(10.7,6.32,-18.3,12.64,5.06,3.046);
   gable(10.7,3.19,-13.059,1.95,1.966,"#ffcc7e");
   roof(10.7,5.237,-14.76,4.27,2.16,2,true);
   b.rod([10.7,3.969,-12.95],[10.7,3.969,-12.823],.391,"#ffdb6d",.391,undefined,26);
   ring(10.7,3.969,-12.799,.448,.085,cocoa);
   box(10.7,3.97,-12.773,.055,.84,.064,cocoa);
   box(10.7,3.97,-12.773,.84,.055,.064,cocoa);
   for(let i=0;i<7;i++){
     box(14.176,5.705+i*.297,-19.6,.926,.293,.844,i%2?"#c75c3e":"#ac4936");
     box(14.176+(i%2?.193:-.23),5.705+i*.297,-19.164,.044,.294,.037,cream);
   }
   box(14.176,7.792,-19.6,1.19,.277,1.134,cream);
   box(14.176,7.942,-19.6,.866,.074,.735,ink);
   const smoke=new T.Group();b.mount.add(smoke);
   for(let i=0;i<5;i++){
     const puff=new T.Mesh(new T.IcosahedronGeometry(1,1),new T.MeshBasicMaterial({color:"#fff5da",transparent:true,depthWrite:false}));
     smoke.add(puff);
     b.motion.push(t=>{const a=(i/5+t*.135)%1;puff.scale.setScalar(.16+.53*a);puff.position.set(14.18+a*a*2.49,8.03+a*3.14,-19.6+.18*Math.sin(a*7));puff.material.opacity=.68*(1-a);});
   }
 });

 // A shared rug, a reading sofa and two project stations, each with its own artwork.
 for(const [r,c,y] of [[2.54,"#944738",.19],[2.434,"#ed9762",.202],[2.22,cream,.213],[2.117,"#cb5940",.224],[1.78,"#df704c",.234]] as const){
   b.rod([10.85,y,-18.28],[10.85,y+.014,-18.28],r,c,r,undefined,48);
 }
 for(let i=0;i<22;i++){
   const a=tau*i/22;
   b.ball([10.85+1.94*Math.sin(a),.247,-18.28+1.94*Math.cos(a)],[.067,.013,.067],cream);
 }
 function sofa(x:number,z:number){
    block(x,z,1.24,3.05);
    pad(x,.532,z,1.34,.436,3.16,"#28655b");
    pad(x-.48,1.031,z,.4,1.18,3.089,"#398872");
    for(const s of [-1,1]){
      pad(x+.142,.811,z+s*.645,1.052,.269,1.219,"#55b596");
      pad(x,.933,z+s*1.439,1.356,.596,.31,"#42967d");
      b.put(new RoundedBoxGeometry(.283,.806,.699,3,.103),[x-.119,1.246,z+s*.818],s<0?"#ffca55":cream,undefined,undefined,[s*.19,0,.27]);
    }
 }
 sofa(6.329,-16.71);
 function art(x:number,z:number,name:"work"|"invoice",w:number,h:number,a=0,y=1.51){
   const picture=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:b.maps[name]}));
   picture.position.set(x,y,z);picture.rotation.y=a;b.root.add(picture);
 }
 block(7.47,-21.714,3.334,1.12);
 plank(7.47,1.003,-21.714,3.417,.133,1.16,white);
 for(const s of [-1,1])box(7.47+1.38*s,.59,-21.72,.345,.81,.864,cocoa);
 box(7.392,1.276,-21.953,.15,.59,.15,ink);
 pad(7.392,1.934,-21.969,2.093,1.244,.13,ink,.054);
 art(7.392,-21.895,"work",1.964,1.08,0,1.946);
 box(7.4,1.099,-21.333,1.078,.058,.316,cream);
 b.rod([8.74,1.04,-21.61],[8.74,1.346,-21.61],.14,"#cc4835");
 box(8.554,1.219,-21.61,.127,.099,.061,"#cc4835");
 // Bookshelf and a framed case study above the writing table.
 block(15.746,-17.395,.929,3.684);
 for(const z of [-19.01,-15.745])box(15.751,1.511,z,.791,2.631,.129,cocoa);
 for(let k=0;k<4;k++){
   const y=.291+.673*k;
   plank(15.743,y,-17.378,.841,.124,3.457,cream);
   for(let j=0;j<15;j++){
     const height=.24+b.random()*.345;
     box(15.706,y+.057+height/2,-18.852+j*.207,.484,height,.189,spines[(j+k*3)%6]);
     box(15.45,y+.173,-18.852+j*.207,.031,.03,.183,cream);
   }
 }
 box(15.76,2.791,-17.38,.924,.164,3.555,cocoa);
 box(15.816,1.937,-19.83,.178,2.301,1.309,cocoa);
 art(15.711,-19.83,"invoice",1.18,1.48,-Math.PI/2,1.935);
 box(15.998,1.9,-19.83,.312,2.472,1.42,trim);
 block(15.92,-19.83,.55,1.46);
 // Brass telescope centred below the panoramic window.
 const lens=(u:number):V=>[13.56+.343*u,1.554+.471*u,-21.991-.846*u];
 for(let i=0;i<3;i++){
   const a=i*tau/3;
   b.rod(lens(0),[13.56+.601*Math.cos(a),.192,-21.991+.605*Math.sin(a)],.062,cocoa,.036,"marine");
 }
 b.rod(lens(-.69),lens(.913),.124,gold,.211,undefined,18);
 for(const t of [-.69,-.437,.53,.834])b.rod(lens(t),lens(t+.111),.193+t*.05,ink,.193+t*.05,undefined,16);
 b.rod(lens(.94),lens(.967),.174,"#88f6ef");
 block(13.56,-21.99,1.12,.792);
 // Porch garden and a tiny potting bench.
 for(const x of [4.14,17.264]){
   for(let j=0;j<6;j++){
     const z=-13.07+j*.489;
     box(x,.408,z,.158,.887,.306,cream);
     b.rod([x,.851,z],[x,1.049,z],.178,cream,.008,undefined,4);
   }
   box(x,.428,-11.841,.145,.15,2.847,trim);block(x,-11.82,.21,2.78);
 }
 for(const x of [6.54,14.94]){
   flowers(x,.442,-12.952,2.806);box(x,.161,-12.952,2.78,.293,.4,cocoa);block(x,-12.952,2.792,.51);
 }
 for(const s of [-1,1]){
   const a=18.52+s*.951;
   box(a,.384,-15.343,.129,.813,.718,cocoa);
 }
 plank(18.52,.818,-15.343,2.39,.138,.917,white);
 flowers(18.67,1.054,-15.44,1.887);block(18.52,-15.34,2.38,.91);
 b.section("front",()=>{for(const x of [9.71,11.69])box(x,1.61,-13.959,.086,2.739,.146,trim);});
 const leaves=[-1,1].map(s=>{
    const leaf=new T.Group(),wood=new Build(leaf,b.maps);
    for(let i=0;i<6;i++)wood.box([s*(i+.5)*.184,1.416,0],[.182,2.543,.106],i%2?"#ba4230":"#d75837");
    for(const y of [.316,1.952,2.601])wood.box([s*.549,y,.052],[1.128,.117,.093],cocoa);
    wood.ball([s*.18,1.35,.13],[.087,.087,.088],gold);wood.finish();
    b.section("front",()=>b.mount.add(leaf));
    leaf.position.set(10.7,0,-13.723);return {s,leaf};
 });
 const light=new T.PointLight("#ffd493",7,8);light.position.set(10.8,3.9,-18.61);b.root.add(light);
 let open=0;
 return (lamps:number,[x,z]:Point,dt:number)=>{
    open=T.MathUtils.damp(open,ramp(4.2,1.3,Math.hypot(x-10.7,z+14)),9,dt);
    for(const {leaf,s} of leaves)leaf.position.x=10.7+open*s*1.157;
    light.intensity=lamps*17;
    paneMaterial.color.set("#528e9b").lerp(new T.Color("#ffde7e"),lamps);
 };
}
