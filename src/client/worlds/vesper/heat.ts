// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// What the heat in the west does to whoever looks: far things tremble, a lake
// that is not there lies on the sand and moves off as one comes nearer, and the
// sun gets into the eyes. Somebody with a canteen, or in any shade, sees much
// less of it.
import * as THREE from "three";
import { swelter } from "../haze.ts";
import { rise } from "../painter.ts";
import type { Now, Stage } from "../painter.ts";
import { white } from "./flare.ts";
import { faceOf, sunWay } from "./light.ts";
import { asEver } from "./sunrise.ts";

export function heat({group,solid}: Stage,middle: number) {
  const much={value:0}, tint={value:new THREE.Color()};
  // It is in the eye, so it lies over everything: a glow, a ring, and a streak along the lids.
  const glare=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({
    transparent:true,depthTest:false,depthWrite:false,fog:false,blending:THREE.AdditiveBlending,uniforms:{much,tint},
    vertexShader:"varying vec2 v;void main(){v=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:`uniform float much;uniform vec3 tint;varying vec2 v;
      void main(){
        float out_=length(v),fade=smoothstep(1.,.35,out_);
        float glow=.5*exp(-out_*out_*7.)+.95*exp(-out_*13.),ring=.09*smoothstep(.05,0.,abs(out_-.52));
        float streak=.38*exp(-abs(v.y)*46.)*smoothstep(1.,0.,abs(v.x))+.12*exp(-abs(v.x*.86+v.y*.5)*60.)*smoothstep(.8,0.,out_);
        gl_FragColor=vec4(mix(tint,vec3(1.),.35)*much*(glow+ring*vec3(1.,.62,.4)+streak)*fade,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  glare.renderOrder=900;
  glare.frustumCulled=false;
  glare.raycast=()=>{};
  glare.name="glare";
  group.add(glare);
  let bare=0, open=1, clear=1, looked=0;
  const ray=new THREE.Raycaster();
  const way=new THREE.Vector3(), looks=new THREE.Vector3(), from=new THREE.Vector3();
  let hidden=false;
  return (now: Now,meters: number,high: number)=>{
    const {there: {dials,gauge},focus,camera,dt}=now;
    // The second dial is where the heat begins. Whoever comes over the end of the world feels it once the sun is up. On the one real morning the air is cool and clear.
    const hot=rise(-25,130,(dials[1] ?? -1e3)-(focus.x-middle))*rise(-20,120,meters)*asEver(now);
    bare+=((gauge?.harsh==="hot" ? 1 : 0)-bare)*Math.min(1,dt*1.2);
    open+=((gauge?.relief ? 0 : 1)-open)*Math.min(1,dt*2.5);
    swelter(hot*(.3+.7*bare)*(.55+.45*open)*(1-white(now.still)),now.time);
    sunWay(high,way);
    camera.getWorldDirection(looks);
    const faces=rise(.5,.98,looks.dot(way));
    // A few times each second: whether anything stands before the sun.
    if ((looked-=dt)<0 && hot && faces) {
      looked=.12;
      ray.set(camera.getWorldPosition(from),way);
      ray.far=130;
      hidden=ray.intersectObjects(solid,true).length>0;
    }
    clear+=((hidden ? 0 : 1)-clear)*Math.min(1,dt*9);
    much.value=hot*(.2+.8*bare)*(.12+.88*open)*faces*clear*.62;
    tint.value.copy(faceOf(meters));
    glare.visible=much.value>.004;
    if (!glare.visible) return;
    // A few steps before the eyes, and as wide as half of what they see.
    glare.position.copy(camera.position).addScaledVector(way,10);
    glare.scale.setScalar(9.5+.25*Math.sin(now.time*1.3));
    glare.quaternion.copy(camera.quaternion);
  };
}
