// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Four kinds of animals that Procedural Animals does not have, made from four
// that it does: a raccoon from a very small bear, a quail from a hen, a vole
// from a rat, and a toad from a frog. Each gets a coat of its own.
import * as THREE from "three";
import { createAnimal } from "../../hatch.ts";
import type { Animal } from "procedural-animals";
import type { Ground } from "../../actor.ts";
import { loft } from "../loft.ts";
import type { Ring } from "../loft.ts";
import { speck } from "../painter.ts";
import { put } from "../props.ts";

/** Where on the body, in meters of the animal it was made from, how far it faces up there, and what color it has. */
type Paint=(at: { x: number; y: number; z: number; behind: number; over: number; up: number },tint: THREE.Color) => void;

/** Give a body other colors. `behind` and `over` are how far a place is from the tip of the nose. */
function repaint(animal: Animal,size: number,paint: Paint) {
  const done=new Map<THREE.BufferAttribute | THREE.InterleavedBufferAttribute, THREE.BufferAttribute>(), tint=new THREE.Color();
  animal.object.traverse(node=>{
    const {geometry}=node as THREE.Mesh, spots=geometry?.attributes.position, coat=geometry?.attributes.aTint;
    if (!coat || !spots) return;
    let own=done.get(coat);
    if (!own) {
      own=(coat as THREE.BufferAttribute).clone();
      let nose=0;
      for (let i=0;i<spots.count;i++) if (spots.getZ(i)>spots.getZ(nose)) nose=i;
      const tip={y:spots.getY(nose)/size,z:spots.getZ(nose)/size};
      for (let i=0;i<spots.count;i++) {
        const x=spots.getX(i)/size, y=spots.getY(i)/size, z=spots.getZ(i)/size;
        paint({x,y,z,behind:tip.z-z,over:y-tip.y,up:geometry.attributes.normal?.getY(i) ?? 0},tint.setRGB(own.getX(i),own.getY(i),own.getZ(i)));
        own.setXYZ(i,tint.r,tint.g,tint.b);
      }
      done.set(coat,own);
    }
    // Other animals of this kind may share the shape. Only the coat is this one's.
    const shape=(node as THREE.Mesh).geometry=geometry.clone();
    shape.setAttribute("aTint",own);
  });
}

const soft=THREE.MathUtils.smoothstep;
type Options={ ground: Ground; position: THREE.Vector3; heading: number; seed?: number };
const shared={quality:"low",castShadow:true,receiveShadow:true} as const;

/** Old, wide, and in no hurry. `size` is a share of a bear's. */
export async function raccoon({seed=5,...options}: Options): Promise<Animal> {
  const size=.36, animal=await createAnimal("bear",{...shared,...options,variant:"grizzly",sex:"male",age:"adult",seed,quality:"medium",overrides:{size,tail:4.6,ear:1.5}});
  const dark=new THREE.Color(0x17130f), pale=new THREE.Color(0xe4ddcf), gray=new THREE.Color(0x8a8379), silver=new THREE.Color(0xb9b2a5), brown=new THREE.Color(0x4a4037);
  repaint(animal,size,({x,y,z,behind,over},tint)=>{
    const side=Math.abs(x), fleck=speck(Math.round(x*70),Math.round(z*70+y*31));
    if (behind<.028) return void tint.copy(dark);
    if (z<-.5 && y<.86) {
      // The tail, in rings, however short a bear thinks it should be.
      const gone=Math.hypot(z+.48,y-.78);
      if (gone>.1) return void tint.copy(Math.floor(gone/.05)%2 ? silver : dark);
    }
    tint.copy(gray).lerp(silver,.5*fleck).lerp(brown,.55*soft(over,.05,.3)*(1-soft(behind,.35,.5))+.5*soft(y,.7,.95)*fleck);
    if (y<.36) tint.lerp(brown,1-soft(y,.12,.36));
    if (behind>.5) return;
    // Pale muzzle, black mask, and a white line over the eyes that makes it look surprised.
    const muzzle=1-soft(behind,.085,.115), mask=soft(behind,.09,.12)*(1-soft(behind,.235,.265))*soft(side,.012,.028)*(1-soft(over,.09,.115)), brow=soft(behind,.17,.2)*(1-soft(behind,.28,.32))*soft(over,.075,.1)*soft(side,.02,.04);
    tint.lerp(pale,muzzle).lerp(pale,brow);
    if (side<.022) tint.lerp(brown,(1-soft(side,.01,.022))*(1-soft(behind,.32,.36)));
    tint.lerp(dark,mask);
    // Rims of the ears.
    if (over>.2 && side>.12 && behind>.3 && behind<.46) tint.copy(pale);
  });
  return animal;
}

