// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Whoever reads something that somebody wrote here sees the paper itself, from
// as near as they would hold it. Walking away puts it down again.
import * as THREE from "three";
import { rise } from "../painter.ts";
import type { Now, Stage } from "../painter.ts";
import { playing } from "../scene.ts";
import { portrait } from "./faraway.ts";

/** What there is to read, by the moment that reads it: where it is, and from where to look. All of it is from the ground up. */
export interface Paper { id: string; at: [x: number, y: number, z: number]; from: [x: number, y: number, z: number] }

export function reading({close,cast,height}: Stage,papers: Paper[]) {
  const at=new THREE.Vector3(), from=new THREE.Vector3();
  let stood: { id: string; x: number; z: number } | null=null, left=0;
  return (now: Now)=>{
    const paper=papers.find(one=>playing(now,one.id)?.mine), play=paper ? playing(now,paper.id) : null;
    if (!paper || !play) { stood=null; return; }
    if (stood?.id!==paper.id) { stood={id:paper.id,x:now.you.x,z:now.you.z}; left=0; }
    if (left || Math.hypot(now.you.x-stood.x,now.you.z-stood.z)>.5) left+=now.dt;
    // With less motion nothing flies there. It is simply near.
    const comes=now.still ? 1 : play.through("reads",1.3)*play.ending(1.1), share=comes*(1-rise(0,.7,left));
    if (share<=.001) return;
    const ground=height(paper.at[0],paper.at[2]);
    // An upright phone has less room across, so it stays a little farther off.
    const far=portrait() ? 1.35 : 1;
    at.set(paper.at[0],ground+paper.at[1],paper.at[2]);
    from.set(paper.from[0],ground+paper.from[1],paper.from[2]).sub(at).multiplyScalar(far).add(at);
    close(at,from,share);
    // Nobody reads through the back of their own head.
    if (share>.45) cast.push({id:now.you.id,gone:true});
  };
}
