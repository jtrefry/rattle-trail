// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Many rattlesnakes at once, for the scenes that need them: lines that march,
// rings that listen, a crowd that comes to see. The snakes that play are built
// one by one, with every scale. These share a body, and a few hundred cost
// about as much as one of those. Each still has colors of its own, and a rattle.
//
// Start at `overland`, which lays a line on the ground, and at `put`, which says
// how far along it somebody is. The rest follows from how snakes really move:
// every part of the body goes exactly where the head went before it.
import * as THREE from "three";
import { colorsOf, PALETTES } from "../snake-skin.ts";
import type { Traits } from "../snake-skin.ts";
import { ringCount } from "../../snake-model/rattle.ts";
import { rise, speck } from "./painter.ts";
import type { Now, Stage } from "./painter.ts";

/** How long a snake is for its size, in meters, and what its parts measure for that length. */
export const LONG=1.2, HALF=.0265/LONG;
const HEAD=.057/LONG, TAIL=.0062/LONG;
/** On the trail everybody is drawn stouter than life, to be seen. */
const STOUT=1.35;
/** Half the width of the body from the neck to the tail, for a snake 1.2 meters long, as in `procedural-animals`. */
const WIDTHS=[[0,.0092],[.04,.0105],[.2,.019],[.46,.0265],[.7,.0238],[.86,.016],[.92,.0112],[.97,.0078],[1,.0062]] as const;
/** The belly is flat, so the middle of the body lies this much of its half width above the ground. */
const LOW=.62;
/** It winds this many times along its length, and this far to each side, for its length. */
export const WAVES=2.3;
const SWING=.052;

// ---- The lines they follow ----

/** A place on a line: where it is, which way is up from it, and how much a snake winds there. */
type Step=[x: number,y: number,z: number,ux: number,uy: number,uz: number,winds: number];

/** A line for a snake to follow, head first. */
export interface Way {
  /** In meters. */
  long: number;
  /** How far along it the head is when it lies in the middle of each coil. */
  rests: number[];
  steps: Step[];
}

const EVERY=.1;
/** Join pieces to one line, with its places at even distances. */
export function join(...pieces: Pick<Way,"steps" | "rests">[]): Way {
  const steps: Step[]=[], rests: number[]=[];
  let last: Step | null=null, over=0;
  for (const piece of pieces) {
    const from=(steps.length-1)*EVERY+over, first=last ? Math.hypot(piece.steps[0]![0]-last[0],piece.steps[0]![1]-last[1],piece.steps[0]![2]-last[2]) : 0;
    for (const rest of piece.rests) rests.push(Math.max(0,from)+first+rest);
    for (const next of piece.steps) {
      if (!last) { steps.push(next); last=next; continue; }
      const was: Step=last, far=Math.hypot(next[0]-was[0],next[1]-was[1],next[2]-was[2]);
      let to=EVERY-over;
      for (;to<=far;to+=EVERY) steps.push(was.map((value,k)=>value+(next[k]!-value)*to/far) as Step);
      over=far-(to-EVERY);
      last=next;
    }
  }
  return {steps,rests,long:(steps.length-1)*EVERY};
}

export type Stop=readonly [x: number,z: number,coil?: "coil",hand?: 1 | -1];
/**
 * A smooth line over the ground through these places. At one marked `coil` a
 * snake winds itself up, with its head in the middle, and leaves over the top.
 */
export function overland(height: (x: number,z: number) => number,stops: readonly Stop[],size=2.4): Way {
  // A coil winds inward by a little more than half the body's width in each turn, and climbs on itself.
  const pieces: Way[]=[], wide=2*HALF*LONG*size*STOUT, pitch=.6*wide, out=Math.sqrt(LONG*size*pitch/Math.PI);
  const place=(x: number,z: number,over=0,winds=1): Step=>[x,height(x,z)+over,z,0,1,0,winds];
  let part: THREE.Vector3[]=[];
  const lay=()=>{
    if (part.length<2) return;
    const curve=new THREE.CatmullRomCurve3(part,false,"centripetal"), count=Math.max(2,Math.ceil(curve.getLength()/EVERY));
    pieces.push({rests:[],long:0,steps:curve.getSpacedPoints(count).map(({x,y,z})=>place(x,z,y,1-rise(0,.4,y)))});
  };
  stops.forEach(([x,z,coil,hand=speck(Math.round(x*7),Math.round(z*7))<.5 ? 1 : -1],i)=>{
    if (!coil) { part.push(new THREE.Vector3(x,0,z)); return; }
    // It comes in along the outside, and round and round to the middle.
    const from=stops[i-1] ?? [x-1,z], turn=Math.atan2(z-from[1],x-from[0]), turns=out/pitch;
    const spiral=Array.from({length:Math.ceil(turns*20)+1},(_,k,share=k/Math.ceil(turns*20))=>{
      const away=out*Math.sqrt(1-share)+.02, angle=turn-hand*Math.PI/2+hand*2*Math.PI*turns*(1-Math.sqrt(1-share));
      return place(x+away*Math.cos(angle),z+away*Math.sin(angle),.62*wide*Math.max(0,(1-away/out)*turns-.6),0);
    });
    if (stops[i-1]) { part.push(new THREE.Vector3(spiral[0]![0],0,spiral[0]![2])); lay(); }
    const steps=spiral, next=stops[i+1];
    pieces.push({steps,rests:[],long:0});
    pieces[pieces.length-1]!.rests=[steps.reduce((sum,step,k)=>k ? sum+Math.hypot(step[0]-steps[k-1]![0],step[1]-steps[k-1]![1],step[2]-steps[k-1]![2]) : 0,0)];
    part=[];
    if (next) {
      const way=Math.atan2(next[1]-z,next[0]-x), top=steps[steps.length-1]![1]-height(x,z), over=(far: number,high: number)=>new THREE.Vector3(x+far*Math.cos(way),high,z+far*Math.sin(way));
      part=[over(.05,top+.2*wide),over(out*.6,top),over(out+1.2*wide,.4*top),over(out+4*wide,0)];
    }
  });
  lay();
  return join(...pieces);
}

