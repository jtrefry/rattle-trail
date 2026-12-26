// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The names on a map. Each stands beside its place where there is room for it,
// and never on top of another one.

export interface Named { x: number; z: number; name: string; color: string }

interface Box { left: number; top: number; right: number; bottom: number }
const meet=(a: Box,b: Box)=>a.left<b.right && b.left<a.right && a.top<b.bottom && b.top<a.bottom;

/**
 * Write these at places in pixels, the first ones first, `size` pixels high.
 * One that has no room on any side is left out, unless it is `must`: those are
 * the first few, that somebody may have been sent to.
 */
export function writeNames(ctx: CanvasRenderingContext2D,names: Named[],size: number,must: number,taken: Box[]=[]) {
  const {width,height}=ctx.canvas, boxes=[...taken];
  ctx.save();
  ctx.font=`bold ${size}px system-ui`;
  ctx.textAlign="center";
  ctx.lineWidth=size/4;
  ctx.lineJoin="round";
  ctx.strokeStyle="#12231dd9";
  names.forEach(({x,z,name,color},i)=>{
    const half=ctx.measureText(name).width/2, far=size*.95;
    // Above, below, and on both sides. It is all inside the map.
    const spots=[[x,z-far],[x,z+far+size*.75],[x+half+far,z+size*.35],[x-half-far,z+size*.35]].map(([at,line])=>[Math.max(half+4,Math.min(width-half-4,at!)),Math.max(size,Math.min(height-size*.35,line!))] as const);
    const box=([at,line]: readonly [number, number]): Box=>({left:at-half-4,right:at+half+4,top:line-size,bottom:line+size*.3});
    const spot=spots.find(spot=>!boxes.some(other=>meet(other,box(spot)))) ?? (i<must ? spots[0] : undefined);
    if (!spot) return;
    boxes.push(box(spot));
    ctx.strokeText(name,...spot);
    ctx.fillStyle=color;
    ctx.fillText(name,...spot);
  });
  ctx.restore();
}
