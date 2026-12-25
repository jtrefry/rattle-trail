// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The Haulers: two hills of wool with a trunk at one end. They walk over the
// lake all winter on one line, and that line is the safe one, so their
// footprints stay on it to be walked in. In summer they stand in the grass and
// look as if they had lost something.
//
// All of the wool is one shape: a few thousand locks, each a strip that hangs
// from its root, with the ones above lying over the ones below. Whoever walks in
// a Hauler's footprints looks at the back of it for a minute or two. So most of
// what moves is there: the tail, the skirt, the snow in it, and its old breath.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { noise, rise, speck } from "../painter.ts";
import type { Creature, Now, Stage } from "../painter.ts";
import { limb, lump, matte, put } from "../props.ts";
import { playing } from "../scene.ts";
import { grows, isFrozen, lakeward, phone, season, X } from "./seasons.ts";
import { steam } from "./steam.ts";
import { coatOf, whole } from "./whole.ts";

// ---- Wool ----

const DARK=new THREE.Color(0x55341f), RUST=new THREE.Color(0x9a5a30), STRAW=new THREE.Color(0xc79a63), CREAM=new THREE.Color(0xe6cfa6);
interface Lock { x: number; y: number; z: number; /** Which way is out of the skin. */ nx: number; ny: number; nz: number; long: number; wide: number; seed: number; /** From dark, over rust, to pale. */ tone: number;
  /** How white its end turns in winter. */ rime?: number;
  /** A lump that hangs in its end, and how thick: snow in winter, and a burr in summer. */ lump?: number;
  /** How freely its root hangs already. */ hangs?: number }

const BURR=new THREE.Color(0x6f6238), ROUND_ONE=new THREE.IcosahedronGeometry(1,phone ? 0 : 1);

/** All these locks as one shape. `loose` is how freely a point of it hangs, and `rime` how much snow sticks to it.
 * `strand` counts the hairs across a lock, and how far down it is: a strip as wide as a hand is drawn as four bundles of hair. */
function wool(locks: Lock[]): THREE.BufferGeometry {
  const ROWS=phone ? 3 : 4, spots: number[]=[], ways: number[]=[], shades: number[]=[], loose: number[]=[], rimes: number[]=[], strands: number[]=[], faces: number[]=[], ball=ROUND_ONE.attributes.position!;
  const out=new THREE.Vector3(), down=new THREE.Vector3(), side=new THREE.Vector3(), at=new THREE.Vector3(), root=new THREE.Color(), tip=new THREE.Color(), shade=new THREE.Color();
  for (const {x,y,z,nx,ny,nz,long,wide,seed,tone,rime=0,lump=0,hangs=0} of locks) {
    out.set(nx,ny,nz).normalize();
    // Down, along the skin. On top of the back it falls to one side or the other.
    down.set(speck(seed,1)<.5 ? -.3 : .3,-1,-.35).addScaledVector(out,Math.max(0,out.y)).normalize();
    side.crossVectors(down,out).normalize();
    root.copy(DARK).lerp(RUST,rise(0,.5,tone)).lerp(STRAW,.75*rise(.55,1,tone)).multiplyScalar(.55+.25*speck(seed,2));
    tip.copy(DARK).lerp(RUST,rise(-.25,.35,tone)).lerp(STRAW,rise(.35,.8,tone)).lerp(CREAM,.7*rise(.8,1.1,tone)).multiplyScalar(.85+.35*speck(seed,3));
    const first=spots.length/3, kink=6.3*speck(seed,4);
    for (let row=0;row<=ROWS;row++) {
      const t=row/ROWS, half=wide*(1-.95*t**1.4)*(row ? 1 : .7), lift=.035+.2*long*Math.sin(Math.min(1.5,t*2.1))*(1-.5*t);
      // Once it hangs free it hangs straight down.
      at.set(x,y,z).addScaledVector(down,long*t*(1-.45*t)).addScaledVector(out,lift);
      at.y-=long*.45*t*t;
      at.addScaledVector(side,.09*long*Math.sin(t*4.4+kink)*t);
      for (const k of [-1,1]) {
        spots.push(at.x+side.x*half*k,at.y+side.y*half*k,at.z+side.z*half*k);
        ways.push(out.x*.8+side.x*.45*k,out.y*.8+.35,out.z*.8+side.z*.45*k);
        shade.copy(root).lerp(tip,t).multiplyScalar(k>0 ? 1.08 : .9);
        shades.push(shade.r,shade.g,shade.b);
        loose.push(hangs+t*t*long);
        rimes.push(rime*rise(.3,1,t));
        strands.push(seed%400*24+(k>0 ? Math.max(2,Math.round(wide*80)) : 0),t);
      }
      if (row) { const b=first+2*row; faces.push(b-2,b-1,b, b-1,b+1,b); }
    }
    if (lump) for (let i=0;i<ball.count;i++) {
      if (i%3===0) { const next=spots.length/3; faces.push(next,next+1,next+2); }
      const bx=ball.getX(i), by=ball.getY(i), bz=ball.getZ(i), thick=lump*(1+.25*noise(bx*2+seed,by*2+bz));
      spots.push(at.x+bx*thick,at.y+.1*long+by*thick,at.z+bz*thick);
      ways.push(bx,by,bz);
      shades.push(BURR.r,BURR.g,BURR.b);
      loose.push(hangs+.8*long);
      // The snow is on top of it.
      rimes.push(.62+.38*by);
      strands.push(.5,0);
    }
  }
  const shape=new THREE.BufferGeometry();
  shape.setAttribute("position",new THREE.Float32BufferAttribute(spots,3));
  shape.setAttribute("normal",new THREE.Float32BufferAttribute(ways,3));
  shape.setAttribute("color",new THREE.Float32BufferAttribute(shades,3));
  shape.setAttribute("loose",new THREE.Float32BufferAttribute(loose,1));
  shape.setAttribute("rime",new THREE.Float32BufferAttribute(rimes,1));
  shape.setAttribute("strand",new THREE.Float32BufferAttribute(strands,2));
  shape.setIndex(faces);
  return shape;
}

