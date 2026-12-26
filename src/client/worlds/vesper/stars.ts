// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The night of Vesper. There is one list of stars and one picture of the
// galaxy, and both the sky and the Listening Ice show them, so whoever looks
// down on the ice sees the very stars that stand over it.
import * as THREE from "three";
import { noise, rise, speck } from "../painter.ts";
import { SHEER } from "../vista.ts";

/** The heart of the galaxy stands low in the east, over the Long Dark, for whoever walks that way. */
const HEART=new THREE.Vector3(.86,.40,.31).normalize();
/** The band goes from there over the top of the sky. */
const ACROSS=new THREE.Vector3().crossVectors(HEART,new THREE.Vector3(-.12,1,-.55).normalize()).normalize(), ALONG=new THREE.Vector3().crossVectors(ACROSS,HEART).normalize();
/** Hark, the next world out. All of it is ice, and it is the brightest thing in this sky. */
const HARK=new THREE.Vector3(.62,.36,-.70).normalize();
const FAR=142;

/** Where a way into the sky lies in the pictures: the top of the sky in the middle, and the horizon all round. */
export const SKY_AT=`
  uniform sampler2D galaxy,starMap;uniform float night;
  vec2 skyAt(vec3 way){float out_=acos(clamp(way.y,0.,1.))/1.5708;return .5+.49*out_*way.xz/max(1e-4,length(way.xz));}
  float grit(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec4 h=fract(sin(vec4(dot(i,vec2(12.99,78.23)),dot(i+vec2(1,0),vec2(12.99,78.23)),dot(i+vec2(0,1),vec2(12.99,78.23)),dot(i+1.,vec2(12.99,78.23))))*4375.5);return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);}
  /** The band of the galaxy. The picture has its shape, and what is finer than its dots is made up here. */
  vec3 milky(vec3 way){
    vec2 at=skyAt(way);vec3 c=texture2D(galaxy,at).rgb;
    float fine=.5*grit(at*150.)+.3*grit(at*340.+7.)+.2*grit(at*800.);
    return c*c*(.42+1.16*fine)*night*smoothstep(-.02,.30,way.y);
  }`;

function band(way: THREE.Vector3,into: THREE.Color) {
  const off=way.dot(ACROSS), turn=Math.atan2(way.dot(ALONG),way.dot(HEART)), near=way.dot(HEART);
  const heart=Math.exp(-((1-near)/.022)), wide=.062+.045*Math.exp(-turn*turn*1.8)+.018*noise(turn*2.7,5);
  // The same noise twice over bends the clouds, as if something had stirred them.
  const bend=.9*noise(turn*4.3+3,off*13), u=turn+.10*bend, v=off+.030*bend;
  const cloud=.50+.55*noise(u*5.3+4,v*19+2)+.38*noise(u*13-3,v*43)+.26*noise(u*31+7,v*90);
  // Dust lies along the middle, and splits the band in two.
  const lane=v+.030*noise(turn*2.3+11,1)+.014*noise(turn*7,3), thick=.011+.015*(.5+.5*noise(turn*3.7,8));
  const dust=Math.exp(-((lane/thick)**2))*(.70+.45*noise(u*8.1-8,v*30))+.55*rise(.12,.62,noise(u*9.7+20,v*38)+.45*noise(u*23,v*80))*Math.exp(-((off/.075)**2));
  const glow=Math.exp(-((off/wide)**2))*(.10+.85*Math.max(0,cloud)**1.5)+.9*heart*Math.exp(-((off/.10)**2))+.05*Math.exp(-((off/.2)**2));
  const much=Math.max(0,glow*(1-.90*Math.min(1,Math.max(0,dust)))), warm=Math.min(1,heart*1.2+.25*Math.exp(-turn*turn*2));
  into.setRGB(much*(.46+.54*warm),much*(.58+.18*warm),much*(.92-.42*warm));
  // A few red clouds, where stars are being made.
  const rose=rise(.55,.8,noise(turn*17-31,off*47+5))*Math.exp(-((off/.05)**2));
  into.r+=.34*rose; into.g+=.05*rose; into.b+=.13*rose;
}

export type Night=ReturnType<typeof makeNight>;

