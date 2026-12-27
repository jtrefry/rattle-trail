// SPDX-License-Identifier: MIT

// The star map, in pen and wash. A system can be turned, moved in on, and
// wound on through its year, by hand or by key. `sky.ts` says where all of it is.
import type { Book, Planet } from "../api.ts";
import { button, make, setText } from "../dom.ts";
import { within } from "../names.ts";
import { orrery } from "./orrery.ts";
import type { Hold } from "./orrery.ts";
import { hourOf, part, places, ringAt, wait } from "./sky.ts";

const TAU=2*Math.PI;
const still=matchMedia("(prefers-reduced-motion:reduce)");
const clamp=(n: number,low: number,high: number)=>Math.max(low,Math.min(high,n));
export interface StarMap {
  /** The drawing, and what goes under it. */
  nodes: Node[];
  /** Move in on a body, or without one, out again. */
  look(id: string): void;
  /** Start to move. What it returns stops it. */
  opened(): () => void;
}

/** How to turn the map so that what lies this way from a body faces us, a little to one side. */
const toward=(round: number,aside: number)=>TAU*round+TAU/4+aside;

/** A world as it is at this moment, by itself, with its light coming from the left. */
export function globe(planet: Planet,clock: () => number,size: number): HTMLCanvasElement {
  const canvas=make("canvas","globe"), body=planet.system.find(one=>one.id===planet.id)!, time=clock(), at=places(planet.system,time);
  const here=at.get(planet.id)!, sun=at.get(planet.system.find(one=>one.shape==="sun")!.id)!, light=Math.atan2(here.z-sun.z,sun.x-here.x)/TAU;
  canvas.setAttribute("aria-hidden","true");
  orrery(planet,canvas,{yaw:toward(light,-.85),tilt:.32,x:here.x,z:here.z,half:body.size*1.12},size+"/").draw({time,looking:planet.id,alone:true},size,size);
  return canvas;
}

