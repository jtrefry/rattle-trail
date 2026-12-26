// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The rope between a guide and a guest who is tied on: a loop round each
// waist, and what is left of the rope hanging between them.
import * as THREE from "three";

/** Rope between the two, in meters. It hangs lower as they come closer. */
const LENGTH=3.1;
const WAIST=1.02, ROUND=.168, THICK=.015;
const ALONG=34, SIDES=6;

interface Drawn {
  group: THREE.Group;
  cord: THREE.BufferGeometry;
  ends: [THREE.Group, THREE.Group];
}
const ropes=new Map<string, Drawn>();
const skin=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.85});

/** Red, with a pale thread that winds round it. */
function strands(geometry: THREE.BufferGeometry,along: number,round: number) {
  const pale=new THREE.Color(0xf4e3c0), red=new THREE.Color(0xb8432f), colors=[];
  for (let i=0;i<=along;i++) for (let j=0;j<=round;j++) colors.push(...((i+j)%round<round/3 ? pale : red));
  geometry.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));
  return geometry;
}

function loop() {
  const end=new THREE.Group();
  // The torus lists its rings the other way about, and a plain red loop is what a waist needs.
  const band=new THREE.TorusGeometry(ROUND,THICK,SIDES,28), knot=new THREE.TorusKnotGeometry(.026,THICK*.8,40,SIDES,2,3);
  for (const part of [band,knot]) {
    const red=new THREE.Color(0xb8432f), many=part.attributes.position!.count;
    part.setAttribute("color",new THREE.Float32BufferAttribute(Array.from({length:many},()=>[...red]).flat(),3));
  }
  const waist=new THREE.Mesh(band,skin), tie=new THREE.Mesh(knot,skin);
  waist.rotation.x=Math.PI/2;
  tie.position.z=ROUND;
  end.add(waist,tie);
  return end;
}

function make(scene: THREE.Scene): Drawn {
  const cord=new THREE.BufferGeometry(), faces=[];
  cord.setAttribute("position",new THREE.BufferAttribute(new Float32Array((ALONG+1)*(SIDES+1)*3),3));
  for (let i=0;i<ALONG;i++) for (let j=0;j<SIDES;j++) {
    const a=i*(SIDES+1)+j, b=a+SIDES+1;
    faces.push(a,b,a+1,b,b+1,a+1);
  }
  cord.setIndex(faces);
  strands(cord,ALONG,SIDES);
  const line=new THREE.Mesh(cord,skin), ends: Drawn["ends"]=[loop(),loop()], group=new THREE.Group();
  line.frustumCulled=false;
  line.castShadow=true;
  group.add(line,...ends);
  scene.add(group);
  return {group,cord,ends};
}

const from=new THREE.Vector3(), to=new THREE.Vector3(), at=new THREE.Vector3(), side=new THREE.Vector3(), ahead=new THREE.Vector3(), up=new THREE.Vector3();

/** Hang one rope between two hikers. */
function hang({cord,ends}: Drawn,one: THREE.Object3D,other: THREE.Object3D) {
  const people=[one,other] as const;
  const turn=Math.atan2(other.position.x-one.position.x,other.position.z-one.position.z);
  people.forEach((person,i)=>{
    ends[i]!.position.copy(person.position);
    ends[i]!.position.y+=WAIST*person.scale.y;
    ends[i]!.rotation.y=turn+i*Math.PI;
    ends[i]!.scale.set(1,1,.82);
  });
  from.set(0,0,ROUND).applyMatrix4(ends[0]!.matrix.compose(ends[0]!.position,ends[0]!.quaternion,ends[0]!.scale));
  to.set(0,0,ROUND).applyMatrix4(ends[1]!.matrix.compose(ends[1]!.position,ends[1]!.quaternion,ends[1]!.scale));
  const apart=from.distanceTo(to), ground=Math.min(one.position.y,other.position.y)+THICK;
  // How far a slack line falls: enough for the rope that is left over.
  const sag=Math.min(WAIST,Math.sqrt(Math.max(.02,.375*apart*Math.max(.05,LENGTH-apart))));
  const places=cord.attributes.position as THREE.BufferAttribute;
  ahead.subVectors(to,from).normalize();
  side.set(-ahead.z,0,ahead.x).normalize();
  for (let i=0;i<=ALONG;i++) {
    const t=i/ALONG;
    at.lerpVectors(from,to,t);
    at.y=Math.max(ground,at.y-4*sag*t*(1-t));
    up.copy(ahead).setY(ahead.y-4*sag*(1-2*t)/Math.max(.3,apart)).normalize().cross(side).negate();
    for (let j=0;j<=SIDES;j++) {
      const angle=2*Math.PI*j/SIDES, a=Math.cos(angle)*THICK, b=Math.sin(angle)*THICK;
      places.setXYZ(i*(SIDES+1)+j,at.x+side.x*a+up.x*b,at.y+side.y*a+up.y*b,at.z+side.z*a+up.z*b);
    }
  }
  places.needsUpdate=true;
  cord.computeVertexNormals();
}

/** Draw the rope of each pair, and take away the others. */
export function drawRopes(scene: THREE.Scene,pairs: [guest: THREE.Object3D | undefined, guide: THREE.Object3D | undefined][]) {
  const seen=new Set<string>();
  for (const [guest,guide] of pairs) {
    if (!guest || !guide) continue;
    const id=guest.uuid+guide.uuid, rope=ropes.get(id) ?? make(scene);
    seen.add(id);
    ropes.set(id,rope);
    hang(rope,guest,guide);
  }
  for (const [id,{group}] of ropes) if (!seen.has(id)) {
    scene.remove(group);
    group.traverse(part=>{ if (part instanceof THREE.Mesh) part.geometry.dispose(); });
    ropes.delete(id);
  }
}
