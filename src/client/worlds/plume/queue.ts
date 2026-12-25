// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The queue at Lantern Shelf. It is always there, and it always moves: round
// and round the trunk, out on the shelf, off the edge, and back to the end of
// the line. Everybody waits for the one in front.
import * as THREE from "three";
import { rise, speck } from "../painter.ts";
import type { Now, Stage } from "../painter.ts";
import { join, parade, stranger } from "../parade.ts";
import type { Way } from "../parade.ts";
import { X } from "./ground.ts";

const V=THREE.Vector3, UP=new V(0,1,0);
const TREE={x:X+150,z:-50};
/** Which way the shelf points, how far out it ends, and how high it is, as in `sky.rt`. */
const TURN=Math.atan2(-.79,.61), OUT=9, HIGH=20;
/** A day, in seconds, and how often somebody jumps in it. */
const DAY=1380, COUNT=9, TIMES=108, EVERY=DAY/TIMES;
/** So many of them stand in the line. The others are on their way. */
const LINE=5, GAP=2.55, CLIMBS=2.7, FLIES=7;

type Bend=[at: THREE.Vector3,up: THREE.Vector3,winds: number];
/** A smooth way through these places, with its own way up at each. */
function bends(all: readonly Bend[]): Pick<Way,"steps" | "rests"> {
  const curve=new THREE.CatmullRomCurve3(all.map(([at])=>at),false,"centripetal"), count=(all.length-1)*8, over=new V();
  return {rests:[],steps:Array.from({length:count+1},(_,k)=>{
    const t=k/count, {x,y,z}=curve.getPoint(t), i=Math.min(all.length-2,Math.floor(t*(all.length-1))), part=t*(all.length-1)-i, [,a,from]=all[i]!, [,b,to]=all[i+1]!;
    over.copy(a).lerp(b,part).normalize();
    return [x,y,z,over.x,over.y,over.z,from+(to-from)*part];
  })};
}

