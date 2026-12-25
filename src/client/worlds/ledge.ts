// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The ledges that only a rope reaches: a flat rock as high as a house, or a
// hole as deep as one. The server says where each is, how wide, and how high.
// A world says what it is made of. `server/src/game/rope.rt` has the rules.
import * as THREE from "three";
import { lying } from "../gear/alone.ts";
import type { Ledge, There } from "../api.ts";
import { noise, speck, underfoot } from "./painter.ts";
import type { Painter } from "./painter.ts";
import { matte, put, rock, weld } from "./props.ts";
import { surface } from "./surfaces.ts";

/** What each is covered in. The pictures are almost gray, and every world gives them its own colors. */
const COVERED: Record<LedgeLook["shape"], string>={mesa:"kit-rock",stump:"kit-bark",columns:"kit-rock",block:"kit-rock",crack:"kit-ice",sink:"kit-rock"};
export const ledgePictures=(looks: LedgeLook[])=>[...new Set(looks.flatMap(({shape})=>[COVERED[shape],COVERED[shape]+"-bump"]))];

/** What a ledge is made of, and how it came to be there. */
export interface LedgeLook {
  shape: "mesa" | "stump" | "columns" | "block" | "crack" | "sink";
  /** The colors of its layers, from the bottom up. */
  layers: number[];
  /** How thick a layer is, in meters. */
  thick?: number;
  /** What it is on top, where people walk. */
  top: number;
}

/** How far a hole goes out under its lip, where the ground of the world ends. */
const LIP=.75;
const AROUND=72;

/** The ground of a world with ledges: it is level round each, so that a shelf is flat, and a rock stands on something. */
export function levelled(height: Painter["height"],ledges: readonly Ledge[]): Painter["height"] {
  if (!ledges.length) return height;
  const pads=ledges.map(({shelf,wide})=>({...shelf,near:wide+2.6,far:wide+7,y:height(shelf.x,shelf.z)}));
  return (x,z)=>{
    for (const pad of pads) {
      const away=Math.hypot(x-pad.x,z-pad.z);
      if (away<pad.far) return pad.y+(height(x,z)-pad.y)*THREE.MathUtils.smoothstep(away,pad.near,pad.far);
    }
    return height(x,z);
  };
}

/** How far down the floor of a hole is here. 0 where there is none. */
export const dipping=(ledges: readonly Ledge[])=>(x: number,z: number)=>{
  for (const {shelf,wide,high} of ledges) if (high<0 && Math.hypot(x-shelf.x,z-shelf.z)<wide+.25) return high;
  return 0;
};

/** Whether a ledge takes up this ground, so that nothing small grows there. */
export const nearLedge=(ledges: readonly Ledge[],x: number,z: number)=>ledges.some(({shelf,wide})=>Math.hypot(x-shelf.x,z-shelf.z)<wide+1.4);

/** Whether this is over a hole, for whatever else covers the ground. */
export const overHole=(ledges: readonly Ledge[],x: number,z: number)=>holes(ledges).some(one=>Math.hypot(x-one.x,z-one.y)<one.z+.9);

/** Where the ground is left out, as x, z and how far, for the shader that draws it. */
export const holes=(ledges: readonly Ledge[])=>ledges.filter(one=>one.high<0).map(({shelf,wide})=>new THREE.Vector3(shelf.x,shelf.z,wide+LIP));

type Ring=(turn: number,row: number) => [out: number, y: number];

