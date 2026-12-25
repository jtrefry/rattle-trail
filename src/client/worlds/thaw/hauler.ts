// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The Haulers: two hills of wool with a trunk at one end. They walk over the
// lake all winter on one line, and that line is the safe one, so their
// footprints stay on it to be walked in. In summer they stand in the grass and
// look as if they had lost something.
//
// All of the wool is one shape: a few hundred locks, each a strip that hangs
// from its root, with the ones above lying over the ones below.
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
interface Lock { x: number; y: number; z: number; /** Which way is out of the skin. */ nx: number; ny: number; nz: number; long: number; wide: number; seed: number; /** From dark, over rust, to pale. */ tone: number }

/** All these locks as one shape. `loose` is how freely a point of it hangs. */
function wool(locks: Lock[]): THREE.BufferGeometry {
  const ROWS=phone ? 3 : 4, spots: number[]=[], ways: number[]=[], shades: number[]=[], loose: number[]=[], faces: number[]=[];
  const out=new THREE.Vector3(), down=new THREE.Vector3(), side=new THREE.Vector3(), at=new THREE.Vector3(), root=new THREE.Color(), tip=new THREE.Color(), shade=new THREE.Color();
  for (const {x,y,z,nx,ny,nz,long,wide,seed,tone} of locks) {
    out.set(nx,ny,nz).normalize();
    // Down, along the skin. On top of the back it falls to one side or the other.
    down.set(speck(seed,1)<.5 ? -.3 : .3,-1,-.35).addScaledVector(out,out.y).normalize();
    side.crossVectors(down,out).normalize();
    root.copy(DARK).lerp(RUST,rise(0,.5,tone)).lerp(STRAW,.75*rise(.55,1,tone)).multiplyScalar(.55+.25*speck(seed,2));
    tip.copy(DARK).lerp(RUST,rise(-.25,.35,tone)).lerp(STRAW,rise(.35,.8,tone)).lerp(CREAM,.7*rise(.8,1.1,tone)).multiplyScalar(.85+.35*speck(seed,3));
    const first=spots.length/3, kink=6.3*speck(seed,4);
    for (let row=0;row<=ROWS;row++) {
      const t=row/ROWS, half=wide*(1-.86*t**1.6)*(row ? 1 : .7), lift=.035+.2*long*Math.sin(Math.min(1.5,t*2.1))*(1-.5*t);
      // Once it hangs free it hangs straight down.
      at.set(x,y,z).addScaledVector(down,long*t*(1-.45*t)).addScaledVector(out,lift);
      at.y-=long*.45*t*t;
      at.addScaledVector(side,.09*long*Math.sin(t*4.4+kink)*t);
      for (const k of [-1,1]) {
        spots.push(at.x+side.x*half*k,at.y+side.y*half*k,at.z+side.z*half*k);
        ways.push(out.x*.8+side.x*.45*k,out.y*.8+.35,out.z*.8+side.z*.45*k);
        shade.copy(root).lerp(tip,t).multiplyScalar(k>0 ? 1.08 : .9);
        shades.push(shade.r,shade.g,shade.b);
        loose.push(t*t*long);
      }
      if (row) { const b=first+2*row; faces.push(b-2,b-1,b, b-1,b+1,b); }
    }
  }
  const shape=new THREE.BufferGeometry();
  shape.setAttribute("position",new THREE.Float32BufferAttribute(spots,3));
  shape.setAttribute("normal",new THREE.Float32BufferAttribute(ways,3));
  shape.setAttribute("color",new THREE.Float32BufferAttribute(shades,3));
  shape.setAttribute("loose",new THREE.Float32BufferAttribute(loose,1));
  shape.setIndex(faces);
  return shape;
}