/** Wool that swings when whoever wears it walks. It swings from the root down, so its end is always a little late. `flung` is for a tail. */
function woolly(swing: { value: number },flung={value:0}) {
  const look=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95,side:THREE.DoubleSide});
  look.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{time:season.time,snow:season.snow,swing,flung});
    shader.vertexShader="attribute float loose, rime; attribute vec2 strand; uniform float time, snow, swing, flung; varying float rimed; varying vec2 hairs;\n"+shader.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
      rimed=rime*snow; hairs=strand;
      transformed.x+=loose*(.05*sin(time*1.1+position.z*1.7+position.y*2.)+.15*sin(swing-loose*1.5+position.z*.4)+flung);
      transformed.z+=loose*(.04*sin(time*.8+position.x*2.1)+.1*sin(swing*2.-loose*1.4+position.x*1.3));
      transformed.y+=loose*(.04*sin(swing*2.+position.x*2.)+.35*flung*flung);`);
    shader.fragmentShader="varying float rimed; varying vec2 hairs;\nfloat chance(float n){ return fract(sin(n*78.233)*4375.85); }\n"+shader.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
      // Every bundle of hair ends where it likes, in a point. From far away there is only the lock.
      float nth=floor(hairs.x), across=abs(fract(hairs.x)-.5)*2., close=1.-smoothstep(.10,.26,fwidth(hairs.x)), ends=.58+.42*chance(nth);
      if (close>.05 && across>1.02-close*smoothstep(ends-.4,ends,hairs.y)) discard;
      diffuseColor.rgb*=mix(1.,(.68+.5*chance(nth+.5))*(1.12-.34*across*across),close);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.90,.94,1.),smoothstep(.12,.75,rimed+close*.5*(chance(nth+.25)-.5)*step(.05,rimed)));`)
    // Both sides of a lock are lit from outside, and a little of the sun comes through it.
      .replace("#include <emissivemap_fragment>","#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*.16;").replace("float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;","float faceDirection = 1.0;");
  };
  look.customProgramCacheKey=()=>"woolly";
  return look;
}