/** A surface that goes all the way round, a ring at a time. Pictures lie on it by the meter. */
function round(rows: number,ring: Ring,shade: (color: THREE.Color,turn: number,y: number,out: number) => void,flat=false): THREE.BufferGeometry {
  const spots: number[]=[], ways: number[]=[], shades: number[]=[], faces: number[]=[], color=new THREE.Color();
  let long=0, was: [number, number]=ring(0,0);
  const turns=Math.round(2*Math.PI*ring(0,rows>>1)[0]/3.2);
  for (let row=0;row<=rows;row++) {
    const now=ring(0,row);
    long+=Math.hypot(now[0]-was[0],now[1]-was[1]);
    was=now;
    for (let i=0;i<=AROUND;i++) {
      const turn=2*Math.PI*i/AROUND, [out,y]=ring(turn%(2*Math.PI),row), x=out*Math.sin(turn), z=out*Math.cos(turn);
      spots.push(x,y,z);
      if (flat) ways.push(x/3,z/3); else ways.push(i/AROUND*turns,long/3.2);
      shade(color.setRGB(1,1,1),turn,y,out);
      shades.push(color.r,color.g,color.b);
      if (row<rows && i<AROUND) { const a=row*(AROUND+1)+i, b=a+AROUND+1; faces.push(a,a+1,b, a+1,b+1,b); }
    }
  }
  const shape=new THREE.BufferGeometry();
  shape.setAttribute("position",new THREE.Float32BufferAttribute(spots,3));
  shape.setAttribute("uv",new THREE.Float32BufferAttribute(ways,2));
  shape.setAttribute("color",new THREE.Float32BufferAttribute(shades,3));
  shape.setIndex(faces);
  shape.computeVertexNormals();
  // The first and the last edge are the same line, so light must not see a seam.
  const normal=shape.attributes.normal!;
  for (let row=0;row<=rows;row++) {
    const a=row*(AROUND+1), b=a+AROUND, sum=new THREE.Vector3().fromBufferAttribute(normal,a).add(new THREE.Vector3().fromBufferAttribute(normal,b)).normalize();
    normal.setXYZ(a,sum.x,sum.y,sum.z);
    normal.setXYZ(b,sum.x,sum.y,sum.z);
  }
  return shape;
}

/** The colors of layers, as rock is laid down and ice is snowed. */
function layering({layers,thick=.55}: LedgeLook,seed: number) {
  const colors=layers.map(one=>new THREE.Color(one));
  return (color: THREE.Color,turn: number,y: number,down=0)=>{
    const bed=y/thick+.35*noise(3*Math.sin(turn)+seed,3*Math.cos(turn))+40, n=Math.floor(bed), edge=bed-n;
    color.copy(colors[(n*5+Math.floor(3*speck(n,seed)))%colors.length]!);
    color.multiplyScalar((.86+.3*speck(n,seed+3))*(edge<.12 ? .74 : 1)*(1-down));
  };
}

const HARD=(y: number,thick: number,seed: number)=>speck(Math.floor(y/thick+40),seed+9);

/** How far round from the foot, from 0 to 1 at the other side. */
const from=(turn: number,foot: number)=>Math.abs(Math.atan2(Math.sin(turn-foot),Math.cos(turn-foot)))/Math.PI;

