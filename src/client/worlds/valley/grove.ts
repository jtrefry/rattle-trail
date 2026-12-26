// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// What players bring home and plant in the valley. A sail tree has one
// leaf, as large as it can afford. On Vesper it faces a sun that never moves.
// Here the sun is all over the place, so it faces the ring.
import * as THREE from "three";
import { RING } from "../../../layout.ts";
import type { Hour, Keeper } from "../../lasting.ts";
import { rise, speck } from "../painter.ts";
import { limb, lump, matte, put } from "../props.ts";
import { sail, sailcloth } from "../sailcloth.ts";

/** Where the leaf is tied, and how tall and how wide it is on a full grown tree. */
const LEAF={at:.95,tall:3.5,wide:4.2};
const TALL=4.4;

/** A sail tree that somebody planted. It is as tall as a boot on the first evening, and a tree the day after. */
const sailTree: Keeper=left=>{
  const object=new THREE.Group(), tree=new THREE.Group(), bark=matte(0xa9a4a0,{roughness:.62});
  const seed=1+left.spot, bow=.16*(speck(seed,3)-.5);
  object.add(tree);
  put(tree,limb([[0,-.2,0],[bow*.5,TALL*.25,-.05],[bow,TALL*.6,-.12],[bow*.3,TALL,-.3]],.085,.014,7,14),bark);
  for (let i=0;i<5;i++) {
    const turn=i*1.26+speck(i,seed), x=Math.sin(turn), z=Math.cos(turn);
    put(tree,limb([[0,.22,0],[.12*x,.07,.12*z],[.34*x,-.06,.34*z]],.05,.015,5,5),bark);
  }
  // Bare twigs on the side that never saw a sun.
  for (let i=0;i<8;i++) {
    const y=TALL*(.32+.08*i), side=i%2 ? 1 : -1, long=.5-.03*i;
    put(tree,limb([[bow*.8,y,-.08],[side*long*.6,y+.16,-.22],[side*long,y+.46,-.26]],.018,.004,4,4),bark);
  }
  const leaf=new THREE.Group();
  leaf.position.set(bow*.7,LEAF.at,.05);
  put(leaf,sail(seed*3),sailcloth());
  put(leaf,limb([[0,-.12,-.06],[0,.35,-.02],[0,.96,-.19]],.014,.003,4,6),bark);
  tree.add(leaf);
  // The earth it was planted in, with a few stones to say so.
  put(object,lump(.34,seed,.2,2),matte(0x3b2a1d,{roughness:1}),0,-.2,0).scale.y=.8;
  for (let i=0;i<7;i++) put(object,lump(.07+.03*speck(i,seed),i+seed*9),matte([0x7f7a70,0x9a9284,0x68645c][i%3]!),.44*Math.sin(i*.9),.02,.44*Math.cos(i*.9));

  const toRing=Math.atan2(RING.x-left.x,RING.z-left.z);
  let excited=0;
  return {object,follow({grown,age,time,dt,still,view}: Hour) {
    tree.scale.setScalar(.075+.925*Math.sqrt(grown));
    // It looks for the sun for a moment, and then finds something better.
    const found=still ? 1 : rise(3000,11000,age);
    tree.rotation.y=toRing+(1-found)*(1.9+.35*Math.sin(age/900));
    // While the ring listens to a rattle, so does the tree.
    const rattled=view.snakes?.some(snake=>snake.rattled && Math.hypot(snake.x-RING.x,snake.z-RING.z)<14);
    excited+=((rattled ? 1 : 0)-excited)*Math.min(1,dt*2);
    const sway=time*.9+seed*2;
    // A young leaf is folded, like a hand that is about to wave.
    leaf.scale.set(LEAF.wide*(.45+.55*rise(0,.1,grown)),LEAF.tall,LEAF.tall);
    leaf.rotation.set(-.12+.03*Math.sin(sway)+.16*excited,.05*Math.sin(sway*.7),.02*Math.sin(sway*1.3)+.03*excited*Math.sin(time*17));
  }};
};

export const VALLEY_KEEPERS: Record<string, Keeper>={"sail-tree":sailTree};
