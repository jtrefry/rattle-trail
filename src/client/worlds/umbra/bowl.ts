// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The Concert Ground: a bowl of bare stone, with a step for each row, and a
// hollow in the step for each snake. They wore it themselves. Behind the last
// row the stone stands up and leans in, like a hand behind an ear.
import * as THREE from "three";
import { hills, noise, rise } from "../painter.ts";
import type { Air, Stage } from "../painter.ts";
import { faceted, put, rock } from "../props.ts";
import { clad, noted, X } from "./waves.ts";

/** The one bare rock, in the middle. */
export const ROCK={x:X+300.75,z:60.75};
/** The rock's flat top: how high, and how far out. */
const TOP=.62, WIDE=1.15;
/** As on the server: how far out the first row sits, and how far it is from one row to the next. */
const FIRST=6.3, ROW=2.9;
export const ROWS=4, SEATS_IN=[12,17,22,27];
/** How far out the middle of a row is. */
export const rowAt=(row: number)=>FIRST+ROW*row;
/** How high each step is, and how far in front of its seats. */
const STEP=.54, EDGE=1.35;
/** The way in is from the north: half as wide as this, in radians. */
const DOOR=.42;
/** Seats go this far round to each side. South is 0. */
export const FULL=Math.PI-DOOR;
/** Where the stone ends and the ground begins, how high it is there, and at the rim. */
const STONE=21.6, LAST=ROWS*STEP+.3, RIM=3.5;
/** A hollow, and how deep it is. */
const HOLLOW=.62, DEEP=.27;

/** A hollow: where it is, and which way it is from the rock. South is 0. */
export interface Seat { x: number; z: number; turn: number; away: number }
let seats: Seat[]=[];

const tread=(row: number)=>FIRST-EDGE+ROW*row;
/** From 0 on the steps to 1 where people walk in. */
const inDoor=(turn: number)=>1-rise(DOOR-.12,DOOR,Math.PI-Math.abs(turn));

/** How deep this point lies in a hollow, and the channel where a neck has always rested, toward the rock. */
function worn(across: number,out: number) {
  const d=Math.hypot(across,out), bowl=DEEP*(1-rise(.1,HOLLOW,d)), lip=.035*Math.max(0,1-Math.abs(d-HOLLOW-.05)/.14);
  const neck=.12*(1-rise(.03,.15,Math.abs(across)))*rise(-1.16,-.95,out)*(1-rise(-.4,-.1,out));
  return Math.max(bowl,neck)-lip*(1-rise(.02,.12,neck));
}

/** How high the stone is. South is 0, and north, where people come in, is half a turn. */
function stone(away: number,turn: number,x: number,z: number) {
  let steps=0;
  for (let row=0;row<ROWS;row++) steps+=rise(tread(row)-.12,tread(row)+.1,away);
  const slope=THREE.MathUtils.clamp((away-tread(0)+.6)/ROW,0,ROWS), door=inDoor(turn);
  let high=STEP*(steps*(1-door)+slope*door)+.3*rise(tread(ROWS)-.2,STONE,away)+.05*noise(x/2.2,z/2.2)*rise(3,6,away);
  if (away>tread(0) && away<tread(ROWS)) for (const seat of seats) {
    if (Math.abs(x-seat.x)>1.4 || Math.abs(z-seat.z)>1.4) continue;
    const by=Math.atan2(Math.sin(turn-seat.turn),Math.cos(turn-seat.turn))*away;
    high-=worn(by,away-seat.away);
  }
  return high;
}

/** How high the bowl stands over the plain. */
export function bowl(x: number,z: number): number {
  const dx=x-ROCK.x, dz=z-ROCK.z, away=Math.hypot(dx,dz);
  if (away>52) return 0;
  if (away<WIDE) return TOP;
  if (away<STONE) return stone(away,Math.atan2(dx,dz),x,z);
  return away<31 ? LAST+(RIM-LAST)*rise(STONE,30,away) : RIM*(1-rise(31,52,away));
}
/** How far under that the loose ground lies, so that it never comes through the stone. */
export const under=(x: number,z: number)=>1.1*(1-rise(18.6,20.9,Math.hypot(x-ROCK.x,z-ROCK.z)));

// ---- The great shell behind the seats ----

/** Which way its middle is, half its length in radians, and how far from the rock its foot is. As on the server. */
const SHELL={middle:-.62,half:1.6,foot:22.4,high:8.4};
/** Cracks at the foot of it, from which they come: which way each is. */
export const CRACKS=Array.from({length:9},(_,i)=>SHELL.middle+SHELL.half*.82*(i/4-1));
/** How high it is at a point along it, from -1 to 1. It comes down in broken steps at both ends. */
function crest(along: number) {
  const end=1-Math.abs(along), n=along*9;
  return Math.max(.02,SHELL.high*(1-(1-Math.min(1,end/.62))**2.2)*(1+.13*noise(n,3)+.07*noise(n*3.1,8)));
}