/** From the tail to the neck: how far along, how high, and how thick up and across. */
const BODY=[[-1.98,1.75,.12,.1],[-1.86,1.78,.5,.46],[-1.5,1.84,.84,.8],[-.8,1.9,1,1],[-.1,2,1.07,1.04],[.55,2.22,1.16,1],[1.1,2.44,1.12,.86],[1.55,2.4,.86,.66],[1.85,2.28,.46,.4]] as const;
function bodyAt(s: number,turn: number) {
  const at=THREE.MathUtils.clamp(s,0,.9999)*(BODY.length-1), i=Math.floor(at), f=at-i, a=BODY[i]!, b=BODY[i+1]!, mix=(k: 0 | 1 | 2 | 3)=>a[k]+(b[k]-a[k])*f*f*(3-2*f);
  const x=Math.sin(turn), y=Math.cos(turn), high=mix(2), wide=mix(3);
  return {x:x*wide,y:mix(1)+y*high,z:a[0]+(b[0]-a[0])*f,nx:x/wide,ny:y/high,nz:-(b[2]-a[2])/(b[0]-a[0])*.7};
}

/** A skin under the wool, dark, so that no light comes through between two locks. */
function hide() {
  const ALONG=22, ROUND=20, spots: number[]=[], faces: number[]=[];
  for (let i=0;i<=ALONG;i++) for (let k=0;k<=ROUND;k++) {
    const {x,y,z}=bodyAt(i/ALONG,2*Math.PI*k/ROUND);
    spots.push(x,y,z);
    if (i && k) { const b=i*(ROUND+1)+k, a=b-1, d=b-ROUND-1, c=d-1; faces.push(c,a,d, a,b,d); }
  }
  const shape=new THREE.BufferGeometry();
  shape.setAttribute("position",new THREE.Float32BufferAttribute(spots,3));
  shape.setIndex(faces);
  shape.computeVertexNormals();
  return shape;
}

/** What has snowed on it: thick along the back, and gone where the sides get steep. */
function load() {
  const ALONG=26, ROUND=12, spots: number[]=[], faces: number[]=[];
  for (let i=0;i<=ALONG;i++) for (let k=0;k<=ROUND;k++) {
    const s=.13+.74*i/ALONG, u=2*k/ROUND-1, {x,y,z,nx,ny,nz}=bodyAt(s,(.95+.3*noise(i*.5,3))*u), edge=Math.max(Math.abs(u),Math.abs(2*i/ALONG-1)), far=Math.hypot(nx,ny,nz);
    const thick=(.27+.11*noise(i*.33,k*.5))*(1-rise(.35,1,edge))-.05*rise(.8,1,edge)+.03;
    spots.push(x+nx/far*thick,y+ny/far*thick-2.7,z+nz/far*thick);
    if (i && k) { const b=i*(ROUND+1)+k, a=b-1, d=b-ROUND-1, c=d-1; faces.push(c,a,d, a,b,d); }
  }
  const shape=new THREE.BufferGeometry();
  shape.setAttribute("position",new THREE.Float32BufferAttribute(spots,3));
  shape.setIndex(faces);
  shape.computeVertexNormals();
  return shape;
}