/** Round and round a trunk or a pole, from one height to another. Below the ground it starts out of sight. */
export function climb(x: number,z: number,{wide,from,to,turns,start=0}: { wide: number; from: number; to: number; turns: number; start?: number }): Way {
  const count=Math.max(8,Math.ceil(Math.abs(turns)*24));
  return join({rests:[],steps:Array.from({length:count+1},(_,i)=>{
    const angle=start+2*Math.PI*turns*i/count, dx=Math.cos(angle), dz=Math.sin(angle);
    return [x+wide*dx,from+(to-from)*i/count,z+wide*dz,dx,0,dz,.15];
  })});
}

/** Through the air, or anywhere else. `winds` is how much it winds as it goes. */
export function through(points: readonly THREE.Vector3[],winds=1): Way {
  const curve=new THREE.CatmullRomCurve3([...points],false,"centripetal");
  return join({rests:[],steps:curve.getSpacedPoints(Math.max(2,Math.ceil(curve.getLength()/EVERY))).map(({x,y,z})=>[x,y,z,0,1,0,winds])});
}

const here: Step=[0,0,0,0,1,0,0];
/** The place `s` meters along. Before its start and after its end a line goes straight on. */
function along({steps,long}: Way,s: number): Step {
  const at=Math.min(Math.max(0,s/EVERY),steps.length-1.001), i=Math.max(0,Math.floor(at)), a=steps[i]!, b=steps[i+1] ?? a, f=s<0 ? s/EVERY : s>long ? (s-long)/EVERY+1 : at-i;
  for (let k=0;k<3;k++) here[k]=a[k]!+(b[k]!-a[k]!)*f;
  for (let k=3;k<7;k++) here[k]=a[k]!+(b[k]!-a[k]!)*Math.min(1,Math.max(0,f));
  return here;
}

// ---- Who they are ----

const PATTERNS=["diamond","banded","speckled","hex","chevron","chain","blotched","striped"];
/** A snake nobody has met: the same one every time for a number. `finish` is the look of its world. */
export function stranger(seed: number,finish?: string): Traits {
  const pick=(from: readonly string[],use: number)=>from[Math.floor(from.length*speck(seed*13+5,use))];
  return {finish,palette:pick(Object.keys(PALETTES),1),pattern:pick(PATTERNS,2),contrast:pick(["low","medium","high","sharp"],3),belly:pick(["cream","yellow","gray","rose"],4),
    markSeed:1+Math.floor(9000*speck(seed,5)),hue:Math.floor(10*speck(seed,6)),rattleCount:3+Math.floor(6*speck(seed,7)),build:pick(["slender","medium","heavy","stout"],8)};
}

/** What one snake is doing now. */
export interface Doing {
  way: Way;
  /** How far along it the head is, in meters. */
  at: number;
  /** How wide it winds, for what is usual. */
  winds?: number;
  /** How high it holds its head, and its rattle, in meters. */
  neck?: number;
  tail?: number;
  /** What it looks at. Without one it looks where it is going. */
  looks?: THREE.Vector3 | null;
  /** How far its mouth is open, from 0 to 1. */
  gape?: number;
  /** How hard it shakes its rattle, from 0 to 1, and how much light there is in it. */
  rattles?: number;
  glow?: number;
  /** Spread flat, as those are that glide, from 0 to 1. */
  flat?: number;
  /** Its rattle once grew crooked: how far each ring stands beside the last. */
  bent?: number;
}

