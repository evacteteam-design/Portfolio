import * as T from "three";
import { type Build, tau, v } from "./art";
import { ground } from "./trails";

// Build forks from the parent joint, never from an estimated world coordinate.
// Each fork's first ring has exactly its parent's skin weight. Wind bends the
// next rings, so the roots stay planted and wood and needles move together.
export function pine(b: Build, x: number, z: number, h: number, angle: number, detail = false) {
  const r = b.random,
    root = new T.Bone(),
    bones = [root],
    rest = [new T.Vector3()];
  const vertices: number[] = [],
    rgb: number[] = [],
    tri: number[] = [],
    joints: number[] = [],
    weights: number[] = [];
  const motions: { bone: T.Bone; phase: number; strength: number }[] = [];
  const color = new T.Color();
  function joint(parent: number, pos: T.Vector3, strength: number, phase: number) {
    const bone = new T.Bone();
    bone.position.subVectors(pos, rest[parent]);
    bones[parent].add(bone);
    rest.push(pos);
    motions.push({ bone, phase, strength });
    return bones.push(bone) - 1;
  }
  function point(p: T.Vector3, c: string, k: number, i: number, j = i, f = 0) {
    vertices.push(...p.toArray());
    rgb.push(...color.set(c).multiplyScalar(k).toArray());
    joints.push(i, j, 0, 0);
    weights.push(1 - f, f, 0, 0);
    return vertices.length / 3 - 1;
  }
  const height = ground(x, z) - 0.32;
  const phase = x * 0.48 + z * 0.31;
  // Sweep a fluted taper along a spline. Parallel transport keeps the bark
  // ridges continuous through the tight bends in the old trunk.
  function wood(id: number, end: number, points: T.Vector3[], radius: number, tip: number) {
    const path = new T.CatmullRomCurve3(points),
      steps = (points.length - 1) * (detail ? 5 : 2);
    const rings = path.computeFrenetFrames(steps, false),
      centers = path.getSpacedPoints(steps);
    const n = radius > 0.3 ? (detail ? 24 : 13) : detail ? 10 : 6;
    const first = vertices.length / 3;
    for (let i = 0; i <= steps; i++) {
      const u = i / steps,
        rr = T.MathUtils.lerp(radius, tip, u) * (1 + 0.08 * Math.cos(14 * u));
      for (let q = 0; q < n; q++) {
        const a = (tau * q) / n + u * 0.87 + 0.07 * Math.sin(q * 1.3 + u * 10);
        const groove = Math.sin(q * 41.8);
        const w = rr * (1 + 0.095 * groove);
        const p = centers[i]
          .clone()
          .addScaledVector(rings.normals[i], w * Math.cos(a))
          .addScaledVector(rings.binormals[i], w * Math.sin(a));
        const a0 = point(
          p,
          groove < -0.7 ? "#402537" : groove > 0.4 ? "#ba7242" : "#864932",
          0.83 + 0.14 * Math.sin(3 * q + i * 0.7),
          id,
          end,
          u * u * (3 - 2 * u),
        );
        if (i) {
          const next = first + i * n + ((q + 1) % n);
          tri.push(a0 - n, next - n, next, next, a0, a0 - n);
        }
      }
    }
  }
  // Each tier has an irregular skirt with a folded, lighter lip. The
  // skeleton runs through the branch junctions, so wind moves the
  // needles, branch tips and trunk as one silhouette.
  const moss=r();
  const tones=moss<.24?["#214e53","#197363","#269767","#68c960","#acce50"]:moss<.63?["#184953","#116055","#23865a","#42ac5d","#91cd57"]:["#314f44","#388558","#68ab45","#9ccc44","#c1dc53"];
  const rootFork=joint(0,v([.145,2.39,-.03]),.017,phase);
  const middle=joint(rootFork,v([-.16,4.125,.147]),.037,phase+.47);
  const top=joint(middle,v([.256,6.742,0]),.042,phase-.53);
  wood(0,rootFork,[rest[0],v([.08,.8,-.11]),rest[rootFork]],.638,.348);
  wood(rootFork,middle,[rest[rootFork],v([.1,3.2,.012]),rest[middle]],.366,.247);
  wood(middle,top,[rest[middle],v([-.071,5.582,.024]),rest[top]],.239,.083);
  for(let i=0;i<5;i++){
    const a=tau*i/5;
    wood(0,0,[v([0,1.21,0]),v([.42*Math.sin(a),.392,.42*Math.cos(a)]),v([1.34*Math.sin(a),.042,1.34*Math.cos(a)])],.335,.079);
  }
  function branch(id:number,center:T.Vector3,width:number,rise:number,level:number,offset:number){
    const tip=joint(id,center,.026,phase+offset);
    const n=detail?30:20;
    const start=vertices.length/3;
    const layers=[[.01,-.144],[.69,-.062],[1,.07],[.87,.242],[.71,.411],[.32,.812],[.012,1.1]];
    const ridge=Array.from({length:n},(_,i)=>1+.106*Math.sin(5*i*tau/n+offset)+.081*Math.sin(9*i*tau/n)+.064*r());
    layers.forEach(([w,y],k)=>{
     for(let i=0;i<n;i++){
       const a=tau*i/n+offset+.094*k;
       const d=w*width*ridge[i]*(k===2&&i%2?.896:1);
       const pos=center.clone().add(v([d*Math.cos(a)+rise*y*.13,rise*(y+(.052*Math.sin(5*a)+.027*Math.cos(9*a))*w+(k===2&&!(i%2)?-.116:0)),d*Math.sin(a)*.908]));
       const shade=[0,0,1,2,2,3,4][k]+(level>2&&k>=2?1:0);
       const a0=point(pos,tones[Math.min(4,shade)],.93+.093*Math.cos(3*a)+.07*r(),id,tip,w*.66);
       if(k){
         const next=start+k*n+(i+1)%n;
         tri.push(a0-n,a0,next,next,next-n,a0-n);
       }
     }
    });
  }
  const thick=.85+r()*.22;
  for(const [index,j] of [rootFork,middle,top].entries()){
     const size=[3.14,2.52,1.62][index]*thick;
     const middleHeight=[2.49,4.03,5.94][index];
     branch(j,v([rest[j].x,middleHeight,rest[j].z]),size,index===2?2.37:2.64,index+.8,index*1.76);
     for(let k=0;k<4-index;k++){
       const a=k*2.4+index*1.3;
       const end=rest[j].clone().add(v([Math.cos(a)*size*.71,.234+r()*.51,Math.sin(a)*size*.68]));
       const endId=joint(j,end,.041,phase+a);
       wood(j,endId,[rest[j],rest[j].clone().lerp(end,.49).add(v([0,-.34,0])),end],.171,.059);
       branch(endId,end,size*.43,1.21+r()*.57,index+1,a);
     }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
  g.setAttribute("skinIndex", new T.Uint16BufferAttribute(joints, 4));
  g.setAttribute("skinWeight", new T.Float32BufferAttribute(weights, 4));
  g.setIndex(tri);
  g.computeVertexNormals();
  g.computeBoundingSphere();
  const tree = new T.SkinnedMesh(g, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }));
  tree.name = "Tree";
  tree.add(root);
  tree.bind(new T.Skeleton(bones));
  tree.boundingSphere = g.boundingSphere!.clone();
  tree.boundingSphere.radius += 1.15;
  tree.scale.setScalar(h / 8);
  tree.position.set(x, height, z);
  tree.rotation.y = angle;
  tree.castShadow = tree.receiveShadow = true;
  b.root.add(tree);
  b.block(x, z, h * 0.084, h * 0.39);
  b.motion.push((t) => {
    const wind = t * 1.56,
      gust = 0.64 + 0.36 * Math.sin(t * 0.81 - phase);
    for (const m of motions) {
      const a = wind - m.phase,
        k = gust * m.strength;
      m.bone.rotation.z = -k * (0.46 + Math.sin(a) + 0.41 * Math.sin(2.16 * a + phase));
      m.bone.rotation.x = k * 0.59 * Math.cos(a * 1.37);
    }
  });
  return tree;
}
