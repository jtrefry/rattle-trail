// SPDX-License-Identifier: MIT

// The map of a far world: its trails, its rings, and the places this player knows.
import type { Goal, Realm, You } from "./api.ts";
import { drawOn } from "./draw-on.ts";
import { drawGoal } from "./goal.ts";
import { writeNames } from "./place-names.ts";
import type { Box, Named } from "./place-names.ts";
import { awake, homeRing } from "./rings.ts";

/** How high the names are, and how far the camp's ring reaches, in dots of the map. */
const SIZE=24, RING=15;

/** What the marks on that map mean. */
export const realmKey=(world: Realm,known: (id: string) => boolean)=>"You’re the white arrow. The gold circle by the camp is the ring home. "+(awake(world).length>1 ? "The broken one is a ring that leads on from here. " : "")+"Air is where the green dots are."+(world.ledges.some(one=>known(one.id)) ? " A hook is a place for a rope." : "");

export function drawRealm(canvas: HTMLCanvasElement,world: Realm,you: You,known: (id: string) => boolean,goal: Goal | null,mark: (ctx: CanvasRenderingContext2D,x: number,z: number) => void) {
  const [west,east,north,south]=world.ground as [number, number, number, number];
  const xs=world.trails.flatMap(([a,,b])=>[a,b]).concat(you.x,world.camp.x), zs=world.trails.flatMap(([,a,,b])=>[a,b]).concat(you.z,world.camp.z);
  const left=Math.max(west,Math.min(...xs)-60), right=Math.min(east,Math.max(...xs)+60), top=Math.max(north,Math.min(...zs)-60), low=Math.min(south,Math.max(...zs)+60);
  // Half as wide on a phone, so that everything on it is twice as large, and with room for the names above and below.
  const phone=innerWidth<700, wide=phone ? 640 : 1280, room=phone ? 130 : 0, scale=wide/Math.max(right-left,1);
  canvas.width=wide;
  canvas.height=Math.max(wide/4,Math.min(1100,(low-top)*scale))+2*room;
  const ctx=drawOn(canvas), x=(value: number)=>(value-left)*scale, z=(value: number)=>(value-top)*scale+room;
  const dot=(px: number,pz: number,round: number,color: string)=>{ ctx.fillStyle=color; ctx.beginPath(); ctx.arc(px,pz,round,0,7); ctx.fill(); };
  ctx.fillStyle="#17211f";
  ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.strokeStyle="#ddc599";
  ctx.lineWidth=4;
  ctx.lineCap="round";
  for (const [a,b,c,d] of world.trails) { ctx.beginPath(); ctx.moveTo(x(a),z(b)); ctx.lineTo(x(c),z(d)); ctx.stroke(); }
  for (const [px,pz] of world.sources) dot(x(px),z(pz),5,"#9fe8da");

  /** What needs a name, what is only a question, and where no name may stand. */
  const names: Named[]=[], asked: Named[]=[], taken: Box[]=[];
  const keep=(px: number,pz: number,round: number)=>taken.push({left:px-round,right:px+round,top:pz-round,bottom:pz+round});
  for (const {id,name,at} of world.places) {
    const px=x(at.x), pz=z(at.z), met=known(id);
    dot(px,pz,8,met ? "#ffd58c" : "#8fa79c");
    keep(px,pz,8);
    if (met) names.push({x:px,z:pz,name,color:"#ffd58c"}); else asked.push({x:px,z:pz,name:"?",color:"#b9cdc3"});
  }
  // A ledge has a rope on it: a line down, and a loop at the end.
  ctx.lineWidth=4;
  ctx.strokeStyle="#e2c792";
  for (const ledge of world.ledges.filter(one=>known(one.id))) {
    const px=x(ledge.shelf.x), pz=z(ledge.shelf.z);
    ctx.beginPath(); ctx.moveTo(px-9,pz-10); ctx.lineTo(px+4,pz-10); ctx.lineTo(px+4,pz+2); ctx.arc(px+4,pz+7,5,-Math.PI/2,Math.PI*1.4); ctx.stroke();
    keep(px,pz,12);
    names.push({x:px,z:pz,name:ledge.name,color:"#e2c792",round:6});
  }
  ctx.lineWidth=5;
  const home=homeRing(world);
  for (const ring of awake(world)) {
    const px=x(ring[0]), pz=z(ring[1]);
    ctx.strokeStyle=ring===home ? "#ffb656" : "#cfb4ff";
    // Round ends would close the gaps again.
    ctx.lineCap="butt";
    ctx.setLineDash(ring===home ? [] : [10,8.85]);
    ctx.beginPath(); ctx.arc(px,pz,12,0,2*Math.PI); ctx.stroke();
    keep(px,pz,RING);
  }
  ctx.setLineDash([]);
  const [px,pz]=home ?? [world.camp.x,world.camp.z];
  names.unshift({x:x(px),z:z(pz),name:"Camp",color:"#ffb656",round:RING});
  const fallen=you.there?.fallen;
  if (fallen) {
    dot(x(fallen.x),z(fallen.z),9,"#ff9f82");
    keep(x(fallen.x),z(fallen.z),9);
    names.unshift({x:x(fallen.x),z:z(fallen.z),name:"What you dropped",color:"#ff9f82"});
  }
  if (goal) taken.push(...drawGoal(ctx,goal,x,z,scale));
  writeNames(ctx,[...names,...asked],SIZE,names.length,taken);
  mark(ctx,x(you.x),z(you.z));
}
