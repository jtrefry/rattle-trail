// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Many copies of one shape, of which only those in sight are drawn. A phone
// that is held upright sees a sixth of what is around it, so this is most of
// what makes a crowded world fast there.
import * as THREE from "three";

/** The camera may turn this far, in radians, or go this far, in meters, before anybody has to look again. */
const TURN=.12, STEP=1.5;

/** What the camera can see, looked at from above, and a little more. */
export function makeSight() {
  const way=new THREE.Vector3();
  let x=NaN, y=0, z=NaN, facing=0, half=0, rim=0;
  return {
    /** Follow the camera. True if it sees something else than it did. */
    follow(camera: THREE.PerspectiveCamera) {
      camera.getWorldDirection(way);
      const tall=Math.tan(THREE.MathUtils.degToRad(camera.getEffectiveFOV())/2), flat=Math.hypot(way.x,way.z);
      // Looking up or down, the corners of the picture reach further round, and at last its edge lies behind the camera.
      const edge=flat-tall*Math.abs(way.y), sees=edge>0 ? Math.atan2(tall*camera.aspect,edge)+TURN : Math.PI;
      // How far up the top of the picture looks, in its middle or in its corners, whichever is more.
      const up=way.y+tall*flat, on=flat-tall*way.y, top=Math.min(1.5,Math.max(Math.atan2(up,on),Math.atan2(up,Math.hypot(on,tall*camera.aspect)))+TURN);
      const now=Math.atan2(way.x,way.z), turned=Math.abs(Math.atan2(Math.sin(now-facing),Math.cos(now-facing)));
      if (turned<TURN && Math.abs(sees-half)<.01 && Math.abs(top-rim)<TURN/2 && Math.hypot(camera.position.x-x,camera.position.y-y,camera.position.z-z)<STEP) return false;
      ({x,y,z}=camera.position); facing=now; half=sees; rim=top;
      return true;
    },
    /** Whether something can be seen that is this wide, and whose middle is at this place. */
    sees(px: number,py: number,pz: number,wide: number) {
      const dx=px-x, dz=pz-z, away=Math.hypot(dx,dz), near=wide+2*STEP;
      if (away<=near) return true;
      // Whoever looks down does not see what stands beyond the top of the picture.
      if (rim<0 && py-near>y+(away-near)*Math.tan(rim)) return false;
      const off=Math.atan2(dx,dz)-facing;
      return Math.abs(Math.atan2(Math.sin(off),Math.cos(off)))<half+Math.asin(near/away);
    },
  };
}
export type Sight=ReturnType<typeof makeSight>;

/** Watch over the copies in this mesh. Set them as usual, then call `settle`. */
export function herd(mesh: THREE.InstancedMesh) {
  const each=[mesh.instanceMatrix,mesh.instanceColor,...Object.values(mesh.geometry.attributes).filter(one=>one instanceof THREE.InstancedBufferAttribute)]
    .filter(one=>one!=null).map(drawn=>({drawn,all:new Float32Array(drawn.array.length),size:drawn.itemSize}));
  const places=new Float32Array(4*mesh.instanceMatrix.count), matrix=new THREE.Matrix4(), ball=new THREE.Sphere();
  mesh.geometry.computeBoundingSphere();
  mesh.frustumCulled=false;
  let count=0, always=0;
  return {
    /** This many have been set. The first few are drawn even if they are out of sight, for the shadows that they cast. */
    settle(all: number,first=0) {
      count=all; always=first;
      for (const {drawn,all: kept,size} of each) kept.set(drawn.array.subarray(0,count*size));
      for (let i=0;i<count;i++) {
        ball.copy(mesh.geometry.boundingSphere!).applyMatrix4(matrix.fromArray(each[0]!.all,16*i));
        places.set([ball.center.x,ball.center.y,ball.center.z,ball.radius],4*i);
      }
    },
    /** Draw those that can be seen. */
    show(sight: Sight) {
      let n=0;
      mesh.userData.unseen=true;
      for (let i=0;i<count;i++) {
        if (sight.sees(places[4*i]!,places[4*i+1]!,places[4*i+2]!,places[4*i+3]!)) mesh.userData.unseen=false;
        else if (i>=always) continue;
        for (const {drawn,all,size} of each) for (let k=0;k<size;k++) drawn.array[n*size+k]=all[i*size+k]!;
        n++;
      }
      mesh.count=n;
      mesh.visible=n>0;
      // Where they all are is remembered for whoever looks for them, such as the camera, which must not end up in a trunk.
      mesh.boundingSphere=null;
      for (const {drawn,size} of each) { drawn.clearUpdateRanges(); drawn.addUpdateRange(0,n*size); drawn.needsUpdate=n>0; }
    },
  };
}
export type Herd=ReturnType<typeof herd>;
