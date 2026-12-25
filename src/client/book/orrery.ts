// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// How the star map is drawn, in pen and wash: suns with their rays, paths that
// are never quite round, and worlds with their night side toward the dark.
import type { Body, Planet } from "../api.ts";
import { along, places, ringAt, shaded } from "./sky.ts";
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

/** A system on a sheet of paper, seen the way `now` holds it. */
export function orrery(planet: Planet,canvas: HTMLCanvasElement,now: Hold) {
  const {system}=planet, middle=system.find(one=>!one.around) ?? system[0]!, pen=drawOn(canvas);
  let wide=0, high=0, time=0, looking="";
  const holds=new Map(system.map(body=>[body.id,body]));
  /** How much of the map there is to see round a body, so that its own moons fit. */
  const reach=(id: string)=>{
    /** How far out it is to the last of those who go round a body. */
    const out=(id: string)=>Math.max(0,...system.filter(one=>one.around===id && one.size).map(one=>one.away*(1+one.stretch)+one.size));
    const body=holds.get(id);
    if (body && body.shape!=="sun") return Math.max(out(id)*1.12,body.size*2);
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

  /** A path that a hand would draw: never quite round, and pressed harder here than there. */
  function orbit(body: Body,at: Map<string, Point>,front: boolean) {
    const about=at.get(body.around!)!, steps=96, mine=body.id===planet.id;
    pen.strokeStyle=mine ? RED : SOFT;
    for (let i=0;i<steps;i++) {
      const a=along(body,i/steps), b=along(body,(i+1.08)/steps);
      const one=onSheet({x:about.x+a.x,z:about.z+a.z}), two=onSheet({x:about.x+b.x,z:about.z+b.z}), middle=onSheet(about);
      if ((one.near>=middle.near)!==front) continue;
      const off=(k: number)=>1.1*(chance(body.id,k%steps)-.5);
      pen.lineWidth=(mine ? 1.5 : .9)*(.7+.6*chance(body.id,i+200));
      pen.globalAlpha=front ? .75 : .4;
      pen.beginPath();
      pen.moveTo(one.x+off(i),one.y+off(i+40));
      pen.lineTo(two.x+off(i+1),two.y+off(i+41));
      pen.stroke();
    }
    pen.globalAlpha=1;
  }

  function ring(x: number,y: number,r: number,seed: string,wobble=.018) {
    pen.beginPath();
    for (let i=0;i<=40;i++) {
      const a=TAU*i/40, out=r*(1+wobble*Math.sin(3*a+9*chance(seed,1))+wobble*.7*Math.sin(5*a+9*chance(seed,2)));
      pen.lineTo(x+out*Math.cos(a),y+out*Math.sin(a));
    }
    pen.closePath();
  }

  function sun(body: Body,x: number,y: number,r: number) {
    const glow=pen.createRadialGradient(x,y,r*.6,x,y,r*2.4);
    glow.addColorStop(0,body.light+"88"); glow.addColorStop(1,body.light+"00");
    pen.fillStyle=glow;
    pen.fillRect(x-r*2.4,y-r*2.4,r*4.8,r*4.8);
    pen.fillStyle=body.light;
    ring(x+r*.03,y+r*.03,r,body.id); pen.fill();
    // Two washes, so that the brush shows.
    pen.globalAlpha=.35; pen.fillStyle=body.dark;
    pen.save(); ring(x,y,r,body.id); pen.clip(); ring(x-r*.25,y-r*.28,r*1.02,body.id+"b",.05); pen.rect(x+2*r,y-2*r,-4*r,4*r); pen.fill("evenodd"); pen.restore();
    pen.globalAlpha=1;
    pen.strokeStyle=PEN; pen.lineWidth=clamp(r/22,.9,1.8);
    ring(x,y,r,body.id); pen.stroke();
    const rays=Math.round(clamp(r*.9,9,26));
    for (let i=0;i<rays;i++) {
      const a=TAU*(i+.5*chance(body.id,i))/rays, from=r*(1.14+.05*chance(body.id,i+50)), long=r*(.16+.2*chance(body.id,i+90));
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

  function hatch(x: number,y: number,r: number,every: number) {
    pen.beginPath();
    for (let i=-r*1.5;i<r*1.5;i+=every) { pen.moveTo(x+i-r*.75,y+r); pen.lineTo(x+i+r*.75,y-r); }
    pen.stroke();
  }

  /** A point of a world's ground on the sheet: how far round it, and how far north. */
  function ground(x: number,y: number,r: number,round: number,north: number) {
    const a=TAU*round, c=Math.cos(now.yaw), s=Math.sin(now.yaw), gx=Math.cos(a)*Math.cos(north), gz=-Math.sin(a)*Math.cos(north), up=Math.sin(north);
    const across=gx*c-gz*s, near=gx*s+gz*c;
    return {x:x+r*across,y:y+r*(near*Math.sin(now.tilt)-up*Math.cos(now.tilt)),toward:near*Math.cos(now.tilt)+up*Math.sin(now.tilt)};
  }

  function world(body: Body,x: number,y: number,r: number,at: Map<string, Point>,plain=false) {
    const here=at.get(body.id)!, facing=ringAt(body,at,time);
    pen.fillStyle=body.light;
    ring(x,y,r,body.id,.008); pen.fill();
    pen.save();
    ring(x,y,r,body.id,.008); pen.clip();
    if (r>7 && body.shape==="giant") {
      for (let i=0;i<7;i++) {
        const north=-1.15+.38*i+.1*chance(body.id,i), rx=r*Math.cos(north), y0=y-r*Math.sin(north)*Math.cos(now.tilt);
        pen.strokeStyle=body.dark; pen.globalAlpha=.25+.4*chance(body.id,i+20); pen.lineWidth=r*(.05+.13*chance(body.id,i+40));
        pen.beginPath(); pen.ellipse(x,y0,rx,rx*Math.sin(now.tilt),0,0,TAU/2); pen.stroke();
      }
      pen.globalAlpha=1;
    } else if (r>7) {
      // Land, or whatever it has: always the same, and it turns with the ground.
      const turned=facing ?? .1*chance(body.id,9);
      for (let i=0;i<9;i++) {
        const round=turned+chance(body.id,i), north=1.9*(chance(body.id,i+30)-.5), large=.16+.3*chance(body.id,i+60);
        if (ground(x,y,r,round,north).toward<-.15) continue;
        pen.beginPath();
        for (let k=0;k<14;k++) {
          const a=TAU*k/14, out=large*(.7+.6*chance(body.id,i*14+k)), spot=ground(x,y,r,round+out*Math.cos(a)/TAU/Math.max(.4,Math.cos(north)),north+out*.62*Math.sin(a));
          const back=spot.toward<0 ? 1/Math.max(.2,Math.hypot(spot.x-x,spot.y-y)/r) : 1;
          pen.lineTo(x+(spot.x-x)*back,y+(spot.y-y)*back);
        }
        pen.closePath();
        pen.fillStyle=body.dark; pen.globalAlpha=.34; pen.fill();
        if (r>26) { pen.strokeStyle=PEN; pen.globalAlpha=.5; pen.lineWidth=.9; pen.stroke(); }
      }
      pen.globalAlpha=1;
    }
    const suns=system.filter(one=>one.shape==="sun"), hidden=suns.some(one=>shaded(body,one,system,at));
    for (const one of suns) {
      if (hidden) { pen.beginPath(); pen.rect(x-r-2,y-r-2,2*r+4,2*r+4); } else night(x,y,r+1,here,at.get(one.id)!);
      pen.fillStyle="#1d1c33"; pen.globalAlpha=(hidden ? .66 : .56)/suns.length; pen.fill();
      if (r>9) {
        pen.save(); pen.clip();
        pen.strokeStyle=PEN; pen.globalAlpha=.6; pen.lineWidth=.8;
        hatch(x,y,r,clamp(r/9,3.4,8)*suns.length);
        pen.restore();
      }
      pen.globalAlpha=1;
    }
    pen.restore();
    pen.strokeStyle=PEN; pen.lineWidth=clamp(r/30,1,2);
    ring(x,y,r,body.id,.008); pen.stroke();
    if (body.id===planet.id && facing!=null && r>16 && !plain) stones(x,y,r,facing);
  }

  /** Five standing stones, where the ring is. On the far side they are only dots. */
  function stones(x: number,y: number,r: number,facing: number) {
    const spot=ground(x,y,r,facing,.28), size=clamp(r*.055,2,6), behind=spot.toward<0;
    pen.fillStyle=behind ? "#0000" : RED; pen.strokeStyle=RED; pen.lineWidth=1.3;
    for (let i=0;i<5;i++) {
      const a=TAU*i/5+.3;
      pen.beginPath(); pen.ellipse(spot.x+2.1*size*Math.cos(a),spot.y+1.3*size*Math.sin(a),size*.42,size*(behind ? .42 : .8),0,0,TAU); pen.fill(); pen.stroke();
    }
    label(behind ? "the ring, on the far side" : "the ring",spot.x,spot.y+(spot.y>y ? 3.2 : -2.6)*size+(spot.y>y ? 8 : -4),RED,14);
  }

  function label(text: string,x: number,y: number,color: string,size: number) {
    pen.font=`italic 600 ${size}px "Iowan Old Style","Palatino Linotype",Palatino,Georgia,serif`;
    pen.textAlign="center"; pen.lineJoin="round";
    const half=pen.measureText(text).width/2+4, at=clamp(x,half,Math.max(half,wide-half));
    pen.strokeStyle=PAPER; pen.lineWidth=4; pen.globalAlpha=.85; pen.strokeText(text,at,y); pen.globalAlpha=1;
    pen.fillStyle=color; pen.fillText(text,at,y);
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

  /** Where each body was drawn, for a finger to find. */
  let spots: {id: string, x: number, y: number, r: number}[]=[];
  function draw(view: View,w=canvas.clientWidth,h=canvas.clientHeight) {
    if (!w || !h) return;
    const ratio=Math.min(2,Math.max(1,devicePixelRatio));
    wide=w; high=h;
    ({time,looking}=view);
    if (canvas.width!==Math.round(w*ratio) || canvas.height!==Math.round(h*ratio)) { canvas.width=Math.round(w*ratio); canvas.height=Math.round(h*ratio); }
    pen.setTransform(ratio,0,0,ratio,0,0);
    pen.clearRect(0,0,wide,high);
    const at=places(system,time);
    if (view.alone) {
      const body=holds.get(looking)!, {x,y}=onSheet(at.get(looking)!);
      return world(body,x,y,radius(body),at,true);
    }
    farStars();
    // From the far side to the near one, with every path half behind what it goes round.
    const jobs: {near: number, draw(): void}[]=[];
    spots=[];
    for (const body of system) {
      const {x,y,near}=onSheet(at.get(body.id)!), r=radius(body);
      if (body.around && body.away && body.size) {
        const about=onSheet(at.get(body.around) ?? {x:0,z:0}).near;
        jobs.push({near:about-.001,draw:()=>orbit(body,at,false)},{near:about+.001,draw:()=>orbit(body,at,true)});
      }
      if (!r) continue;
      spots.push({id:body.id,x,y,r});
      jobs.push({near,draw:()=>body.shape==="sun" ? sun(body,x,y,r) : world(body,x,y,r,at)});
    }
    jobs.sort((a,b)=>a.near-b.near).forEach(job=>job.draw());
    names();
  }

  /** Names, the most wanted first, wherever there is room. */
  function names() {
    // Nobody writes on the planet that the page is about.
    const taken=spots.filter(({id})=>id===planet.id).map(({x,y,r}): [number, number, number, number]=>[x-r,y-r,x+r,y+r]), order=[...spots].sort((a,b)=>Number(b.id===planet.id)-Number(a.id===planet.id) || Number(b.id===looking)-Number(a.id===looking) || b.r-a.r);
    for (const {id,x,y,r} of order) {
      const body=holds.get(id)!, size=id===planet.id ? 17 : 14, half=body.name.length*size*.27+3;
      const spot=[y+r+size+3,y-r-7].find(at=>x>-r && x<wide+r && at>size && at<high-3 && !taken.some(([l,t,w,h])=>x+half>l && x-half<w && at>t && at-size<h));
      if (!spot || (body.shape==="moon" && r<4 && id!==planet.id)) continue;
      taken.push([x-half,spot-size,x+half,spot]);
      label(body.name,x,spot,id===planet.id ? RED : PEN,size);
    }
  }

  return {
    draw, reach,
    /** What was drawn nearest to a point of the sheet. */
    at:(x: number,y: number)=>spots.map(spot=>({id:spot.id,away:Math.hypot(spot.x-x,spot.y-y)-spot.r})).filter(({away})=>away<22).sort((a,b)=>a.away-b.away)[0]?.id,
  };
}