/** Wool that swings when whoever wears it walks. */
function woolly(swing: { value: number }) {
  const look=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95,side:THREE.DoubleSide});
  look.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{time:season.time,swing});
    shader.vertexShader="attribute float loose; uniform float time, swing;\n"+shader.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
      transformed.x+=loose*(.05*sin(time*1.1+position.z*1.7+position.y*2.)+.13*sin(swing+position.z*.9));
      transformed.z+=loose*(.04*sin(time*.8+position.x*2.1)+.09*sin(swing*2.+position.x*1.3));`);
    // Both sides of a lock are lit from outside.
    // A little of the sun comes through it.
    shader.fragmentShader=shader.fragmentShader.replace("#include <emissivemap_fragment>","#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*.16;").replace("float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;","float faceDirection = 1.0;");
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
  const locks: Lock[]=[], many=phone ? 620 : 2600;
  for (let i=0;i<many;i++) {
    // Thicker low down, where it hangs longest: a skirt that brushes the snow.
    const s=.04+.94*speck(i,11), turn=(speck(i,12)<.5 ? -1 : 1)*Math.PI*(speck(i,13)**.8)*.86, spot=bodyAt(s,turn), low=rise(.25,.8,Math.abs(turn)/Math.PI);
    const pale=1-low+.24*noise(spot.z*2.2,turn*2)+.16*rise(.4,.75,s)*(1-low);
    locks.push({...spot,long:.34+.92*low*(.6+.7*speck(i,15)),wide:(phone ? .1 : .052)*(.7+.8*speck(i,16)),seed:i,tone:.92*pale-.05});
  }
  return locks;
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
  for (let i=0;i<(phone ? 24 : 60);i++) { const x=.34*(2*speck(i,31)-1); locks.push({x,y:-.38,z:.18+.3*speck(i,32),nx:x*2,ny:-.2,nz:.4,long:.5+.5*speck(i,33),wide:.05,seed:i+1400,tone:.2+.3*speck(i,34)}); }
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
      const t=i/RINGS, wide=(.2-.115*t**.8)*(1+.05*Math.sin(i*2.6)), cos=Math.cos(pitch), sin=Math.sin(pitch);
      for (let k=0;k<=ROUND;k++) { const a=2*Math.PI*k/ROUND, u=Math.cos(a)*wide, v=Math.sin(a)*wide*.92; spots.setXYZ(i*(ROUND+1)+k,x+u*Math.cos(turn)-v*Math.sin(turn)*sin,y+v*sin,z+v*cos-u*Math.sin(turn)*.6); }
      tip.set(x,y,z);
      // `pitch` 0 hangs down, a quarter turn is straight ahead.
      x+=LONG*Math.sin(turn); y-=LONG*Math.cos(pitch)*Math.cos(turn); z+=LONG*Math.sin(pitch);
      pitch+=-.075*(1-reach)+curl*.36*t-.02*reach;
      turn+=aside*.12*(1-t*.4);
    }
    spots.needsUpdate=true;
    shape.computeVertexNormals();
  }};
}

// ---- The whole animal ----

/** How far it goes with one step of each foot, and for how much of that a foot stands. */
const STRIDE=2, STANDS=.68;
/** Where each foot stands, and when in the round it is its turn. */
const FEET=[[-.52,1.02,0],[.52,1.02,.5],[-.55,-1.08,.75],[.55,-1.08,.25]] as const;

export function hauler(): Creature {
  const object=new THREE.Group(), body=new THREE.Group(), head=new THREE.Group(), swing={value:0}, fleece=woolly(swing), dark=matte(0x5a3a24,{roughness:1}), skin=matte(0x6d5648,{roughness:.85}), coat=coatOf(), horn=matte(0xe4d6b8,{roughness:.38});
  put(body,hide(),dark);
  const tail=Array.from({length:14},(_,i)=>({x:.05*(speck(i,1)-.5),y:1.98-.02*i,z:-1.98,nx:speck(i,2)-.5,ny:.1,nz:-1,long:.8,wide:.045,seed:i+1700,tone:.5}));
  const fell=put(body,wool([...locksOf(),...tail]),fleece);
  fell.castShadow=false;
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
    if (!phone) put(leg,wool(Array.from({length:34},(_,i)=>{ const a=2*Math.PI*speck(i,1); return {x:.25*Math.sin(a),y:-.25-.75*speck(i,2),z:.25*Math.cos(a),nx:Math.sin(a),ny:.2,nz:Math.cos(a),long:.42,wide:.06,seed:i+1800,tone:.18+.25*speck(i,3)}; })),fleece).castShadow=false;
    // A wide round foot, so that a hill can walk on snow.
    const foot=new THREE.Group();
    put(foot,new THREE.CylinderGeometry(.25,.31,.17,16),matte(0x4a382c),0,.085,.02);
    for (const a of [-.62,-.2,.2,.62]) put(foot,new THREE.SphereGeometry(.065,8,6).scale(1,.9,.55),horn,.29*Math.sin(a),.06,.02+.29*Math.cos(a));
    whole(foot,coat).castShadow=!phone;
    leg.add(foot);
    object.add(leg);
    return {leg,foot,x,z,turn};
  });

  let walked=0, listens=0;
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
    body.rotation.z=.028*sway*goes;
    legs.forEach(({leg,foot,x,z,turn})=>{
      const round=(((walked+turn)%1)+1)%1, down=round<STANDS, across=STRIDE*STANDS;
      const ahead=goes*(down ? across*(.5-round/STANDS) : across*(rise(STANDS,1,round)-.5)), lift=down ? 0 : .24*goes*Math.sin(Math.PI*(round-STANDS)/(1-STANDS)), tall=1.42-lift;
      const angle=Math.atan2(ahead,tall), long=Math.hypot(ahead,tall)/1.42;
      leg.position.set(x,1.42+body.position.y*.5,z);
      leg.rotation.x=-angle;
      leg.scale.y=long;
      foot.position.y=-1.42;
      foot.rotation.x=angle;
      foot.scale.y=1/long;
    });
    // It pushes the snow aside, first to the one side, and then to the other. It may also be looking for something.
    const away=object.worldToLocal(near.copy(focus)), close=(1-rise(4.5,7.5,Math.hypot(away.x,away.z-2.4)))*(1-listens), to=THREE.MathUtils.clamp(Math.atan2(away.x,away.z-1.9),-1.1,1.1);
    const seeks=(1-close)*(1-listens), side=Math.sin(time*.55);
    head.rotation.y=.42*side*seeks+.55*to*close+.35*Math.sin(time*.9)*listens;
    head.rotation.x=.16+.06*Math.sin(time*1.1)-.1*close-.4*listens;
    head.rotation.z=.05*side*seeks;
    // Whoever walks beside it is smelled, politely.
    const sniff=close*(.6+.4*Math.sin(time*2.3));
    nose.bend(.12+.25*Math.sin(time*.7)*seeks+.35*close+.95*listens,.8*Math.sin(time*.55+.6)*seeks+1.5*to*close,.55*close+.12*sniff+.35*listens);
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
  const STEP=STRIDE/2, breath=steam(group,16), tips=LINES.map(()=>new THREE.Vector3()), were=LINES.map(()=>new THREE.Vector3(0,0,1));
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
    // Each has its own breath, and it hangs in the air behind them.
    LINES.forEach((_,which)=>{ const [x,z]=there.creatures[which] ?? [0,0]; const tip=tips[which]!, was=were[which]!; const dx=x-tip.x, dz=z-tip.z; if (Math.hypot(dx,dz)>.002) was.lerp(new THREE.Vector3(dx,0,dz).normalize(),.05).normalize(); tip.set(x,height(x,z),z); });
    breath.cloud.visible=season.snow.value>.5 && tips.some(tip=>Math.hypot(tip.x-focus.x,tip.z-focus.z)<70);
    if (breath.cloud.visible) breath.each((i,set)=>{
      const which=i%LINES.length, tip=tips[which]!, way=were[which]!, t=((time*.24+which*.5+(i>>1)*.03)%1);
      if (t>.62) return;
      set(tip.x+way.x*(3.1+1.1*t)+.25*Math.sin(i*2.4)*t,tip.y+1.35+.9*t+.2*speck(i,2),tip.z+way.z*(3.1+1.1*t)+.25*Math.cos(i*2.4)*t,.22+1.2*t,.17*rise(0,.08,t)*(1-t/.62));
    });
    // It hums on every breath, and one feels it before one hears it.
    rumble-=dt;
    if (rumble<0) {
      rumble=4.17;
      const close=Math.max(...tips.map(tip=>1-rise(5,26,Math.hypot(tip.x-focus.x,tip.z-focus.z))));
      if (close>0) { sound.tone(62,1.9,.09*close,"sine",55); sound.tone(93,1.6,.03*close,"triangle",86,.12); sound.rustle(1.1,.04*close,420,.2); }
    }
  };
}
