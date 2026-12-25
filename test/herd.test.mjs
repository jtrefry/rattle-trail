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
