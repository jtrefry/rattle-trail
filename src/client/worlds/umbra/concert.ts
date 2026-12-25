// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The concert. When the sun goes out, the snakes come to their places, and
// play one long piece on their rattles. They always stop at the same bar.
// Footsteps stop them sooner.
import * as THREE from "three";
import { rise, speck } from "../painter.ts";
import type { Now, Stage } from "../painter.ts";
import { clock, heard, shade, X } from "./waves.ts";
import type { Cry } from "./waves.ts";

/** The one bare rock. */
export const ROCK={x:X+300.75,z:60.75};
/** How long a beat is, in seconds: 80 to the minute, like all of the game's music. */
const BEAT=.75;
/** Seconds that a wrong note costs. */
const OFFENDED=4;

const D=293.7, E=329.6, F=349.2, G=392, A=440, B=466.2, C=523.3, HIGH_D=587.3;
/** One note to a beat. It stops one bar and a beat before the end. */
const PIECE=[D,F,A,A, G,F,G,A, F,E,D,E, F,A,HIGH_D,HIGH_D, C,A,G,A, B,A,G];
/** Five beats of looking at a rock. */
const PAUSE=5;
const REST_OF_IT=[E, F,E,D,A, D/2];

/** Four rows, with a way in from the north. */
export const SEATS=[8,11,14,17].flatMap((many,row)=>Array.from({length:many},(_,i)=>{
  const turn=.42+(2*Math.PI-.84)*(i+.5*(row%2))/(many-.5)+Math.PI, away=6.3+3*row;
  return {x:ROCK.x+away*Math.sin(turn),z:ROCK.z+away*Math.cos(turn),turn};
}));

/** Many of one shape, one at each seat. */
function atEachSeat(geometry: THREE.BufferGeometry,material: THREE.Material,each=1) {
  const mesh=new THREE.InstancedMesh(geometry,material,SEATS.length*each);
  mesh.frustumCulled=false;
  return mesh;
}

export function buildConcert({group,height,sound}: Stage) {
  const worn=new THREE.Group(), players=new THREE.Group(), spot=new THREE.Object3D(), tint=new THREE.Color();
  const dents=atEachSeat(new THREE.CircleGeometry(.42,18),heard(0x4a4254)), rims=atEachSeat(new THREE.TorusGeometry(.44,.06,5,18),heard(0xa79bae));
  worn.add(dents,rims);
  const RINGS=5, coils=[.34,.25,.16].map(wide=>atEachSeat(new THREE.TorusGeometry(wide,.085,7,18),heard(0xffffff,{roughness:.7})));
  const necks=atEachSeat(new THREE.CylinderGeometry(.05,.075,.5,7),heard(0xffffff,{roughness:.7})), heads=atEachSeat(new THREE.SphereGeometry(.1,10,8),heard(0xffffff,{roughness:.7}));
  const glow=new THREE.MeshBasicMaterial({color:0xffffff,fog:false}), rattles=atEachSeat(new THREE.SphereGeometry(1,8,6),glow,RINGS);
  players.add(...coils,necks,heads,rattles);
  group.add(worn,players);
  SEATS.forEach(({x,z},i)=>{
    spot.position.set(x,height(x,z)+.06,z);
    spot.rotation.set(-Math.PI/2,0,0);
    spot.updateMatrix();
    dents.setMatrixAt(i,spot.matrix);
    rims.setMatrixAt(i,spot.matrix);
    coils.forEach((coil,k)=>{
      spot.position.y=height(x,z)+.12+.12*k;
      spot.updateMatrix();
      coil.setMatrixAt(i,spot.matrix);
      // Everybody has a coat of their own.
      coil.setColorAt(i,tint.setHSL(.04+.12*speck(i,21)+(i%5===0 ? .4 : 0),.35,.22+.25*speck(i,22)-.07*(k%2)));
    });
    for (const part of [necks,heads]) part.setColorAt(i,tint);
  });

  let beat=-1, offendedAt=-99, up=0;
  return {
    /** A sound was made. In here, only one kind is welcome. */
    hear({x,z,voice}: Cry) {
      if ((voice==="step" || voice==="clap") && Math.hypot(x-ROCK.x,z-ROCK.z)<26) offendedAt=performance.now()/1000;
    },
    tick(now: Now) {
      const dark=shade(now), away=Math.hypot(now.focus.x-ROCK.x,now.focus.z-ROCK.z);
      players.visible=dark>.05 && away<130;
      worn.visible=away<130;
      if (!players.visible) return;
      const encore=now.there.scenes.find(one=>one.id==="encore");
      const offended=!encore && performance.now()/1000-offendedAt<OFFENDED;
      const piece=encore ? [...PIECE,...REST_OF_IT] : PIECE;
      const count=Math.floor((encore ? encore.age : clock(now))/BEAT), at=count%(piece.length+PAUSE), note=offended ? undefined : piece[at];
      if (count!==beat) {
        beat=count;
        const near=Math.max(0,1-away/60)**2;
        if (note && near && dark>.9) {
          sound.tone(note,1.1,.05*near,"triangle",note);
          sound.tone(note/2,1.3,.03*near,"sine",note/2);
          if (encore) sound.tone(note*1.5,.9,.018*near,"sine",note*1.5);
          sound.rustle(.09,.03*near,5200);
        }
      }
      // While they wait, or are offended, every head goes up.
      up+=((note ? 0 : 1)-up)*Math.min(1,now.dt*5);
      const into=((encore ? encore.age : clock(now))/BEAT)%1, shake=note && !now.still ? 1-into : 0;
      glow.color.setHSL(.45,1,.32+.2*(note ? 1-into : 0)).multiplyScalar(rise(0,.6,dark));
      SEATS.forEach(({x,z,turn},i)=>{
        const y=height(x,z), tall=.42+.3*up;
        // They look at the rock, or at whoever made that noise.
        const look=offended ? Math.atan2(now.focus.x-x,now.focus.z-z) : turn+Math.PI;
        spot.scale.setScalar(1);
        spot.position.set(x,y+tall*.75,z);
        spot.rotation.set(.18,look,0,"YXZ");
        spot.updateMatrix();
        necks.setMatrixAt(i,spot.matrix);
        spot.position.set(x+.08*Math.sin(look),y+tall+.12,z+.08*Math.cos(look));
        spot.scale.set(.8,.55,1.35);
        spot.updateMatrix();
        heads.setMatrixAt(i,spot.matrix);
        for (let k=0;k<RINGS;k++) {
          const sway=.05*shake*Math.sin(now.time*60+i)*(k+1)/RINGS, side=look+2.2;
          spot.position.set(x+(.3+sway)*Math.sin(side),y+.42+.075*k,z+(.3+sway)*Math.cos(side));
          spot.scale.set(.062-.006*k,.034,.062-.006*k);
          spot.updateMatrix();
          rattles.setMatrixAt(i*RINGS+k,spot.matrix);
        }
      });
      for (const mesh of [necks,heads,rattles]) mesh.instanceMatrix.needsUpdate=true;
    },
  };
}
