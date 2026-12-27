// SPDX-License-Identifier: MIT

// How rattlesnakes sit for their portraits. Whoever draws one here never leaves
// out its rattle, its head, or its eyes.
import * as THREE from "three";
import { posed, seenFrom, sit } from "../../src/client/book/sit.ts";
import type { TrailAnimal } from "../../src/client/animal.ts";
import type { Traits } from "../../src/client/snake-skin.ts";
import { createTrailSnake, poseTrailSnake } from "../../src/client/snake.ts";
import type { SnakeActor, SnakePose } from "../../src/client/snake.ts";
import { limb, matte, put } from "../../src/client/worlds/props.ts";
import { strokes } from "../../src/client/worlds/vesper/sidewind.ts";
import type { Sitter } from "./sitters.ts";

/** One body does for all of them. Its world's finish makes it one of theirs. */
const LOOK: Traits={palette:"honey",pattern:"diamond",rattleCount:9,markSeed:41,stage:"adult",contrast:"high",headMark:"stripe",eye:"gold"};

/** How finely somebody of flesh is made. */
export let made: "low" | "high"="high";
/** Whether they only come to be measured. Then a plain one will do, and it takes a quarter of the time. */
export function plainly(plain: boolean) { made=plain ? "low" : "high"; }

export async function snake(own: Traits): Promise<Sitter> {
  const animal=await sit({...LOOK,...own},made);
  return {...posed(animal,LOOK),done:()=>animal.dispose()};
}

/** How the air holds one up: more in the middle than at its ends. */
const AIR=(z: number)=>.16*(z-1.1)**2;

/** One that has come some way, and swings this far to each side, this often. `from` is where it set out, and `turn` is the way it went. */
async function going(own: Traits,ground: (x: number,z: number) => number,swing: number,often: number,from=new THREE.Vector3(),turn=0) {
  const animal=await createTrailSnake({...LOOK,...own,stance:"stand"},{quality:made,onTrail:true,ground,water:()=>null,position:from,heading:turn});
  const actor={animal,targetX:from.x,targetZ:from.z} as unknown as SnakeActor;
  for (let i=0;i<160;i++) {
    const way=turn+swing*Math.sin(i*often);
    actor.targetX!+=Math.sin(way)*.06; actor.targetZ!+=Math.cos(way)*.06;
    poseTrailSnake(actor,{facingX:Math.sin(way),facingZ:Math.cos(way),jumping:false,jumpUntil:0,stance:"crawl"} as SnakePose,.05);
  }
  return animal;
}

/** In the air, from above: long, wide, and flat, with its rattle out behind. */
export async function glider(finish: string): Promise<Sitter> {
  const animal=await going({finish},(_,z)=>AIR(z),1.9,.1);
  return {...posed(animal,LOOK,2.7),done:()=>animal.dispose(),eye:new THREE.Vector3(-1,.4,.15).normalize()};
}

/** How a snake of the sun side goes: the game does all of it, and says where its body has pressed the sand. The newest press is under it now. */
async function sideways(own: Traits,from=new THREE.Vector3(),turn=0,seconds=6) {
  const animal=await createTrailSnake({...LOOK,...own,stance:"stand"},{quality:made,onTrail:true,ground:()=>0,water:()=>null,position:from,heading:turn}), before=strokes.count;
  const actor={animal,targetX:from.x,targetZ:from.z} as unknown as SnakeActor, FRAME=1/60, [x,z]=[Math.sin(turn),Math.cos(turn)];
  for (let i=0;i<seconds*60;i++) {
    actor.targetX!+=x*2.8*FRAME; actor.targetZ!+=z*2.8*FRAME;
    poseTrailSnake(actor,{facingX:x,facingZ:z,jumping:false,jumpUntil:0,stance:"crawl",rattled:true} as SnakePose,FRAME);
  }
  return {animal,pressed:strokes.list.slice(before-strokes.count)};
}

/** Slim and pale, on its way sideways, with its rattle up out of the hot sand. Behind it is what it writes there: one long J after another. */
export async function sidewinder(finish: string): Promise<Sitter> {
  const {animal,pressed}=await sideways({finish,rattleCount:12,contrast:"low",pattern:"speckled"}), it=posed(animal,LOOK,3.2), object=new THREE.Group(), sand=matte(0xc59a68), spine=[...it.spine!];
  object.add(it.object);
  // Each is as long as the snake, and more than half of that from the next. On a page they are smaller and closer, or it would have to be small.
  const {dx,dz,long: whole,hook}=pressed.at(-1)!, tail=it.spine!.at(-1)!, long=whole*.5;
  for (let i=0;i<3;i++) {
    const x=tail.x-dx*whole*.12, z=tail.z+(.2-.21*i)*whole, at=(along: number,aside: number): [number, number, number]=>[x-dx*along*long+dz*aside*long*hook,0,z-dz*along*long-dx*aside*long*hook];
    put(object,limb([at(.9,-.14),at(.98,-.11),at(1,-.05),at(.93,-.005),at(.85,0),at(.5,0),at(0,0)],.012*long,.005*long,5),sand);
    spine.push(new THREE.Vector3(...at(1,-.1)),new THREE.Vector3(...at(0,0)));
  }
  return {...it,object,spine,done:()=>animal.dispose(),eye:new THREE.Vector3(1,.72,.5).normalize()};
}

