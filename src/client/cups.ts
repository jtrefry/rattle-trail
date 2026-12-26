// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Somebody drinks: from a bell full of air, with a hand on each side of it and
// their face in the light, from a pool, down on their knees, twice, out of
// their own two hands, or from a mug, which is too hot. Everybody near sees
// it. `cupped.rt` on the server says who, where, and when.
import * as THREE from "three";
import type { Actor } from "./actor.ts";
import type { Cupped } from "./api.ts";
import { trailTime } from "./clock.ts";
import { lean, reach, whereIs } from "./limbs.ts";
import { dots } from "./worlds/dots.ts";

const V=THREE.Vector3, {smoothstep: rise,clamp}=THREE.MathUtils;
/** How long each takes, in seconds. */
const LASTS={bell:3.4,pool:4.4,mug:8.4};
/** So many sparks go from a bell to whoever breathes in, and so many puffs come from a mug. */
const SPARKS=26, PUFFS=12;

interface Drinker { id: string; cupped?: Cupped | null }

/** How long ago, in seconds, or null once it is over. */
function since(person: Drinker) {
  const cup=person.cupped, age=cup ? (trailTime()-cup.at)/1000 : -1;
  return cup && age>=0 && age<LASTS[cup.from] ? age : null;
}

/** How far down on their knees somebody is for it, from 0 to 1. */
export function kneelsToDrink(person: Drinker) {
  const age=since(person), {from}=person.cupped ?? {};
  return age===null || from==="mug" ? 0 : from==="pool" ? Number(age<LASTS.pool-.7) : .45*Number(age<LASTS.bell-.8);
}

const drinking=new Map<string, { x: number; z: number; age: number; toX: number; toZ: number }>();
/** Whoever has their hands round something here just now, for whatever it is to lean toward them. */
export function drinkerAt(x: number,z: number) {
  for (const one of drinking.values()) if (Math.hypot(one.x-x,one.z-z)<.2) return one;
  return null;
}

