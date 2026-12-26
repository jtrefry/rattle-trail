// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// What a player's own hands bring up in front of their own eyes: a medicine
// while it goes on, and a vial while it goes down. The brim of a hat is there
// too, at the top of the picture, while it floats or while it is tipped.
import * as THREE from "three";
import type { Said } from "./api.ts";
import { trailTime } from "./clock.ts";
import { inHand } from "./dressings.ts";
import { VIALS } from "./gear/vials.ts";
import { tipped } from "./hat.ts";
import { felt, vial } from "./sips.ts";
import type { Patient } from "./troubles.ts";

const {smoothstep}=THREE.MathUtils;

export function createInView(scene: THREE.Scene,still: boolean) {
  const near=new THREE.Group();
  /** So that it is not dark in front of a bright sky. */
  const light=new THREE.PointLight(0xfff0dc,0,2,1);
  near.add(light);
  scene.add(near);
  let shown: { what: string; object: THREE.Object3D } | null=null, hat: THREE.Object3D | null=null;

  function bring(what: string | null) {
    if (shown?.what===what) return shown?.object ?? null;
    if (shown) near.remove(shown.object);
    shown=null;
    if (!what) return null;
    const tones=VIALS[what], object=tones ? vial(tones) : inHand(what);
    object.traverse(one=>{ one.castShadow=false; });
    near.add(object);
    shown={what,object};
    return object;
  }

  return {
    /** `eyes` is whether the player looks through their own. */
    show(person: Patient & { says?: Said | null } | null,camera: THREE.Camera,eyes: boolean,time: number) {
      const now=trailTime(), health=eyes ? person?.health : null, care=health?.care && now<health.care.until ? health.care : null, sip=health?.sip, age=sip ? (now-sip.at)/1000 : Infinity;
      near.position.copy(camera.position);
      near.quaternion.copy(camera.quaternion);
      const drinks=!care && sip && VIALS[sip.id] && age<1.7, object=bring(care ? care.what : drinks ? sip.id : null);
      light.intensity=object || hat ? .9 : 0;
      if (object && care) {
        const up=smoothstep((now-care.since)/1000,0,.35)*(1-smoothstep(now,care.until-250,care.until)), round=still ? 0 : time*4.6;
        object.position.set(.13+.035*Math.cos(round),-.42+.24*up+.03*Math.sin(round),-.52);
        object.rotation.set(care.what==="salve" ? .9 : .2,.3*Math.sin(round*.5),-.15);
      } else if (object) {
        // Up to the mouth, over, and away.
        const up=smoothstep(age,0,.35)*(1-smoothstep(age,1.2,1.7)), over=smoothstep(age,.3,.8);
        object.position.set(.02,-.36+.25*up,-.34);
        object.rotation.set(.95*over,0,.35);
      }
      const floats=Boolean(sip?.id==="feather" && age>=0 && age<10), manners=eyes ? tipped(person?.says) : null, seen=floats || Boolean(manners);
      if (seen && !hat) { hat=felt(); near.add(hat); }
      if (!seen && hat) { near.remove(hat); hat=null; }
      if (hat && manners && !floats) {
        hat.position.set(0,.36-.25*manners.on-.045*manners.tip,-.17-.03*manners.tip);
        hat.rotation.set(.12+.5*manners.tip,0,0);
      } else if (hat) {
        // Its brim is just in sight, and moves about as it likes.
        const up=smoothstep(age,.9,2.1)*(1-smoothstep(age,8.8,9.9)), sway=still ? 0 : up;
        hat.position.set(sway*.05*Math.sin(time*.9),.10+.115*up+sway*.028*Math.sin(time*2.1),-.17-.12*up);
        hat.rotation.set(.12+sway*.13*Math.sin(time*1.7),0,sway*.12*Math.cos(time*1.4));
      }
    },
  };
}