/** A model of one ledge. Its shelf is at the middle, and y = 0 is the ground beside it. */
function model(ledge: Ledge,look: LedgeLook): THREE.Group {
  const whole=new THREE.Group(), {wide,high,shelf,foot}=ledge, seed=Math.round(Math.abs(shelf.x*3+shelf.z))%97, side=Math.atan2(foot.x-shelf.x,foot.z-shelf.z);
  const kind=COVERED[look.shape], icy=look.shape==="crack", thick=look.thick ?? .55;
  // The pictures are a middle gray, so that any color can go over them.
  const stone=new THREE.MeshStandardMaterial({
    color:new THREE.Color().setScalar(icy ? 1.25 : 2.6),map:surface(kind),normalMap:surface(kind+"-bump"),normalScale:new THREE.Vector2(1,1).multiplyScalar(icy ? .7 : 1.4),vertexColors:true,
    ...(icy ? {roughness:.28,emissive:0x1c5f8c,emissiveIntensity:.16} : {roughness:.94}),
  });
  const lay=layering(look,seed), top=new THREE.Color(look.top), wall=(turn: number,k=1)=>1-THREE.MathUtils.smoothstep(from(turn,side),.06*k,.17*k);
  // A block is square with round corners, and everything else is round.
  const outline=(turn: number)=>look.shape==="block" ? (Math.abs(Math.cos(turn-side))**3.4+Math.abs(Math.sin(turn-side))**3.4)**(-1/3.4) : 1;
  const floor=(y: number,reach: number)=>round(9,(turn,row)=>{
    const out=reach*outline(turn)*(1-row/9);
    // Its edge turns down a little, into the rock.
    return [out*(1+.012*Math.sin(5*turn+seed)),y-(row ? 0 : .05)+.025*noise(out*Math.sin(turn)*1.7+seed,out*Math.cos(turn)*1.7)];
  },(color,turn,_,out)=>{ color.copy(top).multiplyScalar(.86+.2*noise(out*Math.sin(turn)*.8+seed,out*Math.cos(turn)*.8)); },true);
  const add=(shape: THREE.BufferGeometry,material: THREE.Material=stone)=>put(whole,shape,material);

  if (look.shape==="columns") columns(add,ledge,look,seed,side);
  else if (high>0) {
    const rows=Math.round(high*4), reach=wide+.36, square=look.shape==="block", tree=look.shape==="stump";
    const body: Ring=(turn,row)=>{
      // The last ring lies well under the floor, so that no gap shows, and it never comes through.
      if (row>rows) return [wide-.3,high-.3];
      const v=row/rows, y=high*Math.min(1,v*1.02), near=wall(turn);
      let out=reach*outline(turn);
      // Old roots spread at the bottom of a tree, and a rock is wider than its shade.
      const spread=tree ? .5*(1-v)**4*(.5+.5*Math.sin(turn*7+seed)) : .34*(1-v)**2;
      const rough=tree ? .09*Math.sin(turn*31+3*noise(turn*4,y*.5))+.07*noise(turn*9,y*.6+seed) : .2*noise(3.1*Math.sin(turn)+seed,3.1*Math.cos(turn)+y*.55)+.16*(HARD(y,thick,seed)-.5)+(y>high-thick*1.5 ? .12 : 0);
      out+=(spread+rough*(square ? .3 : 1))*(1-.8*near);
      // Rounded where it meets the top.
      const left=Math.max(0,1-(high-y)/(square ? .1 : .22));
      return [out-.2*left*left,y];
    };
    add(round(rows+1,body,(color,turn,y)=>{
      lay(color,turn,y,.35*Math.max(0,1-y/1.1));
      // Dust from the top lies over the edge.
      color.lerp(top,.9*THREE.MathUtils.smoothstep(y,high-.2-.15*noise(4*turn,seed),high));
    }));
    add(floor(high,reach-.1));
    if (tree) brackets(add,ledge,look,side,seed);
    else for (let i=0;i<9;i++) {
      // What has fallen off it, everywhere but in the way.
      const turn=side+.75+(2*Math.PI-1.5)*(i+.5*speck(i,seed))/9, size=.24+.3*speck(i,seed+1), out=reach+.35+.5*speck(i,seed+2);
      put(whole,rock(size,seed+i,{color:look.layers[i%look.layers.length]!,top:look.top,cut:.5,detail:3}),matte(0xffffff,{vertexColors:true}),out*Math.sin(turn),size*.3,out*Math.cos(turn)).rotation.y=i;
    }
  } else {
    const down=-high, rows=Math.round(down*3.4), ice=look.shape==="crack";
    // Out of the ground, over a rounded lip, down, and a little out again under the edge.
    const body: Ring=(turn,row)=>{
      if (row<4) return [wide+LIP+.55-.32*row,row===0 ? -.06 : .05+.04*Math.sin(row)+.03*noise(turn*6,seed)];
      const v=(row-4)/rows, y=-down*v, near=wall(turn,1.4), sharp=ice ? .3*noise(4*Math.sin(turn)+seed,4*Math.cos(turn)+y*.25) : .22*(HARD(y,thick,seed)-.5)+.16*noise(4*Math.sin(turn),4*Math.cos(turn)+y);
      return [wide+.18+.16*(1-near)+Math.max(-.12,sharp)*(1-.7*near)+.35*Math.max(0,1-v*9)**2,y];
    };
    add(round(rows+4,body,(color,turn,y)=>{ if (y>-.08) color.copy(top); else lay(color,turn,y,.5*Math.min(1,-y/down)); }));
    add(floor(high,wide+.55)).position.y=.01;
    if (ice) cracks(add,wide,side,seed); else corals(whole,ledge,seed,side);
  }
  // The flat stone that things are left on.
  if (icy) add(round(5,(turn,row)=>{
    const [out,up]=[[.46,-.04],[.43,.06],[.37,.11],[.25,.127],[.12,.129],[0,.129]][row]!;
    return [out!*(1+.09*noise(2*Math.sin(turn)+seed,2*Math.cos(turn))),high+up!];
  },(color,_,y)=>{ color.copy(top).multiplyScalar(.8+4*Math.max(0,y-high)); },true));
  else put(whole,rock(.36,seed+40,{color:look.layers[0]!,top:look.top,cut:.3,detail:3}),matte(0xffffff,{vertexColors:true}),0,high-.03,0).scale.set(1,.42,1);
  return whole;
}

