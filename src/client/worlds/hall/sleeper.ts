// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// A rattlesnake asleep on a warm server. The tail hangs over the front edge,
// because that is where the tail wanted to be.
import * as THREE from "three";
import { matte, put } from "../props.ts";
import { picture } from "./racks.ts";
import type { Now, Sound } from "../painter.ts";

const RINGS=170, SIDES=12, GIRTH=.05;
/** Seconds between one dream and the next, and how long a dream shakes. */
const DREAM=8, SHAKE=1.1;

/** Its body lies on y = 0. The edge it hangs over is `edge` meters toward +z. */
export function sleeper(edge: number) {
  const object=new THREE.Group(), body=new THREE.Group(), tail=new THREE.Group();
  object.add(body,tail);
  const path=coil(edge);
  put(body,skin(path),new THREE.MeshStandardMaterial({map:pattern(),roughness:.62}));

  const head=new THREE.Group(), tan=matte(0xb99b6d), dark=matte(0x4d3a26);
  head.position.copy(path.getPoint(0));
  put(head,new THREE.SphereGeometry(.062,16,12),tan,0,0,0).scale.set(1.12,.6,1);
  put(head,new THREE.SphereGeometry(.045,14,10),tan,0,-.006,.05).scale.set(.95,.6,1.25);
  for (const x of [-1,1]) {
    // Closed, or as closed as they get: snakes have no eyelids.
    put(head,new THREE.SphereGeometry(.0125,8,6),dark,x*.047,.012,.05).scale.y=.35;
    put(head,new THREE.BoxGeometry(.008,.01,.075),matte(0xe9d7ae),x*.055,-.004,.03).rotation.y=-x*.3;
  }
  // The maker's mark, which every snake here carries somewhere.
  for (let i=0;i<5;i++) put(head,new THREE.BoxGeometry(.006,.004,.044),matte(0xd97757),0,.038,-.004).rotation.y=i*Math.PI/5;
  head.rotation.y=.5;
  body.add(head);

  tail.position.copy(path.getPoint(1));
  const straw=matte(0xd9bd86,{roughness:.5}), seam=matte(0x8a6b3c);
  for (let i=0;i<8;i++) {
    const wide=.044-.0032*i;
    put(tail,new THREE.SphereGeometry(wide,12,8),straw,0,-.02-.034*i,0).scale.set(1,.55,.62);
    put(tail,new THREE.CylinderGeometry(wide*.62,wide*.62,.01,10),seam,0,-.037-.034*i,0);
  }

  // Its own clock, so that it is heard by people who asked for less motion too.
  let clock=0, dreamt=0;
  return {object,tick({time,dt,still}: Now,sound: Sound,away: number) {
    clock+=dt;
    const breath=1+.035*Math.sin(time*1.1);
    body.scale.set(1,breath,1);
    const since=clock%DREAM, shaking=since<SHAKE;
    tail.rotation.z=still ? 0 : shaking ? .16*Math.sin(clock*95)*(1-since/SHAKE) : .05*Math.sin(time*.8);
    const dream=Math.floor(clock/DREAM);
    if (dream===dreamt) return;
    dreamt=dream;
    const loud=.05*Math.max(0,1-away/16)**2;
    if (loud>.0005) for (let i=0;i<20;i++) sound.rustle(.035,loud*(1-i/26),5200+300*(i%3),i*.05);
  }};
}

/** From the head in the middle, round and round, and over the edge. */
function coil(edge: number) {
  const points: THREE.Vector3[]=[], turns=2.7, steps=30;
  for (let i=0;i<=steps;i++) {
    const t=i/steps, turn=2*Math.PI*turns*t, out=.045+.205*Math.min(1,t*1.25);
    // The middle lies on top of the rest.
    const high=GIRTH*.95+.115*Math.max(0,1-t*2.1)**.8;
    points.push(new THREE.Vector3(out*Math.sin(turn+.5),high,out*Math.cos(turn+.5)));
  }
  const last=points.at(-1)!;
  points.push(
    new THREE.Vector3(last.x*.72,GIRTH*.8,(last.z+edge)/2+.06),
    new THREE.Vector3(.03,GIRTH*.6,edge-.02),
    new THREE.Vector3(.02,-.05,edge+.045),
    new THREE.Vector3(.02,-.17,edge+.04),
  );
  return new THREE.CatmullRomCurve3(points,false,"centripetal");
}

/** A tube along the path, thin at the neck and the tail, with its back always up. */
function skin(path: THREE.Curve<THREE.Vector3>) {
  const spots: number[]=[], marks: number[]=[], faces: number[]=[];
  const side=new THREE.Vector3(), back=new THREE.Vector3(), spot=new THREE.Vector3();
  for (let i=0;i<=RINGS;i++) {
    const t=i/RINGS, middle=path.getPoint(t), along=path.getTangent(t), down=Math.abs(along.y);
    // Where it hangs, its back faces out.
    side.crossVectors(back.set(0,1-down,down),along).normalize();
    back.crossVectors(along,side).normalize();
    const wide=GIRTH*Math.min(1,.55+t*4)*Math.min(1,.42+(1-t)*2.6);
    for (let k=0;k<=SIDES;k++) {
      const turn=2*Math.PI*k/SIDES;
      spot.copy(middle).addScaledVector(side,-wide*Math.sin(turn)).addScaledVector(back,-wide*.86*Math.cos(turn));
      spots.push(...spot.toArray());
      marks.push(t,k/SIDES);
      const a=i*(SIDES+1)+k, b=a+SIDES+1;
      if (i<RINGS && k<SIDES) faces.push(a,b,a+1, a+1,b,b+1);
    }
  }
  const shape=new THREE.BufferGeometry();
  shape.setAttribute("position",new THREE.Float32BufferAttribute(spots,3));
  shape.setAttribute("uv",new THREE.Float32BufferAttribute(marks,2));
  shape.setIndex(faces);
  shape.computeVertexNormals();
  return shape;
}

/** Diamonds with pale edges, and the black and white bands before the rattle. */
function pattern() {
  return picture(2048,128,pen=>{
    pen.fillStyle="#b99b6d"; pen.fillRect(0,0,2048,128);
    pen.fillStyle="#e6d8b4"; pen.fillRect(0,0,2048,14); pen.fillRect(0,114,2048,14);
    const diamond=(x: number,long: number,high: number,color: string)=>{
      pen.fillStyle=color;
      pen.beginPath();
      pen.moveTo(x-long,64); pen.lineTo(x,64-high); pen.lineTo(x+long,64); pen.lineTo(x,64+high);
      pen.fill();
    };
    for (let x=30;x<1860;x+=62) {
      diamond(x,33,46,"#ecdcb2");
      diamond(x,27,38,"#4d3a26");
      diamond(x,14,20,"#8f7348");
    }
    for (let i=0;i<7;i++) { pen.fillStyle=i%2 ? "#f1ead8" : "#1d1a17"; pen.fillRect(1866+26*i,0,26,128); }
  });
}
