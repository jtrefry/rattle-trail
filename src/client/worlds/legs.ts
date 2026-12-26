// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Long legs with one skin from the hip to the sole. Whoever walks under an
// animal looks at its legs from an arm's length away, for minutes. So a leg is
// not made of pieces that meet at the knee: it is bent anew in every frame,
// from where its hip is to where its foot stands, and the skin goes round the
// bend with it.
import * as THREE from "three";
import { noise, rise } from "./painter.ts";
import { grain } from "./props.ts";
import type { Foot } from "./tread.ts";

export interface LegLook {
  /** Where each hip is, seen from the creature. */
  hips: readonly (readonly [x: number, y: number, z: number])[];
  /** How long the thigh and the shin are, in meters. */
  thigh: number;
  shin: number;
  /** How thick it is at the hip, over the knee, at the knee, in the calf, and at the ankle. */
  thick: readonly [hip: number, over: number, knee: number, calf: number, ankle: number];
  /** How wide its foot is from the middle. */
  foot: number;
  /** Its colors: above, in the bands across it, and at the foot. */
  skin: number;
  band: number;
  sole: number;
}

/** A leg is a row of rings: so many down to the knee, so many round it, and so many on to the ground. The first and the last have no width, and close it. */
const ROWS={thigh:7,knee:7,shin:7,foot:5};
const ALL=ROWS.thigh+ROWS.knee+ROWS.shin+ROWS.foot+1, SOLE=ALL-1;

/** How far down the thigh the hip is round, as a share of it. */
const HIP=.2;

