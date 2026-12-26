// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// What goes with the edge of the day wherever it goes: mist that rises where
// the frost has just been lit, a sparkle on everything that was frozen, and the
// skitters, who cannot bear the light and love whatever grows right beside it.
// They sit just inside the dark. When the light comes they run, a few steps at
// a time, and when it goes they follow it back.
import * as THREE from "three";
import { rework } from "../../rework.ts";
import { noise, phone, rise, speck } from "../painter.ts";
import type { Now, Stage } from "../painter.ts";
import { limb, lump } from "../props.ts";
import { WIND } from "../wind.ts";
import { swing, SWING, X } from "./river.ts";

/** Points in the air or on the ground, moved by the card. They fill a box round the player, and come in again on its other side. */
function points(count: number,box: readonly [number, number, number],look: { size: number; vertex: string; fragment: string; add?: boolean }) {
  const shape=new THREE.BufferGeometry(), starts=new Float32Array(3*count), moods=new Float32Array(count);
  for (let i=0;i<count;i++) { starts.set([speck(i,1)*box[0],speck(i,2)*box[1],speck(i,3)*box[2]],3*i); moods[i]=speck(i,4); }
  shape.setAttribute("position",new THREE.BufferAttribute(starts,3));
  shape.setAttribute("mood",new THREE.BufferAttribute(moods,1));
  const uniforms={focus:{value:new THREE.Vector3()},line:{value:0},time:{value:0},much:{value:0},high:{value:1},tint:{value:new THREE.Color()},...WIND};
  const mesh=new THREE.Points(shape,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:look.add ? THREE.AdditiveBlending : THREE.NormalBlending,uniforms,
    vertexShader:`attribute float mood;uniform vec3 focus;uniform vec2 blows;uniform float line,time,breeze,high;varying float seen,own;
      void main(){
        vec3 box=vec3(${box.map(one=>one.toFixed(1)).join()}),at=position;
        own=mood;
        ${look.vertex}
        vec4 view=viewMatrix*vec4(at,1.);
        gl_Position=projectionMatrix*view;
        gl_PointSize=min(${phone ? 180 : 320}.,high*${look.size.toFixed(3)}/max(.4,-view.z));
      }`,
    fragmentShader:`uniform vec3 tint;uniform float much,time;varying float seen,own;
      void main(){
        float out_=length(gl_PointCoord-.5)*2.;
        ${look.fragment}
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`}));
  mesh.frustumCulled=false;
  mesh.raycast=()=>{};
  return {mesh,uniforms};
}