export type Cups=ReturnType<typeof createCups>;
export function createCups(scene: THREE.Scene) {
  const spots=new THREE.BufferAttribute(new Float32Array(3*SPARKS),3), sparks=new THREE.Points(new THREE.BufferGeometry().setAttribute("position",spots),dots({size:.055,color:0xffc27a,blending:THREE.AdditiveBlending}));
  sparks.frustumCulled=false;
  sparks.visible=false;
  scene.add(sparks);
  const puffs=new THREE.BufferAttribute(new Float32Array(3*PUFFS),3), steam=new THREE.Points(new THREE.BufferGeometry().setAttribute("position",puffs),dots({size:.15,color:0xe8dcd4,opacity:.22}));
  steam.frustumCulled=false;
  const mug=makeMug(), from=new V(), to=new V(), left=new V(), right=new V(), toward=new V();
  let busy="";
  return {
    /** Pose one hiker. `free` is whether both hands are: a staff keeps one of them. */
    pose(actor: Actor & { late?: boolean },person: Drinker,free: boolean) {
      const age=since(person), cup=person.cupped;
      if (age===null || !cup) {
        drinking.delete(person.id);
        if (busy===person.id) { busy=""; sparks.visible=false; }
        if (mug.userData.whose===person.id) { mug.userData.whose=""; mug.removeFromParent(); steam.removeFromParent(); }
        return;
      }
      const {group}=actor;
      group.updateMatrixWorld(true);
      group.worldToLocal(toward.set(cup.x,group.position.y,cup.z));
      const away=Math.hypot(toward.x,toward.z), turn=clamp(Math.atan2(toward.x,toward.z),-1.2,1.2);
      if (cup.from==="pool") {
        // Down to the water, up to the mouth, and again.
        const share=rise(age,.35,.8)*(1-rise(age,3.7,4.3)), sip=(age-.7)%1.5, up=rise(sip,.35,.75)*(1-rise(sip,1.15,1.45));
        lean(actor,"Spine",share*(.62-.42*up));
        lean(actor,"Neck",share*(.25-.45*up));
        const face=whereIs(actor,"Head") ?? new V(0,.9,.3);
        from.set(0,.06,.62).lerp(to.set(face.x,face.y-.02,face.z+.13),up);
        left.copy(from).setX(from.x+.055); right.copy(from).setX(from.x-.055);
        reach(actor,"L",left,{along:[-.35,.15-.3*up,1],palm:[-.5,1,0],curl:.45},share);
        if (free) reach(actor,"R",right,{along:[.35,.15-.3*up,1],palm:[.5,1,0],curl:.45},share);
        actor.late=true;
        return;
      }
      if (cup.from==="mug") {
        // Lift it to whoever is there, so that they see it from behind too. Then blow on it, drink, and look at the sky for a while.
        const share=rise(age,.1,.7)*(1-rise(age,7.7,8.3)), lifts=rise(age,.3,.9)*(1-rise(age,1.6,2.2)), blows=rise(age,2,2.4)*(1-rise(age,3,3.5)), drinks=rise(age,3.8,4.5)*(1-rise(age,6,6.7)), face=whereIs(actor,"Head") ?? new V(0,1.5,.05);
        lean(actor,"Neck",.16*blows-.2*drinks);
        from.set(-.02,1.12,.33).lerp(to.set(-.02,face.y-.02,face.z+.2),Math.max(.75*blows,drinks)).lerp(to.set(.4,face.y+.12,face.z+.16),lifts);
        left.copy(from).add(right.set(.075,-.04,0));
        reach(actor,"L",left,{along:[-.55,.2,.8],palm:[-1,.1,-.2],curl:.55},share);
        if (mug.userData.whose!==person.id) { group.add(mug,steam); mug.userData.whose=person.id; }
        mug.visible=steam.visible=share>.3;
        for (let i=0;i<PUFFS;i++) { const own=(i/PUFFS+age*.45)%1; puffs.setXYZ(i,from.x+.05*own*Math.sin(i*2.4+age*2),from.y+.05+(mug.visible ? .55*own : -9),from.z+.05*own*Math.cos(i*1.7+age*2)); }
        puffs.needsUpdate=true;
        mug.position.copy(from);
        mug.rotation.x=-.75*drinks;
        actor.late=true;
        return;
      }
      drinking.set(person.id,{x:cup.x,z:cup.z,age,toX:group.position.x,toZ:group.position.z});
      // Whoever runs on takes their hands with them.
      const share=rise(age,.05,.55)*(1-rise(age,2.6,3.3))*(1-rise(away,1.7,2.5)), breath=rise(age,.5,1.1)*(1-rise(age,2.3,2.8));
      if (share<.01) return;
      lean(actor,"Spine",.34*share+.05*breath,.55*turn*share);
      lean(actor,"Neck",.3*share,.25*turn*share);
      // The bell bends to them, so it is nearer than where it grows.
      const near=Math.min(away,.62), x=near*Math.sin(turn), z=near*Math.cos(turn), wide=.31;
      left.set(x+wide*Math.cos(turn),.86,z-wide*Math.sin(turn));
      right.set(x-wide*Math.cos(turn),.86,z+wide*Math.sin(turn));
      reach(actor,"L",left,{along:[-.25,.35,1],palm:[-1,.15,0],curl:.3},share);
      if (free) reach(actor,"R",right,{along:[.25,.35,1],palm:[1,.15,0],curl:.3},share);
      actor.late=true;
      // The light goes out of it, and in at the mask.
      if (busy && busy!==person.id && drinking.has(busy)) return;
      busy=person.id;
      sparks.visible=breath>.01;
      const mouth=whereIs(actor,"Head") ?? new V(0,1.3,.3);
      group.localToWorld(from.set(x,.82,z));
      group.localToWorld(to.set(mouth.x,mouth.y,mouth.z+.1));
      for (let i=0;i<SPARKS;i++) {
        const own=i*.618%1, t=(age*(.9+.5*own)+own)%1, wide_=.2*(1-t);
        spots.setXYZ(i,from.x+(to.x-from.x)*t+wide_*Math.sin(i*2.4+age*3),from.y+(to.y-from.y)*t*t+.1*Math.sin(Math.PI*t)+wide_*Math.cos(i*1.7),from.z+(to.z-from.z)*t+wide_*Math.cos(i*2.4+age*3));
      }
      spots.needsUpdate=true;
      (sparks.material as THREE.PointsMaterial).opacity=breath;
    },
  };
}

/** White enamel with a blue rim, chipped where everybody's is. */
function makeMug() {
  const one=new THREE.Group(), white=new THREE.MeshStandardMaterial({color:0xe9e4d8,roughness:.35,side:THREE.DoubleSide}), blue=new THREE.MeshStandardMaterial({color:0x2c4f6e,roughness:.35});
  const add=(shape: THREE.BufferGeometry,look: THREE.Material,x=0,y=0)=>{ const part=new THREE.Mesh(shape,look); part.position.set(x,y,0); part.castShadow=true; one.add(part); return part; };
  add(new THREE.LatheGeometry([[0,-.045],[.038,-.045],[.042,-.04],[.044,.045]].map(([r,y])=>new THREE.Vector2(r!,y!)),18),white);
  add(new THREE.TorusGeometry(.044,.003,6,20),blue,0,.045).rotation.x=Math.PI/2;
  add(new THREE.CircleGeometry(.041,18),new THREE.MeshStandardMaterial({color:0x5a2a12,roughness:.1}),0,.026).rotation.x=-Math.PI/2;
  add(new THREE.TorusGeometry(.024,.005,6,14),blue,-.055,0);
  return one;
}