/** Rain has never fallen here, but breath has run down it for longer than there have been snakes. */
function shell(height: Stage["height"]) {
  const long=210, up=18, spots: number[]=[], ways: number[]=[], shades: number[]=[], faces: number[]=[], shade=new THREE.Color();
  for (let i=0;i<=long;i++) {
    const along=2*i/long-1, turn=SHELL.middle+SHELL.half*along, tall=crest(along);
    for (let j=0;j<=up;j++) {
      // Up the hollow face, over the lip, and down the back.
      const face=Math.min(1,j/12), back=Math.max(0,(j-12)/(up-12));
      let away=SHELL.foot+2.3*Math.sin(Math.PI*.62*face)-2.7*face**3*(tall/SHELL.high)+back*(3.4+.6*tall);
      let y=tall*(face**1.12)*(1-back**2.1)+.35*Math.sin(Math.PI*Math.min(1,back*2.2));
      const arc=turn*24, flute=.55*noise(arc*.42,y*.07+4)+.24*noise(arc*1.25,y*.16)+.12*noise(arc*2.7,y*.5);
      away+=flute*rise(0,.15,face)*(1-.5*back)*Math.min(1,tall/2);
      const crack=j<12 ? Math.max(...CRACKS.map(one=>Math.exp(-(((turn-one)*22.4/.5)**2))))*(1-rise(.12,.26,face)) : 0;
      away+=1.9*crack;
      y+=.16*noise(arc*.9,j)*face;
      const x=ROCK.x+away*Math.sin(turn), z=ROCK.z+away*Math.cos(turn), low=height(x,z);
      spots.push(x,j===up ? low-.5 : low-.25*(1-rise(0,.1,face))+y,z);
      ways.push(arc/6.5,y/6.5+(back ? back*.8 : 0));
      // Pale where the wind has been, dark in long streaks where something ran down, and dark at the foot.
      const streak=rise(.08,.5,noise(arc*.8+9,y*.045))*rise(.15,.9,face+back);
      shade.setRGB(1.02,.98,1.04).multiplyScalar((1-.93*Math.min(1,1.5*crack))*(.52+.5*rise(0,.32,face))*(1-.42*streak)*(1+.12*noise(arc*.3,y*.4)));
      shades.push(shade.r,shade.g,shade.b);
      if (i<long && j<up) { const a=i*(up+1)+j, b=a+up+1; faces.push(a,a+1,b, b,a+1,b+1); }
    }
  }
  const shape=faceted(spots,shades,faces);
  shape.setAttribute("uv",new THREE.Float32BufferAttribute(ways,2));
  return shape;
}

// ---- The steps ----

/** Pieces of stone, all in one shape. */
function pieces() {
  const spots: number[]=[], ways: number[]=[], uvs: number[]=[], shades: number[]=[], polish: number[]=[], from: number[]=[], faces: number[]=[];
  return {
    /** A corner, by how far out it is and which way. `y` and `way` are worked out if they are not given. */
    corner(away: number,turn: number,{down=0,dark=1,shine=0,seat,y,way,tall}: { down?: number; dark?: number; shine?: number; seat?: [number, number]; y?: number; way?: [number, number, number]; tall?: number }={}) {
      const x=ROCK.x+away*Math.sin(turn), z=ROCK.z+away*Math.cos(turn), k=.06;
      spots.push(x,(y ?? bowl(x,z))-down,z);
      if (way) ways.push(...way); else ways.push(bowl(x-k,z)-bowl(x+k,z),2*k,bowl(x,z-k)-bowl(x,z+k));
      if (tall===undefined) uvs.push(x/3.4,z/3.4); else uvs.push(turn*away/3.4,(away+1.6*tall)/3.4);
      shades.push(dark,dark,dark);
      polish.push(shine);
      from.push(...seat ?? [9,9]);
      return polish.length-1;
    },
    face(...corners: number[]) { faces.push(...corners); },
    /** A sheet of corners, so many in a line. */
    sheet(lines: number[][]) {
      for (let i=0;i+1<lines.length;i++) for (let j=0;j+1<lines[i]!.length;j++) {
        const a=lines[i]![j]!, b=lines[i]![j+1]!, c=lines[i+1]![j]!, d=lines[i+1]![j+1]!;
        faces.push(a,c,b, b,c,d);
      }
    },
    whole() {
      const shape=new THREE.BufferGeometry();
      for (const [name,list,size] of [["position",spots,3],["normal",ways,3],["uv",uvs,2],["color",shades,3],["polish",polish,1],["seat",from,2]] as const) shape.setAttribute(name,new THREE.Float32BufferAttribute(list,size));
      shape.setIndex(faces);
      shape.normalizeNormals();
      return shape;
    },
  };
}

