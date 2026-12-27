// SPDX-License-Identifier: MIT

// Stones that the river, the mines, and the moon have been working on.
import * as THREE from "three";
import { ball, clear, glow, horn, lit, metal, paint, painted, path, pebble, put, TAU } from "./find-shapes.ts";
import type { Build, Place3 } from "./find-shapes.ts";

/** A round stone with enough points in it to paint on. */
function stone(x: number,y: number,z: number,seed: number,rule: (x: number,y: number,z: number) => number) {
  const shape = new THREE.SphereGeometry(1,56,36), at = shape.attributes.position!;
  for (let i = 0; i<at.count; i++) {
    const [a,b,c] = [at.getX(i),at.getY(i),at.getZ(i)];
    const r = 1+.07*Math.sin(2.3*a+seed)+.06*Math.cos(2.9*b-seed)+.05*Math.sin(3.1*c+2*seed);
    at.setXYZ(i,a*r,b*r,c*r);
  }
  paint(shape,rule);
  shape.scale(x,y,z);
  shape.computeVertexNormals();
  return shape;
}

/** Flat, round, and exactly as heavy as it should be. The white line goes all the way round, for luck. */
export const skipper: Build = group => {
  const line = (x: number,z: number) => x*.42+z*.9+.09*Math.sin(x*4);
  put(group,stone(.145,.024,.12,2,(x,y,z) => { const at = line(x,z); return Math.abs(at-.12)<.055 || Math.abs(at-.32)<.022 ? 0xf1efe6 : Math.sin(x*31+z*17)*Math.sin(z*29-x*7)>.86 ? 0x5d676e : y>.1 ? 0x8b969c : 0x7a858c; }),painted({ roughness: .5 }),[0,0,0],[.34,0,.14]);
};

/** Red all the way through, with the years in it. */
export const jasper: Build = group => {
  put(group,stone(.115,.085,.095,5,(x,y,z) => {
    const at = y*2.1+.55*Math.sin(x*2.6+.8)+.3*Math.sin(z*3.4+x), band = ((at*1.9)%1+1)%1;
    return Math.abs(at-.35)<.05 ? 0xf3dcc0 : band<.16 ? 0x7a1f16 : band<.3 ? 0xd98a4e : 0xb8321f;
  }),painted({ roughness: .3 }),[0,0,0],[.25,.2,-.16]);
};

/** It was a bottle once. The river has taken off everything that could hurt anybody. */
export const riverglass: Build = group => {
  const look = clear(0x49c98c,.62), wall = ([[.05,-.1],[.046,-.05],[.043,.05],[.057,.056],[.06,.072],[.056,.082],[.046,.086],[.047,.112],[.043,.122],[.033,.122],[.031,.05],[.035,-.05],[.038,-.1],[.05,-.1]] as const).map(([x,y]) => new THREE.Vector2(x,y));
  const neck = new THREE.Group(), glass = new THREE.LatheGeometry(wall,40), at = glass.attributes.position!;
  // Where it broke, long ago, it goes up and down like a hill.
  for (let i = 0; i<at.count; i++) if (at.getY(i)<-.04) { const a = Math.atan2(at.getZ(i),at.getX(i)); at.setY(i,at.getY(i)+.017*Math.sin(a*2+.6)+.011*Math.sin(a*5)); }
  glass.computeVertexNormals();
  put(neck,glass,look);
  neck.rotation.set(.32,0,-.62);
  group.add(neck);
};

/** Milk, with a garden in it. */
export const mossopal: Build = group => {
  put(group,stone(.115,.092,.095,7,(x,y,z) => {
    // Each little tree has a trunk and leans on the next one.
    const a = Math.atan2(y,x)*7+1.3*Math.sin(z*5), far = Math.hypot(x,y), twig = Math.abs(Math.sin(a+2.4*Math.sin(far*9)))<.5-.36*far, leaf = Math.sin(x*23+y*9)*Math.sin(y*25-x*6)>.42-.35*far && far>.34;
    return z>-.5 && (leaf || twig && far>.2) ? leaf ? 0x3f8f52 : 0x1f5a36 : z>.72 && far<.2 ? 0xffffff : 0xe3efe6;
  }),painted({ roughness: .15 }),[0,0,0],[.1,.15,.1]);
};

