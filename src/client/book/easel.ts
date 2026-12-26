// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Where one snake sits to be drawn, as often as somebody turns it. It runs in a
// worker, because it takes seconds to build a snake, and nobody who turns a page
// should have to wait for that. See `plate.ts` for the page's side.
import * as THREE from "three";
import type { TrailAnimal } from "../animal.ts";
import type { Traits } from "../snake-skin.ts";
import { shadeSnake } from "../snake.ts";
import { settled } from "../worlds/surfaces.ts";
import { draw, sharpen } from "./ink.ts";
import { posed, seenFrom, sit } from "./sit.ts";

/** How the snake is seen. */
export interface Seen {
  /** Where from, in radians: how far round it, and how far above. */
  turn: number;
  rise: number;
  /** Paler or darker than it is at home, from -1 to 1. */
  shade: number;
  wide: number;
  high: number;
}

export function createEasel(paper: HTMLCanvasElement | OffscreenCanvas) {
  const room=new THREE.WebGLRenderer({canvas:"OffscreenCanvas" in globalThis ? new OffscreenCanvas(1,1) : undefined,alpha:true,antialias:true,preserveDrawingBuffer:true});
  let animal: TrailAnimal | null=null, pose: ReturnType<typeof posed> | null=null, shaded=0, asked=0;
  return {
    /** Another snake sits down. For a phone it is built as lightly as on the trail, which nobody can see on paper. False if yet another was asked for in the meantime. */
    async seat(look: Traits,light: boolean) {
      const mine=++asked, next=await sit(look,light ? "light" : "medium");
      // Some are covered in what a picture has to come for.
      await settled();
      const sits=posed(next,look);
      await sharpen(room,next.object);
      if (mine!==asked) return next.dispose(), false;
      animal?.dispose();
      animal=next;
      pose=sits;
      shaded=0;
      return true;
    },
    draw({turn,rise,shade,wide,high}: Seen) {
      if (!animal || !pose) return;
      if (paper.width!==wide || paper.height!==high) { paper.width=wide; paper.height=high; }
      if (shade!==shaded) shadeSnake(animal,shaded=shade);
      const box=new THREE.Box3().setFromPoints(pose.spine), middle=box.getCenter(new THREE.Vector3()), around=.06*animal.motion.TL;
      const out=Math.max(...pose.spine.map(({x,z})=>Math.hypot(x-middle.x,z-middle.z)));
      pose.eye=seenFrom(pose.spine,{turn,rise});
      pose.frame={middle,wide:out+around,high:(box.max.y-box.min.y)/2*Math.cos(rise)+out*Math.sin(rise)+around};
      draw(room,pose,3,paper);
    },
  };
}