/** Rock that cooled slowly, and broke into six-sided posts. */
function columns(add: (shape: THREE.BufferGeometry) => THREE.Mesh,{wide,high}: Ledge,look: LedgeLook,seed: number,side: number) {
  const across=.66, lay=layering({...look,thick:1.1},seed), top=new THREE.Color(look.top), spots: number[]=[], ways: number[]=[], shades: number[]=[], faces: number[]=[], color=new THREE.Color();
  const reach=wide+.16;
  for (let i=-7;i<=7;i++) for (let j=-7;j<=7;j++) {
    const x=across*(i+j/2), z=across*j*.866, out=Math.hypot(x,z), turn=Math.atan2(x,z);
    if (out>reach+.45 || (out>reach && from(turn,side)<.13)) continue;
    // Only its rim is broken, and never where somebody climbs.
    const tall=out<=reach ? high+.02*(speck(i,j+seed)-.5) : high*(.25+.68*speck(i+9,j+seed)), first=spots.length/3, wide_=across*.572, rows=3;
    // The posts in the middle are only seen from above.
    const low=out<reach-1.1 ? high-.6 : -.2;
    for (let k=0;k<6;k++) {
      const a=Math.PI*k/3+.03*(speck(i,j)-.5), b=a+Math.PI/3;
      for (let row=0;row<=rows;row++) for (const [n,at] of [[0,a],[1,b]] as const) {
        const y=low+(tall-low)*row/rows;
        spots.push(x+wide_*Math.sin(at),y,z+wide_*Math.cos(at));
        ways.push((k+n)*.21+speck(i,j)*4,y/3.2+speck(j,i));
        lay(color,turn,y+speck(i,j)*2,.45*Math.max(0,1-y/1.4));
        shades.push(color.r,color.g,color.b);
        if (row<rows && !n) { const p=first+k*(rows+1)*2+row*2; faces.push(p,p+1,p+2, p+1,p+3,p+2); }
      }
    }
    const middle=spots.length/3;
    for (let k=0;k<=6;k++) {
      const at=Math.PI*k/3+.03*(speck(i,j)-.5), r=k<6 ? wide_ : 0;
      spots.push(x+r*Math.sin(at),tall+(r ? 0 : .02),z+r*Math.cos(at));
      ways.push((x+r*Math.sin(at))/2,(z+r*Math.cos(at))/2);
      color.copy(top).multiplyScalar(r ? .62 : 1+.2*(speck(i,j)-.5));
      shades.push(color.r,color.g,color.b);
      if (k<6) faces.push(middle+k,middle+(k+1)%6,middle+6);
    }
  }
  const shape=new THREE.BufferGeometry();
  shape.setAttribute("position",new THREE.Float32BufferAttribute(spots,3));
  shape.setAttribute("uv",new THREE.Float32BufferAttribute(ways,2));
  shape.setAttribute("color",new THREE.Float32BufferAttribute(shades,3));
  shape.setIndex(faces);
  shape.computeVertexNormals();
  add(shape);
}

/** Shelves of fungus, the largest of them level with the top. */
function brackets(add: (shape: THREE.BufferGeometry,material: THREE.Material) => THREE.Mesh,{wide,high}: Ledge,look: LedgeLook,side: number,seed: number) {
  const skin=matte(0xffffff,{vertexColors:true,side:THREE.DoubleSide}), pale=new THREE.Color(look.top), dark=new THREE.Color(look.layers[0]!), color=new THREE.Color();
  for (let i=0;i<9;i++) {
    const turn=side+.8+(2*Math.PI-1.6)*(i+.5)/9, y=i%3===0 ? high-.12 : high*(.25+.6*speck(i,seed)), size=i%3===0 ? 1.15 : .5+.5*speck(i,seed+4);
    const spots: number[]=[], shades: number[]=[], faces: number[]=[], across=18, rings=6;
    for (let under=0;under<2;under++) for (let r=0;r<=rings;r++) for (let k=0;k<=across;k++) {
      const out=r/rings, a=Math.PI*(k/across-.5), wave=1+.06*Math.sin(k*2.3+i), x=size*1.25*out*Math.sin(a)*wave, z=size*out*Math.cos(a)*wave;
      spots.push(x,(under ? -.16 : .05)*size*(1-out**3)-.05*size*out,z-.25);
      color.copy(dark).lerp(pale,under ? .9 : .25+.75*out**2).multiplyScalar(under ? .7+.06*(k%2) : 1-.2*Math.sin(out*22)**2);
      shades.push(color.r,color.g,color.b);
      if (r<rings && k<across) { const p=(under*(rings+1)+r)*(across+1)+k, q=p+across+1; faces.push(p,q,p+1, p+1,q,q+1); }
    }
    const shape=new THREE.BufferGeometry();
    shape.setAttribute("position",new THREE.Float32BufferAttribute(spots,3));
    shape.setAttribute("color",new THREE.Float32BufferAttribute(shades,3));
    shape.setIndex(faces);
    shape.computeVertexNormals();
    const one=add(shape,skin);
    one.position.set((wide+.36)*Math.sin(turn),y,(wide+.36)*Math.cos(turn));
    one.rotation.y=turn;
  }
}