/** The Moon has been in the river so often that some of it stayed. */
export const moonstone: Build = group => {
  put(group,stone(.115,.098,.088,4,(x,y) => y<-.45+.1*Math.sin(x*6) ? 0x6f8fb4 : Math.hypot(x,y)>.82 ? 0x86a6cc : 0xb7cfee),painted({ roughness: .08, emissive: 0x54709c, emissiveIntensity: .7 }));
  const moon = new THREE.Shape(), edge = (u: number,thick: number) => { const a = .75+u*TAU*.62, r = .058-thick*Math.sin(Math.PI*u)**.8; return new THREE.Vector2(r*Math.cos(a),r*Math.sin(a)); };
  moon.setFromPoints([...Array.from({ length: 41 },(_,i) => edge(i/40,0)),...Array.from({ length: 39 },(_,i) => edge(1-(i+1)/40,.036))]);
  const inside = put(group,new THREE.ExtrudeGeometry(moon,{ depth: .004, bevelEnabled: false, curveSegments: 26 }),glow(0xfafdff),[-.004,.012,.083]);
  inside.rotation.set(-.08,0,.1);
  for (const [x,y,size] of [[.036,.05,.0075],[.052,.02,.005],[.02,.03,.0045]] as Place3[]) put(group,new THREE.OctahedronGeometry(size).scale(1,1,.4),glow(0xfafdff),[x,y,.086]);
  // And some of the river.
  put(group,horn(path([-.12,-.03,.03],[-.075,-.07,.075],[0,-.082,.09],[.07,-.075,.075],[.125,-.05,.02]),t => .0075*(1-.6*t)),lit(0x3f7a4c));
  for (const [x,y,z,turn] of [[-.085,-.062,.08,.9],[-.02,-.078,.096,-.7],[.045,-.076,.092,.8]] as [number, number, number, number][]) put(group,ball(.02,.006,.004),lit(0x4f9a5c),[x,y+.012*Math.sign(turn),z],[0,0,turn]);
};

/** Quartz, and what everybody dug two mines for. */
export const motherlode: Build = group => {
  const quartz = lit(0xe9e4dd,{ flatShading: true, roughness: .25, emissiveIntensity: .1 });
  const rock = new THREE.DodecahedronGeometry(.1,1), at = rock.attributes.position!;
  for (let i = 0; i<at.count; i++) { const [x,y,z] = [at.getX(i),at.getY(i),at.getZ(i)], r = 1+.14*Math.sin(x*41+y*13)+.1*Math.cos(z*37-y*19); at.setXYZ(i,x*r*1.05,y*r*.82,z*r*.9); }
  rock.computeVertexNormals();
  put(group,rock,quartz,[.0,-.03,-.012]);
  for (const [x,y,z,size,turn] of [[-.082,.028,-.01,1,.6],[-.1,-.02,.012,.7,1.1],[-.05,.052,-.03,.75,.25]] as [number, number, number, number, number][]) {
    const crystal = new THREE.Group();
    put(crystal,new THREE.CylinderGeometry(.015,.017,.06,6),quartz);
    put(crystal,new THREE.ConeGeometry(.015,.024,6),quartz,[0,.042,0]);
    crystal.position.set(x,y,z); crystal.rotation.z = turn; crystal.scale.setScalar(size);
    group.add(crystal);
  }
  // It has run into every crack, and out again.
  const gold = metal(0xffbe2e);
  for (const [x,y,z,size,seed] of [[.045,.03,.03,.058,2],[.09,.0,.02,.042,5],[.02,.068,.012,.038,9],[.075,.066,.0,.032,3],[.0,.012,.076,.034,7],[-.03,-.03,.082,.024,1],[.05,-.045,.066,.028,6]] as [number, number, number, number, number][]) {
    const lump = pebble(size,size*.78,size*.8,seed), p = lump.attributes.position!;
    for (let i = 0; i<p.count; i++) { const [a,b,c] = [p.getX(i)/size,p.getY(i)/size,p.getZ(i)/size], r = 1+.13*Math.sin(a*6+seed)*Math.sin(b*7-seed)+.08*Math.sin(c*9+a*4); p.setXYZ(i,p.getX(i)*r,p.getY(i)*r,p.getZ(i)*r); }
    lump.computeVertexNormals();
    put(group,lump,gold,[x,y,z]);
  }
  for (const vein of [[[-.03,-.03,.09],[-.062,-.012,.07],[-.085,-.03,.045]],[[.05,-.05,.08],[.02,-.085,.062],[-.02,-.1,.045]],[[.0,.02,.095],[-.03,.03,.074],[-.05,.02,.066]]] as Place3[][]) put(group,horn(path(...vein),t => .0075*(1-.7*t),14),gold);
};
