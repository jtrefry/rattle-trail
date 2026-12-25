// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Somebody sings to a lamplighter. It lights up from top to bottom, with all
// of its neighbors, and shows the ground for as long as the song goes on.
// Then the seeds go out, one after another.
import * as THREE from "three";
import { rise } from "../painter.ts";
import type { Now, Stage } from "../painter.ts";
import { put } from "../props.ts";
import { playing } from "../scene.ts";
import { BEAT } from "./score.ts";
import { play } from "./band.ts";
import { haze } from "./moments.ts";
import { cry, shade } from "./waves.ts";

/** A small song that anybody can carry: when it begins, which note, and how long, in beats. */
const SONG=[[0,60,1],[1,65,1],[2,67,.5],[2.5,69,1.5],[4,70,.75],[4.75,69,.25],[5,67,1],[6,62,.5],[6.5,64,.5],[7,65,1],[8,69,1],[9,67,.5],[9.5,65,2.5]] as const;
/** The light on the ground is a square cloth of this many meters, which lies on whatever is there. */
const WIDE=15, FINE=12;

export function buildSong({group,height}: Stage) {
  const cloth=new THREE.PlaneGeometry(WIDE,WIDE,FINE,FINE).rotateX(-Math.PI/2), look=new THREE.MeshBasicMaterial({map:haze(),color:0xffa24a,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:0});
  const pool=put(group,cloth,look), lies=cloth.getAttribute("position") as THREE.BufferAttribute;
  pool.castShadow=pool.receiveShadow=pool.visible=false;
  pool.frustumCulled=false;
  const sung=new Set<number>();
  let begun="", glow=0;
  return (now: Now)=>{
    const scene=playing(now,"lamplighter-3");
    if (scene) {
      const {x,z}=scene, age=scene.since("sings");
      if (begun!==x+","+z+","+(age<1)) {
        if (age<1) sung.clear();
        begun=x+","+z+","+(age<1);
        pool.position.set(x,0,z);
        for (let i=0;i<lies.count;i++) lies.setY(i,height(x+lies.getX(i),z+lies.getZ(i))+.07);
        lies.needsUpdate=true;
      }
      SONG.forEach(([at,key,long],i)=>{
        const late=age-at*BEAT;
        if (late<0 || late>.6 || sung.has(i)) return;
        sung.add(i);
        play("voice",key,long*BEAT+.12,scene,{loud:.13,reach:45});
        // Its glow lasts until the next note, so that all of them stay lit.
        cry(x,z,i%4 ? 13 : 22,.95,"none",2.2);
      });
    }
    // It breathes with the song.
    const age=scene?.since("sings") ?? 0, singing=scene ? rise(0,1.2,age)*(1-scene.through("out",2.6)) : 0;
    glow+=(singing-glow)*Math.min(1,now.dt*5);
    pool.visible=glow>.01;
    look.opacity=.5*glow*shade(now)*(.88+.12*Math.sin(age*4));
  };
}
