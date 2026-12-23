import { useEffect, useId, useRef, useState, type RefObject } from "react";
import { ArrowLeft, ArrowRight, Cable, CheckCheck, Database, FileAudio, Inbox, Layers, Maximize2, Minus, Monitor, Pause, Pencil, Play, Plus, Server, UserRound, X } from "lucide-react";
import { Badge, Button, DropdownMenu, IconButton, SegmentedControl } from "@akhil-vanga/design-system";
import type { SystemDesign } from "@/types/system-design";
import { mermaid, systemLayout } from "@/lib/system-layout";
import { SystemEditor } from "./SystemEditor";
import styles from "./system-design.module.css";

type Props = { system: SystemDesign; onChange: (system: SystemDesign) => void };
const colors = {
  Reuse: ["#086454","#d9f6ec","success"],
  Confirm: ["#864800","#ffefcd","warning"],
  Add: ["#095b9d","#deefff","brand"],
} as const;
const symbols = { input: Inbox, interface: Monitor, storage: Database, external: Cable, queue: Layers, service: Server, person: UserRound };
const labelOf = (system: SystemDesign, id: string) => system.nodes.find(n=>n.id===id)!.label;
function wrap(text: string) {
  if (text.length <= 20) return [text];
  const split = Array.from(text.matchAll(/ /g), m=>m.index).sort((a,b)=>Math.abs(a-text.length/2)-Math.abs(b-text.length/2))[0];
  const at = split && Math.max(split,text.length-split)<=25 ? split : Math.ceil(text.length/2);
  return [text.slice(0,at), text.slice(at).trim()];
}

function Diagram({system, selection, flow, index, choose, trace, svg, narrow}: {
  system:SystemDesign; selection:string; flow:boolean; index:number; choose:(id:string)=>void; trace:(step:number)=>void;
  svg: RefObject<SVGSVGElement | null>; narrow:boolean;
}) {
  const prefix = useId().replace(/[^a-z0-9_-]/gi,"");
  const focused = narrow && flow;
  const layout = systemLayout(system,narrow,focused ? index : undefined);
  const link = system.links[index];
  function target(action:()=>void) {
    return {role:"button", tabIndex:0, onClick:action, onKeyDown:(e: React.KeyboardEvent)=>{
      if (e.key==="Enter"||e.key===" ") {e.preventDefault(); action();}
    }};
  }
  return <svg ref={svg} data-overview={!narrow} width={layout.width} height={layout.height} viewBox={"0 0 "+layout.width+" "+layout.height}
    role="group" aria-label={system.title} xmlns="http://www.w3.org/2000/svg" fontFamily="Arial, sans-serif">
    <defs>
      {["#7894ac","#0967ae"].map((color,i)=><marker id={prefix+"end"+i} key={color} markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto" markerUnits="userSpaceOnUse" viewBox="0 0 8 8">
        <path d="M0 0 8 4 0 8Z" fill={color}/>
      </marker>)}
      <pattern id={prefix+"dots"} width="17" height="17" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.05" fill="#d6e4f0"/></pattern>
    </defs>
    <rect width="100%" height="100%" fill="#f6faff"/>
    <rect width="100%" height="100%" fill={"url(#"+prefix+"dots)"}/>
    {layout.links.map(({path},position)=>{
      const i=focused?index:position;
      const l=system.links[i], active = flow ? i===index : l.from===selection||l.to===selection;
      const color = active ? "#0967ae" : "#7894ac";
      return <g key={i} aria-hidden="true" onClick={()=>trace(i)} style={{cursor:"pointer"}}>
        <path d={path} fill="none" stroke={color} strokeWidth={active?2.8:2} markerEnd={"url(#"+prefix+"end"+Number(active)+")"}/>
        {active && flow && <path className={styles.trace} d={path} fill="none" stroke="#89dafa" strokeWidth="2.5" strokeDasharray="5 14"/>}
        <path d={path} stroke="transparent" strokeWidth="20" fill="none"/>
      </g>;
    })}
    {/* Keep hit targets and numbers above every path, even on busy diagrams. */}
    {layout.links.map(({tag},position)=>{
      const i=focused?index:position;
      const l=system.links[i], active = flow ? i===index : l.from===selection||l.to===selection;
      const color = active ? "#0967ae" : "#7894ac";
      return <g key={i} {...target(()=>trace(i))} aria-label={"Step "+(i+1)+". "+l.action} aria-pressed={flow&&i===index}>
        <circle data-transfer={i} cx={tag.x} cy={tag.y} r={16} fill="transparent"/>
        <circle cx={tag.x} cy={tag.y} r={12.5} stroke={color} strokeWidth="1.5" fill={active ? color : "white"}/>
        <text x={tag.x} y={tag.y+4.5} fontSize="13" textAnchor="middle" fill={active?"white":"#405c76"} fontWeight="bold">{i+1}</text>
      </g>;
    })}
    {layout.nodes.map(n=>{
      const Icon = n.kind==="input"&&/audio|recording/i.test(n.label)?FileAudio:symbols[n.kind];
      const active = flow ? link.to===n.id||link.from===n.id : selection===n.id;
      const [color,fill]=colors[n.status];
      const lines=wrap(n.label);
      const dim=narrow?13:17;
      const baseline = narrow?62:78;
      return <g key={n.id} {...target(()=>choose(n.id))} transform={"translate("+n.x+" "+n.y+")"} aria-label={n.label+", "+n.status} aria-pressed={!flow&&active}>
        <rect y="4" width={n.w} height={n.h} rx="14" fill="#15334e" opacity=".07"/>
        <rect width={n.w} height={n.h} rx="14" stroke={active?"#0967ae":"#b9cede"} strokeWidth={active?2.7:1.3} fill={active?"#eef7ff":"white"}/>
        <rect x={dim} y={dim-2} width="33" height="33" rx="9" fill={active?"#0967ae":"#eaf2f9"}/>
        <Icon x={dim+6} y={dim+4} size="21" color={active?"white":"#244564"} strokeWidth={1.85}/>
        <rect x={n.w-88} y={dim+3} width="72" height="23" rx="11.5" fill={fill}/>
        <text x={n.w-52} y={dim+19} fontWeight="bold" fontSize="13" textAnchor="middle" fill={color}>{n.status}</text>
        {lines.map((line,i)=><text key={i} x={dim} y={baseline+i*18-(lines.length===2?7:0)} fontWeight="bold"
          fontSize={line.length>20?14:16} fill="#102f4b"
          {...(line.length>19 || /[A-Z]{13}/.test(line)?{textLength:n.w-dim*2,lengthAdjust:"spacingAndGlyphs"}:{})}>{line}</text>)}
      </g>;
    })}
  </svg>;
}