/** Where the ice is splitting farther out: dark blue, and thinner to the end. */
function cracks(add: (shape: THREE.BufferGeometry,material: THREE.Material) => THREE.Mesh,wide: number,side: number,seed: number) {
  const deep=matte(0x134a6c,{roughness:.3,polygonOffset:true,polygonOffsetFactor:-2});
  for (let i=0;i<7;i++) {
    const spots: number[]=[], faces: number[]=[], long=2.5+4*speck(i,seed), steps=12;
    let turn=side+.9+(2*Math.PI-1.8)*i/6;
    let x=(wide+LIP-.1)*Math.sin(turn), z=(wide+LIP-.1)*Math.cos(turn);
    for (let k=0;k<=steps;k++) {
      const half=.17*(1-k/steps)**1.4+.004;
      spots.push(x+half*Math.cos(turn),.085*(1-k/steps)+.012,z-half*Math.sin(turn), x-half*Math.cos(turn),.085*(1-k/steps)+.012,z+half*Math.sin(turn));
      if (k<steps) faces.push(2*k,2*k+2,2*k+1, 2*k+1,2*k+2,2*k+3);
      turn+=.85*(speck(k,i+seed)-.5);
      x+=long/steps*Math.sin(turn);
      z+=long/steps*Math.cos(turn);
    }
    const shape=new THREE.BufferGeometry();
    shape.setAttribute("position",new THREE.Float32BufferAttribute(spots,3));
    shape.setIndex(faces);
    shape.computeVertexNormals();
    add(shape,deep).castShadow=false;
  }
}

/** Fans that lived on the walls, when there was a sea in it. They stopped waving a long time ago. */
function corals(whole: THREE.Group,{wide,high}: Ledge,seed: number,side: number) {
  for (let i=0;i<9;i++) {
    const turn=side+.8+(2*Math.PI-1.6)*(i+.5*speck(i,seed))/9, stem=new THREE.Group();
    branch(stem,matte([0xe2c3ab,0xd0a08c,0xefe2c4][i%3]!),0,0,.2+.1*speck(i,2),Math.PI/2,.026,5,seed+i);
    const fan=weld(stem).children[0]!;
    fan.position.set((wide+.1)*Math.sin(turn),high*(.32+.56*speck(i,seed+5)),(wide+.1)*Math.cos(turn));
    // It grew out from the wall, and then up.
    fan.rotation.set(-.55,turn+.5*(speck(i,7)-.5),0,"YXZ");
    whole.add(fan);
  }
}
/** A twig that splits in two, and each of those again, all in one plane. */
function branch(parent: THREE.Object3D,material: THREE.Material,x: number,y: number,long: number,lean: number,thick: number,more: number,seed: number) {
  const dx=long*Math.cos(lean), dy=long*Math.sin(lean);
  put(parent,new THREE.CylinderGeometry(thick*.7,thick,long*1.05,5),material,x+dx/2,y+dy/2,0).rotation.z=lean-Math.PI/2;
  if (!more) return;
  for (const way of [-1,1]) branch(parent,material,x+dx,y+dy,long*(.72+.2*speck(more*3+way,seed)),lean+way*(.28+.3*speck(more+way*5,seed+1)),thick*.7,more-1,seed+way*more);
}

// ---- The ropes on them ----

