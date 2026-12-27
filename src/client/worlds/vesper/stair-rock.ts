// SPDX-License-Identifier: MIT

// The Sunstair, as one sees it: a tower of red rock with a stair cut into it
// that no water and no wind ever made. `stair.ts` says how high it is where.
//
// It is by far the tallest thing on Vesper, and the sun is always behind it for
// whoever comes from the camp. So its own shadow is worked out once for every
// corner of it, as the height at which the sun comes over the rock there. And
// from far away it is drawn nearer than it is, and as much smaller, so that
// the haze never takes all of it.
import * as THREE from "three";
import { mergeGeometries, toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";
import { rework } from "../../rework.ts";
import { stony } from "../clad.ts";
import { hills, noise, rise, speck } from "../painter.ts";
import type { Now, Stage } from "../painter.ts";
import { clad } from "../surfaces.ts";
import { onlyShadow } from "../unseen.ts";
import { over } from "../../brink.ts";
import { daylight, HALF as END_OF_WORLD, lightHigh, sunColor, sunHigh } from "./light.ts";
import { lookouts } from "./lookouts.ts";
import { looming, truly } from "./looming.ts";
import { suns, tallies } from "./score.ts";
import { weather } from "./sunrise.ts";
import { BACK, BEHIND_HORN, BROAD, climb, DEEP, END, FOOT, HALF, hidden, holds, MIDDLE, RISE, ROCK, rock, SMALL, spot, STARTS, SUMMIT, toRock, TOP, TREAD, wallTop, WAY } from "./stair.ts";

/** The way to the sun, as the stair counts: ahead, and to the left. It is the same as in `light.ts`. */
export const SUN={ahead:.99489*.98+.10093*.199,left:.99489*.199-.10093*.98};
/** How far the sun rises in one meter now, for whoever is beside the rock. */
const steep={value:.5};

/** Lit only once the sun has come over the rock, and over its `horn`, if that is not in the corners already. */
function sunlit<T extends THREE.Material>(look: T,horn=false): T {
  return rework(look,horn ? "sunlit-horn" : "sunlit",shader=>{
    shader.uniforms.steep=steep;
    // On the way up, to the left of it, and how high.
    const {x,z}=WAY;
    shader.vertexShader="attribute float hides;varying float corner_;varying vec3 stands_;\n"+shader.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>\ncorner_=hides;stands_=vec3(position.x*${x.toFixed(4)}+position.z*${z.toFixed(4)},position.x*${z.toFixed(4)}-position.z*${x.toFixed(4)},position.y);`);
    shader.fragmentShader=`uniform float steep;varying float corner_;varying vec3 stands_;${BEHIND_HORN(SUN.ahead,SUN.left)}\n`+shader.fragmentShader.replace("void main() {",`void main() {\nfloat hidden_=${horn ? "max(corner_,behindHorn(stands_))" : "corner_"};`).replace("#include <lights_fragment_begin>",
      THREE.ShaderChunk.lights_fragment_begin.replace("getDirectionalLightInfo( directionalLight, directLight );","getDirectionalLightInfo( directionalLight, directLight );directLight.color*=smoothstep(-.03,.03,steep-hidden_);"));
  });
}
/** So much air lies between it and the camp that the light from there comes as red as that of any low sun. */
const EMBER=new THREE.Color(1,.5,.27);
/** The light that lies on the tower itself, and how far the sun rises there in one meter. */
const crown={value:new THREE.Color()}, shaded={value:.5}, share={value:1}, thin={value:1};
/**
 * It stands so far west that it is never out of the sun. So when it is night
 * for whoever looks, its edges still burn, and the light that comes over the
 * top runs down the stair. That is how one steers by it in the dark.
 *
 * What lies under the ground is its hill (`hill`), and that hardly burns.
 */
const crowned=<T extends THREE.Material>(look: T)=>rework(look,"crowned",shader=>{
  Object.assign(shader.uniforms,{crown,over:shaded,thin});
  // One steers by it, so the haze takes less of it than of anything else.
  // Seen from the wood, the ground that is drawn ends five meters below its foot, so there must be nothing left of the hill.
  truly(shader,share,[4,-5],"thin");
  // However near it is drawn, the hill lies behind all the ground that one sees well through the haze, which is 92 meters.
  shader.vertexShader=shader.vertexShader.replace("#include <project_vertex>","#include <project_vertex>\nif (position.y<-1.) gl_Position.z=(projectionMatrix[3][2]/92.-projectionMatrix[2][2])*gl_Position.w;");
  shader.fragmentShader="uniform vec3 crown;uniform float over,thin;\n"+shader.fragmentShader.replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
    {
      float edge=1.-abs(dot(normal,normalize(vViewPosition)));
      totalEmissiveRadiance+=crown*smoothstep(-7.,5.,high_)*(pow(edge,3.)+.3*smoothstep(-.05,.03,over-hidden_)*smoothstep(.02,.3,edge));
    }`);
});
const skin=()=>clad("vesper-rock","sunstair",()=>crowned(sunlit(stony("vesper-rock",{size:3.1,color:0xffc09a,deep:1.25,black:.301}))));
/** Where it was cut, it is as smooth as a table. */
const smooth=()=>clad("vesper-sand","sunstair",()=>crowned(sunlit(stony("vesper-sand",{size:1.9,color:0xffd2b4,deep:.45,black:.302}),true)));

/** Corners, their colors, and how high the sun must be to reach each. */
class Shape {
  spots: number[]=[]; shades: number[]=[]; hides: number[]=[]; faces: number[]=[];
  get count() { return this.spots.length/3; }
  /** `up`, `left` and `y` as the stair counts. `lies` is where the light is asked for, if that is not quite the same place. */
  add(up: number,left: number,y: number,color: THREE.Color,lies: readonly [number, number, number]=[up,left,y+.06],horn=true) {
    const {x,z}=spot(up,left);
    this.spots.push(x-MIDDLE.x,y,z-MIDDLE.z);
    this.shades.push(color.r,color.g,color.b);
    // The sun never stands steeper than this, and a larger number would pull the edge of the shadow toward the next corner.
    this.hides.push(Math.min(1.3,hidden(lies[0],lies[1],lies[2],SUN.ahead,SUN.left,horn)));
    return this.count-1;
  }
  /** A sheet of corners, `wide` in each row. */
  sheet(first: number,rows: number,wide: number) {
    for (let j=0;j<rows-1;j++) for (let i=0;i<wide-1;i++) { const a=first+j*wide+i, b=a+wide; this.faces.push(a,b,a+1, a+1,b,b+1); }
  }
  done(crease=0): THREE.BufferGeometry {
    const shape=new THREE.BufferGeometry();
    shape.setAttribute("position",new THREE.Float32BufferAttribute(this.spots,3));
    shape.setAttribute("color",new THREE.Float32BufferAttribute(this.shades,3));
    shape.setAttribute("hides",new THREE.Float32BufferAttribute(this.hides,1));
    shape.setIndex(this.faces);
    if (crease) return toCreasedNormals(shape,crease);
    shape.computeVertexNormals();
    return shape;
  }
}

// ---- The rock ----

const BEDS=[0x9a5e48,0xb97a5c,0xa06a50,0xcf9a78,0x84503f,0xc08464].map(one=>new THREE.Color(one)), DUST=new THREE.Color(0xe2b592), CUT=new THREE.Color(0xc98f6e);
/** Round the rock, from one side of the first step to the other: where it stands on the ground, and where the stair is cut into it. */
const ROUND: readonly (readonly [up: number, left: number, inUp: number, inLeft: number])[]=(()=>{
  const half: [number, number, number, number][]=[
    [FOOT,HALF,FOOT,HALF],[-23.9,4.4,FOOT+.1,HALF],[-24,6.4,-22.8,HALF],[-23,9.2,-22,HALF],[-20,11.4,-20,HALF],[-13,12.1,-13,HALF],[-4,11.7,-4,HALF],[6,12.2,6,HALF],[13,11.8,SUMMIT-.02,HALF],
    [17,12,SUMMIT,BROAD],[24,12.3,22.5,BROAD],[29.3,10,END,BROAD],[31.2,5,END,2.4],
  ];
  return [...half.map(([a,b,c,d])=>[a,-b,c,-d] as const),[31.5,0,END,0] as const,...half.reverse()];
})();

/** How thick the beds are, from the ground up, and how hard. */
const LAYERS=(()=>{
  const all: { low: number; high: number; hard: number; tone: number }[]=[];
  for (let low=-.6,i=0;low<37;i++) {
    const high=low+.8+1.7*speck(i,71);
    all.push({low,high,hard:i%2 ? .6+.4*speck(i,72) : .35*speck(i,72),tone:Math.floor(6*speck(i,73))});
    low=high;
  }
  return all;
})();

/** `fine` is into how many parts each stretch round it divides, and `rows` how many corners each bed has. */
function tower(fine: number,rows: number,far=false) {
  const shape=new Shape(), shade=new THREE.Color(), columns: { up: number; left: number; inUp: number; inLeft: number; way: number; out: [number, number] }[]=[];
  let way=0;
  for (let k=0;k<ROUND.length-1;k++) {
    const a=ROUND[k]!, b=ROUND[k+1]!, long=Math.hypot(b[0]-a[0],b[1]-a[1]), parts=Math.max(1,Math.round(long*fine));
    for (let i=0;i<parts+Number(k===ROUND.length-2);i++) {
      const t=i/parts, [up,left,inUp,inLeft]=a.map((from,n)=>from+(b[n]!-from)*t) as [number, number, number, number];
      columns.push({up,left,inUp,inLeft,way:way+long*t,out:[(b[1]-a[1])/long,-(b[0]-a[0])/long]});
    }
    way+=long;
  }
  // Out is away from the middle, whichever way round one goes.
  for (const one of columns) if (one.out[0]*one.up+one.out[1]*one.left<0) one.out=[-one.out[0],-one.out[1]];
  const joints=Array.from({length:30},(_,i)=>({at:way*(i+.2+.6*speck(i,81))/30,wide:.35+.5*speck(i,82),deep:.4+1.3*speck(i,83)**2,bends:.8*(speck(i,84)-.3)}));
  const crack=(at: number,y: number)=>joints.reduce((most,one,i)=>Math.max(most,one.deep*Math.max(0,1-Math.abs(at-one.at-one.bends*noise(y*.3+i*7,3))/one.wide)**.8),0);
  /** The rim, broken off along the beds, so that it goes up in shoulders. */
  const rim=(up: number,left: number,at: number)=>{
    const smooth=left<0 || up>END ? wallTop(up)*(left<0 ? 1 : 0)+(left<0 ? 0 : TOP+.9) : rock(THREE.MathUtils.clamp(up,FOOT,BACK-.1),Math.min(12,left));
    const block=Math.floor(at/3.1), high=smooth+(left<0 ? 2.6 : .5)*(speck(block,85)-.62)+.5*noise(at/1.4,9);
    return Math.max(.7,high);
  };
  const beds=LAYERS.flatMap(bed=>(rows===4 ? [.03,.3,.72,.97] : rows===2 ? [.05,.95] : [.5]).map(part=>({y:bed.low+(bed.high-bed.low)*part,part,bed}))), CAP=far ? 2 : 5, WALLS=far ? 2 : 6;
  const cut=new Shape();
  for (const {up,left,inUp,inLeft,way: at,out} of columns) {
    // Beside the first step the rock ends in a clean edge, where the stair was cut into it.
    const top=rim(up,left,at), free=rise(0,2.2,Math.min(at,way-at));
    let edge=0, edgeUp=up, edgeLeft=left;
    beds.forEach(({y: wanted,part,bed},row)=>{
      const y=Math.min(wanted,top-.02*(beds.length-row)*Number(wanted>top)), split=far ? 0 : crack(at,y);
      let by=.42*(1-Math.min(1,Math.max(0,y)/1.6))**2-.045*y+.5*(bed.hard-.6)-split-1.1*Math.max(0,noise(at/7,y/11));
      by+=.32*hills(at*.33,y*.5,3)-(bed.hard<.5 ? .22*Math.sin(Math.PI*part) : .16*(2*part-1)**4);
      by=Math.min(by,.35)*free;
      edge=y; edgeUp=up+out[0]*by; edgeLeft=left+out[1]*by;
      shade.copy(BEDS[bed.tone]!).multiplyScalar(.86+.3*speck(Math.floor(at/2.6)+bed.tone*5,86)+.12*noise(at*1.7,y*2.1));
      shade.multiplyScalar(1-.55*Math.min(1,split*.9));
      if (!far && part>.9) shade.multiplyScalar(.74);
      // Water has run down it, once in a hundred years, and sand has blown against its foot.
      shade.multiplyScalar(1-.36*rise(.1,.6,noise(at*.62,y*.06))*rise(1,5,y));
      shade.lerp(DUST,.55*(1-rise(0,2.2,y))).multiplyScalar(.72+.28*rise(0,1.2,y));
      shape.add(edgeUp,edgeLeft,y,shade,[up+out[0]*1.6,left+out[1]*1.6,y]);
    });
    const inside=!free ? top : inLeft<0 && inUp<END ? Math.max(wallTop(inUp)+.6*noise(inUp*.7,4)-.8,climb(Math.min(inUp,END-.01))+1.5) : inUp>=END && inLeft<.3 ? 34+.8*noise(inLeft,2) : climb(Math.min(inUp+.6,END-.01))+.9+.12*noise(inUp*1.3,inLeft);
    for (let k=1;k<=CAP;k++) {
      const t=k/CAP, y=edge+(inside-edge)*rise(0,1,t)+(k<CAP ? .5*hills(at*.4,t*3,2)+.25 : 0), a=edgeUp+(inUp-edgeUp)*t, b=edgeLeft+(inLeft-edgeLeft)*t;
      shade.copy(DUST).lerp(BEDS[1]!,.4+.3*noise(at*.5,t*4)).multiplyScalar(.82+.2*hills(a*.5,b*.5,2));
      shape.add(a,b,y,shade,[a,b,y+.7]);
    }
    // Cut by somebody who knew how: as flat as a table, and too even to be natural.
    const foot=climb(Math.min(Math.max(inUp,FOOT),END-.01));
    for (let k=0;k<=WALLS;k++) {
      const t=k/WALLS, y=inside+(foot-.45-inside)*t**.6, over=y-foot;
      shade.copy(CUT).lerp(BEDS[LAYERS.find(one=>one.high>y)?.tone ?? 0]!,.5).multiplyScalar((.62+.38*rise(-.2,1.5,over))*(.95+.07*noise(at*2,y*3)));
      cut.add(inUp,inLeft,y,shade,[Math.min(inUp,END-.2),inLeft-Math.sign(inLeft)*.25,Math.max(y,foot+.05)]);
    }
  }
  // One column after the other, so each sheet lies on its side.
  shape.sheet(0,columns.length,beds.length+CAP);
  cut.sheet(0,columns.length,WALLS+1);
  return [shape.done(far ? 0 : .62),cut.done()] as const;
}

/** The steps. Each is flat, with a dark corner behind it and an edge that catches the light. `fine` is how many meters may lie between two corners on the top, where the shadow of the edge behind it ends. The horn is left out: see `behindHorn`. */
export function steps(across: number,fine=1.1) {
  const shape=new Shape(), shade=new THREE.Color(), row=(up: number,y: number,half: number,much: number)=>{
    for (let i=0;i<=across;i++) {
      const left=half*(2*i/across-1), near=1-rise(0,.5,half-Math.abs(left));
      shade.copy(CUT).multiplyScalar(much*(1-.34*near)*(.95+.1*noise(up*2.1,left*1.7+y)));
      shape.add(up,left,y,shade,[up-.03,left*.96,y+.05],false);
    }
  };
  const strip=(rows: () => void)=>{ const first=shape.count; rows(); shape.sheet(first,(shape.count-first)/(across+1),across+1); };
  STARTS.forEach((from,great)=>{
    for (let i=0;i<SMALL;i++) {
      const up=from+TREAD*i, y=RISE*(SMALL*great+i), last=i===SMALL-1, deep=last ? DEEP[great]! : TREAD, top=great===8 && last, half=top ? BROAD : HALF;
      strip(()=>{ row(up,y,HALF,.5); row(up,y+RISE-.03,HALF,.74); });
      strip(()=>{ row(up,y+RISE-.03,HALF,1.12); row(up+.025,y+RISE,HALF,1.18); });
      // The top is broader than the last step before it.
      const parts=last ? Math.max(2,Math.round(deep/(top ? fine : Math.min(.6,fine)))) : 1;
      strip(()=>{ row(up+.025,y+RISE,half,1.04); for (let k=1;k<parts;k++) row(up+deep*k/parts,y+RISE,half,1); row(up+deep-.12,y+RISE,half,.94); row(up+deep,y+RISE,half,top ? .8 : .58); });
    }
  });
  return shape.done();
}

/**
 * The hill it stands on, for whoever is far away. The ground ends at 142
 * meters, and from the camp the foot of the rock is seen well over that end:
 * without a hill, there was sky under it. The hill goes down from the foot on
 * all sides, under the ground there is, so nobody who comes near sees it.
 */
function hill() {
  const shape=new Shape(), shade=new THREE.Color(), AROUND=40, OUT=[-5,0,4,9,15,24,38,60,100];
  for (const out of OUT) for (let i=0;i<=AROUND;i++) {
    const turn=2*Math.PI*(i%AROUND)/AROUND, ahead=Math.cos(turn), aside=Math.sin(turn);
    const up=(FOOT+BACK)/2+ahead*(27+out), left=aside*(12+out), rough=noise(3*ahead+out/30,3*aside+7);
    const y=.7-15*(1-Math.exp(-Math.max(0,out)/28))*(1+.2*rough);
    shade.copy(DUST).lerp(BEDS[1]!,.35+.3*noise(up/9,left/9)).multiplyScalar(.9+.1*rough);
    shape.add(up,left,y,shade,[up,left,.1]);
  }
  shape.sheet(0,OUT.length,AROUND+1);
  return shape.done();
}

/** Boulders and grit that came off it, all round its foot. */
function fallen(count: number) {
  const parts: THREE.BufferGeometry[]=[], at=new THREE.Vector3(), shade=new THREE.Color();
  for (let i=0;i<count;i++) {
    const k=1+Math.floor((ROUND.length-3)*speck(i,91)), a=ROUND[k]!, b=ROUND[k+1]!, t=speck(i,92), size=.12+.62*speck(i,93)**3;
    const up=(a[0]+(b[0]-a[0])*t)*(1+.01*speck(i,94)), left=(a[1]+(b[1]-a[1])*t)*(1+.03*speck(i,94)), {x,z}=spot(up,left);
    const piece=new THREE.IcosahedronGeometry(size,size>.3 ? 1 : 0), spots=piece.attributes.position!, shades: number[]=[], hides: number[]=[];
    for (let n=0;n<spots.count;n++) {
      at.fromBufferAttribute(spots,n);
      at.multiplyScalar(1+.45*noise(at.x*2.3/size+i,at.y*2/size+at.z*1.9/size)).multiply(new THREE.Vector3(1,.75,1.15));
      spots.setXYZ(n,at.x,at.y,at.z);
      shade.copy(BEDS[i%BEDS.length]!).lerp(DUST,.25).multiplyScalar(.62+.5*rise(-.4*size,.7*size,at.y));
      shades.push(shade.r,shade.g,shade.b);
      hides.push(up<20 && up>-30 ? .6 : -1);
    }
    piece.rotateY(6.28*speck(i,95)).translate(x-MIDDLE.x,size*.3,z-MIDDLE.z);
    piece.deleteAttribute("uv");
    piece.setAttribute("color",new THREE.Float32BufferAttribute(shades,3));
    piece.setAttribute("hides",new THREE.Float32BufferAttribute(hides,1));
    piece.computeVertexNormals();
    parts.push(piece);
  }
  return mergeGeometries(parts);
}

/**
 * What throws the shadow: `rock` in `stair.ts`, and nothing of what the weather
 * did to it since. The server goes by the same, and in a flare a shadow must be
 * where it seems to be. On the steps it lies a little under what is seen.
 */
export function casts() {
  const edge=.02, spots: number[]=[], faces: number[]=[], rows: number[]=[FOOT-edge,FOOT];
  // The rock beside the steps goes up a little before they do.
  for (const [great,from] of STARTS.entries()) rows.push(...(great ? [from-.6-edge,from-.6,from-edge,from] : []),from+TREAD*(SMALL-1)-.6,from+TREAD*(SMALL-1));
  rows.push(END-edge,END,END+1.4,BACK-edge,BACK);
  // Every row has the same columns, or a wall between two of them would lean, and throw a shadow that nothing has.
  const lefts=[-ROCK-edge,-ROCK,-BROAD-edge,-BROAD,-HALF-edge,-HALF,-edge,0,HALF,HALF+edge,BROAD,BROAD+edge,ROCK,ROCK+edge], COLUMNS=lefts.length;
  for (const up of rows) {
    // The side of the horn is in the sun, and would have stripes if this lay just in it.
    for (const left of lefts) { const {x,z}=spot(up,Math.abs(left)<=edge ? left-.08 : left); spots.push(x-MIDDLE.x,rock(up,left)-(holds(up,left) ? .3 : 0),z-MIDDLE.z); }
  }
  for (let j=0;j<rows.length-1;j++) for (let i=0;i<COLUMNS-1;i++) { const a=j*COLUMNS+i, b=a+COLUMNS; faces.push(a,b,a+1, a+1,b,b+1); }
  const shape=new THREE.BufferGeometry();
  shape.setAttribute("position",new THREE.Float32BufferAttribute(spots,3));
  shape.setIndex(faces);
  return shape;
}

// ---- From near and from far ----

/** From here on, a simpler one does. */
const PLAIN=240, PHONE=125;

export function sunstair({group,phone,solid,eyes}: Stage) {
  const near=new THREE.Group(), all=new THREE.Group(), look=skin();
  const [wild,cut]=tower(phone ? .75 : 1.25,phone ? 2 : 4), walls=new THREE.Mesh(mergeGeometries([wild,fallen(phone ? 40 : 90)]),look);
  const tread=new THREE.Mesh(mergeGeometries([cut,steps(phone ? 6 : 8,phone ? .5 : .35)]),smooth());
  tread.receiveShadow=true;
  const plain=mergeGeometries([...tower(.22,1,true)]), mound=hill(), under=new THREE.Mesh(mound,look);
  near.add(walls,tread,tallies(phone),suns(),under);
  const far=new THREE.Mesh(mergeGeometries([plain,steps(1),mound]),look);
  const caster=onlyShadow(new THREE.Mesh(casts(),new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false,side:THREE.DoubleSide})));
  const kites=lookouts(walls);
  all.add(near,far,caster,kites);
  all.position.set(MIDDLE.x,0,MIDDLE.z);
  // Vesper is round. Whoever walks over its east end has the rock in front of them.
  const place=new THREE.Group().add(all), beside=new THREE.Vector3();
  place.name="sunstair";
  group.add(place);
  // The camera only needs to know the shape of it, without the hill.
  const shell=new THREE.Mesh(mergeGeometries([plain,steps(1)]));
  shell.visible=false;
  all.add(shell);
  solid.push(shell);
  const loom=looming(all);
  return (now: Now,middle: number)=>{
    // It comes up behind the rise with every step, as anything does behind a horizon.
    const left=END_OF_WORLD-(now.focus.x-middle), ahead=left<44 && Boolean(over(now.there.marks)?.open);
    place.position.set(ahead ? 2*END_OF_WORLD : 0,ahead ? -34*rise(14,44,left) : 0,0);
    beside.copy(eyes(now.camera)).sub(place.position);
    // How far the rock is on the sunny side, for the sun that this hiker sees. For whoever comes over the end of the world it is not up yet.
    const {meters,high,day}=daylight(now,middle), there=weather(now,MIDDLE.x-middle), own=ahead ? meters+beside.x-MIDDLE.x : there.meters, away=toRock(beside.x,beside.z);
    steep.value=Math.tan(lightHigh(high));
    shaded.value=Math.tan(lightHigh(sunHigh(ahead ? own : there.sun)));
    // By day the sky behind it is brighter than any edge.
    crown.value.copy(sunColor(own)).multiply(EMBER).multiplyScalar((2.2-2.1*rise(-60,60,meters))*rise(60,140,away)*(1-day));
    near.visible=away<(phone ? PHONE : PLAIN);
    thin.value=1-.6*rise(40,100,away);
    far.visible=!near.visible;
    under.visible=away>90;
    caster.visible=away<130;
    kites.visible=away<95;
    share.value=loom(beside);
  };
}
