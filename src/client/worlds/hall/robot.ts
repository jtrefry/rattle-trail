// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The robot. It does the repairs, everywhere, and it has a great many
// servers left to do. It is not impressed, and would rather you did not ask.
import * as THREE from "three";
import type { Creature, Now } from "../painter.ts";
import { matte, put } from "../props.ts";

/** Both parts of an arm are this long. */
const ARM=.31;
/** How far east of here the ring and the named rack are, in meters. */
const RING_AWAY=-17.6, RACK_AWAY=24;

export function robot(): Creature {
  const object=new THREE.Group(), body=new THREE.Group(), head=new THREE.Group();
  const white=matte(0xe9ecea,{roughness:.35}), gray=matte(0x7c858a,{roughness:.5}), dark=matte(0x1c2226,{roughness:.3}), orange=matte(0xe8772e,{roughness:.6});
  object.add(body);
  // Two small tracks. You have seen what they leave in sand, and in snow.
  for (const x of [-.25,.25]) {
    const track=put(body,new THREE.CapsuleGeometry(.12,.42,5,14),dark,x,.12,0);
    track.rotation.x=Math.PI/2;
    track.scale.x=.62;
    for (let i=0;i<3;i++) put(body,new THREE.CylinderGeometry(.06,.06,.17,14),gray,x,.12,-.2+.2*i).rotation.z=Math.PI/2;
  }
  put(body,new THREE.BoxGeometry(.36,.12,.4),gray,0,.26,0);
  put(body,new THREE.CylinderGeometry(.2,.27,.62,24),white,0,.63,0).scale.z=.82;
  put(body,new THREE.CylinderGeometry(.243,.25,.07,24),orange,0,.56,0).scale.z=.83;
  put(body,new THREE.SphereGeometry(.2,24,12,0,Math.PI*2,0,Math.PI/2),white,0,.94,0).scale.set(1,.5,.82);
  put(body,new THREE.BoxGeometry(.17,.1,.02),dark,0,.79,.178).rotation.x=-.09;
  // On its belt, a wrench. Somebody drew it once, in sound.
  const wrench=new THREE.Group();
  put(wrench,new THREE.BoxGeometry(.025,.2,.012),gray);
  put(wrench,new THREE.TorusGeometry(.028,.011,6,14,Math.PI*1.5),gray,0,.12,0).rotation.z=-Math.PI*.25;
  wrench.position.set(-.255,.5,.06);
  body.add(wrench);

  put(body,new THREE.CylinderGeometry(.05,.06,.14,12),gray,0,1.08,0);
  head.position.set(0,1.24,0);
  const skull=put(head,new THREE.CapsuleGeometry(.125,.15,6,18),white);
  skull.rotation.z=Math.PI/2;
  const visor=put(head,new THREE.CapsuleGeometry(.092,.15,6,18),dark,0,0,.052);
  visor.rotation.z=Math.PI/2;
  const glow=new THREE.MeshBasicMaterial({color:0x8ff0e0});
  const eyes=[-.07,.07].map(x=>put(head,new THREE.SphereGeometry(.027,12,8),glow,x,.004,.137));
  put(head,new THREE.CylinderGeometry(.008,.008,.13,6),gray,.15,.15,-.03);
  put(head,new THREE.SphereGeometry(.018,8,6),orange,.15,.22,-.03);
  body.add(head);

  const server=new THREE.Group();
  put(server,new THREE.BoxGeometry(.46,.085,.5),gray);
  put(server,new THREE.BoxGeometry(.48,.09,.02),dark,0,0,-.25);
  for (let i=0;i<4;i++) put(server,new THREE.BoxGeometry(.012,.012,.006),glow,-.19+.03*i,0,-.262);
  body.add(server);

  const arms=[-1,1].map(side=>makeArm(side,white,gray,dark));
  for (const arm of arms) body.add(arm.shoulder);

  const hand=new THREE.Vector3(), hold=new THREE.Vector3(0,.98,.5), goal=new THREE.Vector3();
  let facing=Math.PI, looking=0, rise=0;
  return {object,move({there,focus,time,dt}: Now) {
    const scene=there.scenes.find(one=>LINES.includes(one.id)), ease=1-Math.exp(-dt*5);
    const east=focus.x-object.position.x, south=focus.z-object.position.z, near=Math.hypot(east,south);
    const toward=Math.atan2(east,south);
    // It turns from its work only when it has something to say.
    facing+=turnTo(facing,scene ? toward : Math.PI)*ease;
    body.rotation.y=facing;
    const glance=near<7 && (scene || Math.sin(time*.37)>.55) ? turnTo(facing,toward) : 0;
    looking+=(THREE.MathUtils.clamp(glance,-1.25,1.25)-looking)*ease;
    rise+=((scene ? 1 : 0)-rise)*ease;
    head.rotation.set(.32*(1-rise)-.05,looking,0);
    const blink=Math.sin(time*.83)>.985 ? .1 : 1;
    for (const eye of eyes) eye.scale.y=blink;

    // At work: slide it in, look at it, slide it out again.
    const slide=.5+.5*Math.sin(time*.7);
    goal.set(0,scene?.id==="hold-this" ? 1 : .98,scene ? (scene.id==="hold-this" ? .56 : .4) : .42+.2*slide);
    hold.lerp(goal,ease);
    server.position.copy(hold);
    const way=scene?.id==="who" ? RACK_AWAY : scene?.id==="hello" && scene.age>3 ? RING_AWAY : 0;
    for (const arm of arms) {
      hand.set(arm.side*.2,hold.y-.02,hold.z);
      const aim=turnTo(facing,Math.sign(way)*Math.PI/2);
      if (way && aim*arm.side>=0) {
        // Straight at it, as far as an arm goes, with the arm on that side.
        hand.set(arm.side*.27+1.8*ARM*Math.sin(aim),1.1,1.8*ARM*Math.cos(aim));
      }
      arm.at.lerp(hand,ease);
      arm.reach();
    }
  }};
}