/** Thick and dark, wound up tight on ground that it has thawed for itself. All round that is frost, and nobody else. */
export async function heater(finish: string): Promise<Sitter> {
  const animal=await sit({...LOOK,finish,palette:"slate",pattern:"banded",headMark:"crown",eye:"copper"},made,{up:5}), it=posed(animal,LOOK,2.3), object=new THREE.Group(), spine=[...it.spine!];
  const {min,max}=new THREE.Box3().setFromPoints(spine.slice(Math.floor(spine.length*.3),Math.floor(spine.length*.85))), x=(min.x+max.x)/2, z=(min.z+max.z)/2, wide=Math.max(max.x-min.x,max.z-min.z)/2, ice=matte(0xcfe4f2,{roughness:.4}), wet=matte(0x4f5870);
  object.add(it.object);
  put(object,new THREE.CylinderGeometry(wide*1.28,wide*1.28,.004,60),wet,x,-.012,z);
  // Needles of frost stand round it as far as its warmth does not reach, and lean away.
  for (let i=0;i<76;i++) {
    const a=i*2.39996, share=((i*37)%76)/76, out=wide*(1.36+.5*share), tall=wide*(.13+.2*((i*53)%17)/17)*(.7+.6*share);
    const one=put(object,new THREE.ConeGeometry(wide*.034,tall,4),ice,x+out*Math.cos(a),tall/2-.01,z+out*Math.sin(a));
    one.rotation.set(.45*Math.sin(a),0,-.45*Math.cos(a));
  }
  for (let i=0;i<4;i++) spine.push(new THREE.Vector3(x+wide*1.55*Math.cos(i*Math.PI/2),0,z+wide*1.55*Math.sin(i*Math.PI/2)));
  return {...it,object,spine,done:()=>animal.dispose(),eye:seenFrom(it.spine!,{turn:.95,rise:.42})};
}

/** One from each side of Vesper, as they are where nobody sees them. */
const PALE: Traits={finish:"vesper-sun",build:"slender",contrast:"low",pattern:"speckled"}, DARK: Traits={finish:"vesper-dark",palette:"slate",pattern:"banded",eye:"copper"};
/** Both of them on one sheet. */
function both(pair: readonly TrailAnimal[],grow: number,eye: THREE.Vector3): Sitter {
  const all=pair.map(one=>posed(one,LOOK,grow)), object=new THREE.Group().add(...all.map(one=>one.object));
  return {object,spine:all.flatMap(({spine})=>spine),done:()=>pair.forEach(one=>one.dispose()),eye:eye.normalize()};
}

/** Two of them, fast asleep back to back. Their rattles touch. */
export async function asleep(): Promise<Sitter> {
  const lie=async (own: Traits,x: number,heading: number)=>{
    const animal=await createTrailSnake({...LOOK,...own},{quality:made,onTrail:true,ground:()=>0,water:()=>null,position:new THREE.Vector3(x,0,0),heading});
    const actor={animal,targetX:x,targetZ:0} as unknown as SnakeActor;
    for (let i=0;i<70;i++) poseTrailSnake(actor,{facingX:Math.sin(heading),facingZ:Math.cos(heading),jumping:false,jumpUntil:0,stance:"coil",rattled:false} as SnakePose,.05);
    return animal;
  };
  const one=await lie(PALE,0,1.7), wide=Math.max(...one.motion.px)-Math.min(...one.motion.px);
  return both([one,await lie(DARK,wide*1.02,-1.7)],1.6,new THREE.Vector3(.1,.75,1));
}