export interface Parade {
  /** Say where this one is, for this frame. Whoever is not mentioned is not there. */
  put(which: number,doing: Doing): void;
  /** Once everybody has been put. */
  draw(now: Pick<Now,"camera" | "time">): void;
  /** Where the head of this one is, as it was last put. */
  head(which: number,out: THREE.Vector3): THREE.Vector3;
  /** And where its rattle begins. */
  rattle(which: number,out: THREE.Vector3): THREE.Vector3;
  /** Its length in meters. */
  long(which: number): number;
}

/** A spine is this many points. Each snake is one row of a picture: its points, which way is up at each, then its head and its colors. */
const POINTS=26, ROW=2*POINTS+9;
/** Closer than this, in meters, a snake is drawn in full. */
const NEAR=11;

/** How a snake holds itself: its spine from the head to the tail, and which way is up at each point of it. Then its head: where it looks, and the way up. */
export interface Posture { points: THREE.Vector3[]; ups: THREE.Vector3[]; ahead: THREE.Vector3; up: THREE.Vector3 }
export function makePosture(): Posture {
  const points=()=>Array.from({length:POINTS},()=>new THREE.Vector3());
  return {points:points(),ups:points(),ahead:new THREE.Vector3(),up:new THREE.Vector3()};
}

const before=new THREE.Vector3(), side=new THREE.Vector3(), level=new THREE.Vector3();
/** Work out the posture of a snake this `long`, in meters, and this `stout`, where 1 is slender as in life. `which` makes no two wind alike. */
export function bear({points,ups,ahead,up}: Posture,{way,at,winds=1,neck=0,tail=0,looks,flat=0}: Doing,long: number,stout: number,which=0) {
  const gap=long/(POINTS-1), last=POINTS-1;
  // The part of the body that stands up, and the part that holds up the rattle.
  const front=Math.min(.6*long,Math.max(.24*long,1.5*neck)), back=.13*long;
  const lift=(d: number)=>neck*(1-rise(0,front,d))+tail*rise(long-back,long,d);
  let s=at-long;
  for (let j=last;j>=0;j--) {
    const d=j*gap, share=d/long, point=points[j]!, over=ups[j]!;
    if (j<last) {
      // What goes up does not go forward, so nobody grows longer by standing up.
      const climbs=lift(d)-lift(d+gap);
      s+=Math.sqrt(Math.max(.03*gap*gap,gap*gap-climbs*climbs));
    }
    const [x,y,z,ux,uy,uz,wound]=along(way,s);
    point.set(x,y,z);
    over.set(ux,uy,uz);
    const next=along(way,s+.05);
    side.set(next[0]-x,next[1]-y,next[2]-z).cross(over).normalize();
    // The wave stays where it is, and the snake goes through it. The head hardly swings, or it could not see.
    const swing=winds*wound*SWING*long*(.25+.75*rise(0,.16,share))*Math.sin(2*Math.PI*WAVES*s/long+which);
    point.addScaledVector(side,swing).addScaledVector(over,lift(d)+LOW*widthAt(share)*long/LONG*stout*(1-.4*flat));
  }
  before.copy(ups[last]!);
  for (let j=last;j>=0;j--) {
    ahead.subVectors(points[Math.max(0,j-1)]!,points[Math.min(last,j+1)]!).normalize();
    // Its back stays its back, also where it stands straight up.
    up.copy(ups[j]!).addScaledVector(ahead,-ups[j]!.dot(ahead));
    before.addScaledVector(ahead,-before.dot(ahead));
    up.lerp(before,1-rise(.15,.6,up.length())).normalize();
    before.copy(up);
    ups[j]!.copy(up);
  }
  const nose=points[0]!, high=rise(0,.12*long,neck);
  if (looks) ahead.subVectors(looks,nose).normalize();
  // A head held high looks ahead, and not at the sky.
  else if (neck) ahead.set(nose.x-points[3]!.x,0,nose.z-points[3]!.z).normalize().multiplyScalar(high).add(side.subVectors(nose,points[1]!).normalize().multiplyScalar(1-high)).normalize();
  level.set(0,1,0).addScaledVector(ahead,-ahead.y);
  up.addScaledVector(ahead,-up.dot(ahead));
  if (up.length()<.2) up.copy(level);
  if (looks || neck) up.lerp(level,.8);
  up.normalize();
}

/**
 * Room for these snakes. `middle` is about where they will be: far from the
 * middle of the world, a graphics card can no longer tell a millimeter.
 */