const range=(count: number)=>Array.from({length:count},(_,i)=>i);

function steps(fine: 0 | 1 | 2) {
  const all=pieces(), full=FULL;
  // The floor, and the way in, and the walk behind the last row.
  all.sheet([.01,1,1.6,2.4,3.3,4.1,tread(0)-.1].map(away=>range(41).map(i=>all.corner(away,Math.PI*(i/20-1),{...away<WIDE ? {y:0,way:[0,1,0] as [number, number, number]} : {},shine:.35*rise(1.3,3,away),dark:.62+.38*rise(1.2,2.4,away)}))));
  const door=range(ROWS).flatMap(row=>[-.13,.1,.75,1.4,2.1].map(by=>tread(row)+by)).concat(tread(ROWS)-.13);
  all.sheet(door.map(away=>range(13).map(i=>all.corner(away,Math.PI+DOOR*(i/6-1),{shine:.3*(1-Math.abs(i/6-1))}))));
  // It begins under the last row, whose pieces are straight where this is round.
  all.sheet([tread(ROWS)-.7,tread(ROWS)-.15,18,19.6,21,STONE+.5].map((away,k)=>range(73).map(i=>all.corner(away,Math.PI*(i/36-1),{down:[.12,.02,0,0,0,.55][k]!}))));
  for (let row=0;row<ROWS;row++) {
    const own=seats.filter(seat=>Math.abs(seat.away-FIRST-ROW*row)<.5), half=full/Math.max(1,own.length), base=STEP*row;
    // The edge of the step, rounded off by everybody who ever slid over it.
    const count=Math.ceil(2*full*tread(row)/(fine ? .42 : 1.3));
    all.sheet([[-.2,0,.45],[-.1,.06,.5],[-.07,.5,.72],[-.01,.86,.98],[.1,1,1],[.24,.97,1]].map(([by,up,dark],k)=>range(count+1).map(i=>{
      const turn=full*(2*i/count-1), arc=turn*tread(row), rough=(.09*noise(arc*1.1,row*7)+.05*noise(arc*3.3,k*.8+row))*(k<4 ? 1 : .2), steep=k===0 ? .9 : k<3 ? .15 : k===3 ? .75 : 1;
      const x=Math.sin(turn), z=Math.cos(turn), off=.05*noise((ROCK.x+tread(row)*x)/2.2,(ROCK.z+tread(row)*z)/2.2)*rise(3,6,tread(row));
      return all.corner(tread(row)+by!+rough,turn,{y:base+STEP*up!+off-(k===5 ? .03 : 0),way:[-x*Math.sqrt(1-steep*steep),steep,-z*Math.sqrt(1-steep*steep)],dark:dark!,tall:up!*STEP,shine:k>2 ? .55*rise(-.1,.5,noise(arc*.9,row*3+.5)) : 0});
    })));
    // A piece of the step for each hollow: rings in it, and then out to the edges of the piece.
    const around=[8,14,20][fine]!, rings=[[.36,HOLLOW],[.16,.36,.54,HOLLOW,.72],[.1,.22,.36,.48,.56,HOLLOW,.72]][fine]!, near=.12-EDGE, far=ROW-EDGE-.14;
    for (const {turn,away} of own) {
      const wide=half*away, place=(across: number,out: number,shine: number)=>all.corner(away+out,turn+across/away,{shine,seat:[across,out],dark:1-.16*(1-rise(.2,HOLLOW,Math.hypot(across,out)))});
      const middle=place(0,0,1), lines=rings.map(d=>range(around+1).map(i=>{ const way=2*Math.PI*i/around; return place(d*Math.sin(way),d*Math.cos(way),1-rise(HOLLOW-.02,.76,d)); }));
      for (const part of [.4,1]) lines.push(range(around+1).map(i=>{
        const way=2*Math.PI*i/around, s=Math.sin(way), c=Math.cos(way), edge=Math.min(wide/Math.max(1e-6,Math.abs(s)),(c<0 ? -near : far)/Math.max(1e-6,Math.abs(c))), d=.72+(edge-.72)*part;
        return place(d*s,d*c,0);
      }));
      // The corners of the piece, which no ring reaches.
      const last=lines.at(-1)!;
      for (const [s,c] of [[1,far],[1,near],[-1,near],[-1,far]] as const) {
        const corner=place(s*wide,c,0), way=(Math.atan2(s*wide,c)+2*Math.PI)%(2*Math.PI), i=Math.floor(way/(2*Math.PI)*around);
        all.face(last[i]!,corner,last[i+1]!);
      }
      for (let i=0;i<around;i++) all.face(middle,lines[0]![i]!,lines[0]![i+1]!);
      all.sheet(lines);
    }
  }
  return all.whole();
}

