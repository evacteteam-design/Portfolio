import {trails,shoreline,type Point} from "@/lib/island/coastal/trails";
const shore=Array.from({length:160},(_,i)=>{
 const a=i*Math.PI/80,dx=Math.sin(a),dz=Math.cos(a);
 let r=60;while(r>1&&shoreline(dx*r-3,dz*r-22)<0)r-=.25;
 return [dx*r-3,dz*r-22].join(",");
}).join(" ");
export function TrailMap({position:[x,z]}:{position:Point}){
 return <svg viewBox="-52 -53 100 76" style={{display:"block",borderRadius:14,background:"#59cace",width:"100%"}} role="img" aria-label="Your location on the island. The cottage is northeast of the pier. The lighthouse is on the northwest headland.">
 <polygon points={shore} stroke="#bcf4e1" strokeWidth="5" fill="#ffdc95"/>
 <polygon points={shore} stroke="#ffdc95" strokeWidth="3" fill="#89c665"/>
 <g fill="#318966">{[[-18,-29],[-14,-31],[-12,-25],[21,-31],[25,-27],[17,-30],[-5,-8],[0,-9],[2,-32],[5,-34],[25,-12]].map(([a,b])=><path key={`${a}_${b}`} transform={`translate(${a} ${b})`} d="M0 -4L-2 -1H-1L-3 2H3L1 -1H2Z"/>)}</g>
 {Object.entries(trails).map(([id,points])=><polyline key={id} stroke="#ffedbf" strokeLinejoin="round" strokeLinecap="round" strokeWidth={id==="ridge"?.75:1.68} fill="none" points={points.map(p=>p.join(",")).join(" ")}/>)}
 <path fill="#fcf3cc" d="M5 -21H16V-14H5Z M-33 -39H-30L-29 -31H-34Z"/>
 <path fill="#157678" d="M3 -19L10.5 -25L18 -19Z"/>
 <path fill="#c95140" d="M-34 -39L-31.5 -42L-29 -39Z M-34 -36H-29V-34H-34Z"/>
 <path fill="#af603c" d="M-1.6 5H1.6V17H-1.6Z"/>
 <g fill="#133a44" textAnchor="middle" fontSize="4.1" fontWeight="650" stroke="#fffcdf" strokeWidth=".8" paintOrder="stroke"><text x="-30" y="-44">Lighthouse</text><text x="9" y="-26">Cottage</text><text x="0" y="21">Pier</text></g>
 <circle cx={x} cy={z} r="2.53" stroke="white" strokeWidth=".9" fill="#0764ba"/>
 </svg>
}