export function parade({group,phone}: Pick<Stage,"group" | "phone">,looks: readonly Traits[],{middle,size=2.4,near=phone ? 5 : 14,shine,also}: {
  middle: { x: number; z: number };
  size?: number;
  /** How many are drawn in full. */
  near?: number;
  /** The color of the light in their rattles, where it has a color of its own. */
  shine?: number;
  /** Anything more for their shader. */
  also?: (shader: Shader) => void;
}): Parade {
  const most=looks.length, cells=new Float32Array(4*ROW*most), spines=new THREE.DataTexture(cells,ROW,most,THREE.RGBAFormat,THREE.FloatType);
  const write=(row: number,column: number,x: number,y: number,z: number,w: number)=>{ const i=4*(row*ROW+column); cells[i]=x; cells[i+1]=y; cells[i+2]=z; cells[i+3]=w; };
  const sizes=looks.map((look,row)=>{
    const {body,mark,edge,belly,rattle}=colorsOf(look), seed=look.markSeed ?? row, own=size*(.88+.24*speck(seed,3)), stout=STOUT*({slender:.88,heavy:1.12,stout:1.22}[look.build ?? ""] ?? 1);
    [body,mark,edge,belly,rattle].forEach(({r,g,b},k)=>write(row,2*POINTS+2+k,r,g,b,[own*LONG,Math.max(0,PATTERNS.indexOf(look.pattern ?? "")),speck(seed,9),ringCount(look),stout][k]!));
    return own;
  });
  const uniforms={spines:{value:spines},time:{value:0},shine:{value:new THREE.Color(shine ?? 0)},own:{value:shine===undefined ? 1 : 0}}, skin=scaly(uniforms,also), shade=shadowOf(uniforms), root=new THREE.Group();
  root.position.set(middle.x,0,middle.z);
  // A world that is left gives back every picture that one of its materials has. This one is only in the shader.
  Object.assign(skin,{spines});
  group.add(root);
  const crowds=[{shape:serpent(44,10,true),room:Math.min(near,most)},{shape:serpent(26,5,false),room:most}].map(({shape,room},far)=>{
    const who=new THREE.InstancedBufferAttribute(new Float32Array(room),1);
    shape.setAttribute("who",who);
    shape.instanceCount=0;
    const mesh=new THREE.Mesh(shape,skin);
    mesh.frustumCulled=false;
    mesh.castShadow=!(phone && far);
    mesh.receiveShadow=true;
    mesh.customDepthMaterial=shade;
    root.add(mesh);
    return {mesh,shape,who,room};
  });
  const here: number[]=[], away=new Float32Array(most), seen=new THREE.Frustum(), view=new THREE.Matrix4(), ball=new THREE.Sphere();
  const spot=new THREE.Vector3(), posture=makePosture();

  function put(row: number,doing: Doing) {
    const own=sizes[row]!, stout=cells[4*(row*ROW+2*POINTS+6)+3]!, {gape=0,rattles=0,glow=0,flat=0,bent=0}=doing;
    bear(posture,doing,own*LONG,stout,row);
    posture.points.forEach(({x,y,z},j)=>write(row,j,x-middle.x,y,z-middle.z,flat));
    posture.ups.forEach(({x,y,z},j)=>write(row,POINTS+j,x,y,z,0));
    write(row,2*POINTS,posture.ahead.x,posture.ahead.y,posture.ahead.z,gape);
    write(row,2*POINTS+1,posture.up.x,posture.up.y,posture.up.z,glow);
    cells[4*(row*ROW+2*POINTS+7)]=rattles;
    cells[4*(row*ROW+2*POINTS+7)+1]=bent;
    if (!here.includes(row)) here.push(row);
  }

  return {
    put,
    head:(row,out)=>out.fromArray(cells,4*row*ROW).add(root.position),
    rattle:(row,out)=>out.fromArray(cells,4*(row*ROW+POINTS-1)).add(root.position),
    long:row=>sizes[row]!*LONG,
    draw({camera,time}) {
      root.visible=here.length>0;
      if (!root.visible) return;
      uniforms.time.value=time;
      spines.needsUpdate=true;
      seen.setFromProjectionMatrix(view.multiplyMatrices((camera as THREE.PerspectiveCamera).projectionMatrix,camera.matrixWorldInverse));
      for (const row of here) away[row]=spot.fromArray(cells,4*(row*ROW+(POINTS>>1))).add(root.position).distanceTo(camera.position);
      here.sort((a,b)=>away[a]!-away[b]!);
      const counts=[0,0];
      for (const row of here) {
        const long=sizes[row]!*LONG;
        // Behind the camera it can still cast a shadow.
        if (away[row]!>long+6 && !seen.intersectsSphere(ball.set(spot.fromArray(cells,4*(row*ROW+(POINTS>>1))).add(root.position),.7*long))) continue;
        const which=away[row]!<NEAR*(size/2.4) && counts[0]!<crowds[0]!.room ? 0 : 1;
        crowds[which]!.who.setX(counts[which]!++,row);
      }
      crowds.forEach(({mesh,shape,who},k)=>{ shape.instanceCount=counts[k]!; mesh.visible=counts[k]!>0; who.needsUpdate=true; });
      here.length=0;
    },
  };
}

/** Half its width in meters, from the head to the tail, if it were as long as `LONG`. */
export function widthAt(t: number) {
  let i=0;
  while (i<WIDTHS.length-2 && t>WIDTHS[i+1]![0]) i++;
  const [from,a]=WIDTHS[i]!, [to,b]=WIDTHS[i+1]!;
  return a+(b-a)*rise(from,to,t);
}