export function queue(stage: Stage) {
  const {group,height,sound,realm}=stage, base=height(TREE.x,TREE.z);
  const looks=Array.from({length:COUNT},(_,i)=>stranger(520+i,"plume-glider")), snakes=parade({group,phone:stage.phone},looks,{middle:TREE,size:1.75});
  const trees=realm.things.flatMap(({kind,at})=>kind==="trunk" || kind==="lantern" || kind==="crown" ? at.map(([x,z,,size])=>({x:x!,z:z!,wide:(kind==="lantern" ? .7 : 2.9)*(size ?? 1)})) : []).filter(one=>Math.hypot(one.x-TREE.x,one.z-TREE.z)<48);
  /** The same place, or beside whatever grows there. */
  const clear=(x: number,z: number,room: number)=>{
    for (let n=0;n<6;n++) for (const one of trees) {
      const dx=x-one.x, dz=z-one.z, away=Math.hypot(dx,dz) || .01, least=one.wide+room;
      if (away<least) { x+=dx/away*(least-away); z+=dz/away*(least-away); }
    }
    return [x,z] as const;
  };
  const land=(x: number,z: number): Bend=>{ const [px,pz]=clear(x,z,.75); return [new V(px,height(px,pz),pz),UP,1]; };

  // ---- The way they all go, from the end of the line and back to it ----

  const bar=[TREE.x-.4,TREE.z+5.2] as const;
  const back=[[TREE.x+18.4,TREE.z+13.2],[TREE.x+15.6,TREE.z+13.5]] as const;
  const line=[...back,[TREE.x+12.2,TREE.z+13],[TREE.x+9,TREE.z+11.9],[TREE.x+5.8,TREE.z+11.4],[TREE.x+2.6,TREE.z+10.2],[TREE.x+.4,TREE.z+8]] as const;
  /** On the bark: `angle` round it, `up` it, and `out` from its middle. */
  const bark=(angle: number,up: number,out: number,winds=.12): Bend=>{ const x=Math.sin(angle), z=Math.cos(angle); return [new V(TREE.x+out*x,base+up,TREE.z+out*z),new V(x,0,z),winds]; };
  /** From the shelf's own side: to the left of it, up, and out. */
  const arm=(left: number,up: number,out: number,over: THREE.Vector3,winds=.1): Bend=>[new V(TREE.x+left*Math.cos(TURN)+out*Math.sin(TURN),base+up,TREE.z-left*Math.sin(TURN)+out*Math.cos(TURN)),over,winds];
  const outward=new V(Math.sin(TURN),0,Math.cos(TURN)), groove: Bend[]=[];
  const last=TURN+2*Math.PI*3+.35;
  for (let a=.25;a<last;a+=.32) { const i=a/.4; groove.push(bark(a,.25+.3*i,3.14-.012*i)); }
  const ground=join(bends([...line.map(([x,z])=>land(x,z)),[new V(bar[0],height(...bar),bar[1]),UP,1]]));
  const lip=outward.clone().add(UP).normalize();
  const tree=join(bends([[new V(bar[0],height(...bar),bar[1]),UP,1],bark(.02,.12,4),...groove,bark(last+.2,14.9,2.75),bark(last+.42,16,2.8),
    arm(2.25,17.4,3.1,lip),arm(2.3,18.75,4.4,lip),arm(1.7,19.6,5.7,lip),arm(.7,20.1,6.5,UP),arm(0,20.08,7.6,UP),arm(0,20.06,OUT,UP)]));
  // Down in one long turn, and in at the end of the line.
  const sky=(x: number,z: number,up: number): Bend=>{ const [px,pz]=clear(x,z,2.2); return [new V(px,base+up,pz),UP,.35]; };
  const tip=arm(0,HIGH+.06,OUT,UP,.2), way0=[TREE.x-7.1,TREE.z+5.5] as const;
  const fall=join(bends([tip,sky(way0[0]-2.6,way0[1]+2,19.1),sky(way0[0]-5.2,way0[1]+5.4,16.4),sky(way0[0]-4.6,way0[1]+11.4,12.6),sky(way0[0]+1.4,way0[1]+15.6,9.2),sky(way0[0]+9.6,way0[1]+16.8,6.4),
    sky(way0[0]+18,way0[1]+15.2,3.7),[new V(TREE.x+17,height(TREE.x+17,TREE.z+18)+1.2,TREE.z+18),UP,.5],land(TREE.x+20.4,TREE.z+16),land(TREE.x+20.6,TREE.z+13.8),...back.map(([x,z])=>land(x,z))]));
  const way=join(ground,tree,fall), toBar=ground.long, toTip=toBar+tree.long, begins=Math.hypot(back[1][0]-back[0][0],back[1][1]-back[0][1]), ends=way.long;
  /** Where the head of the one in this place of the line is. The first is at the bar. */
  const place=(j: number)=>j>=LINE-1 ? toBar : toBar-(LINE-1-j)*GAP;
  // Whoever has landed crawls to the end of the line, and whoever is up there waits until it is time.
  const down=toTip+fall.long-7, whole=COUNT*EVERY-(LINE-1)*EVERY;
  const goesUp=(toTip-toBar)/CLIMBS, flies=(down-toTip)/FLIES+.8, home=ends-down;

  /** How far along somebody is, so many seconds after they joined the line, and what they are doing. */
  function course(t: number): { at: number; does: "waits" | "climbs" | "looks" | "flies" | "lands"; since: number; left: number } {
    const slot=Math.floor(t/EVERY), since=t-slot*EVERY;
    if (slot<LINE-1) {
      // The one in front goes first, and then the next.
      const from=slot===0 ? begins : place(slot), late=.35*(LINE-1-slot);
      return {at:from+(place(slot+1)-from)*rise(late,late+2.6,since),does:"waits",since,left:slot};
    }
    const up=t-(LINE-1)*EVERY-EVERY*.86;
    // At the bar, until the one in front has gone out of sight.
    if (up<0) return {at:toBar,does:"waits",since:since,left:LINE-1};
    if (up<goesUp+1) return {at:toBar+(toTip-toBar)*Math.min(1,(up-.5*(1-Math.exp(-2*up)))/goesUp),does:"climbs",since:up,left:goesUp-up};
    const crawl=3.6, jump=whole-EVERY*.86-flies-crawl, off=up-jump;
    if (off<0) return {at:toTip,does:"looks",since:up-goesUp-1,left:-off};
    if (off<flies) return {at:toTip+(down-toTip)*Math.max(0,(off-.8*(1-Math.exp(-off/.8)))/(flies-.8)),does:"flies",since:off,left:flies-off};
    return {at:down+home*rise(0,crawl,off-flies)**.8,does:"lands",since:off-flies,left:crawl-(off-flies)};
  }

  let clock=0, jumped=-1, landed=-1;
  const jumper=new V(), one=new V(), look=new V(), edge=new V(TREE.x+(OUT+3)*outward.x,base+2,TREE.z+(OUT+3)*outward.z), top=new V(TREE.x,base+HIGH,TREE.z);
  return (now: Now)=>{
    const away=Math.hypot(now.focus.x-TREE.x,now.focus.z-TREE.z);
    const true_=now.there.phase*DAY;
    // Everybody in the world sees the same one jump.
    clock=now.still || Math.abs(true_-clock)>3 ? true_ : clock+now.dt+(true_-clock)*Math.min(1,now.dt*.5);
    if (away>95) { snakes.draw(now); return; }
    const all=Array.from({length:COUNT},(_,i)=>course((((clock+i*EVERY)%(COUNT*EVERY))+COUNT*EVERY)%(COUNT*EVERY)));
    const flier=all.findIndex(({does,left})=>does==="flies" || does==="looks" && left<2.4), lander=all.findIndex(({does})=>does==="lands");
    if (flier>=0) snakes.head(flier,jumper);
    all.forEach(({at,does,since,left},i)=>{
      const front=does==="waits" && left===LINE-1, second=does==="waits" && left===LINE-2;
      // Whoever is behind comes a little too close. Whoever is in front has a look at who it was.
      const push=rise(5.2,6,since)*(1-rise(7.4,8.6,since)), turns=rise(6.1,6.5,since)*(1-rise(8.4,9,since));
      const watches=flier>=0 && (all[flier]!.does==="flies" ? all[flier]!.since<4.5 : true);
      let looks: THREE.Vector3 | null=null, neck=0, tail=0, rattles=0, flat=0, winds=1;
      if (does==="waits") {
        const settled=rise(.4*(LINE-1-left)+2.4,.4*(LINE-1-left)+3.4,since);
        neck=(front ? .52+.05*Math.sin(clock*6)*rise(8.6,9.4,since) : .34+.05*speck(i,3))*settled;
        tail=.1*settled;
        looks=neck<.1 ? null : watches ? look.copy(jumper) : front && turns>.4 ? snakes.head((i+COUNT-1)%COUNT,look) : second && push>.3 ? look.copy(top) : null;
        // Pleased for them.
        if (lander>=0 && all[lander]!.since<1.6) rattles=.8;
      } else if (does==="climbs") {
        winds=.6;
      } else if (does==="looks") {
        const settled=rise(-.4,.6,since);
        neck=.5*settled; tail=.35*(1-rise(1.8,2.4,left));
        looks=look.copy(edge); rattles=1-rise(2,2.2,left);
      } else if (does==="flies") {
        flat=rise(0,1,since)*rise(0,.6,left); rattles=since<1 ? 1-since : 0; winds=1+1.2*(1-rise(0,1.4,since));
      } else {
        neck=.6*rise(.1,.5,since)*(1-rise(1.7,2.4,since)); rattles=since<1.7 ? .9 : 0;
        looks=since<2 ? look.copy(now.focus) : null;
      }
      snakes.put(i,{way,at:at+(second ? .5*push : 0),winds,neck,tail,looks,rattles:now.still ? 0 : rattles,flat});
    });
    if (flier>=0 && all[flier]!.does==="flies" && jumped!==flier && away<45) {
      jumped=flier;
      const near=1-away/50;
      sound.rustle(2.4,.06*near,650);
      for (let k=0;k<5;k++) sound.shake(.35*near,.3,1.2);
    }
    if (lander>=0 && landed!==lander && away<45) {
      landed=lander;
      snakes.head(lander,one);
      const near=1-Math.min(1,one.distanceTo(now.focus)/50);
      sound.tone(120,.22,.12*near,"sine",70);
      sound.rustle(.6,.08*near,900);
      for (let k=0;k<6;k++) sound.shake(.3*near,speck(k,2)-.5,1.3);
    }
    snakes.draw(now);
  };
}