/** Two of them, who have come out to look at the same sun, and have met in the middle. One came sideways, of course. */
export async function noses(): Promise<Sitter> {
  const pair=[(await sideways(PALE,undefined,Math.PI/2)).animal,await going(DARK,()=>0,1,.13,undefined,-Math.PI/2)];
  const all=pair.map(one=>posed(one,LOOK,3)), object=new THREE.Group(), spine: THREE.Vector3[]=[];
  all.forEach((one,i)=>{
    const [head]=one.spine, on=new THREE.Vector3(i ? .1 : -.1,0,0).sub(head!).setY(0), side=new THREE.Group().add(one.object);
    side.position.copy(on);
    object.add(side);
    spine.push(...one.spine.map(point=>point.clone().add(on)));
  });
  return {object,spine,done:()=>pair.forEach(one=>one.dispose()),eye:new THREE.Vector3(0,.7,1).normalize()};
}

/** Somebody of an ordinary height, to stand beside whoever is not. */
function hiker(tall: number) {
  const one=new THREE.Group(), shirt=matte(0xb4552d), cloth=matte(0x4a5a48), skin=matte(0xc99a72);
  for (const side of [-1,1]) {
    put(one,limb([[.09*side,.84,0],[.1*side,.42,.03],[.11*side,.04,0]],.075,.05,7),cloth);
    put(one,limb([[.19*side,1.4,0],[.27*side,1.12,.02],[.25*side,.86,.1]],.055,.035,6),shirt);
  }
  put(one,limb([[0,.8,0],[0,1.15,0],[0,1.46,0]],.17,.19,9),shirt);
  put(one,new THREE.SphereGeometry(.115,12,9),skin,0,1.63,0);
  put(one,new THREE.CylinderGeometry(.21,.22,.025,14),cloth,0,1.7,0);
  put(one,new THREE.SphereGeometry(.12,12,7),cloth,0,1.72,0);
  one.scale.setScalar(tall/1.8);
  return one;
}

/** With somebody of an ordinary height, whom it has not noticed yet. They stand at the left, where nothing hides them. */
function beside(beast: Sitter,tall: number,around: THREE.Vector3[]): Sitter {
  const object=new THREE.Group(), person=hiker(tall), left=new THREE.Vector3(-.9,0,.8).normalize();
  const far=Math.max(...around.map(point=>point.dot(left)));
  person.position.copy(left).multiplyScalar(far+tall*.8).add(new THREE.Vector3(.8,0,.9).multiplyScalar(tall*.7));
  person.rotation.y=.9;
  object.add(beast.object,person);
  return {...beast,object,spine:beast.spine && [...beast.spine,person.position.clone(),person.position.clone().setY(tall*1.1)]};
}

/** The old one on its slab beside the Glass: fifteen meters, all the way up, with somebody who has only noticed the rattle so far. */
export async function oldOne(finish: string): Promise<Sitter> {
  const animal=await sit({...LOOK,finish,palette:"rust",rattleCount:13,build:"heavy",headMark:"crown"},made,{up:34}), it=posed(animal,LOOK,1.9), spine=[...it.spine!], object=new THREE.Group(), rock=matte(0x8a4a35,{flatShading:true});
  const low=new THREE.Box3().setFromPoints(spine.slice(Math.floor(spine.length*.3),Math.floor(spine.length*.85))), {min,max}=low, x=(min.x+max.x)/2, z=(min.z+max.z)/2, wide=Math.max(max.x-min.x,max.z-min.z)/2;
  const slab=new THREE.CylinderGeometry(wide*1.3,wide*1.5,wide*.3,13,1), at=slab.attributes.position!;
  for (let i=0;i<at.count;i++) { const a=Math.atan2(at.getZ(i),at.getX(i)), r=1+.1*Math.sin(a*3+1)+.05*Math.sin(a*7); at.setXYZ(i,at.getX(i)*r,at.getY(i),at.getZ(i)*r); }
  put(object,slab,rock,x,-wide*.17,z);
  const tip=spine.at(-1)!, away=new THREE.Vector3(tip.x-x,0,tip.z-z).normalize(), tall=wide*.62, person=hiker(tall);
  person.position.copy(away).multiplyScalar(wide*1.75).add(new THREE.Vector3(x,-wide*.32,z));
  person.rotation.y=Math.atan2(-away.x,-away.z);
  object.add(it.object,person);
  spine.push(person.position.clone(),person.position.clone().setY(tall),new THREE.Vector3(x-wide*1.3*away.x,-wide*.3,z-wide*1.3*away.z));
  return {...it,object,spine,done:()=>animal.dispose(),eye:seenFrom(it.spine!,{turn:.35,rise:.16})};
}

/** The largest of them, and somebody who thought it was a hill. */
export async function giant(finish: string): Promise<Sitter> {
  const beast=await snake({finish}), {x}=new THREE.Box3().setFromPoints(beast.spine!).getSize(new THREE.Vector3());
  // Its head leans out over the coil, and they stand under it.
  return beside(beast,x*.27,beast.spine!.filter(({y})=>y<x*.15));
}