/** The moments in which it speaks. */
const LINES=["hello","hello-again","other-way","hold-this","last-one","who"];
/** The shortest turn from one heading to another. */
const turnTo=(from: number,to: number)=>Math.atan2(Math.sin(to-from),Math.cos(to-from));

/** Two equal parts and a grip. `reach` bends them so that the grip is at `at`. */
function makeArm(side: number,white: THREE.Material,gray: THREE.Material,dark: THREE.Material) {
  const shoulder=new THREE.Group(), elbow=new THREE.Group(), at=new THREE.Vector3(side*.2,.98,.5);
  shoulder.position.set(side*.27,.95,0);
  shoulder.rotation.order="YXZ";
  put(shoulder,new THREE.SphereGeometry(.07,14,10),gray);
  put(shoulder,new THREE.CapsuleGeometry(.04,ARM-.06,4,10),white,0,0,ARM/2).rotation.x=Math.PI/2;
  elbow.position.z=ARM;
  put(elbow,new THREE.SphereGeometry(.05,12,8),gray);
  put(elbow,new THREE.CapsuleGeometry(.034,ARM-.08,4,10),white,0,0,ARM/2).rotation.x=Math.PI/2;
  for (const x of [-.03,.03]) put(elbow,new THREE.BoxGeometry(.018,.05,.09),dark,x,0,ARM);
  shoulder.add(elbow);
  return {shoulder,side,at,reach() {
    const x=at.x-shoulder.position.x, y=at.y-shoulder.position.y, z=at.z, flat=Math.hypot(x,z);
    const bend=Math.acos(Math.min(.999,Math.hypot(flat,y)/(2*ARM)));
    shoulder.rotation.set(bend-Math.atan2(y,flat),Math.atan2(x,z),0);
    elbow.rotation.x=-2*bend;
  }};
}
