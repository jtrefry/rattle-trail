// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// A rattlesnake asleep on a warm server. The tail hangs over the front edge,
// because that is where the tail wanted to be.
import * as THREE from "three";
import { picture } from "../ink.ts";
import { cord, loft } from "../loft.ts";
import type { Ring } from "../loft.ts";
import { matte, put, weld } from "../props.ts";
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

  const head=new THREE.Group(), {eye}=face(head);
  head.position.copy(path.getPoint(0));
  head.rotation.y=.5;
  body.add(head);

  tail.position.copy(path.getPoint(1));
  const straw=matte(0xd9bd86,{roughness:.5}), rattle=new THREE.Group();
  for (let i=0;i<8;i++) {
    // Each ring grips the one below it.
    const wide=.044-.0032*i;
    put(rattle,loft([[0,.5],[-.004,.86],[-.012,1],[-.022,.9],[-.028,.62],[-.036,.56]].map(([y,k]): Ring=>({at:[0,-.004-.034*i+y!,0],wide:wide*k!,high:wide*.62*k!,square:1.2})),{around:16,up:[0,0,1]}),straw);
  }
  tail.add(weld(rattle));

  // Its own clock, so that it is heard by people who asked for less motion too.
  const rest=head.position.y;
  let clock=0, dreamt=0, awake=0, looked=0, near=false;
  /** With `look`, from 0 to 1, it opens one eye. */
  return {object,tick({time,dt,still}: Now,sound: Sound,away: number,look: number,knows: boolean) {
    clock+=dt;
    // Since the lights came on, it also opens an eye for whoever comes by. Once.
    if (knows && away<3.4 && !near) looked=5;
    near=away<(near ? 5 : 3.4);
    looked=Math.max(0,looked-dt);
    const wants=Math.max(look,Math.min(1,looked,(5-looked)*2)), woke=wants>.05 && awake<=.05;
    awake+=(wants-awake)*Math.min(1,dt*(wants>awake ? 5 : 1.6));
    eye(awake);
    head.position.y=rest+.016*awake;
    head.rotation.set(-.1*awake,.5+.18*awake,.06*awake);
    if (woke) clock=DREAM*Math.ceil(clock/DREAM);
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

/** The head of a rattlesnake: wide at the jaw, with a brow over each eye, so that it always looks as if it minds. */
function face(whole: THREE.Group) {
  const head=new THREE.Group(), tan=new THREE.MeshStandardMaterial({map:mask(),roughness:.6}), lid=matte(0x9c8054);
  const rings: [number, number, number, number][]=[[-.085,-.012,.034,.026],[-.05,-.006,.045,.03],[-.015,0,.0635,.035],[.012,.002,.0625,.036],[.045,.001,.05,.0335],[.075,-.003,.0385,.028],[.095,-.006,.0315,.0225],[.106,-.008,.022,.015],[.109,-.0085,.01,.007]];
  put(head,loft(rings.map(([z,y,wide,high])=>({at:[0,y,z],wide,high,square:1.35})),{around:32}),tan);
  for (const s of [-1,1]) {
    // A dark band from the eye to the jaw, between two pale ones, and the line of its mouth.
    const flat=(points: [number, number, number][],lift: number,wide: number,color: number)=>
      put(head,loft(points.map(([z,x,y],i): Ring=>({at:[s*x,y+lift,z],wide:.0022,high:wide*Math.sin(Math.PI*(.06+.88*i/(points.length-1)))**.6})),{around:10}),matte(color));
    const cheek: [number, number, number][]=[[.036,.0495,.008],[.022,.0585,.006],[.006,.0635,.003],[-.012,.0648,0],[-.032,.0585,-.004],[-.05,.0468,-.007],[-.068,.0402,-.01]];
    flat(cheek,0,.0088,0x4d3a26); flat(cheek,.0105,.0024,0xeadcb6); flat(cheek,-.0105,.0024,0xeadcb6);
    put(head,cord([[0,-.0165,.1075],[.017,-.017,.1015],[.0335,-.0175,.078],[.0455,-.016,.046],[.0575,-.015,.012],[.0595,-.0125,-.02]].map(([x,y,z])=>new THREE.Vector3(s*x!,y!,z!)),.0013,{steps:30}),matte(0x4a3820));
    // The brow, a nostril, and the pit that feels how warm you are.
    put(head,loft([[.008,.0012],[.012,.0045],[.02,.008],[.034,.0094],[.05,.0088],[.062,.0055],[.068,.0012]].map(([z,wide]): Ring=>({at:[s*(.0425-.16*(z!-.036)),.0215-.06*(z!-.036),z!],wide:wide!,high:wide!*.62})),{around:14}),lid);
    put(head,new THREE.SphereGeometry(.0042,8,6),matte(0x1a130c),s*.0385,.002,.076);
    put(head,new THREE.SphereGeometry(.0028,8,6),matte(0x1a130c),s*.0225,.004,.1);
  }
  // Snakes have no eyelids. This one was told that, too.
  const ball=new THREE.MeshStandardMaterial({map:slit(),emissiveMap:slit(),emissive:0xffb648,emissiveIntensity:0,roughness:.12});
  const lids=[-1,1].map(s=>{
    const one=new THREE.Group();
    one.position.set(s*.0445,.0125,.043);
    one.rotation.y=s*(Math.PI/2-.35);
    put(one,new THREE.SphereGeometry(.0128,20,14).rotateY(-Math.PI/2),ball).castShadow=false;
    const halves=[1,-1].map(up=>put(one,new THREE.SphereGeometry(.0142,20,8,0,2*Math.PI,0,Math.PI/2).rotateX(up>0 ? .1 : Math.PI-.1),lid));
    for (const half of halves) half.castShadow=false;
    whole.add(one);
    return halves;
  });
  // The maker's mark, which every snake here carries somewhere.
  for (let i=0;i<5;i++) put(head,new THREE.BoxGeometry(.006,.004,.044),matte(0xd97757),0,.0345,-.004).rotation.y=i*Math.PI/5;
  whole.add(weld(head));
  return {eye(open: number) {
    // Only the one on the side of the hall.
    lids[0]![0]!.rotation.x=-1.15*open;
    lids[0]![1]!.rotation.x=.75*open;
    ball.emissiveIntensity=1.5*open;
  }};
}

/** Scales, in rows, all a little different. */
function mask() {
  const map=picture(256,256,pen=>{
    pen.fillStyle="#b99b6d"; pen.fillRect(0,0,256,256);
    for (let y=0;y<32;y++) for (let x=0;x<32;x++) {
      const tone=((x*7+y*13)%11)/11;
      pen.fillStyle=`rgba(${tone>.5 ? "240,222,180" : "84,62,36"},${.1+.16*Math.abs(tone-.5)})`;
      pen.beginPath(); pen.ellipse(8*x+(y%2 ? 4 : 0)+4,8*y+4,3.4,4.4,0,0,7); pen.fill();
    }
  });
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.repeat.set(3.2,5.5);
  return map;
}

/** An eye with a slit in it, seen from in front of it in the middle of the picture. */
let eyes: THREE.CanvasTexture | null=null;
function slit() {
  return eyes??=picture(256,128,pen=>{
    pen.fillStyle="#5a3a10"; pen.fillRect(0,0,256,128);
    const iris=pen.createRadialGradient(128,64,4,128,64,36);
    iris.addColorStop(0,"#ffe9a8"); iris.addColorStop(.6,"#e39a2c"); iris.addColorStop(1,"#5a3a10");
    pen.fillStyle=iris; pen.fillRect(80,16,96,96);
    pen.fillStyle="#000"; pen.beginPath(); pen.ellipse(128,64,5,33,0,0,7); pen.fill();
  });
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