/** What a thousand years of the same evening does to stone: it is smooth, it shines, and you can see how they lay. */
const polished=({top,low}: Air)=>(shader: THREE.WebGLProgramParametersWithUniforms)=>{
  Object.assign(shader.uniforms,{overhead:top,around:low});
  shader.vertexShader="attribute float polish;attribute vec2 seat;varying float shone;varying vec2 seatAt;\n"+shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nshone=polish;seatAt=seat;");
  shader.fragmentShader=`varying float shone;varying vec2 seatAt;uniform vec3 overhead,around;
    // One turn of a snake lies beside the next. Far off, they are too fine to see.
    float coils(){ float d=length(seatAt);return .5+.5*cos(d*40.-atan(seatAt.x,seatAt.y))*smoothstep(.66,.5,d)*smoothstep(.02,.12,d)*smoothstep(.09,.03,fwidth(d)); }\n`
    +shader.fragmentShader.replace("#include <roughnessmap_fragment>","#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.2,shone*.92);")
      .replace("#include <color_fragment>","#include <color_fragment>\nfloat lay=coils();diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.3,.265,.34)*(.75+.7*diffuseColor.g),shone*.78)*(1.-.34*lay*shone);")
      .replace("#include <normal_fragment_maps>",`#include <normal_fragment_maps>
        normal=normalize(mix(normal,normalize(vNormal),shone*.8));
        vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition),r1=cross(py,normal),r2=cross(normal,px);
        float det=dot(px,r1);vec2 dip=vec2(dFdx(lay),dFdy(lay))*-.011;
        normal=normalize(abs(det)*normal-sign(det)*(dip.x*r1+dip.y*r2));`)
      // Polished stone holds a little of the sky.
      .replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
        vec3 seen=normalize(vViewPosition),back=inverseTransformDirection(reflect(-seen,normal),viewMatrix);
        totalEmissiveRadiance+=shone*(.05+.7*pow(1.-max(0.,dot(seen,normal)),3.))*mix(around*.45,mix(around,overhead,smoothstep(.2,.9,back.y)),smoothstep(-.25,.3,back.y));`);
};

/** Build the place where it is. The server says where the hollows are. */
export function buildBowl({realm,group,height,phone,air}: Stage): { seats: Seat[]; rock: THREE.MeshStandardMaterial; from(focus: THREE.Vector3): void } {
  const at=realm.things.find(({kind})=>kind==="hollow")?.at ?? [];
  seats=at.map(([x,z])=>({x,z,turn:Math.atan2(x-ROCK.x,z-ROCK.z),away:Math.hypot(x-ROCK.x,z-ROCK.z)}));
  // Whoever is far away sees steps, and not what is worn into them.
  const worn=clad("umbra-seat",{vertexColors:true,roughness:.92},1.3,shader=>{ polished(air)(shader); noted(shader); }), floor=put(group,steps(phone ? 1 : 2),worn), plain=put(group,steps(0),worn);
  floor.castShadow=plain.castShadow=false;
  put(group,shell(height),clad("umbra-cliff",{vertexColors:true,side:THREE.DoubleSide,roughness:.86},1.2,noted));
  // Nobody has ever sat on this one. Its edges are as sharp as the day it broke.
  const warm=clad("umbra-cliff",{vertexColors:true,emissive:0x7d5136,emissiveIntensity:0},1.6);
  warm.emissiveMap=warm.map;
  const bare=put(group,rock(1.5,37,{color:0xd8cede,top:0xffffff,cut:.95,detail:4}),warm,ROCK.x,0,ROCK.z), spots=bare.geometry.attributes.position!;
  for (let i=0;i<spots.count;i++) spots.setXYZ(i,spots.getX(i),Math.min(TOP+.05*hills(spots.getX(i)*2,spots.getZ(i)*2),spots.getY(i)*.95+.1),spots.getZ(i));
  bare.geometry.computeVertexNormals();
  const ways=new Float32Array(2*spots.count);
  for (let i=0;i<spots.count;i++) ways.set([(spots.getX(i)+.6*spots.getY(i))/2.6,(spots.getZ(i)+spots.getY(i))/2.6],2*i);
  bare.geometry.setAttribute("uv",new THREE.BufferAttribute(ways,2));
  return {seats,rock:warm,from(focus) {
    floor.visible=Math.hypot(focus.x-ROCK.x,focus.z-ROCK.z)<(phone ? 42 : 80);
    plain.visible=!floor.visible;
  }};
}