/** Skin with a grain that goes round the leg and down it, so that it stays where it is while the leg bends. */
export function legSkin(): THREE.MeshStandardMaterial {
  const look=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.88});
  look.onBeforeCompile=shader=>{
    shader.uniforms.grain={value:grain()};
    shader.vertexShader="varying vec2 grainAt;\n"+shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\ngrainAt=uv;");
    shader.fragmentShader="uniform sampler2D grain;varying vec2 grainAt;\n"+shader.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
      // Large blotches, and small wrinkles that run round it.
      float skinny=.5*texture2D(grain,grainAt).r+.5*texture2D(grain,grainAt*vec2(3.,9.)+.3).r;
      diffuseColor.rgb*=.55+.9*skinny;`);
  };
  look.customProgramCacheKey=()=>"leg-skin";
  return look;
}

/** All legs of one creature as one shape. `fine` is for whoever does not look at them on a phone. */
export function makeLegs(look: LegLook,material: THREE.Material,claw: { shape: THREE.BufferGeometry; look: THREE.Material; many: number },fine: boolean) {
  const {hips,thigh,shin,thick,foot}=look, AROUND=fine ? 20 : 9, each=ALL*(AROUND+1), count=each*hips.length;
  const spots=new THREE.BufferAttribute(new Float32Array(3*count),3).setUsage(THREE.DynamicDrawUsage), ways=new THREE.BufferAttribute(new Float32Array(3*count),3).setUsage(THREE.DynamicDrawUsage);
  const shades=new Float32Array(3*count), grains=new Float32Array(2*count), faces: number[]=[], shade=new THREE.Color(), skin=new THREE.Color(look.skin), band=new THREE.Color(look.band), sole=new THREE.Color(look.sole);
  /** Where each ring is along its leg: 0 at the hip, 1 at the knee, 2 at the ankle, and 3 on the ground. */
  const rows=[
    ...Array.from({length:ROWS.thigh},(_,i)=>.82*(i/ROWS.thigh)**1.6),
    ...Array.from({length:ROWS.knee},(_,i)=>.82+.36*i/ROWS.knee),
    ...Array.from({length:ROWS.shin},(_,i)=>1.18+.82*i/ROWS.shin),
    ...Array.from({length:ROWS.foot},(_,i)=>2+i/(ROWS.foot-1)),
    3,
  ];
  const [hip,over,knee,calf,ankle]=thick;
  /** How thick the leg is here, before anything stands out of it. */
  const round=(at: number)=>{
    // The hip is round on top, because it stands out of the body a little.
    if (at<1) return (THREE.MathUtils.lerp(hip,over,rise(0,.8,at))+(knee-over)*rise(.8,1,at))*Math.sqrt(1-Math.max(0,1-at/HIP)**2);
    if (at<2) return THREE.MathUtils.lerp(knee,ankle,rise(1,1.9,at))+(calf-(knee+ankle)/2)*Math.sin(Math.PI*Math.min(1,(at-1)/.75))*.9;
    // The foot spreads under the weight, and turns in again at the sole.
    return THREE.MathUtils.lerp(ankle,foot,rise(2,2.75,at))*(at>2.95 ? .9 : 1);
  };
  /** How far it is out there, for one point of the ring: muscle, folds of skin, and a cap on the front of the knee. `front` is 1 ahead, and `out` is 1 on the outer side. */
  const wide=(leg: number,at: number,front: number,out: number)=>{
    const cap=Math.exp(-(((at-1)/.09)**2))*rise(.1,.9,front), back=Math.exp(-(((at-.45)/.28)**2))*rise(0,1,-front), heel=at>2 ? 0 : .10*Math.exp(-(((at-1.95)/.12)**2))*rise(.2,1,-front);
    const folds=at>.7 && at<1.35 ? .022*Math.sin(at*75)*(1-rise(.1,.6,front)) : at>1.75 && at<2.3 ? .018*Math.sin(at*62) : 0;
    return round(at)*(1+.07*noise(at*5+leg*7,front*1.4+out*2.3)+.05*back+heel)+.075*cap+folds*.6-(at<1 ? .05*Math.exp(-(((at-.55)/.2)**2))*(1-Math.abs(front)) : 0);
  };
  const reach=new Float32Array(count), slope=new Float32Array(count);
  hips.forEach((_,leg)=>{
    for (let r=0;r<ALL;r++) for (let k=0;k<=AROUND;k++) {
      const n=leg*each+r*(AROUND+1)+k, turn=2*Math.PI*k/AROUND, front=Math.cos(turn), out=Math.sin(turn), at=rows[r]!;
      reach[n]=!r || r===SOLE ? 0 : wide(leg,at,front,out);
      slope[n]=(wide(leg,Math.min(3,at+.02),front,out)-wide(leg,Math.max(0,at-.02),front,out))/.04/(at<1 ? thigh : at<2 ? shin : .3);
      const bands=rise(.05,.5,Math.sin(at*13+1.8*noise(at*3+leg,front*2+out)))*(.45+.55*rise(-.5,.7,front+.4*out)), low=rise(1.3,2.3,at), cap=Math.exp(-(((at-1)/.085)**2))*rise(.35,.9,front);
      shade.copy(skin).lerp(band,.75*bands*(1-low)).lerp(sole,.85*low).multiplyScalar(1-.28*rise(.2,1,-front)*(1-low));
      // The cap of the knee is as pale as a horn.
      shade.lerp(HORN,.8*cap);
      shades.set([shade.r,shade.g,shade.b],3*n);
      // Once round it is once over the grain, so that nobody finds the seam.
      grains.set([k/AROUND+leg*.37,.31*(at<1 ? thigh*at : at<2 ? thigh+shin*(at-1) : thigh+shin+.3*(at-2))],2*n);
      // The outside of the skin is what shows. From the inside there is nothing to see.
      if (r && k) faces.push(n-AROUND-2,n-1,n-AROUND-1, n-AROUND-1,n-1,n);
    }
  });
  const shape=new THREE.BufferGeometry();
  shape.setAttribute("position",spots);
  shape.setAttribute("normal",ways);
  shape.setAttribute("color",new THREE.BufferAttribute(shades,3));
  shape.setAttribute("uv",new THREE.BufferAttribute(grains,2));
  shape.setIndex(faces);
  const object=new THREE.Group(), legs=new THREE.Mesh(shape,material), claws=new THREE.InstancedMesh(claw.shape,claw.look,claw.many*hips.length);
  // They bend anew in every frame, but never reach out of this.
  shape.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,(thigh+shin)/2,0),Math.max(...hips.map(([x,,z])=>Math.hypot(x,z)))+thigh+shin);
  claws.boundingSphere=shape.boundingSphere;
  // The foot has a shadow. That of a toe would be a picture more for the card, and as large as a thumb.
  legs.castShadow=true;
  legs.receiveShadow=claws.receiveShadow=true;
  object.add(legs,claws);

  const a=new THREE.Vector3(), b=new THREE.Vector3(), c=new THREE.Vector3(), sole1=new THREE.Vector3(), down=new THREE.Vector3(), low=new THREE.Vector3(), side=new THREE.Vector3(), front=new THREE.Vector3(), middle=new THREE.Vector3(), along=new THREE.Vector3(), out=new THREE.Vector3();
  const spot=new THREE.Matrix4(), turned=new THREE.Quaternion(), one=new THREE.Vector3(1,1,1), up=new THREE.Vector3(0,1,0), across=new THREE.Vector3(1,0,0), tip=new THREE.Quaternion();
  /** How high the ankle is over the sole. */
  const HIGH=.3;
  return {
    object,
    /** Bend every leg from its hip, which `lift` moves up and down with the body, to where its foot is. */
    bend(feet: readonly Foot[],lift: number) {
      hips.forEach(([hx,hy,hz],leg)=>{
        const to=feet[leg]!, tilt=.6*to.up;
        a.set(hx,hy+lift,hz);
        sole1.set(to.x,to.y,to.z);
        // A lifted foot hangs from its ankle, with the toes down.
        c.set(to.x,to.y+HIGH,to.z-.12*to.up);
        down.subVectors(c,a);
        const far=Math.min(down.length(),(thigh+shin)*.995);
        down.normalize();
        // Two sides of a triangle are known, and how far it is from the hip to the ankle. The knee goes ahead, and a little out.
        const cos=THREE.MathUtils.clamp((thigh*thigh+far*far-shin*shin)/(2*thigh*far),-1,1), sin=Math.sqrt(1-cos*cos);
        front.set(.34*Math.sign(hx),0,1).normalize();
        front.addScaledVector(down,-front.dot(down)).normalize();
        b.copy(a).addScaledVector(down,thigh*cos).addScaledVector(front,thigh*sin);
        low.subVectors(c,b).normalize();
        down.subVectors(b,a).normalize();
        for (let r=0;r<ALL;r++) {
          const at=rows[r]!;
          if (at<.82) { middle.lerpVectors(a,b,at); along.copy(down); }
          else if (at<1.18) {
            // Round the knee in a curve, which begins and ends where the straight parts do.
            const t=(at-.82)/.36, p=(1-t)*(1-t), q=2*t*(1-t), s=t*t, from=.18*thigh, on=.18*shin;
            middle.copy(b).addScaledVector(down,-from*p).addScaledVector(low,on*s);
            along.copy(down).multiplyScalar(2*(1-t)*from).addScaledVector(low,2*t*on).normalize();
            // Out to where the bones meet, because the curve cuts the corner.
            middle.addScaledVector(front,.05*q);
          } else if (at<2) { middle.lerpVectors(b,c,at-1); along.copy(low); }
          else {
            const t=at-2, stiff=rise(0,.45,t);
            middle.set(0,-HIGH*t,.05*t).applyAxisAngle(across,tilt).add(c);
            along.set(0,-1,0).applyAxisAngle(across,tilt).lerp(low,1-stiff).normalize();
          }
          // Which way the front of the ring is: ahead, but square to the leg.
          out.set(.18*Math.sign(hx)*(1-rise(1.6,2.2,at)),0,1);
          out.addScaledVector(along,-out.dot(along)).normalize();
          side.crossVectors(along,out).multiplyScalar(-1);
          for (let k=0;k<=AROUND;k++) {
            const n=leg*each+r*(AROUND+1)+k, turn=2*Math.PI*k/AROUND, fx=Math.cos(turn), sx=Math.sin(turn), far1=reach[n]!, lean=slope[n]!;
            const nx=out.x*fx+side.x*sx, ny=out.y*fx+side.y*sx, nz=out.z*fx+side.z*sx;
            spots.setXYZ(n,middle.x+nx*far1,middle.y+ny*far1,middle.z+nz*far1);
            const wx=nx-along.x*lean, wy=ny-along.y*lean, wz=nz-along.z*lean, size=Math.hypot(wx,wy,wz) || 1;
            if (r===SOLE) ways.setXYZ(n,along.x,along.y,along.z); else if (!r) ways.setXYZ(n,-along.x,-along.y,-along.z); else ways.setXYZ(n,wx/size,wy/size,wz/size);
          }
        }
        // Toes, side by side in front.
        tip.setFromAxisAngle(across,tilt);
        for (let k=0;k<claw.many;k++) {
          const way=(k-(claw.many-1)/2)*.62;
          turned.copy(tip).multiply(quarter.setFromAxisAngle(up,way));
          middle.set(Math.sin(way)*foot*.86,-HIGH+.02,.05+Math.cos(way)*foot*.86).applyAxisAngle(across,tilt).add(c);
          claws.setMatrixAt(leg*claw.many+k,spot.compose(middle,turned,one));
        }
      });
      spots.needsUpdate=ways.needsUpdate=claws.instanceMatrix.needsUpdate=true;
    },
  };
}
const quarter=new THREE.Quaternion(), HORN=new THREE.Color(0xcdb6a4);
