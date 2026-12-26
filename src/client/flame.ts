// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
import * as THREE from "three";

// A rising flow field distorts the flame from its core out toward the cooler tips.
// Face the camera so the fire stays visible from either side of the torch rack.
const clock = { value: 0 };
export function animateFire(seconds: number) { clock.value = seconds; }

/** A torch cuts a flame off at its foot. One that burns in the open, with `open`, is round there. */
export function makeFlame({open=false}={}) {
  const material = new THREE.ShaderMaterial({
    transparent:true, depthWrite:false, toneMapped:false,
    uniforms:{time:clock,open:{value:open ? 1 : 0}},
    vertexShader:`
      varying vec2 p;
      void main(){
        p=uv;
        vec4 origin=modelViewMatrix*vec4(0.,0.,0.,1.);
        origin.xy+=position.xy*length(modelMatrix[0].xyz);
        gl_Position=projectionMatrix*origin;
      }`,
    fragmentShader:`
      varying vec2 p;
      uniform float time,open;
      float hash(vec2 x){
        vec3 q=fract(x.xyx*vec3(.1031,.11369,.13787));
        q+=dot(q,q.yzx+19.19);
        return fract((q.x+q.y)*q.z);
      }
      float noise(vec2 v){
        vec2 c=floor(v), w=fract(v);
        w=w*w*(3.-2.*w);
        return mix(mix(hash(c),hash(c+vec2(1.,0.)),w.x),
          mix(hash(c+vec2(0.,1.)),hash(c+vec2(1.)),w.x),w.y);
      }
      void main(){
        vec2 q=vec2((p.x-.5)*2.,(p.y-.25)*1.5);
        float y=max(0.,q.y);
        vec2 flow=vec2(q.x*4.,q.y*3.-time*2.7);
        float field=noise(flow)*.55+noise(flow*2.1)*.30+noise(flow*4.5)*.15;
        float x=q.x+(.04+.22*y)*(noise(vec2(time*3.-y*4.,1.2))-.5)*2.;
        x+=.16*(field-.5);
        float base=smoothstep(-.055,.035+.1*open,q.y-2.6*open*x*x);
        float heat=.92-y*1.31-abs(x)*2.95+(field-.48)*(.65+y*1.45);
        float edge=smoothstep(-.13,.09,heat)*base;
        vec3 color=mix(vec3(.93,.067,.003),vec3(1.,.46,.012),smoothstep(-.12,.22,heat));
        color=mix(color,vec3(1.,.98,.64),smoothstep(.18,.56,heat));
        float halo=exp(-5.7*length(vec2(q.x,q.y-.18)))*.68;
        float smoke=smoothstep(.35,.78,y)*smoothstep(.46,.73,field)
          *(1.-smoothstep(.04,.4,abs(x)))*.23;
        vec3 glow=vec3(1.,.23,.018)*halo+vec3(.25,.21,.19)*smoke;
        float a=halo+smoke;
        for(int i=0;i<9;i++){
          float k=float(i);
          float age=fract(time*(.59+.09*sin(k))+k*.623);
          float drift=.17*sin(k*11.)+age*(.22*sin(k*3.+age*3.)+.09*cos(age*7.+k));
          vec2 d=q-vec2(drift,.04+age*(.74+.28*sin(k*8.)));
          float spark=exp(-length(d*vec2(151.,65.)))*smoothstep(0.,.2,age)*(1.-age);
          glow+=spark*vec3(1.,.58,.09)*2.;
          a+=spark*1.6;
        }
        a=clamp(mix(a,1.,edge),0.,1.)*smoothstep(0.,.08,p.y)*(1.-smoothstep(.9,1.,p.y));
        if(a<.004)discard;
        gl_FragColor=vec4(mix(glow/max(.001,a),color,edge),a);
        #include <colorspace_fragment>
      }`,
  });
  const plume = new THREE.Mesh(new THREE.PlaneGeometry(0.64,0.71),material);
  plume.position.y = 0.55;
  plume.renderOrder = 5;
  return plume;
}