const STRANDS=3;
/** A rope along a line of points. It is twisted, as rope is, so it looks like one from a hand away. */
export function ropeShape(points: THREE.Vector3[],thick=.017,each=.1): THREE.BufferGeometry {
  const line=new THREE.CatmullRomCurve3(points,false,"centripetal"), long=line.getLength(), steps=Math.max(4,Math.round(long/.035)), around=4;
  const frames=line.computeFrenetFrames(steps,false), spots: number[]=[], ways: number[]=[], faces: number[]=[], middle=new THREE.Vector3(), out=new THREE.Vector3(), way=new THREE.Vector3();
  // From one end to the other, so that part of it can be drawn while it is thrown.
  for (let i=0;i<=steps;i++) for (let s=0;s<STRANDS;s++) {
    line.getPointAt(i/steps,middle);
    const twist=2*Math.PI*(s/STRANDS+long*i/steps/each), n=frames.normals[i]!, b=frames.binormals[i]!;
    out.copy(n).multiplyScalar(Math.cos(twist)).addScaledVector(b,Math.sin(twist));
    for (let k=0;k<around;k++) {
      const a=2*Math.PI*k/around+twist;
      way.copy(n).multiplyScalar(Math.cos(a)).addScaledVector(b,Math.sin(a));
      spots.push(middle.x+thick*(.5*out.x+.62*way.x),middle.y+thick*(.5*out.y+.62*way.y),middle.z+thick*(.5*out.z+.62*way.z));
      ways.push(way.x,way.y,way.z);
      const next=STRANDS*around;
      if (i<steps) { const p=(i*STRANDS+s)*around+k, q=(i*STRANDS+s)*around+(k+1)%around; faces.push(p,p+next,q, q,p+next,q+next); }
    }
  }
  const shape=new THREE.BufferGeometry();
  shape.setAttribute("position",new THREE.Float32BufferAttribute(spots,3));
  shape.setAttribute("normal",new THREE.Float32BufferAttribute(ways,3));
  shape.setIndex(faces);
  return shape;
}

export const ROPES: Record<string, number>={"":0xc9ae7c,"rope-red":0xb23a2c,"rope-kite":0xe9ead8};
export const ropeStuff=(look="")=>matte(ROPES[look] ?? ROPES[""]!,{roughness:.95});