/** `clock` tells how many of this world's years have passed. `told` hears what is looked at. */
export function starMap(planet: Planet,clock: () => number,told: (id: string) => void): StarMap {
  const {system}=planet, me=system.find(one=>one.id===planet.id)!, middle=system.find(one=>one.shape==="sun")!;
  const canvas=make("canvas","orrery");
  canvas.tabIndex=0;
  canvas.dataset.keys="";
  canvas.setAttribute("role","application");
  canvas.setAttribute("aria-label",`Star map: ${middle.name}, and all that goes round it. Arrow keys turn it. Plus moves in on ${within(planet.name)}, and minus moves out.`);

  let looking="", ahead=0, winding=0, frame=0, last=0, drawn=0, hands=0;
  const now: Hold={yaw:.5,tilt:.95,x:0,z:0,half:0}, {draw,reach,at:spotAt}=orrery(planet,canvas,now,"map/",true), whole=now.half=reach("");
  const to: Hold={...now}, sizes=new Map(system.map(({id,size})=>[id,size]));
  const time=()=>clock()+ahead;

  // ---- Moving ----

  /** Where the view should be, by what is looked at. */
  function aim() {
    const at=looking ? places(system,time()).get(looking)! : {x:0,z:0};
    to.x=at.x; to.z=at.z;
  }
  function tick(stamp: number) {
    frame=requestAnimationFrame(tick);
    const dt=Math.min(.25,(stamp-last)/1000);
    last=stamp;
    if (winding) wind(dt);
    aim();
    const share=still.matches ? 1 : 1-Math.exp(-dt*5.5);
    let left=0;
    for (const key of ["yaw","tilt","x","z","half"] as const) {
      const by=(to[key]-now[key])*share;
      now[key]+=by;
      left+=Math.abs(by)/(key==="half" ? now.half : 1);
    }
    // Nothing up there is in a hurry: when the hand is still, twice a second will do.
    if (left>.0004 || winding || hands || stamp-drawn>500) { drawn=stamp; draw({time:time(),looking}); say(); }
  }

  function look(id: string) {
    looking=id;
    // Up close it is the hour that counts, and not which year it is.
    if (ahead>long()) ahead=part(ahead);
    to.half=id ? reach(id) : whole;
    if (id) {
      // Turn the ring to where it can be seen, or else its light side, with the sun a little to one side.
      const at=places(system,time()), body=system.find(one=>one.id===id)!, here=at.get(id)!, sun=at.get(middle.id)!;
      const facing=ringAt(body,at,time()), want=facing!=null ? toward(facing,.55) : toward(Math.atan2(here.z-sun.z,sun.x-here.x)/TAU,-.85);
      if (body.shape!=="sun") {
        to.yaw=now.yaw+Math.atan2(Math.sin(want-now.yaw),Math.cos(want-now.yaw));
      }
      to.tilt=.4;
    } else to.tilt=.95;
    out.disabled=!id && to.half>=whole;
    told(id);
  }
  function zoom(by: number) {
    // Moving in goes to this world, unless something else was chosen.
    if (by<1 && !looking) { looking=planet.id; told(planet.id); }
    to.half=clamp(to.half*by,(sizes.get(looking) || 1)*1.15,whole);
    if (to.half>=whole) look("");
    out.disabled=!looking && to.half>=whole;
  }

  canvas.addEventListener("keydown",event=>{
    const turns: Record<string, () => void>={
      ArrowLeft:()=>{ to.yaw-=.25; },ArrowRight:()=>{ to.yaw+=.25; },
      ArrowUp:()=>{ to.tilt=clamp(to.tilt+.12,.12,1.45); },ArrowDown:()=>{ to.tilt=clamp(to.tilt-.12,.12,1.45); },
      "+":()=>zoom(.7),"=":()=>zoom(.7),"-":()=>zoom(1/.7),"0":()=>look(""),
    };
    const turn=turns[event.key];
    if (!turn || event.ctrlKey || event.metaKey || event.altKey) return;
    event.preventDefault();
    event.stopPropagation();
    turn();
  });
  canvas.addEventListener("wheel",event=>{ event.preventDefault(); zoom(Math.exp(clamp(event.deltaY,-90,90)*.004)); },{passive:false});

  const fingers=new Map<number, PointerEvent>();
  let moved=0, apart=0;
  canvas.addEventListener("pointerdown",event=>{
    fingers.set(event.pointerId,event);
    canvas.setPointerCapture(event.pointerId);
    if (fingers.size===1) moved=0;
    apart=0; hands=fingers.size;
  });
  canvas.addEventListener("pointermove",event=>{
    const was=fingers.get(event.pointerId);
    if (!was) return;
    fingers.set(event.pointerId,event);
    const dx=event.clientX-was.clientX, dy=event.clientY-was.clientY;
    moved+=Math.abs(dx)+Math.abs(dy);
    // Two fingers each move, and each does half of it.
    to.yaw+=dx*.008/fingers.size; to.tilt=clamp(to.tilt+dy*.006/fingers.size,.12,1.45);
    now.yaw=to.yaw; now.tilt=to.tilt;
    if (fingers.size===2) {
      const [a,b]=[...fingers.values()] as [PointerEvent, PointerEvent], far=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);
      if (apart) zoom(apart/Math.max(1,far));
      apart=far;
    }
  });
  const lift=(event: PointerEvent)=>{
    const was=fingers.delete(event.pointerId);
    hands=fingers.size; apart=0;
    if (!was || event.type==="pointercancel" || hands || moved>8) return;
    const box=canvas.getBoundingClientRect(), x=event.clientX-box.left, y=event.clientY-box.top;
    // On nothing at all, it moves out again.
    look(spotAt(x,y) ?? "");
  };
  canvas.addEventListener("pointerup",lift);
  canvas.addEventListener("pointercancel",lift);

  // ---- Its year ----

  const hour=make("p","hour"), slider=make("input");
  slider.type="range"; slider.min="0"; slider.max="1"; slider.step="0.01"; slider.value="0";
  const go=button("",()=>{ winding=winding || ahead ? 0 : 1; if (!winding) ahead=0; });
  slider.oninput=()=>{ winding=0; ahead=Number(slider.value)*long(); };

  /** One turn of what is looked at: a day up close, and a year from far away. */
  const long=()=>looking || !me?.turns ? 1 : Math.max(1,1/me.turns), turn=()=>looking && me?.day ? "day" : "year";
  let waited=0;
  function wind(dt: number) {
    if (still.matches) {
      // In eight stills, for people who asked for less motion.
      waited+=dt;
      if (waited<1.3) return;
      waited=0;
      ahead+=long()/8;
    } else ahead+=long()*dt/13;
    if (ahead>=long()) { ahead=0; winding=0; }
  }
  function say() {
    const {year}=planet, at=hourOf(planet,time());
    setText(go,winding || ahead ? "Back to now" : `Let a ${turn()} go by`);
    // It stands where the time is, also in a year of a thousand days.
    if (document.activeElement!==slider || winding || !ahead) slider.value=String(Math.min(1,ahead/long()));
    slider.setAttribute("aria-label",`Look ahead through the ${turn()}`);
    const when=ahead ? "In "+wait(ahead*year)+": " : "Now: ";
    const words=at && (!winding || long()===1) ? when+at.says[0]!.toLowerCase()+at.says.slice(1)+(!ahead && at.next ? ` In ${wait(at.next.wait)}: ${at.next.says[0]!.toLowerCase()+at.next.says.slice(1)}` : "") : ahead ? "In "+wait(ahead*year)+"." : "Now.";
    setText(hour,words);
    slider.setAttribute("aria-valuetext",words);
  }

  const closer=button("+",()=>zoom(.6)), out=button("−",()=>zoom(1/.6));
  closer.setAttribute("aria-label","Move in"); out.setAttribute("aria-label","Move out");
  out.disabled=true;
  const tools=make("div","holding","",out,closer,go,slider);
  return {
    nodes:[make("div","sky","",canvas),tools,hour],
    look,
    opened() {
      last=performance.now();
      say();
      frame=requestAnimationFrame(tick);
      return ()=>cancelAnimationFrame(frame);
    },
  };
}

