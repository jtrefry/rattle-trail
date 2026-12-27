// SPDX-License-Identifier: MIT

// The next step of the journal, marked on a map as somebody does it with a red
// pencil: a cross on a place, or a broken circle round what they still have to
// find for themselves.
import type { Goal } from "./api.ts";
import type { Box } from "./place-names.ts";

const PENCIL="#ff7d5c", DARK="#17110bd9";

/** What the mark means, for whoever cannot see it is red. */
export const goalKey=({about}: Goal)=>about ? "What is next in your journal is somewhere inside the broken circle." : "The cross is what is next in your journal.";

/** `x` and `z` take meters to this map, and `scale` is how many of its dots are in one meter. Returns where no name should be written over it. */
export function drawGoal(ctx: CanvasRenderingContext2D,{x:east,z:south,about}: Goal,x: (meters: number) => number,z: (meters: number) => number,scale: number): Box[] {
  const {width,height}=ctx.canvas, px=x(east), pz=z(south);
  // The same size on the screen, however wide the map is shown.
  const dot=width/(ctx.canvas.clientWidth || Math.min(900,innerWidth*.9)), arm=11*dot, round=Math.max((about ?? 0)*scale,arm);
  const path=new Path2D();
  if (about) {
    // Nobody draws a true circle on their knee.
    path.ellipse(px,pz,round,round*.95,-.2,.15,2*Math.PI);
  } else {
    path.moveTo(px-arm,pz-arm*.9); path.quadraticCurveTo(px+arm*.1,pz-arm*.15,px+arm,pz+arm);
    path.moveTo(px+arm*.9,pz-arm); path.quadraticCurveTo(px+arm*.15,pz+arm*.1,px-arm*.9,pz+arm*.95);
  }
  ctx.save();
  ctx.lineCap=ctx.lineJoin="round";
  if (about) ctx.setLineDash([9*dot,7*dot]);
  for (const [color,wide] of [[DARK,8],[PENCIL,4]] as const) {
    ctx.strokeStyle=color;
    ctx.lineWidth=wide*dot;
    ctx.stroke(path);
  }
  ctx.setLineDash([]);
  ctx.font=`bold ${15*dot}px system-ui`;
  ctx.textAlign="center";
  // Over it if there is room on the map, or else under it.
  const over=pz-round-9*dot, line=over>16*dot ? over : Math.min(height-6*dot,pz+round+20*dot), middle=Math.max(26*dot,Math.min(width-26*dot,px));
  ctx.strokeStyle=DARK;
  ctx.lineWidth=5*dot;
  ctx.strokeText("Next",middle,line);
  ctx.fillStyle="#ffd9cc";
  ctx.fillText("Next",middle,line);
  ctx.restore();
  const word={left:middle-22*dot,right:middle+22*dot,top:line-13*dot,bottom:line+4*dot};
  if (!about) return [word,{left:px-arm,right:px+arm,top:pz-arm,bottom:pz+arm}];
  // A name may stand inside the circle or outside, and not on its line.
  const rim=Array.from({length:24},(_,i): Box=>{ const turn=i*Math.PI/12, at=px+round*Math.cos(turn), down=pz+round*.95*Math.sin(turn), half=round*.13+2*dot; return {left:at-half,right:at+half,top:down-half,bottom:down+half}; });
  return [word,...rim];
}
