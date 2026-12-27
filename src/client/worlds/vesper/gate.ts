// SPDX-License-Identifier: MIT

// The Furnace Gate: two red pillars, and beyond them only light. The sun stands
// between them for whoever comes up the trail. Past them the air itself is
// bright, so the ground, the footprints, and whoever walks out there all go
// into the light and are gone, and come out of it again on the way back.
import * as THREE from "three";
import { mergeGeometries, mergeVertices, toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";
import { over } from "../../brink.ts";
import { rework } from "../../rework.ts";
import { stony } from "../clad.ts";
import { blaze, veil } from "../haze.ts";
import { hills, noise, rise, speck } from "../painter.ts";
import type { Now, Stage } from "../painter.ts";
import { clad } from "../surfaces.ts";
import { onlyShadow } from "../unseen.ts";
import { HALF } from "./light.ts";
import { looming, truly } from "./looming.ts";
import { asEver } from "./sunrise.ts";

/** The middle between the two, as on the server, and how high they are. */
const GATE={x:6000-590,z:0}, HIGH=26;

const BEDS=[0xa8442c,0xc4583a,0x97382a,0xd06f4a,0x8a3024,0xbb5034].map(one=>new THREE.Color(one)), DUST=new THREE.Color(0xe0a582);

/** One pillar, in beds, the hard ones standing out. The wind has sand in it, so it is thinnest a little above the ground. */
function pillar(which: number,around: number,rows: number) {
  const spots: number[]=[], shades: number[]=[], faces: number[]=[], shade=new THREE.Color(), levels: { y: number; hard: number; tone: number; part: number }[]=[];
  for (let low=-.8,i=0;low<HIGH;i++) {
    const high=Math.min(HIGH,low+.7+1.9*speck(i,which*7+1)), hard=i%2 ? .55+.45*speck(i,which*7+2) : .3*speck(i,which*7+2);
    for (let k=0;k<rows;k++) { const part=rows===1 ? .5 : .03+.94*k/(rows-1); levels.push({y:low+(high-low)*part,hard,tone:Math.floor(6*speck(i,which*7+3)),part}); }
    low=high;
  }
  for (const {y,hard,tone,part} of levels) {
    const t=Math.max(0,y)/HIGH;
    // Broad at the foot, a waist, and a heavy head.
    const wide=2.5+1.1*(1-rise(-.02,.2,t))**1.5+.75*rise(.62,.86,t)-.55*rise(.93,1,t)-.35*rise(.1,.3,t)*(1-rise(.4,.62,t));
    for (let i=0;i<=around;i++) {
      const turn=2*Math.PI*(i%around)/around, x=Math.sin(turn), z=Math.cos(turn);
      const crack=Math.max(0,1-Math.abs(noise(x*2.1+which*5,z*2.1+y*.05))/.15), broken=rise(-.35,.25,noise(x*2.6+tone*3,z*2.6+y*.6+which)), by=.5*(hard-.5)*(hard>.5 ? broken : 1)+.62*hills(x*1.3+which*3,z*1.3+y*.16,3)-.7*crack-(hard<.4 ? .16*Math.sin(Math.PI*part) : 0);
      const out=wide+by;
      spots.push(out*x*.94+.35*noise(y*.12,which),y,out*z*1.06);
      shade.copy(BEDS[tone]!).multiplyScalar((.8+.3*noise(x*3+tone,z*3+y*.4)+.1)*(1-.5*crack));
      if (part>.9) shade.multiplyScalar(.72);
      shade.lerp(DUST,.5*(1-rise(0,2.4,y))).multiplyScalar(.6+.4*rise(-.1,1.5,y));
      shades.push(shade.r,shade.g,shade.b);
    }
  }
  const wide=around+1, last=(levels.length-1)*wide, top=spots.length/3;
  for (let j=0;j<levels.length-1;j++) for (let i=0;i<around;i++) { const a=j*wide+i, b=a+wide; faces.push(a,a+1,b, a+1,b+1,b); }
  spots.push(0,HIGH+.35,0);
  shades.push(BEDS[1]!.r,BEDS[1]!.g,BEDS[1]!.b);
  for (let i=0;i<around;i++) faces.push(last+i,last+i+1,top);
  const shape=new THREE.BufferGeometry();
  shape.setAttribute("position",new THREE.Float32BufferAttribute(spots,3));
  shape.setAttribute("color",new THREE.Float32BufferAttribute(shades,3));
  shape.setIndex(faces);
  if (rows>1) return toCreasedNormals(shape,.7);
  shape.computeVertexNormals();
  return shape;
}

/** What throws the shadow of one lies inside of what is seen, or the side in the sun would have dark patches. The server knows it too: see `tools/shade/corners.mjs`. */
export const castsOf=(which: number)=>pillar(which+1,9,1).scale(.78,1,.78).rotateY(which*2);

/** What has fallen off them, in a ring round the foot of each. */
function rubble(which: number,count: number) {
  const parts: THREE.BufferGeometry[]=[], at=new THREE.Vector3(), shade=new THREE.Color();
  for (let i=0;i<count;i++) {
    const n=which*50+i, size=.14+.75*speck(n,11)**2.4, turn=6.28*speck(n,12), out=3.2+size*.4+2.6*speck(n,13)**2, ball=new THREE.IcosahedronGeometry(size,size>.35 ? 4 : 2), shades: number[]=[];
    // Without seams, so that it is round where it is not broken.
    ball.deleteAttribute("uv");
    ball.deleteAttribute("normal");
    const piece=mergeVertices(ball), spots=piece.attributes.position!;
    for (let k=0;k<spots.count;k++) {
      at.fromBufferAttribute(spots,k);
      at.multiplyScalar(1+.42*noise(at.x*1.7/size+n,at.y*1.5/size+at.z*1.3/size)+.12*noise(at.x*5/size,at.y*4/size-at.z*5/size+n)).multiply(from.set(1,.7,1.2));
      spots.setXYZ(k,at.x,at.y,at.z);
      shade.copy(BEDS[n%BEDS.length]!).lerp(DUST,.2).multiplyScalar(.5+.5*rise(-.5*size,.6*size,at.y));
      shades.push(shade.r,shade.g,shade.b);
    }
    piece.rotateY(6.28*speck(n,14)).translate(out*Math.sin(turn),.22*size,out*Math.cos(turn));
    piece.setAttribute("color",new THREE.Float32BufferAttribute(shades,3));
    piece.computeVertexNormals();
    // Everything it is put together with has a corner of its own for each side.
    parts.push(piece.toNonIndexed());
  }
  return mergeGeometries(parts);
}
const from=new THREE.Vector3();

/** Its edges glow like something that stands before a fire. */
const share={value:1};
const glowing=<T extends THREE.Material>(look: T)=>rework(look,"furnace",shader=>{
  truly(shader,share,[11,1]);
  shader.fragmentShader=shader.fragmentShader.replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
    {
      vec3 look=normalize(vFogWay),out_=inverseTransformDirection(normal,viewMatrix);
      float edge=1.-abs(dot(look,out_)),toward=max(0.,dot(normalize(look.xz),normalize(airSun.xz)));
      totalEmissiveRadiance+=vec3(1.5,.42,.13)*airGlow*pow(edge,3.)*(.15+1.1*toward*toward);
    }`);
});

export function furnaceGate({group,realm,height,phone,solid,sound,eyes}: Stage) {
  const near=new THREE.Group(), all=new THREE.Group(), spots=realm.things.find(one=>one.kind==="gate-rock")?.at ?? [];
  const stand=(shape: THREE.BufferGeometry,i: number)=>{ const [x,z]=spots[i]!; return shape.translate(x-GATE.x,height(x,z)-.1,z-GATE.z); };
  const both=(around: number,rows: number)=>mergeGeometries(spots.map((_,i)=>stand(pillar(i+1,around,rows).rotateY(i*2),i)));
  if (!spots.length) return ()=>{};
  const rock=new THREE.Mesh(mergeGeometries([both(phone ? 18 : 30,phone ? 2 : 4),...spots.map(([x,z],i)=>rubble(i+1,phone ? 12 : 24).translate(x-GATE.x,height(x,z),z-GATE.z))]),clad("vesper-rock","gate",()=>glowing(stony("vesper-rock",{size:3.4,color:0xffb090,deep:1.3,black:.301}))));
  const far=new THREE.Mesh(both(9,1),clad("vesper-rock","gate-far",()=>glowing(new THREE.MeshStandardMaterial({color:0xb06a50,roughness:.95,vertexColors:true}))));
  const caster=onlyShadow(new THREE.Mesh(mergeGeometries(spots.map((_,i)=>stand(castsOf(i),i))),new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false})));
  rock.receiveShadow=true;
  near.add(rock);
  all.add(near,far,caster);
  all.position.set(GATE.x,0,GATE.z);
  // Vesper is round, and this is what stands behind the rise at its east end.
  const place=new THREE.Group().add(all), beside=new THREE.Vector3();
  group.add(place);
  solid.push(far);
  const loom=looming(all), color=new THREE.Color();
  let hums=0;
  return (now: Now,middle: number,meters: number)=>{
    const {camera,focus,dt}=now, out=focus.x-middle, opens=Boolean(over(now.there.marks)?.open), ahead=opens && out>HALF-44;
    place.position.set(ahead ? 2*HALF : 0,ahead ? -28*rise(14,44,HALF-out) : 0,0);
    beside.copy(eyes(camera)).sub(place.position);
    const east=beside.x-GATE.x, away=Math.hypot(east,beside.z-GATE.z);
    near.visible=away<80;
    far.visible=!near.visible;
    caster.visible=away<120;
    share.value=loom(beside);
    // The nearer somebody is, the more of the west is light. Past the gate there is nothing else,
    // but whoever may walk on over the end sees where they go, and whoever comes from there has to wait for the sun. When that sets, it is dark there too.
    const much=east<0 ? 1 : (1-rise(6,170,away))**1.5, burns=ahead ? 0 : rise(-20,120,meters)*(opens ? rise(6,34,HALF+out) : 1)*asEver(now);
    blaze(color.setRGB(1.5,1.34,1.08),burns*(.94*much+rise(6,26,-east)));
    veil(GATE.x-7,.015*burns*(1-rise(150,230,away)));
    // It roars, very low, like a stove in the next room.
    const by=Math.hypot(focus.x-place.position.x-GATE.x,focus.z-GATE.z);
    if (by<46 && (hums-=dt)<0) {
      hums=2.3;
      const loud=(1-by/46)**1.4;
      sound.tone(48,3.4,.09*loud,"sine",51);
      sound.tone(72.5,3.1,.045*loud,"triangle",70);
      sound.rustle(3.2,.05*loud,260);
    }
  };
}
