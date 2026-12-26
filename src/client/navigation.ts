// SPDX-License-Identifier: MIT

import { BANKS } from "../fishing.ts";
import { CELL, MINES, mineAt, cavePoint, surveyPoint } from "../mines.ts";
import type { Goal, You } from "./api.ts";
import { drawGoal } from "./goal.ts";
import type { Point } from "../layout.ts";
import type { Cell } from "../mines.ts";
import { STARTS, FINISHES, MIN_X, MAX_X, TRAILS, CABINS, CAVES, onTrail } from "../layout.ts";
import { cabinName } from "../pack.ts";
import { drawOn } from "./draw-on.ts";
import { writeNames } from "./place-names.ts";

export function directionArrow(bearing: number) {
  return ["↑","↖","←","↙","↓","↘","→","↗"][(Math.round(bearing * 4 / Math.PI) % 8 + 8) % 8];
}

/** Which way to go, and how far. With `brief`, not whether they are on the trail, which means nothing to somebody new. */
export function updateCompass(you: You, yaw: number, brief=false) {
  const gate = FINISHES.reduce((best, next) => Math.abs(you.z - next.z) < Math.abs(you.z - best.z) ? next : best);
  const dx = gate.x - you.x;
  const dz = gate.z - you.z;
  const bearing = Math.atan2(-dx, -dz) - yaw;
  const arrow = directionArrow(bearing);
  const terrain = you.water || (onTrail(you.x, you.z) ? "On trail" : "Off trail");
  return arrow + " " + Math.round(Math.hypot(dx, dz)) + " m to gate" + (brief ? "" : " · " + terrain);
}

export function recordSurvey(visited: Set<Cell>,you: You) {
  const mine = mineAt(you.x);
  if (!mine) return;
  const point = surveyPoint(mine,you.x,you.z);
  const i = Math.round((point.x-mine.origin)/CELL), j = Math.round(point.z/CELL);
  const cell = mine.cells.find(c=>c.i===i && c.j===j);
  if (cell) visited.add(cell);
}