function locksOf(): Lock[] {
  const locks: Lock[]=[], many=phone ? 620 : 2600, behind=phone ? 130 : 520;
  for (let i=0;i<many+behind;i++) {
    // Thicker low down, where it hangs longest: a skirt that brushes the snow. And thickest behind, where people walk.
    const rear=i>=many, s=rear ? .004+.17*speck(i,11) : .04+.94*speck(i,11), turn=(speck(i,12)<.5 ? -1 : 1)*Math.PI*(speck(i,13)**(rear ? .7 : .8))*(rear ? 1 : .86), spot=bodyAt(s,turn), low=rise(.25,.8,Math.abs(turn)/Math.PI);
    const pale=1-low+.24*noise(spot.z*2.2,turn*2)+.16*rise(.4,.75,s)*(1-low), snowy=speck(i,17);
    locks.push({...spot,long:.42+.84*low*(.6+.7*speck(i,15)),wide:(phone ? .1 : .052)*(.7+.8*speck(i,16))*(.62+.38*low),seed:i,tone:.92*pale-.05,
      // Snow sticks to the ends that brush it, and to what slides off its back.
      rime:low>.5 ? .95*Math.sqrt(snowy) : .5*(1-low)*rise(.4,1,snowy),
      lump:low>.7 && speck(i,18)<(rear ? .11 : phone ? .04 : .025) ? .017+.03*speck(i,19)**2 : 0});
  }
  return locks;
}
/** A tail as long as an arm, and a tuft at the end of it as wide as a broom. */
function tailLocks(): Lock[] {
  return Array.from({length:phone ? 54 : 170},(_,i)=>{
    const tuft=i%3===0, h=tuft ? .74+.1*speck(i,1) : .78*speck(i,2), a=6.3*speck(i,3), nx=Math.sin(a), nz=Math.cos(a), thick=.075-.035*h;
    return {x:thick*nx,y:-h,z:-.1-.13*Math.sin(2.6*h)+thick*nz,nx,ny:tuft ? -.5 : .1,nz,long:tuft ? .5+.22*speck(i,4) : .3,wide:(phone ? .045 : .022)*(tuft ? 1 : .85),seed:i+1700,tone:tuft ? .62+.3*speck(i,5) : .3+.2*speck(i,5),rime:tuft ? .8*speck(i,6) : 0,hangs:.8*h*h};
  });
}
/** On a head it lies all round, falls over the eyes, and ends in a beard. */
function mane(): Lock[] {
  const locks: Lock[]=[];
  const many=phone ? 130 : 330;
  for (let i=0;i<many;i++) {
    const turn=2*Math.PI*speck(i,21), up=speck(i,22), nx=Math.sin(turn)*(1-.3*up), nz=Math.cos(turn), y=.55*up-.1, front=rise(.45,.95,nz);
    // The face is bare, but for a fringe.
    if (front>.5 && up<.62) continue;
    locks.push({x:.44*nx,y:y+.05,z:.1+.42*nz,nx,ny:.35+up,nz,long:(front>.5 ? .3 : .42+.5*(1-up))*(.8+.4*speck(i,23)),wide:(phone ? .08 : .05)*(.8+.5*speck(i,24)),seed:i+900,tone:.35+.6*up});
  }
  for (let i=0;i<(phone ? 24 : 60);i++) { const x=.34*(2*speck(i,31)-1); locks.push({x,y:-.38,z:.18+.3*speck(i,32),nx:x*2,ny:-.2,nz:.4,long:.5+.5*speck(i,33),wide:.05,seed:i+1400,tone:.2+.3*speck(i,34),rime:.8*speck(i,35)}); }
  for (const side of [-1,1]) for (let i=0;i<(phone ? 8 : 18);i++) locks.push({x:side*(.42+.24*speck(i,41)),y:.3-.08*speck(i,42),z:-.02+.12*speck(i,43),nx:side,ny:.6,nz:.2,long:.34,wide:.045,seed:i+1500,tone:.75});
  return locks;
}

// ---- A trunk ----

/** A tube that is bent again for every frame. */
function trunk(skin: THREE.Material) {
  const RINGS=13, ROUND=9, spots=new THREE.BufferAttribute(new Float32Array(3*(RINGS+1)*(ROUND+1)),3), faces: number[]=[], shape=new THREE.BufferGeometry();
  for (let i=1;i<=RINGS;i++) for (let k=1;k<=ROUND;k++) { const b=i*(ROUND+1)+k, a=b-1, d=b-ROUND-1, c=d-1; faces.push(c,d,a, d,b,a); }
  shape.setAttribute("position",spots);
  shape.setIndex(faces);
  const mesh=new THREE.Mesh(shape,skin), tip=new THREE.Vector3();
  mesh.castShadow=!phone;
  mesh.frustumCulled=false;
  /** `curl` rolls it forward and up, `aside` lets it swing, and `reach` holds it out. */
  return {mesh,tip,bend(curl: number,aside: number,reach: number) {
    let x=0, y=-.12, z=.52, pitch=.55+.5*reach, turn=0;
    const LONG=1.62/RINGS;
    for (let i=0;i<=RINGS;i++) {
      const t=i/RINGS, last=i>=RINGS-1, wide=i===RINGS ? .012 : (.2-.115*t**.8)*(1+.05*Math.sin(i*2.6)), cos=Math.cos(pitch), sin=Math.sin(pitch);
      for (let k=0;k<=ROUND;k++) { const a=2*Math.PI*k/ROUND, u=Math.cos(a)*wide, v=Math.sin(a)*wide*.92; spots.setXYZ(i*(ROUND+1)+k,x+u*Math.cos(turn)-v*Math.sin(turn)*sin,y+v*sin,z+v*cos-u*Math.sin(turn)*.6); }
      tip.set(x,y,z);
      // `pitch` 0 hangs down, a quarter turn is straight ahead.
      // The last piece only closes it.
      const goes=last ? .022 : LONG;
      x+=goes*Math.sin(turn); y-=goes*Math.cos(pitch)*Math.cos(turn); z+=goes*Math.sin(pitch);
      pitch+=-.075*(1-reach)+curl*.36*t-.02*reach;
      turn+=aside*.12*(1-t*.4);
    }
    spots.needsUpdate=true;
    shape.computeVertexNormals();
  }};
}