async function saveDiagram(svg: SVGSVGElement, system: SystemDesign, format: "svg"|"png"|"mmd") {
  const copy = svg.cloneNode(true) as SVGSVGElement;
  copy.removeAttribute("data-overview");
  copy.querySelectorAll("[tabindex]").forEach(el=>el.removeAttribute("tabindex"));
  const xml = new XMLSerializer().serializeToString(copy);
  let blob = format==="mmd" ? new Blob([mermaid(system)],{type:"text/plain"}) : new Blob([xml],{type:"image/svg+xml;charset=utf-8"});
  if(format==="png"){
    const img = new Image();
    const url = URL.createObjectURL(blob);
    try {
      img.src=url;
      await img.decode();
      const canvas=document.createElement("canvas");
      canvas.width=img.naturalWidth*2; canvas.height=img.naturalHeight*2;
      const ctx=canvas.getContext("2d");
      if(!ctx) throw new Error();
      ctx.drawImage(img,0,0,canvas.width,canvas.height);
      blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject()));
    } finally { URL.revokeObjectURL(url); }
  }
  const a=document.createElement("a");
  a.download=(system.title.toLowerCase().replace(/[^a-z0-9]+/g,"-").slice(0,64)||"system")+"."+format;
  a.href=URL.createObjectURL(blob); a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}

export function TransferList({system, open}: {system:SystemDesign;open:(i:number)=>void}) {
  return <ol className={styles.transfers}>{system.links.map((l,i)=><li key={i}>
    <div><span>{i+1}</span><h4>{labelOf(system,l.from)} <ArrowRight aria-hidden size={16}/> {labelOf(system,l.to)}</h4></div>
    <div><strong>{l.action}</strong><p>{l.detail}</p></div>
    <div><strong>When it fails</strong><p>{l.recovery}</p></div>
    <Button size="sm" variant="ghost" onClick={()=>open(i)}>Show on diagram <ArrowRight size={15}/></Button>
  </li>)}</ol>;
}

