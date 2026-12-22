// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
import { inWater, blocked, atRange } from "./layout.js";
import { clearPath } from "./tracking.js";

export const ACTION_MS={tools:620,chop:950,cut:900,twist:2200,craft:1450};
export const IMPACT=.6;
export const BANKS=[19,40,62].map(z=>({
  tools:{x:26,z:z-1.05}, willow:{x:30,z:z+1.1}, flax:{x:33,z:z-.9},
}));
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const clamp=(x,min,max)=>Math.min(max,Math.max(min,x));
const ponds=[[20,58,5.6],[50,18,3.7],[28,30,3.2]];
const schools=[...ponds,...Array.from({length:8},(_,i)=>[40,5+i*10,5])];
export const species=id=>id%2 ? "salmon" : "trout";

export function recoverBite(p) {
  if (!p.bites || p.bites>=3 || p.finished) return false;
  p.healed=(p.healed || 0)+1;
  p.bites--;
  p.stagger=null;
  p.stumbleUntil=0;
  p.nextStagger=Date.now()+4800;
  return true;
}

export const FISH_COUNT=schools.length*6;
export const TUG_MS=1400;
export const REEL_MS=1050;
export const CAST_MS=650;
export const PERK_MS=45000;
export const COOK_MS=3500;

export function checkPan(p,now) {
  const kit=p.kit;
  if (!kit?.cooking) return;
  if (!atRange(p)) kit.cooking=0;
  else if (now>=kit.cooking) {
    kit.meal="cooked";
    kit.cooking=0;
  }
}
export const nearFishing=p=>Math.abs(p.x-40)<19 || ponds.some(([x,z,r])=>Math.hypot(p.x-x,p.z-z)<r+14);

export function gathering(p) {
  const kit=p.kit;
  if (!kit || kit.rod) return;
  for (const site of BANKS) {
    if (!kit.tools && distance(p,site.tools)<2) return {action:"tools",target:site.tools,label:"Take axe & knife"};
    if (kit.tools && kit.cuts<3 && distance(p,site.willow)<1.31)
      return {action:"chop",target:site.willow,label:"Chop willow · "+(kit.willow?.z===site.willow.z ? kit.cuts+1 : 1)+"/3"};
    if (kit.tools && !kit.flax && distance(p,site.flax)<1.22)
      return {action:"cut",target:site.flax,label:"Cut flax with knife"};
  }
  if (kit.cuts===3 && kit.flax) return kit.twine
    ? {action:"craft",label:"Bind fishing rod"} : {action:"twist",label:"Twist flax into line"};
}

export function castPoint(p,dx,dz) {
  const len=Math.hypot(dx,dz);
  if (!Number.isFinite(len) || !len || inWater(p.x,p.z)) return;
  for (let d=4.8;d>=2;d-=.25) {
    const at={x:p.x+d*dx/len,z:p.z+d*dz/len};
    if (at.z<1 || at.z>79 || !inWater(at.x,at.z) || blocked(at.x,at.z,"snake")) continue;
    if (clearPath(p,at)) return at;
  }
}

export function publicLine(p,now) {
  const line=p.line;
  if (!line) return;
  return {x:line.x,z:line.z,age:now-line.start,tug:line.until ? Math.max(0,line.until-now) : 0,
    reel:line.reel ? now-line.reel : null};
}

function cruise(f,t) {
  const [x,z,r]=schools[Math.floor(f.id/6)];
  const a=t*.31+f.id*2.4;
  const radius=(.45+.095*(f.id%5))*r;
  return {x:x+radius*Math.sin(a),z:z+radius*Math.cos(a)};
}

export class Fishery {
  constructor() {
    this.fish=Array.from({length:FISH_COUNT},(_,id)=>({id,...cruise({id},0),heading:0,scared:0}));
    this.lines=new Set();
  }

  // Sound travels from the event, even when its source is on dry land.
  // Muting the speakers has no effect on what the fish hear.
  noise(p,now,bite=false) {
    for (const f of this.fish) {
      if (distance(f,p)>(bite ? 10 : 4.8)) continue;
      f.scared=Math.max(f.scared,now+(bite ? 5200 : 2200));
      f.flee=Math.max(f.flee || 0,now+(bite ? 1800 : 950));
      f.away={x:p.x,z:p.z};
      if (f.owner && !f.owner.line.reel) this.release(f.owner);
    }
  }

  release(p) {
    if (!p?.line) return;
    const {fish,snake,rider}=p.line;
    if (rider?.angler===p) {
      rider.angler=null;
      rider.aim=null;
      rider.hiding=true;
      rider.hidden=true;
    }
    if (fish) fish.owner=null;
    if (snake) {
      snake.latched=null;
      snake.hidden=false;
      snake.stance="crawl";
    }
    this.lines.delete(p);
    p.line=null;
  }

  leave(p) {
    this.release(p);
    this.release(p.latched);
    this.release(p.trainer);
  }

  cast(p,point,now) {
    p.line={...point,start:now};
    this.lines.add(p);
  }

  hookFor(snake,now) {
    if (!inWater(snake.x,snake.z) || now<snake.cooldownUntil || now<snake.jumpUntil) return;
    for (const p of this.lines) {
      const line=p.line;
      if (p.spawnUntil>now || (snake.angler && snake.angler!==p)) continue;
      if (p.mode==="fish" && p!==snake.trainer) continue;
      if (!line.until && line.landed && distance(line,snake)<1.1 && clearPath(snake,line)) return p;
    }
  }