// ---- The chart of all of them ----

const SVG="http://www.w3.org/2000/svg";
/** Where each star is on the chart, in the order in which people find the way. */
const SPOTS=[[58,318],[122,200],[214,284],[232,132],[340,210],[318,52]] as const;

/** Every sun that somebody knows the way to, and a gap where there is one more. */
export function chart({worlds,more}: Book,open: (world: string) => void): HTMLElement {
  const svg=document.createElementNS(SVG,"svg"), box=make("div","chart");
  svg.setAttribute("aria-hidden","true");
  const draw=(name: string,attributes: Record<string, string | number>,text="")=>{
    const node=document.createElementNS(SVG,name);
    for (const [key,value] of Object.entries(attributes)) node.setAttribute(key,String(value));
    node.textContent=text;
    svg.append(node);
    return node;
  };
  // The two who look at each other have the same suns.
  const systems=new Map<string, Planet[]>();
  for (const world of worlds) if (world.system.length) systems.set(world.system[0]!.id,[...systems.get(world.system[0]!.id) ?? [],world]);
  const all=[...systems.values()], last=Math.min(SPOTS.length-1,all.length-(more ? 0 : 1));
  // The paper is only as large as what is drawn on it, so that nobody sees a corner and an empty sky. A sun has its name below it.
  const used=SPOTS.slice(0,last+1), xs=used.map(([x])=>x), ys=used.map(([,y])=>y), [left,right,top,bottom]=[Math.min(...xs),Math.max(...xs),Math.min(...ys),Math.max(...ys)] as const;
  const wide=Math.min(400,Math.max(230,right-left+140,(bottom-top+130)*400/380)), high=wide*380/400, west=(left+right-wide)/2, north=(top+bottom+18-high)/2;
  svg.setAttribute("viewBox",[west,north,wide,high].join(" "));
  for (let i=0;i<last;i++) {
    const [x,y]=SPOTS[i]!, [to,down]=SPOTS[i+1]!, bend=i%2 ? 16 : -16;
    draw("path",{d:`M${x} ${y}Q${(x+to)/2+bend} ${(y+down)/2+bend} ${to} ${down}`,class:i+1<all.length ? "way" : "way unsure"});
  }
  for (let i=0;i<60;i++) draw("circle",{cx:west+(i*157.3)%wide,cy:north+(i*91.7+i*i*3.1)%high,r:.5+(i%4)*.25,class:"far"});
  all.slice(0,SPOTS.length).forEach((here,i)=>{
    const [x,y]=SPOTS[i]!, sun=here[0]!.system.find(body=>body.shape==="sun")!;
    const rays=Array.from({length:11},(_,k)=>{ const a=TAU*k/11+i, long=19+3*((k*7)%3); return `M${x+16*Math.cos(a)} ${y+16*Math.sin(a)}L${x+long*Math.cos(a+.05)} ${y+long*Math.sin(a+.05)}`; }).join("");
    draw("circle",{cx:x+1,cy:y+1,r:12,fill:sun.light});
    draw("path",{d:`M${x-12} ${y+.5}c.3-7 5-12.300 12.200-12.400s12.200 5.400 11.900 12.200-5.500 12-12.300 11.900-12-5.200-11.800-11.700${rays}`,class:"pen"});
    draw("text",{x,y:y+38,class:"name"},here.map(({name,home})=>home ? "Home" : name).join(" and "));
    draw("text",{x,y:y+51,class:"small"},sun.name);
    const target=draw("circle",{cx:x,cy:y+12,r:36,class:"target"});
    target.addEventListener("click",()=>open(here[0]!.id));
  });
  if (more && all.length<SPOTS.length) {
    const [x,y]=SPOTS[all.length]!;
    draw("circle",{cx:x,cy:y,r:13,class:"unsure"});
    draw("text",{x,y:y+36,class:"small"},"somewhere");
  }
  box.append(svg);
  return box;
}