export function makeNight(sky: THREE.Object3D,phone: boolean) {
  const count=phone ? 2800 : 5000, spots=new Float32Array(3*count), shades=new Float32Array(3*count), looks=new Float32Array(2*count), way=new THREE.Vector3(), tint=new THREE.Color();
  const side=1024, map=new Uint8Array(side*side);
  const stamp=(at: THREE.Vector3,bright: number)=>{
    const out=.49*Math.acos(Math.min(1,at.y))/1.5708, flat=Math.max(1e-4,Math.hypot(at.x,at.z)), u=(.5+out*at.x/flat)*side, v=(.5+out*at.z/flat)*side;
    for (let j=-2;j<=2;j++) for (let i=-2;i<=2;i++) {
      const x=Math.floor(u)+i, y=Math.floor(v)+j;
      if (x<0 || y<0 || x>=side || y>=side) continue;
      const n=y*side+x, away=Math.hypot(x+.5-u,y+.5-v);
      map[n]=Math.min(255,map[n]!+255*bright*Math.max(0,1-away/(.9+bright)));
    }
  };
  for (let i=0;i<count;i++) {
    // Half of them keep to the band, where nobody could count them.
    for (let k=0;;k++) {
      const y=.015+.985*speck(i,1+11*k), turn=2*Math.PI*speck(i,2+11*k), wide=Math.sqrt(1-y*y);
      way.set(wide*Math.sin(turn),y,wide*Math.cos(turn));
      if (i%2 || k>24 || Math.abs(way.dot(ACROSS))<.10*(.2+speck(i,3+k))) break;
    }
    const rare=speck(i,5)**(i%2 ? 7 : 11), bright=.20+.80*rare, warm=speck(i,6);
    tint.setRGB(warm>.8 ? 1 : .72+.2*warm,warm>.8 ? .80 : .84+.1*warm,warm>.8 ? .58 : 1).multiplyScalar(.32+1.15*rare);
    if (i===0) { way.copy(HARK); tint.setRGB(1.5,1.75,2); }
    spots.set([FAR*way.x,FAR*way.y,FAR*way.z],3*i);
    shades.set([tint.r,tint.g,tint.b],3*i);
    looks.set([i ? 1.15+2.5*rare : 7.5,speck(i,7)],2*i);
    stamp(way,i ? Math.min(1,.13+bright*.75) : 1);
  }
  const field=new THREE.BufferGeometry();
  field.setAttribute("position",new THREE.BufferAttribute(spots,3));
  field.setAttribute("color",new THREE.BufferAttribute(shades,3));
  field.setAttribute("look",new THREE.BufferAttribute(looks,2));
  const time={value:0}, night={value:0}, pixel={value:1};
  const stars=new THREE.Points(field,new THREE.ShaderMaterial({
    ...SHEER,blending:THREE.AdditiveBlending,uniforms:{time,night,pixel},
    // They tremble most low down, where there is more air to look through. A clear sky holds them nearly still.
    vertexShader:`attribute vec3 color;attribute vec2 look;uniform float time,night,pixel;varying vec3 tint;varying float big;
      void main(){float low=1.-smoothstep(0.,.5,position.y/${FAR}.),beat=sin(time*(1.7+4.*look.y)+look.y*91.)*sin(time*(1.1+2.*look.y)+look.y*37.);
        big=look.x;tint=color*night*(1.+(.12+.4*low)*beat)*smoothstep(0.,.09,position.y/${FAR}.);
        gl_PointSize=look.x*pixel*(1.+.12*beat);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 tint;varying float big;
      void main(){vec2 p=gl_PointCoord*2.-1.;float r=length(p),a=big<2.2?1.-smoothstep(.55,1.05,r):1.1*exp(-r*r*7.)+.25*max(0.,1.-r);
        gl_FragColor=vec4(tint*a,1.);
        #include <colorspace_fragment>
      }`,
  }));
  stars.renderOrder=-19;
  stars.frustumCulled=false;
  stars.onBeforeRender=renderer=>{ pixel.value=renderer.getPixelRatio()*Math.max(1,renderer.domElement.clientHeight/900); };

  const small=512, glow=new Uint8Array(4*small*small);
  for (let j=0;j<small;j++) for (let i=0;i<small;i++) {
    const u=((i+.5)/small-.5)/.49, v=((j+.5)/small-.5)/.49, out=Math.hypot(u,v), high=Math.min(1.12,out)*1.5708;
    if (out>1.12) continue;
    way.set(Math.sin(high)*u/Math.max(1e-4,out),Math.cos(high),Math.sin(high)*v/Math.max(1e-4,out));
    band(way,tint);
    // The root of it, or so dark a thing would show its steps.
    glow.set([255*Math.sqrt(Math.min(1,tint.r)),255*Math.sqrt(Math.min(1,tint.g)),255*Math.sqrt(Math.min(1,tint.b)),255],4*(j*small+i));
  }
  const galaxy=new THREE.DataTexture(glow,small,small), starMap=new THREE.DataTexture(map,side,side,THREE.RedFormat);
  for (const one of [galaxy,starMap]) {
    one.magFilter=THREE.LinearFilter;
    one.minFilter=THREE.LinearMipmapLinearFilter;
    one.generateMipmaps=true;
    one.anisotropy=4;
    one.needsUpdate=true;
  }
  const uniforms={galaxy:{value:galaxy},starMap:{value:starMap},night};
  const milk=new THREE.Mesh(new THREE.SphereGeometry(146,32,12,0,2*Math.PI,0,Math.PI/2),new THREE.ShaderMaterial({
    ...SHEER,side:THREE.BackSide,blending:THREE.AdditiveBlending,uniforms,
    vertexShader:"varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:`varying vec3 v;${SKY_AT}
      void main(){gl_FragColor=vec4(.115*milky(normalize(v)),1.);
        #include <colorspace_fragment>
        gl_FragColor.rgb+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;
      }`,
  }));
  milk.renderOrder=-19.5;
  milk.frustumCulled=false;
  sky.add(milk,stars);
  return {
    /** For anything else that has this sky in it. See `SKY_AT`. */
    uniforms,
    show(seconds: number,share: number) { time.value=seconds; night.value=share; stars.visible=milk.visible=share>.004; },
  };
}
