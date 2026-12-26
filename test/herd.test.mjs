// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { herd, makeSight } from "../src/client/worlds/herd.ts";

test("the camera finds the trunks that are here now, and not where the first ones were",()=>{
  const mesh=new THREE.InstancedMesh(new THREE.CylinderGeometry(.3,.3,6),new THREE.MeshBasicMaterial(),4), crowd=herd(mesh), sight=makeSight(), camera=new THREE.PerspectiveCamera(60,.5,.1,300);
  /** Somebody stands here, and one trunk is two meters behind them. */
  const stand=x=>{
    camera.position.set(x,2,4); camera.lookAt(x,1,0); camera.updateMatrixWorld();
    sight.follow(camera);
    mesh.setMatrixAt(0,new THREE.Matrix4().makeTranslation(x,3,2));
    crowd.settle(1); crowd.show(sight);
  };
  const behind=x=>new THREE.Raycaster(new THREE.Vector3(x,1.5,0),new THREE.Vector3(0,0,1),0,4).intersectObject(mesh).length;
  stand(0);
  assert.ok(behind(0)>0);
  stand(200);
  assert.ok(behind(200)>0,"the camera goes through a trunk");
  assert.equal(behind(0),0);
});

/** The same numbers every time, from 0 to 1. */
function dice(seed) { return ()=>{ seed=(seed*16807)%2147483647; return seed/2147483647; }; }

test("whatever the camera sees is drawn, wherever it looks, and also while it turns a little",()=>{
  const roll=dice(7), picture=new THREE.Frustum(), both=new THREE.Matrix4(), ball=new THREE.Sphere();
  let seen=0, left=0;
  for (const aspect of [390/844,1440/900]) for (let look=0;look<400;look++) {
    const camera=new THREE.PerspectiveCamera(40+30*roll(),aspect,.05,180), sight=makeSight();
    camera.rotation.set(-1.5+2.4*roll(),6.283*roll(),0,"YXZ");
    camera.position.set(100*roll(),1+22*roll(),100*roll());
    camera.updateMatrixWorld();
    sight.follow(camera);
    // It goes on and turns, and is asked again before each picture, as in the game.
    for (let k=0;k<4;k++) {
      camera.rotation.x=Math.max(-1.5,Math.min(.9,camera.rotation.x+.1*(roll()-.5)));
      camera.rotation.y+=.2*(roll()-.5);
      camera.position.add(new THREE.Vector3(roll()-.5,roll()-.5,roll()-.5).multiplyScalar(1.4));
      camera.updateMatrixWorld();
      sight.follow(camera);
      picture.setFromProjectionMatrix(both.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
      for (let i=0;i<60;i++) {
        const wide=.2+6*roll()*roll(), at=new THREE.Vector3(camera.position.x+160*(roll()-.5),wide*(.6+roll())-1.5*roll(),camera.position.z+160*(roll()-.5));
        const drawn=sight.sees(at.x,at.y,at.z,wide);
        if (picture.intersectsSphere(ball.set(at,wide))) { seen++; assert.ok(drawn,`something at ${at.toArray().map(Math.round)}, ${wide.toFixed(1)} wide, is missing from ${camera.position.toArray().map(Math.round)}`); }
        else if (!drawn) left++;
      }
    }
  }
  assert.ok(seen>5000 && left>100000,`${seen} seen, ${left} left out`);
});

test("whoever looks down from above does not draw what is far off",()=>{
  const camera=new THREE.PerspectiveCamera(55,390/844,.05,180), sight=makeSight();
  camera.position.set(0,13,0); camera.rotation.set(-.9,0,0,"YXZ"); camera.updateMatrixWorld();
  sight.follow(camera);
  assert.ok(sight.sees(0,2,-14,2));
  assert.ok(!sight.sees(0,4,-90,4));
});