// ---- One body for all of them ----

const Part={Body:0,Head:1,Jaw:2,Eye:3,Rattle:4,Tongue:5} as const;
type Part=typeof Part[keyof typeof Part];

// The head, from the neck to the snout, in head lengths: how far along, how high the crown is, and then
// half the width and the height at the brow, the cheek, and the lip. Fewer rows of `snake-model/head.ts`.
const UPPER=[[-.3,.3,.13,.26,.19,.17,.13,.04],[.02,.372,.200,.300,.320,.182,.240,.030],[.22,.405,.233,.333,.352,.185,.292,.060],[.46,.398,.204,.362,.298,.186,.268,.078],[.64,.376,.225,.366,.246,.188,.232,.088],[.84,.314,.150,.308,.194,.180,.182,.106],[.98,.262,.07,.252,.1,.18,.08,.128]] as const;
const LOWER=[[-.05,.150,.176,.134,.200,.088,.150,.004],[.3,.125,.25,.11,.268,.07,.18,.006],[.7,.116,.178,.106,.194,.066,.112,.004],[1,.142,.052,.132,.064,.098,.030,.046]] as const;
/** How wide each ring of a rattle is, from the button on, and how far from the button it begins, in widths of an adult's tail. */
const RINGS=[.45,.55,.63,.74,.82,.91,.95,1], STARTS=RINGS.map((_,i)=>RINGS.slice(0,i+1).reduce((sum,wide)=>sum+wide*1.05,.12));

/** Every part of a snake in one shape. What `position` means depends on the part: `scaly` puts each where it belongs. */
function serpent(rows: number,sides: number,fine: boolean) {
  const at: number[]=[], out: number[]=[], part: number[]=[], faces: number[]=[];
  const add=(x: number,y: number,z: number,nx: number,ny: number,nz: number,kind: Part,extra=0)=>{ at.push(x,y,z); out.push(nx,ny,nz); part.push(kind,extra); return at.length/3-1; };
  // Rows of points, one behind the other, make a skin.
  const skin=(count: number,round: number)=>{ const first=at.length/3-count*round; for (let i=0;i<count-1;i++) for (let k=0;k<round-1;k++) { const a=first+i*round+k, b=a+round; faces.push(a,b,a+1, b,b+1,a+1); } };
  for (let i=0;i<=rows;i++) for (let k=0;k<=sides;k++) {
    // Most of the rows lie where it bends most.
    const t=i/rows, turn=2*Math.PI*k/sides-Math.PI;
    add(t,turn,widthAt(t)/LONG,0,0,0,Part.Body);
  }
  skin(rows+1,sides+1);
  const loft=(table: readonly (readonly number[])[],kind: Part)=>{
    const every=fine ? table : table.filter((_,i)=>i%2===0);
    const rows=every.map(([z,crown,bx,by,cx,cy,lx,ly])=>[[0,ly!],[lx!,ly!],[cx!,cy!],[bx!,by!],[bx!*.4,crown!],[-bx!*.4,crown!],[-bx!,by!],[-cx!,cy!],[-lx!,ly!],[0,ly!]].map(([x,y])=>[x!,y!,z!] as const));
    const last=rows[rows.length-1]!, middle=last.reduce((sum,[,y])=>sum+y/last.length,0);
    rows.push(last.map(([,,z])=>[0,middle,z+.035] as const));
    const shape=new THREE.BufferGeometry(), round=last.length;
    shape.setAttribute("position",new THREE.Float32BufferAttribute(rows.flat(2),3));
    const own: number[]=[];
    rows.slice(1).forEach((_,i)=>{ for (let k=0;k<round-1;k++) { const a=i*round+k, b=a+round; own.push(a,a+1,b, b,a+1,b+1); } });
    shape.setIndex(own);
    shape.computeVertexNormals();
    const p=shape.attributes.position!, n=shape.attributes.normal!, first=at.length/3;
    for (let i=0;i<p.count;i++) add(p.getX(i),p.getY(i),p.getZ(i),n.getX(i),n.getY(i),n.getZ(i),kind);
    faces.push(...own.map(i=>first+i));
  };
  loft(UPPER,Part.Head);
  loft(LOWER,Part.Jaw);
  for (const x of [-1,1]) {
    const across=fine ? 8 : 4, down=fine ? 6 : 3;
    // It looks out to the side and a little ahead.
    const looks=new THREE.Vector3(x*.9,.1,.42).normalize(), high=new THREE.Vector3(0,1,0).addScaledVector(looks,-looks.y).normalize(), wide=new THREE.Vector3().crossVectors(high,looks);
    for (let i=0;i<=down;i++) for (let k=0;k<=across;k++) {
      const v=.62*Math.PI*i/down, u=2*Math.PI*k/across, n=looks.clone().multiplyScalar(Math.cos(v)).addScaledVector(wide,Math.sin(v)*Math.cos(u)).addScaledVector(high,Math.sin(v)*Math.sin(u));
      add(x*.19+.076*n.x,.272+.076*n.y,.64+.076*n.z,n.x,n.y,n.z,Part.Eye,Math.sin(v)*Math.cos(u));
    }
    skin(down+1,across+1);
  }
  for (let ring=0;ring<RINGS.length;ring++) {
    // A ring is two lobes, one over the other, wide next to the tail and going in under the next.
    const line=fine ? [[0,.62],[.1,.95],[.36,1],[.72,.86],[1.05,.5]] : [[0,.8],[.4,1],[1.05,.55]], round=fine ? 9 : 5;
    const button=ring===0;
    for (const [z,r] of button ? [[0,.62],[.4,1],[1,.75],[1.25,.02]] : line) for (let k=0;k<round;k++) {
      const turn=2*Math.PI*k/(round-1), groove=1-.24*Math.abs(Math.cos(turn))**6, wide=RINGS[ring]!*r!*groove;
      add(.8*wide*Math.cos(turn),1.12*wide*Math.sin(turn),-z!*RINGS[ring]!,Math.cos(turn),Math.sin(turn),0,Part.Rattle,ring);
    }
    skin(button ? 4 : line.length,round);
  }
  if (fine) for (const x of [-1,1]) {
    const a=add(-.012*x,.19,.9,0,1,0,Part.Tongue,0), b=add(.012*x,.19,.9,0,1,0,Part.Tongue,0), c=add(0,.19,1.3,0,1,0,Part.Tongue,.7), d=add(.07*x,.21,1.55,0,1,0,Part.Tongue,1);
    faces.push(a,b,c, b,c,a, b,d,c, c,d,b);
  }
  const shape=new THREE.InstancedBufferGeometry();
  shape.setAttribute("position",new THREE.Float32BufferAttribute(at,3));
  shape.setAttribute("normal",new THREE.Float32BufferAttribute(out,3));
  shape.setAttribute("part",new THREE.Float32BufferAttribute(part,2));
  shape.setIndex(faces);
  return shape;
}

