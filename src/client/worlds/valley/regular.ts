// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The last thing in the last tonic. Somebody who has never bitten anyone comes
// up through the floor of a cabin, and does it once, because it has been asked.
import * as THREE from "three";
import { sawnPine } from "../../timber.ts";
import { rise, speck } from "../painter.ts";
import { put } from "../props.ts";
import { playing } from "../scene.ts";
import { softDot } from "./setting.ts";
import type { Build } from "./setting.ts";
import { visitor } from "./visitor.ts";

/** The loose board, beside the stove. It is hinged at its west end by one nail. */
const BOARD={x:18.98,z:16.32,long:.98,wide:.25};
/** The five vials, by the color of the worlds they came from. */
const VIALS=[0xe8923a,0x9adbd2,0xa9d2ff,0x9a6fe0,0xe3d25a];

export const regular: Build=(at,setting)=>{
  const object=new THREE.Group(), {ground,sound}=setting, floor=ground(at.x,at.z), pine=sawnPine(0xb08a62), up=new THREE.Vector3();
  const local=(x: number,z: number,y=0)=>new THREE.Vector3(x-at.x,y,z-at.z);
  const hinge=new THREE.Group(), board=put(hinge,new THREE.BoxGeometry(BOARD.long,.022,BOARD.wide-.012),pine,BOARD.long/2,0,0);
  hinge.position.copy(local(BOARD.x-BOARD.long/2,BOARD.z,.012));
  object.add(hinge);
  const nail=new THREE.MeshStandardMaterial({color:0x8d8a83,metalness:.8,roughness:.4});
  for (const z of [-.07,.07]) put(hinge,new THREE.CylinderGeometry(.006,.006,.006,8),nail,.03,.013,z);
  const dark=put(object,new THREE.PlaneGeometry(BOARD.long,BOARD.wide).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0x050302}));
  dark.position.copy(local(BOARD.x,BOARD.z,.004));
  dark.castShadow=dark.receiveShadow=false;
  // It comes up out of the dark, and the floor carries it from there.
  const east=BOARD.x+BOARD.long/2, west=BOARD.x-BOARD.long/2;
  const low=(x: number,z: number)=>x<west+.06 ? floor-.6 : Math.abs(z-BOARD.z)<.17 && x<east ? floor-Math.min(.6,(east-x)*.9) : floor;
  const snake=visitor(setting,{markSeed:26,build:"slender",palette:"copper",rare:"splitRattle"},{size:.56,floor:low});
  const vials=VIALS.map((color,i)=>{
    const one=new THREE.Group();
    put(one,new THREE.CylinderGeometry(.013,.013,.07,12),new THREE.MeshPhysicalMaterial({color:0xffffff,transparent:true,opacity:.35,roughness:.05,depthWrite:false}));
    put(one,new THREE.CylinderGeometry(.0105,.0105,.045,12),new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.7,roughness:.2}),0,-.01,0);
    const stream=put(one,new THREE.CylinderGeometry(.0018,.0024,1,6).translate(0,-.5,0),new THREE.MeshBasicMaterial({color}));
    one.userData.stream=stream;
    object.add(one);
    one.scale.setScalar(1.6);
    one.visible=false;
    one.position.x=i;
    return one;
  });
  const steam=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({transparent:true,opacity:.5,depthWrite:false,map:softDot()}),15), wisp=new THREE.Object3D(), tone=new THREE.Color(), next=new THREE.Color();
  for (let i=0;i<15;i++) steam.setColorAt(i,tone.setHex(VIALS[i%5]!).lerp(new THREE.Color(0xffffff),.35));
  steam.frustumCulled=false;
  object.add(steam);
  const drop=put(object,new THREE.SphereGeometry(.017,18,12),new THREE.MeshPhysicalMaterial({color:0xffd873,emissive:0xd9a020,emissiveIntensity:1.1,roughness:.05,clearcoat:1}));
  // The pan stands on the near ring of the stove.
  const pan=local(20.17,16.01,.9), mouth=new THREE.Vector3(), gaze=new THREE.Vector3();
  let creaked=false, fell=false, bitten=false;
  return {object,reach:26,leave:()=>snake.hide(),move(now) {
    const scene=playing(now,"regular"), pouring=now.you.chance?.id==="regular" ? now.you.chance.done ?? 0 : 0;
    if (pouring>0 || scene) snake.ready();
    // One after another, and then a long wait that smells of five places at once.
    vials.forEach((one,i)=>{
      const t=pouring>0 ? THREE.MathUtils.clamp((pouring-.03-i*.05)/.16,0,1) : 0, tip=rise(.12,.4,t)*(1-rise(.82,1,t));
      one.visible=t>0 && t<1;
      one.position.copy(pan).add(up.set((i-2)*.075,.2+.03*Math.sin(t*9),.02));
      one.rotation.z=-1.9*tip*(i>2 ? -1 : 1);
      const stream=one.userData.stream as THREE.Mesh, runs=tip>.9;
      stream.visible=runs;
      if (runs) { stream.quaternion.copy(one.quaternion).invert(); stream.position.set(0,.036,0); stream.scale.y=.19; }
    });
    const boils=Math.max(rise(.12,.4,pouring),scene ? scene.ending(6) : 0);
    steam.visible=boils>0;
    if (boils>0) {
      for (let i=0;i<15;i++) {
        const t=(now.time*.33+i/15+speck(i,1)*.05)%1, a=i*2.4+t*5;
        wisp.position.copy(pan).add(up.set(.05*Math.sin(a)*(.4+1.6*t),.04+.62*t,.05*Math.cos(a)*(.4+t)));
        wisp.quaternion.copy(now.camera.quaternion);
        wisp.scale.setScalar((.05+.2*t)*boils*(1-t)**.5);
        wisp.updateMatrix();
        steam.setMatrixAt(i,wisp.matrix);
      }
      steam.instanceMatrix.needsUpdate=true;
      // The light in the room goes slowly through all five.
      const turn=now.time*.45%5, one=Math.floor(turn);
      tone.setHex(VIALS[one]!).lerp(next.setHex(VIALS[(one+1)%5]!),THREE.MathUtils.smoothstep(turn-one,.2,.8));
      now.lamp(at.x+pan.x,floor+1.15,at.z+pan.z+.1,tone.getHex(),1.1*boils);
    }
    const open=scene ? rise(0,1.1,scene.since("board"))*(1-rise(4.6,5.4,scene.since("down"))) : 0;
    hinge.rotation.z=.95*open+(scene && scene.since("board")<1.1 && !now.still ? .03*Math.sin(scene.age*26)*(1-open) : 0);
    dark.visible=open>.01;
    board.castShadow=open>.01;
    if (scene && !creaked) { creaked=true; for (let i=0;i<6;i++) sound.tone(300+70*speck(i,3),.09,.03,"sawtooth",240+90*speck(i,4),i*.11); }
    if (!scene) { creaked=fell=bitten=false; drop.visible=false; return snake.hide(); }
    if (scene.since("up")<0) { drop.visible=false; return snake.hide(); }

    // Up, toward the stove, round to you, one bite, back a little, and home by the same board.
    const who=scene.mine ? now.you : now.view.hikers.find(({name})=>name===scene.by) ?? {x:at.x,z:at.z};
    const foot=new THREE.Vector3(who.x,0,who.z), hole=new THREE.Vector3(BOARD.x-.38,0,BOARD.z), by=new THREE.Vector3(19.62,0,16.36), toward=foot.clone().sub(by), far=Math.max(.05,toward.length()-.2);
    if (toward.lengthSq()<.02) toward.set(.3,0,1);
    toward.normalize();
    const facingYou=Math.atan2(toward.x,toward.z), close=by.clone().addScaledVector(toward,Math.min(far*.55,.4)), away=by.clone().addScaledVector(toward,-.04);
    const goes=scene.through("up",3), turns=scene.through("you",1.6), sorry=scene.through("sorry",1.8), down=scene.through("down",4.4);
    const place=hole.clone().lerp(by,goes).lerp(close,turns*(1-sorry)).lerp(away,sorry).lerp(hole.clone().add(up.set(-.5,0,0)),down);
    const facing=down>.05 ? -Math.PI/2 : turns>.3 ? facingYou : goes<.98 ? Math.PI/2 : 1.15;
    const bites=scene.since("bite")>0 && scene.since("bite")<.85;
    if (down>=1) snake.hide();
    else snake.show(place.x,place.z,facing,now,{coiled:turns>=1 && sorry<.1,strikes:bites});
    // It looks at the pan, then at you. After the bite it looks at the floor, at you, and at the floor again.
    const ashamed=scene.since("sorry");
    if (scene.since("you")<0) gaze.copy(pan).add(up.set(at.x,floor,at.z));
    else if (ashamed<.3 || (ashamed>2 && ashamed<3)) gaze.set(who.x,floor+(ashamed<0 ? 1.3 : .9),who.z);
    else gaze.set(by.x-toward.z*.3+toward.x*.16,floor-.12,by.z+toward.x*.3+toward.z*.16);
    snake.look(down>.05 ? null : gaze);
    if (bites && !bitten && scene.since("bite")>.32) { bitten=true; sound.rustle(.05,.1,2600); }
    // One drop, on the floor between the two of you.
    const t=scene.since("drop"), fall=Math.min(1,t/.3), lies=mouth.lengthSq() ? mouth : by.clone().addScaledVector(toward,Math.min(far*.8,.5)).setY(floor+.12);
    if (t<.05) snake.head(mouth);
    drop.visible=t>0 && scene.since("sorry")<3.4;
    if (drop.visible) {
      drop.position.set(lies.x-at.x,THREE.MathUtils.lerp(Math.max(.05,lies.y-floor),.012,fall*fall),lies.z-at.z);
      drop.scale.set(1,fall<1 ? 1.3 : .55,1);
      // Then it is yours.
      const taken=rise(2.2,3.4,scene.since("sorry"));
      drop.position.y+=.9*taken;
      drop.scale.multiplyScalar(1-.8*taken);
      if (fall>=1 && !fell) { fell=true; sound.tone(1320,.5,.035,"sine",990); sound.tone(1980,.35,.015,"sine",1480,.04); }
      now.lamp(lies.x,floor+.22,lies.z,0xffcf5e,1.3*fall*(1-taken));
    }
  }};
};
