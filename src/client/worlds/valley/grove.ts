// SPDX-License-Identifier: MIT

// What players bring home and plant in the valley. A sail tree has one
// leaf, as large as it can afford. On Vesper it faces a sun that never moves.
// Here the sun is all over the place, so it faces the ring.
import * as THREE from "three";
import { RING } from "../../../layout.ts";
import type { Hour, Keeper } from "../../lasting.ts";
import { phone, rise, speck } from "../painter.ts";
import { lump, matte, put, weld } from "../props.ts";
import { colors } from "../vesper/flare.ts";
import { homesick, planted } from "../vesper/sails.ts";

/** How tall it gets here, in meters. It is a long way from home, and the light is not what it was. */
const TALL=5.2;
/** Which of the trees of Sail Wood grows on each spot. The first is a young one, with everything still ahead of it. */
const KINDS=[2,0,1,2];
/** Which way the sun stands in the valley. */
const SUN={x:25,z:-13};
/** How far to turn a tree so that its leaf faces that way. At home the sun is in the west, so a leaf looks west. */
const toward=(x: number,z: number)=>Math.atan2(z,-x);

/** A sail tree that somebody planted. It is as tall as a boot on the first evening, and a tree the day after. */
const sailTree: Keeper=left=>{
  const object=new THREE.Group(), bed=new THREE.Group(), seed=1+left.spot;
  // The earth it was planted in, with a few stones to say so.
  put(bed,lump(.34,seed,.2,2),matte(0x3b2a1d,{roughness:1}),0,-.2,0).scale.y=.8;
  for (let i=0;i<7;i++) put(bed,lump(.07+.03*speck(i,seed),i+seed*9),matte([0x7f7a70,0x9a9284,0x68645c][i%3]!),.44*Math.sin(i*.9),.02,.44*Math.cos(i*.9));
  object.add(weld(bed));

  const facing=toward(RING.x-left.x,RING.z-left.z), first=toward(SUN.x,SUN.z), way=((facing-first+3*Math.PI)%(2*Math.PI))-Math.PI;
  let grows: ReturnType<typeof planted> | null=null, excited=0;
  return {object,follow({grown,age,time,dt,still,view}: Hour) {
    // Its pictures come from Vesper, so nobody has to fetch them before they are near it.
    if (!grows) { grows=planted(KINDS[left.spot%KINDS.length]!); const {hinge}=grows; grows.tree.traverse(one=>{ one.receiveShadow=true; one.castShadow=!phone || one.parent===hinge; }); object.add(grows.tree); }
    const {tree,hinge,tall}=grows;
    tree.scale.setScalar(TALL/tall*(.085+.915*Math.sqrt(grown)));
    // It looks for the sun for a moment, and then finds something better.
    const found=still ? 1 : rise(3500,11000,age);
    tree.rotation.y=first+found*way+(1-found)*.35*Math.sin(age/900);
    // While the ring listens to a rattle, so does the tree.
    const rattled=view.snakes?.some(snake=>snake.rattled && Math.hypot(snake.x-RING.x,snake.z-RING.z)<14);
    excited+=((rattled ? 1 : 0)-excited)*Math.min(1,dt*2);
    const sway=time*.9+seed*2;
    // A young leaf is folded, like a hand that is about to wave.
    hinge.scale.set(1,1,.4+.6*rise(0,.12,grown));
    hinge.rotation.set(.012*Math.sin(sway*1.3)+.03*excited*Math.sin(time*17),.03*Math.sin(sway*.7),.015*Math.sin(sway)+.1*excited);
    // Whenever the sun that it was made for flashes, it knows.
    homesick.value.set(colors(),time);
  }};
};

export const VALLEY_KEEPERS: Record<string, Keeper>={"sail-tree":sailTree};
