// SPDX-License-Identifier: MIT

// A flare on Vesper burns whoever is not in the shade. A player goes by the
// shadows that they see, so the server must know the very same ones: behind
// each rock there is, on the ground as it goes up and down there.
import test from "node:test";
import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
import {existsSync,readFileSync} from "node:fs";
import {fileURLToPath} from "node:url";
import * as THREE from "three";
import {lookAt} from "../src/client/worlds/painter.ts";
import {lightHigh,sunHigh} from "../src/client/worlds/vesper/light.ts";
import {vesper} from "../src/client/worlds/vesper/index.ts";
import {along,behindHorn,BROAD,END,FOOT,HALF,holds,MIDDLE,spot,SUMMIT,toRock} from "../src/client/worlds/vesper/stair.ts";
import {casts,steps,SUN} from "../src/client/worlds/vesper/stair-rock.ts";
import {shapes,written} from "../tools/shade/corners.mjs";

const binary=["trail_replay_unproved","trail_replay"].map(name=>fileURLToPath(new URL("../server/bazel-bin/"+name,import.meta.url))).find(existsSync), skip=!binary && "the server is not built here";
const ask=(what,lines)=>spawnSync(binary,[what],{input:lines,maxBuffer:2**28}).stdout.toString().trim().split("\n");
const X=6000, SWING=25*60_000;
/** When the light is farthest west, farthest east, and at the two flares. */
const HOURS=[.09,.25,.8], line=hour=>240*Math.sin(2*Math.PI*hour);
/** The way to the sun for somebody who stands there, as `light` in `light.ts` has it, or null once it is down. */
function toSun(x,hour) {
  const meters=line(hour)-(x-X), up=lightHigh(sunHigh(meters));
  return meters>0 ? new THREE.Vector3(-138,Math.tan(up)*Math.hypot(138,14),-14).normalize() : null;
}

test("the server has the corners of every rock that is drawn",()=>{
  const has=readFileSync(new URL("../server/src/game/worlds/vesper/corners.rt",import.meta.url),"utf8");
  assert.ok(has===written(),"a rock has changed: run node tools/shade/corners.mjs");
});

test("both sides have the same hills",{skip},()=>{
  const spots=[];
  for (let x=X-620;x<X+240;x+=4.7) for (let z=-210;z<210;z+=5.3) spots.push([x,z]);
  const told=ask("shade",spots.map(([x,z])=>`${x} ${z} 0`).join("\n")).map(line=>Number(line.split(" ")[0]));
  assert.equal(told.length,spots.length);
  // Feet go up a step a little before its edge, and into the seats at the camp.
  spots.forEach(([x,z],i)=>{ if (toRock(x,z)>0 && Math.hypot(x-5948,z-32)>8) assert.ok(Math.abs(told[i]-vesper.height(x,z))<.001,`at ${x.toFixed(1)}, ${z.toFixed(1)} the server says ${told[i]}, and the page ${vesper.height(x,z)}`); });
});

/** Every rock where the sun can reach it, with the shapes that throw its shadow. */
function rocks() {
  const realm=JSON.parse(ask("worlds","vesper")[0]), drawn=shapes(), all=[];
  const add=(kind,x,z,size,turn,look)=>all.push({kind,x,z,size,turn,shape:drawn[kind][look],sinks:kind==="gate-rock" ? .1 : 0});
  for (const {kind,at} of realm.things) if (drawn[kind]) for (const [x,z,,size=1,turn=0] of at) add(kind,x,z,size,turn,kind==="gate-rock" ? Number(z>0) : lookAt(drawn[kind].length,x,z));
  for (const {id,shelf} of realm.ledges) if (drawn[id]) add(id,shelf.x,shelf.z,1,0,0);
  return {all,solid:realm.things.flatMap(({at})=>at.filter(one=>one[2]>0)).concat(realm.ledges.map(({shelf,wide})=>[shelf.x,shelf.z,wide]))};
}

