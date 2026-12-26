// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// How the star map is drawn, in pen and wash: suns with their rays, paths that
// are never quite round, and names wherever there is room. The bodies are
// painted elsewhere, and only hung here: see `paint.ts`.
import type { Body, Planet } from "../api.ts";
import { paint } from "./paint.ts";
import { landOf, reachOf } from "./planets.ts";
import type { Seen } from "./planets.ts";
import { along, places, ringAt, shaded, warmth } from "./sky.ts";
import type { Point } from "./sky.ts";
import { drawOn } from "../draw-on.ts";

const TAU=2*Math.PI, PEN="#2b2317", SOFT="#5d4e36", RED="#96351d", PAPER="#f1e7cd";
const clamp=(n: number,low: number,high: number)=>Math.max(low,Math.min(high,n));
/** The same number from 0 to 1 for the same name and count. */
function chance(name: string,n: number) {
  let seed=n*7919+17;
  for (const letter of name) seed=seed*31+letter.charCodeAt(0)|0;
  const x=Math.sin(seed)*43758.5453;
  return x-Math.floor(x);
}

/** How the map is held. `yaw` turns it, and `tilt` is how far from above it is seen. */
export interface Hold { yaw: number; tilt: number; x: number; z: number; half: number }

/** What to draw: when, what somebody looks closer at, and whether that is alone on the sheet. */
interface View { time: number; looking: string; alone?: boolean }

/** A body as it was painted last, and what it was painted from. */
interface Painted { picture: ImageBitmap; radius: number; from: string }
/** What has been painted, by the sheet and the body, so that a page that is opened again has its planets at once. */
const painted=new Map<string, Painted>();
/** Below this many dots it is only a ball, and above the other it is painted no finer. */
const LEAST=5, MOST=512;

/** Where somebody was drawn, for a finger to find, and for a name to keep away from. */
interface Drawn { id: string; x: number; y: number; r: number; near: number; /** It stands in front of what somebody looks at, so it is only a line. */ hides: boolean }
type Box=[left: number, top: number, right: number, bottom: number];

