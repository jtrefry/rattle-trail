// SPDX-License-Identifier: MIT

// The names on a map. Each stands beside its place where there is room for it,
// and never on top of another one.

export interface Named {
  x: number;
  z: number;
  name: string;
  color: string;
  /** How far its mark reaches, if that is more than a dot. */
  round?: number;
}

export interface Box { left: number; top: number; right: number; bottom: number }
const meet=(a: Box,b: Box)=>a.left<b.right && b.left<a.right && a.top<b.bottom && b.top<a.bottom;

/**
 * Write these at places in pixels, the first ones first, `size` pixels high.
 * One that has no room anywhere near is left out, unless it is `must`: those
 * are the first few, that somebody may have been sent to.
 */
export function writeNames(ctx: CanvasRenderingContext2D,names: Named[],size: number,must: number,taken: Box[]=[]) {
  const {width,height}=ctx.canvas, boxes=[...taken];
  ctx.save();
  ctx.font=`bold ${size}px system-ui`;
  ctx.textAlign="center";
  ctx.lineJoin="round";
  // Two names in one line must not read as one.
  const gap=size*.4, lines: (()=>void)[]=[], words: (()=>void)[]=[];
  names.forEach(({x,z,name,color,round=0},i)=>{
    const half=ctx.measureText(name).width/2, far=size*.95+round, aside=half+size/2, above=z-far, below=z+far+size*.75, row=size*1.35;
    // Above, below, and on both sides. Then to one side, and then row by row farther away. It is all inside the map.
    const near=[[x,above],[x,below],[x+half+far,z+size*.35],[x-half-far,z+size*.35],[x+aside,above],[x-aside,above],[x+aside,below],[x-aside,below]];
    // A question is not worth a line to it.
    const rows=(name==="?" ? [] : [1,2,3,4,5]).flatMap(r=>[0,1,-1].flatMap(side=>[[x+side*aside,above-r*row],[x+side*aside,below+r*row]]));
    const spots=[...near,...rows].map(([at,line])=>[Math.max(half+4,Math.min(width-half-4,at!)),Math.max(size,Math.min(height-size*.35,line!))] as const);
    const box=([at,line]: readonly [number, number]): Box=>({left:at-half-gap,right:at+half+gap,top:line-size,bottom:line+size*.3});
    const free=spots.findIndex(spot=>!boxes.some(other=>meet(other,box(spot)))), spot=spots[free] ?? (i<must ? spots[0] : undefined);
    if (!spot) return;
    boxes.push(box(spot));
    words.push(()=>{ ctx.strokeText(name,...spot); ctx.fillStyle=color; ctx.fillText(name,...spot); });
    // One that had to go far away says whose it is.
    if (free>=near.length) lines.push(()=>{
      const [at,line]=spot, end=line<z ? line+size*.3 : line-size;
      ctx.strokeStyle=color;
      ctx.beginPath(); ctx.moveTo(x,z+Math.sign(end-z)*(round || size/3)); ctx.lineTo(Math.max(at-half,Math.min(at+half,x)),end); ctx.stroke();
    });
  });
  ctx.lineWidth=size/12;
  for (const draw of lines) draw();
  ctx.lineWidth=size/4;
  ctx.strokeStyle="#12231dd9";
  for (const draw of words) draw();
  ctx.restore();
}