// Where every point of the shape goes: along the spine, or with the head or the tail.
const POSE=`
  uniform highp sampler2D spines; uniform float time;
  attribute float who; attribute vec2 part;
  const float RINGS[8]=float[8](${RINGS.map(one=>one.toFixed(3)).join(",")}),STARTS[8]=float[8](${STARTS.map(one=>one.toFixed(3)).join(",")});
  vec4 cell(int column){ return texelFetch(spines,ivec2(column,int(who+.5)),0); }
  void spine(float t,out vec3 at,out vec3 back,out vec3 up){
    float x=clamp(t,0.,1.)*float(${POINTS-1}); int i=min(int(x),${POINTS-2}); float f=x-float(i);
    vec3 b=cell(i).xyz,c=cell(i+1).xyz,a=i>0 ? cell(i-1).xyz : 2.*b-c,d=i<${POINTS-2} ? cell(i+2).xyz : 2.*c-b;
    at=.5*(2.*b+(c-a)*f+(2.*a-5.*b+4.*c-d)*f*f+(3.*b-a-3.*c+d)*f*f*f);
    back=normalize((c-a)+2.*(2.*a-5.*b+4.*c-d)*f+3.*(3.*b-a-3.*c+d)*f*f);
    up=mix(cell(${POINTS}+i).xyz,cell(${POINTS+1}+i).xyz,f);
    up=normalize(up-back*dot(up,back));
  }
  void pose(out vec3 spot,out vec3 facing){
    float kind=part.x,meters=cell(${2*POINTS+2}).w,stout=cell(${2*POINTS+6}).w,shake=cell(${2*POINTS+7}).x,seed=cell(${2*POINTS+4}).w;
    vec3 at,back,up;
    if (kind<.5) {
      spine(position.x,at,back,up);
      // The neck goes into the head, whichever way that looks.
      vec3 to=-cell(${2*POINTS}).xyz;
      back=normalize(mix(to,back,smoothstep(0.,.06,position.x)));
      up=normalize(up-back*dot(up,back));
      vec3 side=cross(back,up); float wide=position.z*meters*stout,flat_=cell(0).w,x=sin(position.y),y=cos(position.y);
      wide*=1.+flat_*.75*smoothstep(.1,.3,position.x)*smoothstep(.95,.8,position.x);
      float high=(y>0. ? .98 : ${LOW})*(1.-.62*flat_);
      spot=at+(side*x+up*y*high)*wide;
      facing=normalize(side*x*high+up*y);
      spot+=side*shake*.012*meters*smoothstep(.9,1.,position.x)*sin(time*61.+seed*40.);
    } else if (kind>3.5 && kind<4.5) {
      spine(1.,at,back,up);
      float rings=cell(${2*POINTS+5}).w,unit=${(TAIL*1.42).toFixed(5)}*meters*stout/RINGS[int(rings)-1];
      if (part.y>rings-.5) { spot=at; facing=up; return; }
      back=normalize(back+up*(.12+.5*shake)); up=normalize(up-back*dot(up,back));
      vec3 side=cross(back,up); float from=STARTS[int(rings)-1]-STARTS[int(part.y)];
      float swing=shake*.5*sin(time*61.+seed*40.)*(1.+.1*from)+cell(${2*POINTS+7}).y*from;
      spot=at+(side*(position.x+swing*(1.+.35*from))+up*position.y+back*(from-position.z))*unit;
      facing=normalize(side*normal.x+up*normal.y);
    } else {
      vec4 to=cell(${2*POINTS}); up=cell(${2*POINTS+1}).xyz;
      vec3 side=cross(up,to.xyz),p=position; float size=${(HEAD*1.12).toFixed(5)}*meters*mix(1.,stout,.6);
      if (kind>1.5 && kind<2.5) { float open=to.w*.9; vec2 hinge=vec2(.15,.02); p.yz-=hinge; p.yz=vec2(p.y*cos(open)-p.z*sin(open),p.y*sin(open)+p.z*cos(open))+hinge; }
      else if (kind<1.5) { float open=to.w*.55; p.yz=vec2((p.y-.15)*cos(open)+p.z*sin(open)+.15,p.z*cos(open)-(p.y-.15)*sin(open)); }
      if (kind>4.5) {
        // It tastes the air, now and then.
        float out_=smoothstep(.55,.62,fract(time*.23+seed*7.))*smoothstep(.8,.72,fract(time*.23+seed*7.));
        p.z=.9+(p.z-.9)*out_; p.y+=.12*part.y*out_*sin(time*33.);
      }
      spot=cell(0).xyz+(side*p.x+up*(p.y-.17)+to.xyz*p.z)*size;
      facing=normalize(side*normal.x+up*normal.y+to.xyz*normal.z);
    }
  }`;