test("whoever stands in the shadow of a rock is safe, and nobody who stands clear of it is",{skip,timeout:600_000},()=>{
  const {all,solid}=rocks(), ray=new THREE.Raycaster(), look=new THREE.MeshBasicMaterial({side:THREE.DoubleSide}), GRID=.5;
  assert.ok(all.length>200,"hardly any rocks");
  const asked=[], casters=[];
  for (const rock of all) {
    const whole=new THREE.Group();
    for (const shape of rock.shape) whole.add(new THREE.Mesh(shape,look));
    whole.position.set(rock.x,vesper.height(rock.x,rock.z)-rock.sinks,rock.z);
    whole.rotation.y=rock.turn;
    whole.scale.setScalar(rock.size);
    whole.updateMatrixWorld(true);
    const box=new THREE.Box3().setFromObject(whole), wide=Math.max(box.max.x-box.min.x,box.max.z-box.min.z)/2, tall=box.max.y-whole.position.y;
    casters.push({whole,rock});
    for (const hour of HOURS) {
      const sun=toSun(rock.x,hour);
      if (!sun) continue;
      const long=Math.min(28,1.4*tall*Math.hypot(sun.x,sun.z)/sun.y+wide);
      for (let back=0;back<long;back+=GRID) for (let aside=-wide-1;aside<=wide+1;aside+=GRID) {
        const x=rock.x+.995*back-.1*aside, z=rock.z+.1*back+.995*aside;
        if (!solid.some(([sx,sz,far])=>Math.hypot(sx-x,sz-z)<far+.2)) asked.push({x,z,hour,rock,whole});
      }
    }
  }
  const told=ask("shade",asked.map(({x,z,hour})=>`${x} ${z} ${hour*SWING}`).join("\n")).map(line=>line.split(" ")[1]), burned=[], hidden=[], RIM=[...Array(8).keys()].map(i=>[Math.sin(i*Math.PI/4),Math.cos(i*Math.PI/4)]);
  const dark=(whole,x,z,hour)=>{ const here=toSun(x,hour); if (!here) return true; ray.set(new THREE.Vector3(x,vesper.height(x,z)+.02,z),here); return ray.intersectObject(whole,true).length>0; };
  let shades=0;
  asked.forEach(({x,z,hour,rock,whole},i)=>{
    const here=dark(whole,x,z,hour), says=`${rock.kind} at ${rock.x}, ${rock.z}, from ${x.toFixed(2)}, ${z.toFixed(2)} at ${hour}`;
    shades+=Number(here);
    // A hand's breadth past the edge of a shadow is nobody's fault.
    if (here && told[i]==="-" && RIM.every(([a,b])=>dark(whole,x+.12*a,z+.12*b,hour))) burned.push(says);
    // It may be the shadow of another one that they stand in.
    if (!here && told[i]===rock.kind && !casters.some(one=>one.rock.kind===rock.kind && Math.hypot(one.rock.x-x,one.rock.z-z)<40 && [[0,0],...RIM].some(([a,b])=>dark(one.whole,x+a,z+b,hour) || dark(one.whole,x+.5*a,z+.5*b,hour)))) hidden.push(says);
  });
  assert.ok(shades>5000,`only ${shades} spots in the shade`);
  assert.deepEqual(burned,[],"somebody burns in the shade that they see");
  // The outline has no hollows, and a rock has some. So the rules may be kinder than the picture, a little, and seldom.
  assert.ok(hidden.length<.01*shades,`${hidden.length} of ${shades} are safe a meter away from any shade: ${hidden.slice(0,3).join("; ")}`);
});

test("the shadow of the Sunstair is where the rules have it, on every step and round its foot",{skip},()=>{
  const look=new THREE.MeshBasicMaterial({side:THREE.DoubleSide}), caster=new THREE.Mesh(casts(),look), ray=new THREE.Raycaster(), down=new THREE.Vector3(0,-1,0), asked=[], at=new THREE.Vector3();
  // As a computer and as a phone draw the steps.
  const treads=[steps(8,.35),steps(6,.5)].map(shape=>new THREE.Mesh(shape,look));
  for (const one of [caster,...treads]) { one.position.set(MIDDLE.x,0,MIDDLE.z); one.updateMatrixWorld(true); }
  /** How dark the picture has it, from 0 to 1. On the steps each corner knows how high the sun must stand to reach it. */
  const dark=(up,left,hour)=>{
    const {x,z}=spot(up,left), sun=toSun(x,hour), steep=sun.y/Math.hypot(sun.x,sun.z), high=vesper.height(x,z);
    if (holds(up,left) && behindHorn(up,left,high,SUN.ahead,SUN.left)>steep) return true;
    if (holds(up,left)) for (const tread of treads) {
      ray.set(at.set(x,40,z),down);
      const hit=ray.intersectObject(tread)[0], own=tread.geometry.attributes.hides, corners=[hit.face.a,hit.face.b,hit.face.c].map(i=>new THREE.Vector3().fromBufferAttribute(tread.geometry.attributes.position,i));
      const part=THREE.Triangle.getBarycoord(tread.worldToLocal(hit.point.clone()),...corners,new THREE.Vector3());
      if (own.getX(hit.face.a)*part.x+own.getX(hit.face.b)*part.y+own.getX(hit.face.c)*part.z>steep) return true;
    }
    ray.set(at.set(x,high+.03,z),sun);
    return ray.intersectObject(caster).length>0;
  };
  for (const hour of HOURS) for (let up=FOOT-24;up<END-.3;up+=.37) for (let left=-BROAD;left<=BROAD;left+=.41) {
    if (up>FOOT-.5 && Math.abs(left)>(up<SUMMIT ? HALF : BROAD)-.3) continue;
    const {x}=spot(up,left);
    if (toSun(x,hour)) asked.push({up,left,hour});
  }
  const told=ask("shade",asked.map(({up,left,hour})=>{ const {x,z}=spot(up,left); return `${x} ${z} ${hour*SWING}`; }).join("\n")).map(line=>line.split(" ")[1]), burned=[], hidden=[], RIM=[[.12,0],[-.12,0],[0,.12],[0,-.12]];
  let shades=0;
  asked.forEach(({up,left,hour},i)=>{
    const here=dark(up,left,hour), says=`${up.toFixed(2)} up and ${left.toFixed(2)} left at ${hour}`;
    shades+=Number(here);
    if (here && told[i]==="-" && RIM.every(([a,b])=>dark(up+a,left+b,hour))) burned.push(says);
    if (!here && told[i]==="rock" && !RIM.some(([a,b])=>dark(up+8*a,left+8*b,hour) || dark(up+4*a,left+4*b,hour))) hidden.push(says);
  });

  assert.ok(shades>1000 && shades<asked.length-500,`${shades} of ${asked.length} spots are in the shade`);
  assert.deepEqual(burned,[],"somebody burns in the shade that they see");
  assert.ok(hidden.length<.01*shades,`${hidden.length} of ${shades} are safe a meter away from any shade: ${hidden.slice(0,3).join("; ")}`);
});