/** Small, round, and dressed for it. */
export async function quail({seed=2,...options}: Options & { hen?: boolean }): Promise<Animal> {
  const size=.56, animal=await createAnimal("chicken",{...shared,...options,variant:"buff",sex:"female",age:"adult",seed,overrides:{size}});
  const slate=new THREE.Color(0x5c6670), brown=new THREE.Color(0x5a4632), cream=new THREE.Color(0xe9dcc0), dark=new THREE.Color(0x15110e), rust=new THREE.Color(0x8a4a28);
  repaint(animal,size,({x,y,z,over,behind},tint)=>{
    const red=tint.r>tint.g*2.6 && tint.r>.12, side=Math.abs(x);
    // No comb to speak of.
    if (behind<.075 && over>-.06) {
      tint.copy(red ? dark : dark).lerp(cream,over>.022 && over<.034 || (behind>.045 && over<-.022 && over>-.036) ? 1 : 0);
      if (over>.036) tint.copy(rust);
      return;
    }
    if (red) return void tint.copy(dark);
    if (y<.09) return;
    const front=soft(z,.02,.09)*soft(y,.12,.2);
    tint.copy(brown).lerp(slate,front);
    // A belly like scales, and white strokes on the flanks.
    if (y<.2) tint.copy(cream).lerp(dark,Math.sin(z*260+Math.sin(x*260))>.45 ? .75 : .1);
    else if (side>.055 && Math.sin(z*150+y*60)>.72) tint.copy(cream);
  });
  const plume=new THREE.Group(), look=new THREE.MeshStandardMaterial({color:0x14100d,roughness:.7});
  // The feather that nods over the forehead, and is late for everything.
  put(plume,loft([[0,0,.0012],[.012,.003,.0018],[.024,.01,.0034],[.031,.02,.0048],[.032,.029,.0036],[.03,.034,.001]].map(([y,z,wide]): Ring=>({at:[0,y!,z!],wide:wide!,high:wide!})),{around:8,up:[1,0,0]}),look);
  plume.name="plume";
  plume.position.set(0,.016,.002);
  animal.attachments.head!.add(plume);
  return animal;
}

export async function vole({seed=6,...options}: Options): Promise<Animal> {
  const size=1.02, animal=await createAnimal("rat",{...shared,...options,variant:"agouti",sex:"male",age:"adult",seed,overrides:{size,tail:.42,ear:.62,muzzle:.8,headWidth:1.14}});
  const chestnut=new THREE.Color(0x7d4a27), cream=new THREE.Color(0xcdb894);
  repaint(animal,size,({y},tint)=>{ if (y>.012) tint.lerp(chestnut,.62*soft(y,.02,.045)).lerp(cream,.5*(1-soft(y,.012,.03))); });
  return animal;
}

export async function toad({seed=3,...options}: Options): Promise<Animal> {
  const size=1.15, animal=await createAnimal("frog",{...shared,...options,variant:"common-frog",sex:"male",age:"adult",seed,overrides:{size}});
  const clay=new THREE.Color(0x7c6141), wart=new THREE.Color(0x4b3826), belly=new THREE.Color(0xc9b38a);
  repaint(animal,size,({x,y,z},tint)=>{
    const bump=speck(Math.round(x*210),Math.round(z*210+Math.round(y*90)));
    tint.lerp(y>.02 ? clay : belly,.8);
    if (y>.02 && bump>.8) tint.lerp(wart,.75);
  });
  return animal;
}

/** A deer mouse: all ears and eyes, brown above, and white below, as if it had been dipped. A large one, so that a snake can find it. */
export async function mouse({seed=4,whisker=1.2,...options}: Options & { whisker?: number }): Promise<Animal> {
  const size=1.35, animal=await createAnimal("rat",{...shared,...options,quality:"medium",variant:"agouti",sex:"female",age:"juvenile",seed,overrides:{size,tail:1.12,tailThick:.72,ear:1.7,earWidth:1.3,muzzle:.86,whisker}});
  const fawn=new THREE.Color(0xcf9862), dusk=new THREE.Color(0x7a553a), white=new THREE.Color(0xf1e9da), pink=new THREE.Color(0xd9a08c);
  repaint(animal,size,({x,y,z,behind,over,up},tint)=>{
    if (behind<.004) return void tint.copy(pink);
    // The tail has two sides as well, and its line runs as straight as the other.
    if (z<-.085) return void tint.copy(dusk).lerp(white,1-soft(up,-.35,.1));
    const side=Math.abs(x), line=.037+.004*soft(behind,.05,.02), ragged=.0022*(speck(Math.round(z*600),x<0 ? 1 : 2)-.5);
    const back=1-soft(side,.003,.024);
    // Under fur nobody would see where its thigh is, and it would seem to have no hind legs.
    const thigh=Math.hypot(z+.05,y-.043)/.031, fold=Math.exp(-(((thigh-1)/.15)**2))*soft(z,-.062,-.04)*soft(side,.01,.018);
    tint.lerp(fawn,.7).lerp(fawn,.6*(1-soft(thigh,.6,1))).lerp(dusk,.75*back*soft(behind,.02,.05)).lerp(dusk,fold).lerp(white,.94*(1-soft(y+ragged,line-.002,line+.002)));
  });
  return animal;
}