/** `marks` are places known by name, `omen` is where a great event is, and `goal` is the next step of the journal. */
export function drawMap(canvas: HTMLCanvasElement, you: You, yaw: number, visited: Set<Cell>, marks: (Point & {known: boolean; name?: string})[]=[], omen: (Point & {name: string}) | null=null, goal: Goal | null=null) {
  const mine = mineAt(you.x);
  canvas.width = mine ? 1056 : 1920;
  canvas.height = mine ? 864 : 480;
  const ctx = drawOn(canvas);
  if (mine) {
    const surveyed = mine.cells.filter(cell=>visited.has(cell));
    // Fit the surveyed rock, including negative rows. Unexplored edges
    // must not affect scale or reveal the size of an undiscovered room.
    const xs=[you.x,...surveyed.map(c=>c.point.x)];
    const zs=[you.z,...surveyed.map(c=>c.point.z)];
    const west=Math.min(...xs),north=Math.min(...zs);
    const width=Math.max(...xs)-west,depth=Math.max(...zs)-north;
    canvas.width=Math.max(690,Math.ceil(width*48/CELL)+288);
    canvas.height=Math.max(440,Math.ceil(depth*48/CELL)+170);
    const x = (px: number) => (canvas.width-width*48/CELL)/2+(px-west)*48/CELL;
    const z = (pz: number) => (canvas.height-depth*48/CELL)/2+(pz-north)*48/CELL;
    ctx.fillStyle = "#101917";
    ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.strokeStyle = "#23302c";
    ctx.lineWidth = 1;
    for (let i=0;i<canvas.width;i+=48) {
      ctx.beginPath();
      ctx.moveTo(i,0); ctx.lineTo(i,canvas.height);
      ctx.moveTo(0,i); ctx.lineTo(canvas.width,i);
      ctx.stroke();
    }
    for (const cell of surveyed) {
      ctx.fillStyle = cell.stairs ? "#c78c53" : cell.high ? "#515782" : cell.cave ? (cell.chamber ? "#326363" : "#295351")
        : cell.chamber ? "#66553b" : "#524937";
      ctx.beginPath();
      for (const [dx,dz] of [[0,-1],[1,0],[0,1],[-1,0]]) {
        for (let k=0;k<=12;k++) {
          const u = (k/12-0.5)*CELL;
          const pinch = dx ? cell.narrow==="x" : cell.narrow==="z";
          const r = cell.bridge && dz ? 1.43 : cell.stairs && dx ? 1.85 : CELL/2-(pinch ? 1.55*(1-(2*u/CELL)**2) : 0);
          const point = cavePoint(mine,cell.x+dx*r-dz*u,cell.z+dz*r+dx*u);
          if (cell.bridge || cell.stairs) {
            if (cell.bridge && dx) point.z=cell.z+dx*u*1.43/(CELL/2);
            if (cell.stairs && dz) point.x=cell.x-dz*u*1.85/(CELL/2);
          }
          ctx.lineTo(x(point.x),z(point.z));
        }
      }
      ctx.closePath();
      ctx.strokeStyle = ctx.fillStyle;
      ctx.stroke();
      ctx.fill();
    }
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#dca965";
    for (const cell of surveyed) {
      if (cell.cave) continue;
      for (const [dx,dz] of [[0,-1],[1,0],[0,1],[-1,0]]) {
        if (!surveyed.some(c=>c.i===cell.i+dx && c.j===cell.j+dz)) continue;
        ctx.beginPath();
        ctx.moveTo(x(cell.x),z(cell.z));
        ctx.lineTo(x(cell.x)+24*dx,z(cell.z)+24*dz);
        ctx.stroke();
      }
    }
    ctx.font = "bold "+Math.max(24,Math.round(canvas.height/36))+"px system-ui";
    ctx.textAlign = "center";
    ctx.lineWidth = 6;
    ctx.strokeStyle = "#101917";
    for (const cell of surveyed.filter(cell => cell.name)) {
      const vein = mine.veins.find(v => v.name === cell.name);
      ctx.fillStyle = vein ? (you.collected.includes(vein.id) ? "#95948d" : "#69eee8") : "#ffcb79";
      const nearby=Math.hypot(you.x-cell.point.x,you.z-cell.point.z)<CELL;
      const y = z(cell.point.z) + (cell.symbol === "E" ? 50 : nearby ? -34 : -8);
      ctx.strokeText(cell.name,x(cell.point.x),y);
      ctx.fillText(cell.name,x(cell.point.x),y);
    }
    drawPlayer(ctx,x(you.x),z(you.z),yaw);
    return;
  }
  const x = (value: number) => (value - MIN_X) * canvas.width / (MAX_X - MIN_X);
  const z = (value: number) => value * canvas.height / 80;
  ctx.fillStyle = "#253e34";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#497e85";
  ctx.fillRect(x(35), 0, x(45) - x(35), canvas.height);
  for (const [px,pz,r] of [[20,58,5.6],[50,18,3.7],[28,30,3.2]]) {
    ctx.beginPath();
    ctx.arc(x(px),z(pz),r*4,0,Math.PI*2);
    ctx.fill();
  }
  ctx.strokeStyle = "#ddc599";
  ctx.lineWidth = 6;
  ctx.lineCap = "round";
  for (const [a,b,c,d] of TRAILS) {
    ctx.beginPath();
    ctx.moveTo(x(a),z(b));
    ctx.lineTo(x(c),z(d));
    ctx.stroke();
  }
  for (const {tools} of BANKS) {
    ctx.fillStyle="#a7ebd0";
    ctx.fillRect(x(tools.x)-6,z(tools.z)-6,12,12);
  }
  ctx.fillStyle = "#081d1c";
  for (const cave of CAVES) ctx.fillRect(x(cave.x)-11,z(cave.z)-11,22,22);
  // A house, as this is where everybody takes what they have found.
  ctx.lineWidth = 3;
  for (const cabin of CABINS) {
    const [px,pz]=[x(cabin.x),z(cabin.z)];
    ctx.beginPath();
    for (const [dx,dz] of [[-20,0],[0,-20],[20,0],[14,0],[14,17],[-14,17],[-14,0]] as const) ctx.lineTo(px+dx,pz+dz);
    ctx.closePath();
    ctx.fillStyle = "#d98a55";
    ctx.strokeStyle = "#fff2d3";
    ctx.fill();
    ctx.stroke();
  }
  for (const point of [...STARTS,...FINISHES]) {
    ctx.fillStyle = (STARTS as Point[]).includes(point) ? "#fff2d3" : "#ffb656";
    ctx.fillRect(x(point.x)-8,z(point.z)-22,16,44);
  }
  ctx.fillStyle = "#ffb656";
  for (const mine of MINES) {
    ctx.beginPath();
    ctx.arc(x(mine.x),z(mine.z),14,0,2*Math.PI);
    ctx.fill();
  }
  for (const mark of marks) {
    // A cabin has a sign of its own.
    if (CABINS.some(cabin=>Math.hypot(cabin.x-mark.x,cabin.z-mark.z)<3)) continue;
    ctx.fillStyle=mark.known ? "#ffd58c" : "#8fa79c";
    ctx.beginPath();
    ctx.arc(x(mark.x),z(mark.z),8,0,2*Math.PI);
    ctx.fill();
  }
  const next=goal ? drawGoal(ctx,goal,x,z,canvas.height/80) : [];
  // Everybody is sent to a cabin, so its name is there before they have seen it.
  const pale="#fff2d3", gold="#ffcf85", at=(point: Point,name: string,color=pale)=>({x:x(point.x),z:z(point.z),name,color});
  writeNames(ctx,[...CABINS.map((cabin,i)=>at(cabin,cabinName(i)+" cabin")),...MINES.map(mine=>at(mine,mine.name,gold)),
    ...marks.filter(mark=>mark.known && mark.name && !/cabin$/.test(mark.name)).map(mark=>at(mark,mark.name!)),
    ...marks.filter(mark=>!mark.known).map(mark=>at(mark,"?","#b9cdc3")),...BANKS.map(({tools})=>at(tools,"Tackle","#a7ebd0"))],26,CABINS.length+MINES.length,next);
  ctx.textAlign="center";
  ctx.font="bold 26px system-ui";
  if (omen) {
    ctx.strokeStyle="#d8a6ff";
    ctx.lineWidth=7;
    ctx.beginPath();
    ctx.arc(x(omen.x),z(omen.z),30,0,2*Math.PI);
    ctx.stroke();
    ctx.fillStyle="#ecd4ff";
    ctx.fillText(omen.name,Math.max(120,Math.min(canvas.width-120,x(omen.x))),z(omen.z)+(omen.z<62 ? 60 : -42));
  }
  ctx.textAlign="start";
  drawPlayer(ctx,x(you.x),z(you.z),yaw,1.5);
}

export function drawPlayer(ctx: CanvasRenderingContext2D,px: number,pz: number,yaw: number,size=1) {
  ctx.save();
  ctx.translate(px,pz);
  ctx.scale(size,size);
  ctx.rotate(-yaw);
  ctx.beginPath();
  ctx.moveTo(0,-18);
  ctx.lineTo(12,14);
  ctx.lineTo(0,9);
  ctx.lineTo(-12,14);
  ctx.closePath();
  ctx.fillStyle = "#fff";
  ctx.strokeStyle = "#111";
  ctx.stroke();
  ctx.fill();
  ctx.restore();
}