export function SystemDiagram({system,onChange,initialStep,visible,returnTo}:Props & {
  initialStep?:number;visible:boolean;returnTo?:{label:string;open:()=>void};
}) {
  const [step,setStep]=useState(initialStep??0);
  const [mode,setMode]=useState(initialStep===undefined?"Components":"Data flow");
  const [playing,play]=useState(false);
  const [technical,setTechnical]=useState(false);
  const [selected,select]=useState(system.nodes[0].id);
  const [expanded,expand]=useState(false);
  const [zoom,setZoom]=useState(1);
  const [narrow,setNarrow]=useState(false);
  const [editor,edit]=useState(false);
  const [error,fail]=useState(false);
  const dialog=useRef<HTMLDialogElement>(null);
  const graph=useRef<SVGSVGElement>(null);
  const exportGraph=useRef<SVGSVGElement>(null);
  const scroll=useRef<HTMLDivElement>(null);
  const info=useRef<HTMLElement>(null);
  const back=useRef<HTMLButtonElement>(null);
  useEffect(()=>{
    if (!back.current) return;
    const button=back.current;
    const frame=requestAnimationFrame(()=>{
      button.focus({preventScroll:true});
      button.scrollIntoView({behavior:"instant",block:"start"});
    });
    return ()=>cancelAnimationFrame(frame);
  },[]);
  const drag=useRef<{x:number;y:number;left:number;top:number}|null>(null);
  const index=Math.min(step,system.links.length-1);
  const link=system.links[index];
  const flow=mode==="Data flow";
  const active=system.nodes.find(n=>n.id===(flow?link.from:selected))??system.nodes[0];
  const show=()=>{if(narrow)requestAnimationFrame(()=>info.current?.scrollIntoView({behavior:"instant",block:"nearest"}));};
  // Move only the drawing inside its viewport. Keep the playback buttons still.
  useEffect(()=>{
    const el=scroll.current;
    if(!flow || !visible || !el) return;
    const marker=graph.current?.querySelector('[data-transfer="'+index+'"]');
    if(!marker)return;
    const center=()=>{
      const box=marker.getBoundingClientRect(), frame=el.getBoundingClientRect();
      el.scrollBy({left:box.left+box.width/2-frame.left-el.clientWidth/2,
        top:box.top+box.height/2-frame.top-el.clientHeight/2,behavior:"instant"});
    };
    const observer=new ResizeObserver(center);
    observer.observe(el);
    center();
    return ()=>observer.disconnect();
  },[flow,visible,index,narrow,expanded,zoom,system]);
  useEffect(()=>{
    const element=scroll.current!;
    const observer=new ResizeObserver(([item])=>{if(item.contentRect.width>0)setNarrow(item.contentRect.width<600);});
    observer.observe(element);
    return ()=>observer.disconnect();
  },[]);
  useEffect(()=>{
    if(!playing||!visible)return;
    const timer=setTimeout(()=>{
      if(index===system.links.length-1)play(false);
      else setStep(index+1);
    },4300);
    return ()=>clearTimeout(timer);
  },[index,playing,visible,system]);
  function toggle() {
    const el=dialog.current!;
    el.close();
    if(expanded)el.show();else el.showModal();
    expand(!expanded);setZoom(1);
  }
  function trace(i:number) {play(false);setMode("Data flow");setStep(i);show();}
  function download(format:"svg"|"png"|"mmd") {
    fail(false);
    const source=exportGraph.current??graph.current;
    if(source)void saveDiagram(source,system,format).catch(()=>fail(true));
  }
  return <dialog ref={dialog} open className={styles.shell} aria-label="System diagram" data-lenis-prevent={expanded?"":undefined}
    onCancel={event=>{event.preventDefault();if(expanded)toggle();}}>
    <div className={styles.wrap}>
      {returnTo && <div className={styles.back}>
        <Button variant="ghost" size="sm" ref={back} onClick={()=>{if(expanded)toggle();play(false);returnTo.open();}}>
          <ArrowLeft size={16} aria-hidden/>Back to prototype
        </Button>
        <span>{returnTo.label}</span>
      </div>}
      <header className={styles.heading}>
        <h3>{system.title}</h3>
        <div className={styles.buttons}>
          <Button aria-label="Edit diagram" variant="ghost" size="sm" onClick={()=>{play(false);edit(true);}}><Pencil size={15}/>Edit<span className={styles.editSuffix}> diagram</span></Button>
          <DropdownMenu label="Download" items={[{label:"SVG image",onSelect:()=>download("svg")},{label:"PNG image",onSelect:()=>download("png")},{label:"Mermaid file",onSelect:()=>download("mmd")}]}/>
          <IconButton size="sm" label={expanded?"Exit full screen":"Full screen"} onClick={toggle}>{expanded?<X size={18}/>:<Maximize2 size={17}/>}</IconButton>
        </div>
      </header>
      {error && <p role="alert">Couldn’t save the image. Try the SVG or Mermaid file.</p>}
      <p className={styles.summary}>{system.summary}</p>
      <div className={styles.board}>
        <div className={styles.map}>
          <div className={styles.controls}>
            <SegmentedControl label="Explore diagram" value={mode} options={["Components","Data flow"]} onChange={v=>{play(false);setMode(v);}}/>
            <div className={styles.buttons}>
              <IconButton label="Zoom out" size="sm" variant="ghost" disabled={zoom<=.75} onClick={()=>setZoom(zoom-.25)}><Minus size={16}/></IconButton>
              <Button variant="ghost" size="sm" aria-label="Fit diagram" onClick={()=>setZoom(1)}>{Math.round(zoom*100)}%</Button>
              <IconButton label="Zoom in" size="sm" variant="ghost" disabled={zoom>=2} onClick={()=>setZoom(zoom+.25)}><Plus size={16}/></IconButton>
            </div>
          </div>
          {narrow && <div hidden>
            <Diagram system={system} selection={selected} flow={flow} index={index} svg={exportGraph} narrow={false}
              choose={select} trace={trace}/>
          </div>}
          <div className={styles.scroll} ref={scroll} data-lenis-prevent="" data-zoomed={zoom>1}
            onPointerDown={e=>{
              if(e.pointerType!=="mouse"||e.button!==0||zoom<=1||(e.target as Element).closest("[role=button]"))return;
              const el=e.currentTarget;
              el.setPointerCapture(e.pointerId);
              drag.current={x:e.clientX,y:e.clientY,left:el.scrollLeft,top:el.scrollTop};
            }}
            onLostPointerCapture={()=>{drag.current=null;}} onPointerMove={e=>{
              if(!drag.current)return;
              e.currentTarget.scrollTo(drag.current.left+drag.current.x-e.clientX,drag.current.top+drag.current.y-e.clientY);
            }}>
            <div style={{width:zoom*100+"%"}}>
              <Diagram system={system} selection={selected} flow={flow} index={index} svg={graph} narrow={narrow}
                choose={id=>{play(false);select(id);setMode("Components");show();}} trace={trace}/>
            </div>
          </div>
        </div>
        <aside className={styles.info} ref={info}>
          {flow?<div className={styles.buttons}>
            <IconButton label="Previous transfer" disabled={index===0} onClick={()=>trace(index-1)}><ArrowLeft size={17}/></IconButton>
            <Button variant="ghost" size="sm" onClick={()=>{if(!playing&&index===system.links.length-1)setStep(0);play(!playing);}}>
              {playing?<Pause size={16}/>:<Play size={16}/>}{playing?"Pause":"Play"} {index+1} / {system.links.length}
            </Button>
            <IconButton label="Next transfer" disabled={index===system.links.length-1} onClick={()=>trace(index+1)}><ArrowRight size={17}/></IconButton>
          </div>:<div className={styles.buttons}>
            <Badge tone={colors[active.status][2]}>{active.status}</Badge>
            <Button size="sm" variant="ghost" aria-pressed={technical} onClick={()=>setTechnical(!technical)}>
              {technical?"Plain language":"Technical details"}</Button>
          </div>}
          <div aria-live="polite">
            {flow ? <>
              <p className={styles.route}>{labelOf(system,link.from)} → {labelOf(system,link.to)}</p>
              <h4>{link.action}</h4><p>{link.detail}</p><h5>If this fails</h5><p>{link.recovery}</p>
            </>:<>
              <h4>{active.label}</h4><p>{active.purpose}</p>
              {technical && <><h5>How it works</h5><p>{active.implementation}</p></>}
              <h5>Trade-off</h5><p>{active.tradeoff}</p>
              <h5>Connections</h5>
              {system.links.map((l,i)=>l.from===active.id||l.to===active.id?<button key={i} className={styles.connection} onClick={()=>trace(i)}>
                <span>{i+1}</span>{l.action}<ArrowRight size={14}/></button>:null)}
            </>}
          </div>
        </aside>
      </div>
      <div className={styles.assumptions}>
        <h4><CheckCheck size={19}/>Confirm before building</h4>
        <ul>{system.assumptions.map((line,i)=><li key={i}>{line}</li>)}</ul>
      </div>
    </div>
    {editor && <SystemEditor system={system} focus={active.id} close={()=>edit(false)} save={next=>{edit(false);select(next.nodes[0].id);setStep(0);onChange(next);}}/>}
  </dialog>;
}