// ---- The whole animal ----

/** Seconds since this one last hit out with its tail. */
const flicks=(which: number,time: number)=>(time+which*4.3+94)%9.4;
/** How many have been made, so that each has a time of its own. */
let made=0;
/** How far it goes with one step of each foot, and for how much of that a foot stands. */
const STRIDE=2, STANDS=.68;
/** Where each foot stands, and when in the round it is its turn. */
const FEET=[[-.52,1.02,0],[.52,1.02,.5],[-.55,-1.08,.75],[.55,-1.08,.25]] as const;

export function hauler(): Creature {
  const object=new THREE.Group(), body=new THREE.Group(), head=new THREE.Group(), swing={value:0}, fleece=woolly(swing), dark=matte(0x5a3a24,{roughness:1}), skin=matte(0x6d5648,{roughness:.85}), coat=coatOf(), horn=matte(0xe4d6b8,{roughness:.38});
  put(body,hide(),dark);
  put(body,wool(locksOf()),fleece).castShadow=false;
  const tail=new THREE.Group(), flung={value:0};
  put(tail,wool(tailLocks()),woolly(swing,flung)).castShadow=false;
  tail.position.set(0,2,-1.9);
  body.add(tail);
  // Snow stays on its back, because its wool lets no warmth out.
  put(body,load(),grows(season.snow,{color:0xf3f8fd}),0,2.7,0).castShadow=false;

  // The head: a high dome, a bare face, two small eyes that have seen forty winters, and no glasses.
  put(head,lump(.5,64,.05,4).scale(.92,1.02,.98),dark,0,.12,.08);
  put(head,lump(.36,65,.04,4).scale(.95,1.05,.9),skin,0,-.06,.36);
  for (const side of [-1,1]) {
    put(head,new THREE.SphereGeometry(.062,14,10),matte(0x1b120c,{roughness:.06}),side*.265,.075,.565);
    put(head,new THREE.SphereGeometry(.016,8,6),matte(0xffffff,{emissive:0xffffff,emissiveIntensity:.7}),side*.255,.105,.618);
    put(head,new THREE.SphereGeometry(.082,14,7,0,2*Math.PI,0,Math.PI*.42),skin,side*.265,.085,.56).rotation.set(.5,0,-side*.25);
    // Flat and wide at the end, like two shovels: that is how it gets at the grass.
    const curve=[[.2,-.22,.42],[.42,-.6,.62],[.56,-1.06,.92],[.55,-1.3,1.32],[.42,-1.26,1.62]] as const;
    const tusk=limb(curve.map(([x,y,z])=>[side*x,y,z] as [number, number, number]),.105,.1,10,18), at=tusk.attributes.position!;
    for (let i=0;i<at.count;i++) { const z=at.getZ(i), flat=rise(.9,1.4,z), mid=-1.28; at.setY(i,at.getY(i)+(at.getY(i)-mid)*-.45*flat); at.setX(i,at.getX(i)+(at.getX(i)-side*.5)*1.3*flat*(1-rise(1.45,1.72,z))); }
    tusk.computeVertexNormals();
    put(head,tusk,horn);
  }
  whole(head,coat);
  put(head,wool(mane()),fleece).castShadow=false;
  const ears=[-1,1].map(side=>{ const ear=new THREE.Group(); put(ear,lump(.2,68,.05,3).scale(1,.72,.3),dark,side*.16,0,0); put(ear,lump(.13,68,.05,2).scale(1,.7,.2),matte(0xa8806a),side*.17,-.01,.045); whole(ear,coat).castShadow=!phone; ear.position.set(side*.42,.26,.02); head.add(ear); return {ear,side}; });
  const nose=trunk(skin);
  head.add(nose.mesh);
  head.position.set(0,2.42,1.92);
  body.add(head);
  object.add(body);

  const legs=FEET.map(([x,z,turn])=>{
    const leg=new THREE.Group(), front=z>0;
    put(leg,new THREE.CylinderGeometry(front ? .27 : .3,.215,1.36,12,3),dark,0,-.7,0);
    // On a phone the skirt hides the rest of it.
    if (!phone) put(leg,wool(Array.from({length:34},(_,i)=>{ const a=2*Math.PI*speck(i,1); return {x:.25*Math.sin(a),y:-.25-.75*speck(i,2),z:.25*Math.cos(a),nx:Math.sin(a),ny:.2,nz:Math.cos(a),long:.42,wide:.06,seed:i+1800,tone:.18+.25*speck(i,3),rime:.9*speck(i,4)}; })),fleece).castShadow=false;
    // A wide round foot, so that a hill can walk on snow.
    const foot=new THREE.Group();
    put(foot,new THREE.CylinderGeometry(.25,.31,.17,16),matte(0x4a382c),0,.085,.02);
    for (const a of [-.62,-.2,.2,.62]) put(foot,new THREE.SphereGeometry(.065,8,6).scale(1,.9,.55),horn,.29*Math.sin(a),.06,.02+.29*Math.cos(a));
    whole(foot,coat).castShadow=!phone;
    leg.add(foot);
    object.add(leg);
    return {leg,foot,x,z,turn};
  });

  const which=made++%LINES.length;
  let walked=0, listens=0, hung=0;
  const near=new THREE.Vector3(), last=new THREE.Vector3(NaN);
  return {object,tail:undefined,move(now,pace) {
    const {time,dt,focus}=now, scene=playing(now,"hauler-3"), hears=scene ? scene.through("listens",1.5)*scene.ending(2.5) : 0;
    // By the ground it has covered, so that no foot ever slides.
    const went=Number.isFinite(last.x) ? Math.min(.5,Math.hypot(object.position.x-last.x,object.position.z-last.z)) : 0;
    last.copy(object.position);
    walked+=went/STRIDE;
    listens+=(hears-listens)*Math.min(1,dt*3);
    swing.value=walked*2*Math.PI;
    const goes=Math.min(1,pace/.35), sway=Math.sin(walked*2*Math.PI);
    body.position.y=.03*Math.cos(walked*4*Math.PI)*goes+.018*Math.sin(time*1.1);
    body.rotation.z=.04*sway*goes;
    body.rotation.y=.035*Math.cos(walked*2*Math.PI)*goes;
    // The tail comes along a little later than the rest, and now and then it hits the snow off its back.
    const since=flicks(which,time), hit=since<2.5 ? 1.15*Math.exp(-1.5*since)*Math.sin(6.5*since) : 0, hangs=.24*Math.sin(walked*2*Math.PI-.7)*goes+.05*Math.sin(time*.9+which)+hit;
    flung.value+=(THREE.MathUtils.clamp(-.14*(hangs-hung)/Math.max(.008,dt),-.55,.55)-flung.value)*Math.min(1,dt*9);
    hung=hangs;
    tail.rotation.set(-.12-.35*Math.abs(hit),0,hangs);
    legs.forEach(({leg,foot,x,z,turn})=>{
      const round=(((walked+turn)%1)+1)%1, down=round<STANDS, across=STRIDE*STANDS;
      const ahead=goes*(down ? across*(.5-round/STANDS) : across*(rise(STANDS,1,round)-.5)), lift=down ? 0 : .24*goes*Math.sin(Math.PI*(round-STANDS)/(1-STANDS)), tall=1.42-lift;
      const angle=Math.atan2(ahead,tall), long=Math.hypot(ahead,tall)/1.42;
      leg.position.set(x,1.42+body.position.y*.5,z);
      leg.rotation.x=-angle;
      leg.scale.y=long;
      foot.position.y=-1.42;
      // It leaves the ground with the heel first, so whoever is behind it sees the sole.
      foot.rotation.x=angle+(down ? 0 : .6*goes*Math.sin(Math.PI*(round-STANDS)/(1-STANDS)));
      foot.scale.y=1/long;
    });
    // It pushes the snow aside, first to the one side, and then to the other. It may also be looking for something.
    const away=object.worldToLocal(near.copy(focus)), far=Math.hypot(away.x,away.z-2.4), close=(1-rise(4.5,7.5,far))*(1-listens), to=THREE.MathUtils.clamp(Math.atan2(away.x,away.z-1.9),-1.1,1.1);
    const seeks=(1-close)*(1-listens), side=Math.sin(time*.55);
    head.rotation.y=.42*side*seeks+.55*to*close+.35*Math.sin(time*.9)*listens;
    head.rotation.x=.16+.06*Math.sin(time*1.1)-.1*close-.4*listens;
    head.rotation.z=.05*side*seeks;
    // Whoever walks beside it is smelled, politely.
    const sniff=close*(.6+.4*Math.sin(time*2.3)), polite=close*rise(1.9,3.2,far);
    nose.bend(.12+.25*Math.sin(time*.7)*seeks+.35*polite+.5*(close-polite)+.95*listens,.8*Math.sin(time*.55+.6)*seeks+1.5*to*polite,.55*polite+.12*sniff+.35*listens);
    ears.forEach(({ear,side})=>{ ear.rotation.set(0,side*(-.35+1.15*listens),side*(-.25+.12*Math.sin(time*1.7+side)*(1-listens)+.25*listens)); });
    if (!isFrozen()) head.rotation.x+=.28*seeks*rise(-.2,.6,Math.sin(time*.13));
  }};
}

