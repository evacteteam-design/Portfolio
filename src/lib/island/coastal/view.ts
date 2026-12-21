import * as T from "three";
import { clamp,inside,type Point } from "./trails";

export const east=Math.PI/5, elevation=Math.asin(1/Math.sqrt(3));
// The map rotates under the player. Limit pitch to a tabletop view even
// during touch gestures. Dolly distance never changes the scale.
export function dragView(yaw:number,pitch:number,dx:number,dy:number,touch:boolean):Point{
 const rate=touch?.0064:.0044;
 return [yaw+dx*rate,clamp(pitch+dy*rate*.54,.47,1.02)];
}
export function project(camera:T.OrthographicCamera,focus:T.Vector3,yaw:number,pitch:number,aspect:number,span:number){
 const half=span/2;
 camera.left=-half*aspect;camera.right=half*aspect;
 camera.top=half;camera.bottom=-half;
 camera.updateProjectionMatrix();
 const arm=78, horizontal=arm*Math.cos(pitch);
 camera.position.set(-Math.sin(yaw)*horizontal,arm*Math.sin(pitch),Math.cos(yaw)*horizontal).add(focus);
 camera.lookAt(focus);
}

// In parallel projection each point on the silhouette has the same line
// of sight. Remove complete architectural faces and their attached props.
export function cutaway(house:T.Group,trees:T.Object3D[]){
 house.updateWorldMatrix(true,true);
 const parts=house.children.filter(o=>o.userData.bounds).map(group=>{
  const bounds=new T.Box3();
  for(const box of group.userData.bounds)bounds.union(box);
  bounds.applyMatrix4(house.matrixWorld);
  return {group,bounds};
 });
 const wood=trees.map(group=>{
   group.updateWorldMatrix(true,true);
   const bounds=new T.Box3().setFromObject(group);
   const center=bounds.getCenter(new T.Vector3());
   bounds.min.x+=.24;bounds.max.x-=.24;bounds.min.z+=.24;bounds.max.z-=.24;
   return {group,bounds,center};
 });
 const ray=new T.Ray(), expanded=new T.Box3(),hit=new T.Vector3();
 return (camera:T.OrthographicCamera,feet:T.Vector3,walking:boolean)=>{
   const room=walking&&inside(feet.x,feet.z);
   camera.getWorldDirection(ray.direction).negate();
   function covers(box:T.Box3,margin:number,lo=.27){
     expanded.copy(box).expandByScalar(margin);
     for(let h=lo;h<1.9;h+=.48){
       ray.origin.copy(feet).y+=h;
       if(expanded.containsPoint(ray.origin)||ray.intersectBox(expanded,hit))return true;
     }
     return false;
   }
   for(const {group,bounds} of parts){
     const facing=group.name==="front"?ray.direction.z>0:group.name==="rear"?ray.direction.z<0:group.name==="west"?ray.direction.x<0:group.name==="east"?ray.direction.x>0:false;
     group.visible=!walking||!(room&&(facing||group.name==="roof")||covers(bounds,group.visible?.13:.22));
   }
   for(const {group,bounds,center} of wood){
     group.visible=Math.abs(center.x-feet.x)>23||Math.abs(center.z-feet.z)>23||!covers(bounds,group.visible?-.29:-.12,.88);
   }
 };
}