/** A rope leaves the hand that throws it after so long, and flies for so long, in seconds. */
const THROWN=.52, FLIES=.45;
/** One rope over the edge of a ledge, tied to a peg, with some to spare at the bottom. */
function hanging(ledge: Ledge) {
  const {wide,high,foot,shelf}=ledge, group=new THREE.Group(), side=Math.atan2(foot.x-shelf.x,foot.z-shelf.z);
  group.rotation.y=side;
  const up=high>0, long=Math.abs(high), top=up ? high : 0;
  // Out from the middle: where it hangs, and where it is tied.
  const hangs=up ? wide+.56 : wide-.2, tied=up ? wide-1.5 : wide+2.05, edge=up ? wide+.22 : wide+.12;
  const v=(out: number,y: number,x=0)=>new THREE.Vector3(x,y,out);
  // Tied to one side of where people step off it.
  const aside=.6, over=[v(tied,top+.13,aside),v((tied+edge)/2,top+.09,aside*.55),v(edge,top+.075),v(hangs-(up ? .06 : -.08),top-.06),v(hangs,top-.4)];
  const down=Array.from({length:Math.ceil(long/1.4)},(_,i)=>v(hangs+(up ? .03 : -.03)*Math.sin(i*2.1),top-.4-(long-.55)*(i+1)/Math.ceil(long/1.4),.05*Math.sin(i*1.7)));
  const low=top-long, spare=Array.from({length:22},(_,i)=>{ const a=i*.62, r=.2+.07*Math.sin(i*1.9); return v(hangs+(up ? .34 : -.36)+r*Math.sin(a),low+.03+.008*i,.1+r*Math.cos(a)); });
  const rope=new THREE.Mesh(ropeShape([...over,...down,...spare]),ropeStuff());
  rope.castShadow=true;
  group.add(rope);
  const wood=matte(0x6e5036), peg=put(group,new THREE.CylinderGeometry(.022,.035,.42,8),wood,aside,top+.1,tied-(up ? .05 : -.05));
  peg.rotation.x=up ? -.35 : .35;
  for (let i=0;i<3;i++) put(group,new THREE.TorusGeometry(.036,.013,6,14),rope.material,aside,top+.115+.022*i,tied-(up ? .05 : -.05)).rotation.x=Math.PI/2;
  const all=rope.geometry.index!.count, each=6*4*STRANDS;
  // How much of it lies between the peg and where it hangs down.
  const whole=new THREE.CatmullRomCurve3([...over,...down,...spare],false,"centripetal").getLengths(400), lies=whole[Math.round(400*(over.length-1)/(over.length+down.length+spare.length-1))]!/whole[400]!;
  let led: THREE.Mesh | null=null;
  return {group,rope,thrown:FLIES,
    /** How much of it has come out of the hand that throws it: up from the foot of a rock, or down from the edge of a hole. */
    pay(share: number) {
      const some=3*Math.round(all*Math.max(0,Math.min(1,share))/3);
      rope.geometry.setDrawRange(up ? all-some : 0,some);
    },
    /** While somebody pulls, it goes from the peg through their hands, and tight from there over the edge. */
    lead(hands: THREE.Vector3[] | undefined) {
      if (!hands) { if (led) led.visible=false; return; }
      const [front,rear]=hands.map(hand=>group.worldToLocal(hand.clone())) as [THREE.Vector3, THREE.Vector3], back=up ? -1 : 1;
      const slack=v(rear.z+.3*back,top+.04,rear.x+.12), past=(front.z-edge)*back<.12;
      const shape=ropeShape([over[0]!,v((tied+slack.z)/2,top+.045,(aside+slack.x)/2+.12),slack,rear,front,...past ? [] : [over[2]!],over[3]!,over[4]!]);
      if (!led) {
        led=new THREE.Mesh(shape,rope.material);
        led.castShadow=true;
        group.add(led);
      } else { led.geometry.dispose(); led.geometry=shape; }
      led.material=rope.material;
      led.visible=true;
      const from=each*Math.round(all*lies/each);
      rope.geometry.setDrawRange(from,all-from);
    }};
}

/** Everything about the ledges of the world that is on the page. */
export function buildLedges(ledges: readonly Ledge[],painter: Painter,stand: (object: THREE.Object3D,x: number,z: number) => THREE.Object3D) {
  const solid=new THREE.Group(), ropes=new Map<string, ReturnType<typeof hanging>>(), left=new Map<string, THREE.Object3D>();
  for (const ledge of ledges) {
    const look=painter.ledges?.[ledge.id];
    if (!look) { console.warn("Nothing draws the ledge "+ledge.id); continue; }
    solid.add(stand(model(ledge,look),ledge.shelf.x,ledge.shelf.z));
  }
  return {
    solid,
    /** Each frame: the ropes that hang now. One that somebody throws at this moment is still on its way. */
    draw(there: There,thrown: (ledge: string) => boolean,dt: number) {
      for (const {ledge: id,look} of there.ropes) {
        let one=ropes.get(id);
        const ledge=ledges.find(other=>other.id===id);
        if (!one && ledge) {
          one=hanging(ledge);
          ropes.set(id,one);
          stand(one.group,ledge.shelf.x,ledge.shelf.z);
          one.group.visible=false;
        }
        if (!one) continue;
        if (!one.group.visible) one.thrown=thrown(id) ? -THROWN : FLIES;
        one.thrown=Math.min(FLIES,one.thrown+dt);
        one.pay(one.thrown/FLIES);
        one.rope.material=ropeStuff(look ?? "");
        one.lead(underfoot.hauled.get(id));
      }
      // What somebody left on the flat stone, until this player has it too.
      for (const {ledge: id,item,look} of there.caches) {
        const ledge=ledges.find(other=>other.id===id);
        if (!ledge || left.has(id)) continue;
        const one=lying(item,look), box=new THREE.Box3().setFromObject(one);
        one.position.y=ledge.high+.13-box.min.y;
        one.rotation.y=2.2;
        const whole=new THREE.Group();
        whole.add(one);
        left.set(id,stand(whole,ledge.shelf.x,ledge.shelf.z));
      }
      for (const [id,one] of left) one.visible=there.caches.some(cache=>cache.ledge===id);
      for (const [id,{group}] of ropes) group.visible=there.ropes.some(one=>one.ledge===id);
    },
  };
}