// ---- What they leave behind ----

/** `IN_THE_WAY` in thaw.rt: beds on their line, which they go round. */
const BEDS=[58,66,76,87,202,213,224] as const, WEST=54, EAST=230;
const aside=(x: number)=>Math.max(...BEDS.map(bed=>2.5*Math.exp(-(((x-bed)/2.4)**2))));
const LINES=[-9,-6.9] as const;

/** Their footprints on the winter line, and their breath. */
export function haulerSigns({group,height,sound}: Stage) {
  const each=phone ? 44 : 84, shape=mergeGeometries([new THREE.RingGeometry(.27,.37,14,1).rotateX(-Math.PI/2).translate(0,.022,0),new THREE.CircleGeometry(.275,14).rotateX(-Math.PI/2).translate(0,.008,0)]), shades=new Float32Array(3*shape.attributes.position!.count);
  for (let i=0;i<shades.length/3;i++) { const rim=i<30; shades.set(rim ? [.93,.97,1] : [.52,.66,.80],3*i); }
  shape.setAttribute("color",new THREE.BufferAttribute(shades,3));
  const prints=new THREE.InstancedMesh(shape,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.9,polygonOffset:true,polygonOffsetFactor:-3,transparent:true,opacity:.8,depthWrite:false}),each*LINES.length), place=new THREE.Matrix4(), turned=new THREE.Matrix4();
  prints.frustumCulled=false;
  prints.receiveShadow=true;
  prints.renderOrder=2;
  group.add(prints);
  const STEP=STRIDE/2, tips=LINES.map(()=>new THREE.Vector3()), were=LINES.map(()=>new THREE.Vector3(0,0,1));
  // What they breathe out stays where it was, and they walk on. So it comes past on both sides of them, and whoever follows walks through it.
  const PUFFS=phone ? 11 : 24, FALLS=phone ? 7 : 16, HITS=phone ? 6 : 12, LASTS=10, all=PUFFS+FALLS+HITS;
  const air=steam(group,all*LINES.length), puffs=LINES.map(()=>Array.from({length:PUFFS},()=>({x:0,y:0,z:0,wx:0,wz:1,hand:1,born:-99}))), nexts=LINES.map(()=>({i:0,at:0}));
  let from=NaN, rumble=4;
  return (now: Now)=>{
    const {focus,time,there,dt}=now, across=focus.x-X, near=across>WEST-60 && across<EAST+60 && focus.z>-70 && focus.z<60;
    prints.visible=near && season.snow.value>.6;
    if (prints.visible) {
      const start=Math.max(WEST,STEP*Math.round((across-each*STEP/4)/STEP));
      if (start!==from) {
        from=start;
        LINES.forEach((line,row)=>{ for (let i=0;i<each;i++) {
          // Four feet to each stride, two on each side.
          const x=start+STEP*.5*i, hand=i%2 ? .5 : -.5, gone=x>EAST, z=line-aside(x)+hand+.08*(speck(Math.round(x*2),row)-.5);
          prints.setMatrixAt(row*each+i,place.makeTranslation(x+X,gone ? -90 : height(x+X,z)+(lakeward(x+X,z)<1 ? .03 : .025),z).multiply(turned.makeRotationY(speck(Math.round(x*2),row+3)*6)));
        } });
        prints.instanceMatrix.needsUpdate=true;
      }
    }
    LINES.forEach((_,which)=>{ const [x,z]=there.creatures[which] ?? [0,0]; const tip=tips[which]!, was=were[which]!; const dx=x-tip.x, dz=z-tip.z; if (Math.hypot(dx,dz)>.002) was.lerp(new THREE.Vector3(dx,0,dz).normalize(),.05).normalize(); tip.set(x,height(x,z),z); });
    air.cloud.visible=season.snow.value>.5 && tips.some(tip=>Math.hypot(tip.x-focus.x,tip.z-focus.z)<70);
    if (air.cloud.visible) {
      LINES.forEach((_,which)=>{
        const next=nexts[which]!, tip=tips[which]!, way=were[which]!;
        // Out for a third of each breath.
        if ((time*.24+which*.5)%1<.34 && (time>=next.at || time<next.at-9)) {
          next.at=time+LASTS*.34/PUFFS; next.i=(next.i+1)%PUFFS;
          Object.assign(puffs[which]![next.i]!,{x:tip.x+way.x*3.2,y:tip.y+1.3+.25*speck(next.i,3),z:tip.z+way.z*3.2,wx:way.x,wz:way.z,hand:next.i%2 ? 1 : -1,born:time});
        }
      });
      air.each((i,set)=>{
        const which=Math.floor(i/all), n=i%all, tip=tips[which]!, way=were[which]!;
        if (n<PUFFS) {
          const {x,y,z,wx,wz,hand,born}=puffs[which]![n]!, age=time-born;
          if (age<0 || age>LASTS) return;
          const ahead=.6*(1-Math.exp(-age)), beside=hand*(.15+1.25*(1-Math.exp(-.7*age)))*(.75+.5*speck(n,4));
          set(x+wx*ahead+wz*beside,y+.7*(1-Math.exp(-.3*age))+.06*Math.sin(time+n),z+wz*ahead-wx*beside,.26+1.15*(1-Math.exp(-.35*age)),.2*rise(0,.4,age)*(1-rise(3,LASTS,age)));
          return;
        }
        // Snow that comes off it: a little with every step, and much more when the tail hits it.
        const k=n-PUFFS, hits=k>=FALLS, seed=i*3, t=hits ? (flicks(which,time)-.12-.35*speck(seed,1))/(.9+.5*speck(seed,2)) : (time*(.42+.2*speck(seed,2))+speck(seed,1))%1;
        if (t<=0 || t>=1) return;
        const side=hits ? 1.5*(speck(seed,3)-.5)*(1+t) : (speck(seed,3)<.5 ? -1 : 1)*(.35+.6*speck(seed,4)), back=hits ? -2.2-.5*t*speck(seed,4) : -2.05+1.6*speck(seed,5)**2, top=hits ? 1.75+.35*speck(seed,5) : .75+.7*speck(seed,6);
        set(tip.x+way.x*back+way.z*side,tip.y+top*(1-t*t)+.03,tip.z+way.z*back-way.x*side,(hits ? .09+.28*t : .05+.09*t)*(.7+.6*speck(seed,7)),(hits ? .5 : .55)*Math.sin(Math.PI*Math.sqrt(t))*(1-.5*t));
      });
    }
    // It hums on every breath, and one feels it before one hears it.
    rumble-=dt;
    if (rumble<0) {
      rumble=4.17;
      const close=Math.max(...tips.map(tip=>1-rise(5,26,Math.hypot(tip.x-focus.x,tip.z-focus.z))));
      if (close>0) { sound.tone(62,1.9,.09*close,"sine",55); sound.tone(93,1.6,.03*close,"triangle",86,.12); sound.rustle(1.1,.04*close,420,.2); }
    }
  };
}
