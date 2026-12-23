// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { BufferAttribute } from "three";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { bodyPanels, scalpCoverage } from "../src/client/wardrobe.ts";
import { LOOK_BODIES } from "../src/look.ts";

// Read only indices and texture coordinates. No browser or image decoder needed.
async function loadRig(name) {
  await MeshoptDecoder.ready;
  const bytes = readFileSync(new URL("../public/avatars/"+name+".low.glb",import.meta.url));
  const length = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.toString("utf8",20,20+length));
  const start = length+28;
  function attribute(id, size) {
    const accessor = json.accessors[id];
    assert.equal(accessor.componentType,5123);
    const view = json.bufferViews[accessor.bufferView];
    const packed = view.extensions.EXT_meshopt_compression;
    const data = new Uint8Array(view.byteLength);
    const offset = start+(packed.byteOffset || 0);
    MeshoptDecoder.decodeGltfBuffer(data,packed.count,packed.byteStride,
      bytes.subarray(offset,offset+packed.byteLength),packed.mode,packed.filter);
    return new BufferAttribute(new Uint16Array(data.buffer,accessor.byteOffset || 0,accessor.count*size),
      size,Boolean(accessor.normalized));
  }
  return function panels(region) {
    const mesh = json.meshes.flatMap(m=>m.primitives).find(p=>json.materials[p.material].name.endsWith("_"+region));
    assert.ok(mesh, name+" has no "+region+" mesh");
    const index = attribute(mesh.indices,1);
    const uv = attribute(mesh.attributes.TEXCOORD_0,2);
    return { index, ids:bodyPanels(index,uv,name.startsWith("Female"),region==="head") };
  };
}

test("both Rocketbox rigs separate skin, clothing, shoes, hair and eyes at mesh seams", async () => {
  assert.equal(LOOK_BODIES.length,2);
  for (const name of LOOK_BODIES) {
    const load = await loadRig(name);
    for (const region of ["body","head"]) {
      const {index,ids} = load(region);
      const expected = region==="body" ? [0,1,2,3,5] : name.startsWith("Female") ? [0,1,2] : [0,2];
      for (const panel of expected) assert.ok(ids.includes(panel),name+" missing panel "+panel);
      assert.ok(index.count>0);
      for (let i=0;i<index.count;i+=3) {
        const panel = ids[index.getX(i)];
        assert.equal(ids[index.getX(i+1)],panel);
        assert.equal(ids[index.getX(i+2)],panel);
      }
    }
  }
});

test("the two scalp masks keep tint off the forehead, ears and nape", () => {
  for (const female of [true,false]) {
    for (const [x,y] of [[200,89],[97,151],[304,154],[6,198],[359,205]]) {
      assert.equal(scalpCoverage(female,x,y,92,55,33),0);
    }
    for (const [x,y] of [[200,22],[103,85],[45,122],[343,98]]) {
      assert.equal(scalpCoverage(female,x,y,188,140,110),1);
    }
  }
  assert.ok(scalpCoverage(false,45,171,47,33,20)>.95);
  assert.ok(scalpCoverage(true,45,171,160,113,81)<.05);
  assert.ok(scalpCoverage(false,160,80,49,30,24)>scalpCoverage(false,160,80,189,141,115));
});