type Shader=THREE.WebGLProgramParametersWithUniforms;
function scaly(uniforms: Record<string, { value: unknown }>,also?: (shader: Shader) => void) {
  const skin=new THREE.MeshStandardMaterial({roughness:.62});
  skin.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms);
    shader.vertexShader=POSE+`
      varying vec3 vAt; varying vec2 vPart; flat varying vec4 vBody,vMark,vEdge,vBelly,vHorn; flat varying vec2 vGlow;
      vec3 spot;\n`+shader.vertexShader.replace("#include <beginnormal_vertex>",`vec3 objectNormal; pose(spot,objectNormal);
      vAt=position; vPart=part;
      vBody=cell(${2*POINTS+2}); vMark=cell(${2*POINTS+3}); vEdge=cell(${2*POINTS+4}); vBelly=cell(${2*POINTS+5}); vHorn=cell(${2*POINTS+6}); vGlow=vec2(cell(${2*POINTS+1}).w,0.);`)
      .replace("#include <begin_vertex>","vec3 transformed=spot;");
    shader.fragmentShader=`
      uniform vec3 shine; uniform float own;
      varying vec3 vAt; varying vec2 vPart; flat varying vec4 vBody,vMark,vEdge,vBelly,vHorn; flat varying vec2 vGlow;
      float roll(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7))+vEdge.w*43.)*43758.5); }
      // How far this point is outside a marking, in cells. \`along\` goes from the neck to the tail, \`a\` round the body from the spine.
      float marking(float along,float a,float kind){
        float side=abs(a);
        if (kind>6.5) return min(side-.27,abs(side-1.14)-.19)*.8;
        float count=kind<.5 ? 22. : kind<1.5 ? 18. : kind<2.5 ? 27. : kind<3.5 ? 24. : kind<4.5 ? 23. : kind<5.5 ? 16. : 19.;
        float x=along*count,k=floor(x),f=x-k-.5; vec2 q=vec2(f,a);
        if (kind<.5) return min(abs(f)/.53+side/1.2-1.,length(vec2(abs(f)-.5,(side-1.72)*.6))-.15);
        if (kind<1.5) return abs(f+.06*sin(a*3.+k))-.27+.05*side;
        if (kind<2.5) { vec2 g=vec2(x*1.6,a*2.4),i=floor(g); return length(g-i-.5+.3*(roll(i)-.5))-.1-.34*roll(i+7.); }
        if (kind<3.5) { vec2 g=vec2(x*1.25,a*1.5); g.x+=.5*mod(floor(g.y),2.); g=abs(fract(g)-.5); return .4-max(g.x,g.y+g.x*.4)-.06; }
        if (kind<4.5) return abs(abs(f+.25-.3*side)-.0)-.12;
        if (kind<5.5) return min(abs(length(vec2(f/.44,a/.95))-1.)*.4-.09,length(vec2((abs(f)-.5)/.2,(side-1.55)/.24))*.2-.2);
        float lobes=1.+.2*sin(atan(a,f*2.)*3.+k*2.); return min(length(vec2(f/.4,a/(.8+.25*roll(vec2(k,2.)))))/lobes-1.,length(vec2((abs(f)-.5)/.2,(side-1.6)/.26))-1.)*.35;
      }\n`+shader.fragmentShader.replace("#include <color_fragment>",`
      float wet=0.; vec3 lit=vec3(0.);
      if (vPart.x<.5) {
        float along=vAt.x,a=vAt.y,side=abs(a),far=fwidth(along*150.);
        vec3 back=mix(vBody.rgb,mix(vBody.rgb,vEdge.rgb,.22),smoothstep(.9,2.1,side));
        float d=along<.925 ? max(marking(along,a,vMark.w),(.012-along)*30.) : abs(fract((along-.925)*26.)-.5)-.25;
        if (along>.925) back=mix(vEdge.rgb,vec3(.8),.4);
        float soft=max(.02,fwidth(d));
        back=mix(back,vEdge.rgb,(1.-smoothstep(.1,.1+soft,d))*.9*step(along,.925));
        back=mix(back,along>.925 ? vMark.rgb*.5 : vMark.rgb,1.-smoothstep(-soft,soft,d));
        // Rows of scales, each with a ridge and a dark edge, for whoever comes close.
        vec2 g=vec2(along*150.,a*4.2); g.y+=.5*mod(floor(g.x),2.); vec2 f=fract(g)-.5;
        float scale=1.-smoothstep(.28,.52,length(f*vec2(.8,1.))),near=1.-smoothstep(.25,.9,far);
        back*=mix(1.,.66+.5*scale+.18*(1.-smoothstep(0.,.12,abs(f.y))),near);
        float under=smoothstep(2.05,2.35,side);
        diffuseColor.rgb=mix(back,vBelly.rgb*mix(1.,.82+.3*fract(along*150.),near),under);
      } else if (vPart.x<2.5) {
        float x=abs(vAt.x),y=vAt.y,z=vAt.z;
        vec3 top=mix(vBody.rgb,vBelly.rgb,vPart.x>1.5 ? .85 : smoothstep(.17,.07,y)*.75);
        // The dark line that every rattlesnake has behind its eye.
        float line=abs(y-.20-(z-.5)*.22)-.045;
        if (x>.12 && z<.66) top=mix(top,vMark.rgb,(1.-smoothstep(-.012,.012,max(line,y-.36)))*step(vPart.x,1.5));
        top=mix(top,vMark.rgb,.7*(1.-smoothstep(.1,.13,length(vec2(x,(z-.28)*.8))))*step(.3,y));
        // The pit between the eye and the nostril, which feels warmth.
        top*=1.-.85*(1.-smoothstep(.02,.034,length(vec2(y-.2,z-.79))))*step(.1,x)*step(vPart.x,1.5);
        diffuseColor.rgb=top*(.86+.2*roll(floor(vAt.xz*22.)));
      } else if (vPart.x<3.5) {
        // A pupil that is a slit, in a gold iris.
        float slit=smoothstep(.13,.22,abs(vPart.y));
        diffuseColor.rgb=mix(vec3(.012),vec3(.72,.44,.1),slit*step(abs(vPart.y),.82)); wet=1.;
      } else if (vPart.x<4.5) {
        float n=fract(vPart.y*.37+vEdge.w),z=fract(-vAt.z);
        diffuseColor.rgb=vHorn.rgb*(.8+.4*n)*mix(1.,.35,smoothstep(.16,0.,-vAt.z))*mix(1.,.7,smoothstep(.45,1.,-vAt.z));
        lit=vHorn.rgb*vGlow.x*vec3(1.3,1.1,.8)*own;
        // A light of its own shines out of each ring, and not between them, so that they can be counted.
        float ringed=smoothstep(.03,.3,-vAt.z)*smoothstep(1.05,.6,-vAt.z);
        lit+=shine*vGlow.x*(.1+.9*ringed);
      } else diffuseColor.rgb=vec3(.05,.01,.012);`)
      .replace("#include <roughnessmap_fragment>","float roughnessFactor=mix(roughness,.12,wet);")
      .replace("#include <emissivemap_fragment>","#include <emissivemap_fragment>\n      totalEmissiveRadiance+=lit;");
    also?.(shader);
  };
  skin.side=THREE.DoubleSide;
  // What looks different needs a program of its own.
  skin.customProgramCacheKey=()=>"scaly"+(also ?? "");
  return skin;
}

function shadowOf(uniforms: Record<string, { value: unknown }>) {
  const shade=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking});
  shade.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms);
    shader.vertexShader=POSE+"\n"+shader.vertexShader.replace("#include <begin_vertex>","vec3 transformed,facing_; pose(transformed,facing_);");
  };
  return shade;
}