  act(p,data,now) {
    if (p.role==="snake") {
      if (p.latched) return this.release(p.latched);
      if (data.job!=="latch") return;
      const target=this.hookFor(p,now);
      if (!target || p.snake?.stage==="newborn") return;
      p.hidden=true;
      p.stance="coil";
      p.latched=target;
      target.line.snake=p;
      target.line.until=now+TUG_MS;
      return;
    }
    if (!p.kit || p.finished || now<p.stumbleUntil || now<p.jumpUntil || now<p.climbUntil || now<p.kit.busy) return;
    checkPan(p,now);
    if (p.kit.meal) {
      if (data.job==="cook" && p.kit.meal==="raw" && !p.kit.cooking && atRange(p)) {
        p.kit.cooking=now+COOK_MS;
      }
      if (data.job==="eat" && p.kit.meal==="cooked") {
        if (p.kit.species==="trout") {
          if (!p.kit.troutUsed && recoverBite(p)) p.kit.troutUsed=true;
        } else if (p.kit.species==="salmon" && !(now<p.kit.fedUntil)) {
          p.kit.fedUntil=now+PERK_MS;
        } else return;
        p.kit.meal=p.kit.species=null;
      }
      return;
    }
    if (p.line) {
      if (!p.line.reel && data.job==="release") this.release(p);
      return;
    }
    const kit=p.kit;
    if (kit.rod && data.job==="cast") {
      const point=castPoint(p,data.dx,data.dz);
      if (point) this.cast(p,point,now);
      return;
    }
    const job=gathering(p);
    if (!job || job.action!==data.job) return;
    const {action,target}=job;
    kit.job=action;
    kit.target=target;
    kit.busy=now+ACTION_MS[action];
    p.stance="stand";
    if (action==="tools") kit.tools=true;
    if (action==="chop") {
      kit.cuts=kit.willow?.z===target.z ? kit.cuts+1 : 1;
      kit.willow=target;
    }
    if (action==="cut") {
      kit.flax=true;
      kit.flaxAt=target;
    }
    if (action==="twist") kit.twine=true;
    if (action==="craft") kit.rod=true;
  }

  advance(now,strike) {
    if (now-this.at<60 && ![...this.lines].some(p=>p.line.until<=now && !p.line.reel)) return;
    const dt=Math.min(.3,(now-(this.at ?? now))/1000);
    this.at=now;
    for (const p of this.lines) {
      const line=p.line;
      if (p.finished || p.bites>=3 || (!line.until && now-line.start>35000)) {
        this.release(p);
        continue;
      }
      if (!line.landed && now-line.start>=CAST_MS) {
        line.landed=true;
        this.noise(line,now);
      }
      if (!line.reel && line.until && now>=line.until) line.reel=line.until;
      if (!line.reel) continue;
      const t=clamp((now-line.reel)/REEL_MS,0,1);
      const snake=line.snake;
      if (snake) {
        // The pull follows the cast, ending within ordinary striking range.
        const ratio=t*t*(3-2*t)*(1-1/distance(line,p));
        snake.x=line.x+(p.x-line.x)*ratio;
        snake.z=line.z+(p.z-line.z)*ratio;
        snake.water=inWater(snake.x,snake.z) ? "swim" : null;
        snake.hidden=t<.2;
        snake.stance="crawl";
        snake.facingX=p.x-snake.x;
        snake.facingZ=p.z-snake.z;
      }
      if (t<1) continue;
      if (line.fish) {
        line.fish.gone=now+30000;
        if (p.kit) Object.assign(p.kit,{meal:"raw",species:species(line.fish.id)});
      }
      this.release(p);
      if (snake) strike(snake,p,now);
    }
    for (const f of this.fish) {
      if (now<f.gone || f.owner) continue;
      let target=cruise(f,now/1000), speed=1.25;
      if (now<f.scared) {
        if (now>=f.flee) continue;
        target={x:2*f.x-f.away.x,z:2*f.z-f.away.z};
        speed=4.6;
      } else {
        for (const p of this.lines) {
          const line=p.line;
          const d=distance(f,line);
          if (line.until || !line.landed || now-line.start<CAST_MS+2200 || d>9) continue;
          const [cx,cz,r]=schools[Math.floor(f.id/6)];
          if (f.id<18 ? Math.hypot(cx-line.x,cz-line.z)>=r : line.x<=35 || line.x>=45) continue;
          target=line;
          speed=1.55;
          if (d<.48) {
            line.until=now+TUG_MS;
            line.fish=f;
            f.owner=p;
          }
          break;
        }
      }
      const a=Math.atan2(target.x-f.x,target.z-f.z);
      const step=Math.min(distance(f,target),speed*dt);
      for (const offset of [0,.75,-.75,1.48,-1.48]) {
        const x=f.x+Math.sin(a+offset)*step,z=f.z+Math.cos(a+offset)*step;
        const [cx,cz,r]=schools[Math.floor(f.id/6)];
        if (f.id<18 ? Math.hypot(x-cx,z-cz)>r-.16 : x<35.15 || x>44.85 || z<.4 || z>79.6) continue;
        f.x=x;
        f.z=z;
        f.heading=a+offset;
        break;
      }
    }
  }

  visible(p,now) {
    return this.fish.filter(f=>!(now<f.gone) && distance(f,p)<18).map(f=>{
      const {id,x,z,heading,flee,owner}=f;
      if (owner?.line?.reel) {
        const pull=clamp((now-owner.line.reel)/REEL_MS,0,1);
        return {id,x:x+(owner.x-x)*pull*.78,z:z+(owner.z-z)*pull*.78,
          heading:heading+pull*3,fast:true,lift:pull*.8};
      }
      return {id,x,z,heading,fast:now<flee};
    });
  }
}