/** A system on a sheet of paper, seen the way `now` holds it. Sheets of one name share what is painted for them. `swift` is for a map that moves. */
export function orrery(planet: Planet,canvas: HTMLCanvasElement,now: Hold,sheet: string,swift=false) {
  const {system}=planet, middle=system.find(one=>!one.around) ?? system[0]!, pen=drawOn(canvas,swift);
  const suns=system.filter(one=>one.shape==="sun");
  let wide=0, high=0, ratio=1, time=0, looking="";
  const holds=new Map(system.map(body=>[body.id,body]));
  /** How much of the map there is to see round a body, so that its own moons fit. */
  const reach=(id: string)=>{
    /** How far out it is to the last of those who go round a body. */
    const out=(id: string)=>Math.max(0,...system.filter(one=>one.around===id && one.size).map(one=>one.away*(1+one.stretch)+one.size));
    const body=holds.get(id);
    if (body) return body.shape==="sun" ? body.size*1.7 : Math.max(out(id)*1.12,body.size*2);
    return 1.06*Math.max(...system.map(one=>one===middle ? one.size : one.around===middle.id || one.around===middle.around ? one.away*(1+one.stretch)+Math.max(one.size,out(one.id)) : 0));
  };

  // ---- From the map to the sheet ----

  const scale=()=>Math.min(wide/2/now.half,high/2/(now.half*Math.max(.62,Math.sin(now.tilt))));
  function onSheet({x,z}: Point) {
    const dx=x-now.x, dz=z-now.z, c=Math.cos(now.yaw), s=Math.sin(now.yaw), k=scale();
    const across=dx*c-dz*s, near=dx*s+dz*c;
    return {x:wide/2+across*k,y:high/2+near*Math.sin(now.tilt)*k,near};
  }
  const radius=(body: Body)=>body.size ? Math.max(body.shape==="moon" ? 2.2 : 3.2,body.size*scale()) : 0;

  // ---- Drawing ----

  /** The way round somebody, as a hand would draw it: never quite round. */
  function track(body: Body,at: Map<string, Point>) {
    const about=at.get(body.around!)!, odd=9*chance(body.id,3), steps=Math.round(clamp(body.away*scale()/3,72,420));
    return Array.from({length:steps+1},(_,i)=>{
      const {x,z}=along(body,i/steps), a=TAU*i/steps, spot=onSheet({x:about.x+x,z:about.z+z});
      return {x:spot.x+.4*Math.sin(23*a+odd),y:spot.y+.4*Math.sin(31*a+2*odd),near:spot.near};
    });
  }

  /** Half of it, pressed harder here than there. `middle` is how near the one is that it goes round. */
  function orbit(body: Body,line: ReturnType<typeof track>,middle: number,front: boolean) {
    const mine=body.id===planet.id, odd=9*chance(body.id,3), steps=line.length-1, others=front ? spots.filter(({id,hides})=>id!==body.around && !hides) : [];
    pen.strokeStyle=mine ? RED : SOFT;
    pen.globalAlpha=front ? .75 : .4;
    let down=false;
    /** Lift the pen, and put what it drew on the sheet. */
    const lift=()=>{ if (down) pen.stroke(); down=false; };
    for (let i=0;i<steps;i++) {
      const from=line[i]!, to=line[i+1]!;
      // It presses harder here than there, which is enough to change now and then.
      if (i%6===0) lift();
      if ((from.near>=middle)!==front || Math.max(from.x,to.x)<0 || Math.min(from.x,to.x)>wide || Math.max(from.y,to.y)<0 || Math.min(from.y,to.y)>high
        // It goes in front of what it goes round, and of nobody else.
        || others.some(({x,y,r})=>(from.x-x)**2+(from.y-y)**2<r*r)) { lift(); continue; }
      if (!down) {
        pen.lineWidth=(mine ? 1.5 : .9)*(1+.3*Math.sin(17*TAU*i/steps+odd));
        pen.beginPath();
        pen.moveTo(from.x,from.y);
        down=true;
      }
      pen.lineTo(to.x,to.y);
    }
    lift();
    pen.globalAlpha=1;
  }

  function ring(x: number,y: number,r: number,seed: string,wobble=.008) {
    const steps=Math.round(clamp(r*.8,40,240));
    pen.beginPath();
    for (let i=0;i<=steps;i++) {
      const a=TAU*i/steps, out=r*(1+wobble*Math.sin(3*a+9*chance(seed,1))+wobble*.7*Math.sin(5*a+9*chance(seed,2)));
      pen.lineTo(x+out*Math.cos(a),y+out*Math.sin(a));
    }
    pen.closePath();
  }

  /** What a sun has round it. Up close, neither its rays nor its glow get any longer. */
  function shine({id,light}: Body,x: number,y: number,r: number) {
    const far=Math.min(r*2.4,r+130), glow=pen.createRadialGradient(x,y,r*.6,x,y,far), rays=Math.round(clamp(r*.9,9,r<60 ? 26 : 26+r/14));
    glow.addColorStop(0,light+"88"); glow.addColorStop(1,light+"00");
    pen.fillStyle=glow;
    pen.fillRect(x-far,y-far,2*far,2*far);
    pen.strokeStyle=PEN; pen.lineWidth=clamp(r/22,.9,1.8);
    for (let i=0;i<rays;i++) {
      const a=TAU*(i+.5*chance(id,i))/rays, size=Math.min(r,80), from=r+size*(.14+.05*chance(id,i+50)), long=size*(.16+.2*chance(id,i+90));
      if (spots.some(one=>one.id!==id && Math.hypot(x+(from+long)*Math.cos(a)-one.x,y+(from+long)*Math.sin(a)-one.y)<one.r)) continue;
      pen.beginPath(); pen.moveTo(x+from*Math.cos(a),y+from*Math.sin(a)); pen.lineTo(x+(from+long)*Math.cos(a+.03),y+(from+long)*Math.sin(a+.03)); pen.stroke();
    }
  }

  /** The side that a sun does not reach: half a rim, and the edge of the light, which is half an oval. */
  function night(x: number,y: number,r: number,from: Point,light: Point) {
    const dx=light.x-from.x, dz=light.z-from.z, far=Math.hypot(dx,dz) || 1, c=Math.cos(now.yaw), s=Math.sin(now.yaw);
    const across=(dx*c-dz*s)/far, near=(dx*s+dz*c)/far, down=near*Math.sin(now.tilt), toward=near*Math.cos(now.tilt);
    const way=Math.atan2(down,across);
    pen.beginPath();
    pen.arc(x,y,r,way+TAU/4,way-TAU/4);
    // Toward us, more than half of it is lit.
    pen.ellipse(x,y,Math.max(.01,Math.abs(toward)*r),r,way,-TAU/4,TAU/4,toward>0);
    pen.closePath();
  }

  /** Whoever is too small to paint, or not painted yet: a ball, and its night side. */
  function ball(body: Body,x: number,y: number,r: number,at: Map<string, Point>) {
    pen.fillStyle=body.light;
    ring(x,y,r,body.id); pen.fill();
    pen.save(); pen.clip();
    const here=at.get(body.id)!;
    for (const one of body.shape==="sun" ? [] : suns) {
      night(x,y,r+1,here,at.get(one.id)!);
      pen.fillStyle="#1d1c33"; pen.globalAlpha=.6/suns.length; pen.fill();
    }
    pen.restore();
    pen.strokeStyle=PEN; pen.lineWidth=clamp(r/30,1,2);
    ring(x,y,r,body.id); pen.stroke();
  }

  /** How somebody hangs there, for the painter. */
  function seen(body: Body,r: number,at: Map<string, Point>): Seen {
    // A portrait is in the light, unless somebody is at their best in the dark.
    const lit=last?.view.alone && landOf(body).own!=="umbra";
    const here=at.get(body.id)!, radius=Math.min(MOST,r*ratio);
    // Nobody can see a step that is smaller than half a dot.
    const step=(value: number,whole=1)=>Math.round(value*radius*2*whole)/(radius*2*whole);
    const way=(one: Body)=>{ const to=at.get(one.id)!, far=Math.hypot(to.x-here.x,to.z-here.z) || 1; return {x:step((to.x-here.x)/far),z:step((to.z-here.z)/far),light:one.light}; };
    return {radius:Math.round(radius),yaw:step(now.yaw),tilt:step(now.tilt),turned:step(facing(body,at),TAU),
      suns:body.shape==="sun" ? [] : suns.filter(one=>lit || !shaded(body,one,system,at)).map(way),warm:step(warmth(body,time),.1)};
  }
  /** How far its ground has turned. A moon always shows its planet the same side. */
  const facing=(body: Body,at: Map<string, Point>)=>ringAt(body.shape==="moon" && body.locked==null ? {...body,locked:0} : body,at,time) ?? chance(body.id,9);

  /** What has changed since it was painted, and whoever is being painted. */
  let wishes: { body: Body; seen: Seen; from: string }[]=[];
  const sitting=new Set<string>();
  /** Hang up what was painted last, and wish for a new one if it has changed since. */
  function hang(body: Body,x: number,y: number,r: number,at: Map<string, Point>) {
    const had=painted.get(sheet+body.id);
    if (r*ratio>=LEAST) {
      const how=seen(body,r,at), from=JSON.stringify(how);
      if (had?.from!==from) wishes.push({body,seen:how,from});
    }
    if (body.shape==="sun") shine(body,x,y,r);
    if (!had || r*ratio<LEAST) return ball(body,x,y,r,at);
    const size=had.picture.width*r/had.radius;
    pen.drawImage(had.picture,x-size/2,y-size/2,size,size);
  }
  /** Have painted whatever has changed, the one that somebody looks at first, and draw again with it. While the map turns, only the last of many wishes counts. */
  function repaint() {
    for (const {body,seen,from} of wishes.sort((a,b)=>Number(b.body.id===looking)-Number(a.body.id===looking))) {
      if (sitting.has(body.id)) continue;
      sitting.add(body.id);
      void paint({body,seen}).then(picture=>{
        sitting.delete(body.id);
        if (!picture) return;
        painted.get(sheet+body.id)?.picture.close();
        painted.set(sheet+body.id,{picture,radius:seen.radius,from});
        again||=requestAnimationFrame(()=>{ again=0; if (last) draw(last.view,last.w,last.h); });
      });
    }
  }

  /** A point of a world's ground on the sheet: how far round it, and how far north. */
  function ground(x: number,y: number,r: number,round: number,north: number) {
    const a=TAU*round, c=Math.cos(now.yaw), s=Math.sin(now.yaw), gx=Math.cos(a)*Math.cos(north), gz=-Math.sin(a)*Math.cos(north), up=Math.sin(north);
    const across=gx*c-gz*s, near=gx*s+gz*c;
    return {x:x+r*across,y:y+r*(near*Math.sin(now.tilt)-up*Math.cos(now.tilt)),toward:near*Math.cos(now.tilt)+up*Math.sin(now.tilt)};
  }

  /** Five standing stones, where the ring is. On the far side they are only dots. They have a name while somebody looks at their planet. */
  function stones(x: number,y: number,r: number,facing: number): Box[] {
    const spot=ground(x,y,r,facing,(landOf(holds.get(planet.id)!).north ?? 16)*TAU/360), size=clamp(r*.055,2,6), behind=spot.toward<0;
    pen.fillStyle=behind ? "#0000" : RED; pen.strokeStyle=RED; pen.lineWidth=1.3;
    for (let i=0;i<5;i++) {
      const a=TAU*i/5+.3;
      pen.beginPath(); pen.ellipse(spot.x+2.1*size*Math.cos(a),spot.y+1.3*size*Math.sin(a),size*.42,size*(behind ? .42 : .8),0,0,TAU); pen.fill(); pen.stroke();
    }
    return looking && looking!==planet.id ? [] : [label(behind ? "the ring, on the far side" : "the ring",spot.x,spot.y+(spot.y>y ? 3.2 : -2.6)*size+(spot.y>y ? 8 : -4),RED,14)];
  }

  const font=(size: number)=>{ pen.font=`italic 600 ${size}px "Iowan Old Style","Palatino Linotype",Palatino,Georgia,serif`; };
  /** Write something, with its middle here, or as near to it as the sheet is wide. Returns where it is. */
  function label(text: string,x: number,y: number,color: string,size: number): Box {
    font(size);
    pen.textAlign="center"; pen.lineJoin="round";
    const half=pen.measureText(text).width/2+4, at=clamp(x,half,Math.max(half,wide-half));
    pen.strokeStyle=PAPER; pen.lineWidth=4; pen.globalAlpha=.85; pen.strokeText(text,at,y); pen.globalAlpha=1;
    pen.fillStyle=color; pen.fillText(text,at,y);
    return [at-half,y-size,at+half,y+4];
  }

  /** Other people's suns. They turn as you turn, and never come nearer. */
  function farStars() {
    pen.strokeStyle=pen.fillStyle=SOFT; pen.lineWidth=.9;
    for (let i=0;i<46;i++) {
      const x=((chance("far",i)+now.yaw/TAU)%1+1)%1*wide, y=chance("far",i+100)*high, r=.6+1.2*chance("far",i+200);
      pen.globalAlpha=.3+.3*chance("far",i+300);
      pen.beginPath();
      if (i%6) { pen.arc(x,y,r,0,TAU); pen.fill(); } else { pen.moveTo(x-3*r,y); pen.lineTo(x+3*r,y); pen.moveTo(x,y-3*r); pen.lineTo(x,y+3*r); pen.stroke(); }
    }
    pen.globalAlpha=1;
  }

  let spots: Drawn[]=[], again=0, last: { view: View; w: number; h: number } | undefined;
  function draw(view: View,w=canvas.clientWidth,h=canvas.clientHeight) {
    if (!w || !h) return;
    last={view,w,h};
    cancelAnimationFrame(again); again=0;
    ratio=Math.min(2,Math.max(1,devicePixelRatio));
    wide=w; high=h; wishes=[];
    ({time,looking}=view);
    if (canvas.width!==Math.round(w*ratio) || canvas.height!==Math.round(h*ratio)) { canvas.width=Math.round(w*ratio); canvas.height=Math.round(h*ratio); }
    pen.setTransform(ratio,0,0,ratio,0,0);
    pen.clearRect(0,0,wide,high);
    const at=places(system,time);
    if (view.alone) {
      const body=holds.get(looking)!, {x,y}=onSheet(at.get(looking)!);
      hang(body,x,y,radius(body),at);
    } else all(at);
    repaint();
  }

  function all(at: Map<string, Point>) {
    farStars();
    spots=system.filter(body=>body.size).map(body=>({id:body.id,r:radius(body),hides:false,...onSheet(at.get(body.id)!)}));
    const taken: Box[]=[], closer=spots.find(({id})=>id===looking);
    if (closer) for (const one of spots) one.hides=one.near>closer.near && one.r>closer.r*.8 && Math.hypot(one.x-closer.x,one.y-closer.y)<one.r+closer.r;
    // From the far side to the near one. The far half of a path lies behind everybody, and the near half in front of what it goes round.
    const jobs: { near: number; draw(): void }[]=[];
    for (const body of system) if (body.around && body.away) {
      const line=track(body,at), about=onSheet(at.get(body.around)!).near, moon=holds.get(body.around)?.shape!=="sun" && holds.get(body.around)?.size;
      jobs.push({near:moon ? about-body.away-.01 : -Infinity,draw:()=>orbit(body,line,about,false)},{near:about+.001,draw:()=>orbit(body,line,about,true)});
    }
    for (const {id,x,y,r,near,hides} of spots) {
      const body=holds.get(id)!, out=body.shape==="sun" ? r+Math.min(1.4*r,130) : r*reachOf(body);
      if (x+out<0 || x-out>wide || y+out<0 || y-out>high) continue;
      jobs.push({near,draw() {
        if (hides) { pen.strokeStyle=SOFT; pen.lineWidth=1.2; pen.setLineDash([5,5]); ring(x,y,r,id); pen.stroke(); pen.setLineDash([]); return; }
        hang(body,x,y,r,at);
        const round=id===planet.id && r>40 ? ringAt(body,at,time) : null;
        if (round!=null) taken.push(...stones(x,y,r,round));
      }});
    }
    jobs.sort((a,b)=>a.near===b.near ? 0 : a.near-b.near).forEach(job=>job.draw());
    names(taken);
  }

  /** Which way a name may stand from its body, best first, and how far off. */
  const WAYS=[[0,1],[0,-1],[1,0],[-1,0],[.7,.7],[-.7,.7],[.7,-.7],[-.7,-.7]] as const, OFF=[0,16,34,56,84,120];
  /** Where each name stood last, since a name that jumps cannot be read. */
  const stood=new Map<string, number>();

  /** Names, the most wanted first. Each keeps off everybody, and off the other names, and a line leads to those that had to go far. */
  function names(taken: Box[]) {
    const order=[...spots].sort((a,b)=>Number(b.id===planet.id)-Number(a.id===planet.id) || Number(b.id===looking)-Number(a.id===looking) || b.r-a.r);
    /** How far a body reaches to each side, and up and down. Rings count. */
    const across=({id,r}: Drawn)=>r*Math.max(1,reachOf(holds.get(id)!)), tall=(one: Drawn)=>Math.max(one.r,across(one)*Math.sin(now.tilt+.2));
    const free=([left,top,right,bottom]: Box)=>left>2 && top>2 && right<wide-2 && bottom<high-2 && !taken.some(([l,t,r,b])=>right>l && left<r && bottom>t && top<b)
      && !spots.some(spot=>!spot.hides && Math.hypot(Math.max(left-spot.x,0,spot.x-right)*spot.r/across(spot),Math.max(top-spot.y,0,spot.y-bottom)*spot.r/tall(spot))<spot.r+1);
    for (const spot of order) {
      const {id,x,y,r}=spot, {name,shape}=holds.get(id)!, size=id===planet.id ? 17 : 14;
      if (x<-r || x>wide+r || y<-r || y>high+r || (shape==="moon" && r<4 && id!==planet.id)) continue;
      // Nobody has a name while somebody stands in front of them.
      if (spot.hides || spots.some(one=>!one.hides && one.near>spot.near && Math.hypot(one.x-x,one.y-y)<one.r)) continue;
      font(size);
      const half=pen.measureText(name).width/2+4;
      const place=(k: number)=>{
        const [dx,dy]=WAYS[k%8]!, off=OFF[Math.floor(k/8)]!, cx=x+dx*(across(spot)+off+4)+Math.sign(dx)*half, cy=y+dy*(tall(spot)+off+4)+Math.sign(dy)*(size/2+1);
        return {cx,cy,box:[cx-half,cy-size/2-1,cx+half,cy+size/2+3] as Box};
      };
      const all=Array.from({length:8*OFF.length},(_,k)=>k), k=[stood.get(id) ?? 0,...all].find(k=>free(place(k).box));
      if (k===undefined) continue;
      stood.set(id,k);
      const {cx,cy,box}=place(k), toX=clamp(x,box[0],box[2]), toY=clamp(y,box[1],box[3]), long=Math.hypot(toX-x,toY-y);
      if (k>=8) {
        pen.strokeStyle=PEN; pen.lineWidth=.9;
        pen.beginPath(); pen.moveTo(x+(toX-x)*(r+2)/long,y+(toY-y)*(r+2)/long); pen.lineTo(toX,toY); pen.stroke();
      }
      taken.push(box);
      label(name,cx,cy+size*.32,id===planet.id ? RED : PEN,size);
    }
  }

  return {
    draw, reach,
    /** What was drawn nearest to a point of the sheet. */
    at:(x: number,y: number)=>spots.map(spot=>({id:spot.id,away:Math.hypot(spot.x-x,spot.y-y)-spot.r})).filter(({away})=>away<22).sort((a,b)=>a.away-b.away)[0]?.id,
  };
}