export function dusk(stage: Stage) {
  const {group,height,sound}=stage;
  const mist=points(phone ? 90 : 240,[46,1,150],{size:4.6,
    // It hangs behind the edge, where the ground has just been warmed, and leans away with the wind.
    vertex:`at.x=line-34.+at.x+blows.x*2.*sin(breeze*.13+mood*20.);
      at.z=focus.z+mod(position.z+blows.y*breeze*.5+3.*sin(breeze*.11+mood*30.)-focus.z,box.z)-.5*box.z;
      float past=line-at.x;
      seen=smoothstep(-9.,4.,past)*(1.-smoothstep(8.,33.,past))*smoothstep(.5,.4,abs(at.z-focus.z)/box.z);
      at.y=focus.y-1.3+.25+.055*max(0.,past)*(.4+mood)+.12*sin(breeze*.5+mood*9.);
      seen*=smoothstep(2.5,9.,distance(at,cameraPosition));`,
    fragment:"gl_FragColor=vec4(tint,much*seen*(.5+.5*own)*pow(max(0.,1.-out_),1.6));"});
  const dew=points(phone ? 420 : 1300,[70,1,70],{size:.085,add:true,
    vertex:`at.xz=focus.xz+mod(position.xz-focus.xz,box.xz)-.5*box.xz;
      at.y=focus.y-1.45+.32*mood*mood;
      float past=line-at.x;
      // It twinkles as one goes by, because each drop has only one side that shines.
      float shines=pow(max(0.,sin(dot(at.xz,vec2(2.1,1.7))+cameraPosition.x*(1.+2.*mood)+cameraPosition.z*2.3+time*(.8+1.4*mood))),14.);
      seen=shines*smoothstep(-4.,3.,past)*(1.-smoothstep(14.,38.,past))*smoothstep(.5,.38,length(at.xz-focus.xz)/box.x);`,
    fragment:"gl_FragColor=vec4(tint*seen*much*pow(max(0.,1.-out_),2.)*3.,1.);"});
  group.add(mist.mesh,dew.mesh);

  // ---- The skitters ----

  /** How wide the strip is in which they run past whoever is there, in meters. */
  const WIDE=46;
  const COUNT=phone ? 17 : 30, shape=skitter(), run=new THREE.InstancedBufferAttribute(new Float32Array(2*COUNT),2), look=rework(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.8}),"skitter",shader=>{
    shader.uniforms.breeze=WIND.breeze;
    shader.vertexShader="attribute float part;attribute vec2 run;varying float lamp;\n"+shader.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
      // 1 to 4 are its feet, 5 its tail, and 6 whatever shines.
      lamp=step(5.5,part);
      float leg=step(.5,part)*step(part,4.5),hind=step(2.5,part);
      transformed.z+=leg*(.05-position.y)*1.1*sin(run.x*6.28+hind*2.6)*run.y;
      transformed.y+=leg*.02*max(0.,cos(run.x*6.28+hind*2.6))*run.y;
      transformed.x+=step(4.5,part)*step(part,5.5)*.5*pow(max(0.,-position.z-.08),1.6)*sin(run.x*6.28-position.z*9.);`);
    shader.fragmentShader="varying float lamp;\n"+shader.fragmentShader.replace("#include <emissivemap_fragment>","#include <emissivemap_fragment>\ntotalEmissiveRadiance+=lamp*diffuseColor.rgb*2.2;");
  });
  shape.setAttribute("run",run);
  const pack=new THREE.InstancedMesh(shape,look,COUNT);
  pack.name="skitters";
  pack.frustumCulled=false;
  pack.castShadow=!phone;
  group.add(pack);
  const shy=Array.from({length:COUNT},()=>({x:0,z:0})), matrix=new THREE.Matrix4(), turn=new THREE.Quaternion(), way=new THREE.Euler(), spot=new THREE.Vector3(), size=new THREE.Vector3();
  let pattered=0;
  const EAST=new THREE.Color(0x9fb8d8), PINK=new THREE.Color(0xf0a884);

  return (now: Now)=>{
    const {there,focus,camera,time,dt,still}=now, east=swing(there.phase), line=X+east, away=Math.abs(line-focus.x), tall=innerHeight*devicePixelRatio;
    // Which way it goes, and how fast, in meters a second.
    const pace=(swing((there.phase+1e-4)%1)-east)/(1e-4*SWING);
    for (const one of [mist,dew]) {
      one.uniforms.focus.value.copy(focus); one.uniforms.line.value=line; one.uniforms.time.value=time;
      one.uniforms.high.value=Math.min(tall,2000)/(2*Math.tan(THREE.MathUtils.degToRad((camera as THREE.PerspectiveCamera).fov/2)));
    }
    mist.mesh.visible=away<130;
    mist.uniforms.tint.value.copy(PINK).lerp(EAST,rise(40,220,east)).multiplyScalar(.9);
    mist.uniforms.much.value=(.10+.13*rise(20,160,east))*rise(130,90,away);
    dew.mesh.visible=away<90;
    dew.uniforms.tint.value.set(0xffe2c4);
    dew.uniforms.much.value=.75;

    pack.visible=away<110;
    if (!pack.visible) return;
    let near=99;
    for (let i=0;i<COUNT;i++) {
      // Each has its own place in the dark, and keeps it until the light is too close.
      const own=4+34*speck(i,2)**1.3, step=3.2+3.2*speck(i,3), lane=focus.z+((speck(i,4)*WIDE-focus.z)%WIDE+WIDE)%WIDE-WIDE/2, along=(line+own)/step, n=Math.floor(along), part=along-n, dash=rise(.0,.34,part);
      // Going back it is the same way, so they walk it slowly, nose down.
      const goes=pace>0 ? dash : rise(.2,.95,part), x=(n+goes)*step, z=lane+1.4*noise(n*3.1+i,2)+(1.4*noise((n+1)*3.1+i,2)-1.4*noise(n*3.1+i,2))*goes;
      const moves=pace>0 ? Number(part<.34)*Math.sin(Math.PI*Math.min(1,part/.34)) : .35*Number(part>.2 && part<.95);
      const one=shy[i]!, dx=x+one.x-focus.x, dz=z+one.z-focus.z, gap=Math.hypot(dx,dz) || 1;
      // Nobody gets near one.
      const flees=Math.max(0,4.6-gap);
      one.x+=(dx/gap*flees*3-one.x*.35)*Math.min(.1,dt); one.z+=(dz/gap*flees*3-one.z*.35)*Math.min(.1,dt);
      const px=x+one.x, pz=z+one.z, runs=Math.min(1,moves+.8*Number(flees>0)), high=height(px,pz), lit=rise(-1,3,px-line);
      if (gap<near) { near=gap; if (runs>.4 && gap<16 && (pattered-=dt)<0) { pattered=.09; sound.rustle(.03,.016*(1-gap/16),1900+900*speck(Math.floor(time*30),2)); } }
      // It stops, sits up, and listens.
      const sits=(1-runs)*rise(.1,.5,Math.sin(time*.7+i*2.1));
      way.set(-.75*sits,pace>0 || flees>0 ? Math.atan2(flees>0 ? dx : 1,flees>0 ? dz : .3*Math.sin(n*4+i)) : -Math.PI/2+.3*Math.sin(n*4+i)+.5*Math.sin(time*.4+i)*(1-runs),0);
      spot.set(px,high+(still ? 0 : .10*Math.abs(Math.sin(time*13+i))*runs)+.03*sits,pz);
      pack.setMatrixAt(i,matrix.compose(spot,turn.setFromEuler(way),size.setScalar((1.65+.75*speck(i,6))*lit)));
      run.setXY(i,time*2.6+i*.37,runs);
    }
    pack.instanceMatrix.needsUpdate=true;
    run.needsUpdate=true;
  };
}

/** As large as a rabbit, all ears and hind legs, with a tail longer than the rest and a small light at the end of it. It looks at +z. */
function skitter() {
  const parts: THREE.BufferGeometry[]=[], add=(shape: THREE.BufferGeometry,part: number,low: number,high=low)=>{
    const one=shape.index ? shape.toNonIndexed() : shape, at=one.attributes.position!, shades=new Float32Array(3*at.count), a=new THREE.Color(low), b=new THREE.Color(high), shade=new THREE.Color();
    one.computeBoundingBox();
    const {min,max}=one.boundingBox!;
    for (let i=0;i<at.count;i++) { shade.copy(a).lerp(b,(at.getY(i)-min.y)/Math.max(1e-4,max.y-min.y)); shades.set([shade.r,shade.g,shade.b],3*i); }
    const plain=new THREE.BufferGeometry();
    plain.setAttribute("position",at); plain.setAttribute("normal",one.attributes.normal!); plain.setAttribute("color",new THREE.BufferAttribute(shades,3));
    plain.setAttribute("part",new THREE.BufferAttribute(new Float32Array(at.count).fill(part),1));
    parts.push(plain);
  };
  // Pale below and on the ears, so that one sees them go.
  const DARK=0x584a78, PALE=0xe2d8f4;
  add(lump(.085,3,.08,2).scale(.85,.9,1.35).translate(0,.13,-.02),0,PALE,DARK);
  add(lump(.055,4,.06,2).scale(.85,.85,1.2).translate(0,.19,.11),0,PALE,DARK);
  for (const x of [-1,1]) {
    add(new THREE.SphereGeometry(.05,6,5).scale(.32,1.25,.6).rotateZ(-x*.35).rotateX(-.3).translate(x*.042,.265,.085),0,0x9a86b4,0xf0b4c0);
    add(limb([[x*.05,.13,.05],[x*.055,.06,.075],[x*.055,0,.085]],.014,.010,4,3),x<0 ? 1 : 2,DARK,DARK);
    add(limb([[x*.06,.14,-.07],[x*.085,.085,-.02],[x*.08,.05,-.10],[x*.08,0,-.05]],.027,.011,4,5),x<0 ? 3 : 4,DARK,DARK);
    add(new THREE.SphereGeometry(.0125,6,5).translate(x*.038,.205,.155),6,0xffc070);
  }
  add(limb([[0,.13,-.12],[0,.15,-.24],[0,.24,-.36],[0,.34,-.42]],.012,.005,4,8),5,DARK,DARK);
  add(new THREE.SphereGeometry(.034,7,6).scale(1,1.3,1).translate(0,.37,-.425),6,0x7af0d8);
  const count=parts.reduce((sum,one)=>sum+one.attributes.position!.count,0), whole=new THREE.BufferGeometry();
  for (const [name,wide] of [["position",3],["normal",3],["color",3],["part",1]] as const) {
    const all=new Float32Array(wide*count);
    let at=0;
    for (const one of parts) { all.set(one.attributes[name]!.array as Float32Array,at); at+=wide*one.attributes[name]!.count; }
    whole.setAttribute(name,new THREE.BufferAttribute(all,wide));
  }
  return whole;
}
