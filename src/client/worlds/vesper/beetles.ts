// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Mirror beetles. The polish throws the heat away, and the whole sky lies in
// it. A column marches out of the hot west, stops, turns its backs to the sun,
// and one flash runs down the line. So people far off know where they are, and
// where the water is. One of them has found the camp, and sits by the chair.
// `server/src/game/worlds/vesper/beetles.rt` says where the columns go.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { rework } from "../../rework.ts";
import { dots } from "../dots.ts";
import { rise, speck } from "../painter.ts";
import type { Now, Stage } from "../painter.ts";
import { limb, matte, put } from "../props.ts";
import { cues, playing } from "../scene.ts";
import { star } from "../star.ts";
import type { Star } from "../star.ts";
import { REGULAR } from "../thaw/shift.ts";
import { awed, toSun } from "./awe.ts";
import { sunHigh, sunny, sunWay } from "./light.ts";
import { deckchair, LIES } from "./referee.ts";
import { POOL, TARN } from "./river.ts";
import { thawed } from "./water.ts";

/** How many march in one column, and how far apart, in meters. */
const MANY=12, APART=.62;
/** Seconds from one beetle's flash to the next one's. */
const DOWN=.13;
/** When each column sets out, as a share of the year, and how it marches: so many seconds in a beat, and the share of them that it walks. All as in `server/src/game/worlds/vesper/beetles.rt`. */
const SETS_OUT=[.55,.1] as const, YEAR=1500, BEAT=9, MARCHES=.62;
/** For how many seconds a column on its way has stood still, by the clock. It is below zero while it marches. */
export function stood(column: number,phase: number): number {
  const beats=((phase-(SETS_OUT[column] ?? 0)+1)%1)*YEAR/BEAT;
  return (beats-Math.floor(beats)-MARCHES)*BEAT;
}

/** One beetle, 40 centimeters long, that looks along z. `kind` is 1 for polish, and `leg` says which leg a point is on, from 1 to 6. */
export function beetle(care: 0 | 1 | 2) {
  
  const parts: THREE.BufferGeometry[]=[];
  const add=(shape: THREE.BufferGeometry,kind: number,leg=0)=>{
    const count=shape.attributes.position!.count, one=new THREE.BufferGeometry();
    one.setAttribute("position",shape.attributes.position!); one.setAttribute("normal",shape.attributes.normal!);
    one.setAttribute("made",new THREE.BufferAttribute(Float32Array.from({length:2*count},(_,i)=>i%2 ? leg : kind),2));
    one.setIndex(shape.index ?? Array.from({length:count},(_,i)=>i));
    parts.push(one);
  };
  // The two halves of its back meet in a groove. Behind, they end in a point.
  const back=new THREE.SphereGeometry(1,[14,22,40][care]!,[9,14,26][care]!), at=back.attributes.position!;
  for (let i=0;i<at.count;i++) {
    const x=at.getX(i), y=at.getY(i), z=at.getZ(i), groove=.05*Math.exp(-((x/.05)**2))*rise(.1,.5,y), narrow=1-.16*rise(.1,-1,z)**2;
    at.setXYZ(i,x*.128*narrow,.055+Math.max(-.018,y*.118*(1-groove)),-.03+z*.168);
  }
  back.computeVertexNormals();
  add(back,1);
  // The shield behind its head, and the head.
  const shield=new THREE.SphereGeometry(1,[10,16,26][care]!,[6,9,16][care]!), on=shield.attributes.position!;
  for (let i=0;i<on.count;i++) on.setXYZ(i,on.getX(i)*.098,.055+Math.max(-.012,on.getY(i)*.078),.128+on.getZ(i)*.055);
  shield.computeVertexNormals();
  add(shield,1);
  add(new THREE.SphereGeometry(.05,[7,9,14][care]!,[5,6,10][care]!).scale(1.05,.72,.8).translate(0,.052,.188),.55);
  for (const side of [-1,1]) {
    add(new THREE.SphereGeometry(.013,8,6).translate(side*.04,.068,.212),0);
    add(limb([[side*.022,.066,.215],[side*.06,.1,.262],[side*.105,.092,.282]],.005,t=>.0055-.002*t,[3,3,5][care]!,[3,4,7][care]!),.3);
    add(new THREE.SphereGeometry(.0115,5,4).translate(side*.106,.092,.283),.55);
    for (let k=0;k<3;k++) {
      const z=.1-.105*k, out=.2+.012*k, slant=.06-.075*k;
      add(limb([[side*.075,.045,z],[side*.145,.088,z+slant*.45],[side*out,.03,z+slant*.9],[side*(out+.03),.002,z+slant*1.1]],.01,t=>.0125-.007*t,[3,4,6][care]!,[4,5,10][care]!),.3,1+k+(side>0 ? 3 : 0));
    }
  }
  const whole=mergeGeometries(parts);
  for (const part of parts) part.dispose();
  return whole;
}

/** The sky, turned over and made small. `seen` is a picture of what is behind whoever looks into it, for the one that sits still. */
export function polish(peek?: { seen: { value: THREE.Texture | null }; share: { value: number } }) {
  const look=new THREE.MeshStandardMaterial({color:0x2a2420,roughness:.42,metalness:.2});
  return rework(look,"beetle"+(peek ? "-peek" : ""),shader=>{
    Object.assign(shader.uniforms,peek ?? {});
    shader.vertexShader=`attribute vec2 made;${peek ? "" : "attribute vec3 mood;"}varying float shiny_;varying vec3 own_;\n`+shader.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
      ${peek ? "vec3 mood=vec3(0.);" : ""}
      shiny_=made.x;own_=position;
      if (made.y>.5) {
        // Three legs stand while the other three go ahead.
        float turn=mood.x+(mod(made.y,2.)>.5 ? 0. : 3.1416),reach=smoothstep(.07,.2,abs(position.x));
        transformed.z+=.034*reach*cos(turn)*mood.y;
        transformed.y+=.026*reach*max(0.,sin(turn))*mood.y;
      }`);
    shader.fragmentShader=`varying float shiny_;varying vec3 own_;${peek ? "uniform sampler2D seen;uniform float share;" : ""}\n`+shader.fragmentShader.replace("#include <opaque_fragment>",`
      if (shiny_>.2) {
        vec3 to=normalize(vViewPosition),r=(vec4(reflect(-to,normal),0.)*viewMatrix).xyz;
        // The ground is in it too, darker, with a line between the two.
        float turn=atan(r.x,r.z),hill=.05+.035*sin(turn*5.)+.02*sin(turn*13.+1.);
        vec3 there=mix(horizon(normalize(vec3(r.x,.0,r.z)))*vec3(.20,.13,.11)*(1.+.5*r.y),heaven(r)*1.12,smoothstep(hill-.012,hill+.012,r.y));
        // The narrow bright line between the hills and the sky is what makes it a mirror.
        there+=horizon(normalize(vec3(r.x,.0,r.z)))*.55*exp(-pow((r.y-hill-.03)/.035,2.));
        there+=airGlow*(3.*pow(max(0.,dot(r,normalize(airSun))),60.)+26.*pow(max(0.,dot(r,normalize(airSun))),900.));
        ${peek ? `
        // Whoever is close enough sees themselves in the middle, and somebody else behind them.
        vec2 at=vec2(-normal.x,normal.y)*.6+vec2(.5,.2);
        float in_=share*smoothstep(.0,.06,at.x)*smoothstep(1.,.94,at.x)*smoothstep(.0,.05,at.y)*smoothstep(1.,.9,at.y);
        there=mix(there,texture2D(seen,at).rgb,in_);` : ""}
        float edge=pow(1.-max(0.,dot(normal,to)),4.);
        outgoingLight=mix(outgoingLight,there*vec3(.97,.95,.9)*(.86+.3*edge),smoothstep(.2,.9,shiny_));
        // A fine line where the two halves of its back meet.
        outgoingLight*=1.-.55*smoothstep(.0035,.0008,abs(own_.x))*step(own_.z,.09)*step(.1,own_.y);
      }
      #include <opaque_fragment>`);
  });
}

/** The way that the first of a column has come, so that the others can go it too. */
interface Column {
  spots: { x: number; z: number }[];
  stands: number;
  gone: number;
  /** Where its first was in the last picture. */
  x: number;
  z: number;
}

export function beetles(stage: Stage) {
  const {realm,group,height,phone,sound,cast}=stage, which=realm.creatures.flatMap((id,i)=>id==="mirror-beetle" ? [i] : []), count=MANY*which.length;
  const shape=beetle(phone ? 0 : 1), mood=new THREE.InstancedBufferAttribute(new Float32Array(3*count),3), crowd=new THREE.InstancedMesh(shape,polish(),count);
  shape.setAttribute("mood",mood);
  crowd.name="mirror-beetle";
  crowd.castShadow=!phone;
  crowd.frustumCulled=false;
  group.add(crowd);
  // The flash is so bright that it has rays, and can be seen from very far away.
  const spark=new THREE.BufferGeometry(), spots=new THREE.BufferAttribute(new Float32Array(3*count),3), shades=new THREE.BufferAttribute(new Float32Array(3*count),3);
  spark.setAttribute("position",spots); spark.setAttribute("color",shades);
  const flashes=[dots({size:1.1,vertexColors:true,blending:THREE.AdditiveBlending,fog:false}),dots({size:9,sizeAttenuation:false,vertexColors:true,blending:THREE.AdditiveBlending,fog:false})].map(look=>{ const one=new THREE.Points(spark,look); one.frustumCulled=false; one.raycast=()=>{}; group.add(one); return one; });
  const rays=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{},
    vertexShader:"varying vec2 on;varying float much;void main(){on=uv*2.-1.;much=instanceMatrix[0].x;vec4 p=viewMatrix*instanceMatrix[3];float size=max(.9,-p.z*.05)*much;p.xy+=position.xy*size*2.;gl_Position=projectionMatrix*p;}",
    fragmentShader:"varying vec2 on;varying float much;void main(){float r=length(on),a=max(exp(-abs(on.x)*26.)*exp(-abs(on.y)*3.5),exp(-abs(on.y)*26.)*exp(-abs(on.x)*3.5));gl_FragColor=vec4(vec3(1.,.88,.7)*a*much*(1.-smoothstep(.7,1.,r)),1.);}"}),count);
  rays.frustumCulled=false;
  rays.raycast=()=>{};
  group.add(rays);
  const columns: Column[]=which.map(()=>({spots:[],stands:0,gone:0,x:0,z:0})), at=new THREE.Vector3(), way=new THREE.Euler(0,0,0,"YXZ"), turn=new THREE.Quaternion(), size=new THREE.Vector3(), matrix=new THREE.Matrix4(), sun=new THREE.Vector3(), one={x:0,z:0,dx:0,dz:1};
  const sits=camper(stage);
  let sipped=9;
  const sip=(age: number)=>{ if (sipped<.8 && age>=.8) { sound.rustle(.35,.05,1500,.02); sound.tone(900,.12,.02,"sine",1300,.1); sound.tone(620,.1,.02,"sine",400,.9); } sipped=age; };

  /** A place this many meters behind the first. */
  const behind=({spots}: Column,far: number)=>{
    let left=far;
    for (let i=0;i<spots.length-1;i++) {
      const a=spots[i]!, b=spots[i+1]!, long=Math.hypot(a.x-b.x,a.z-b.z);
      if (left<=long || i===spots.length-2) { const t=left/(long || 1); one.x=a.x+(b.x-a.x)*t; one.z=a.z+(b.z-a.z)*t; one.dx=(a.x-b.x)/(long || 1); one.dz=(a.z-b.z)/(long || 1); return one; }
      left-=long;
    }
    return one;
  };

  return (now: Now)=>{
    const {there,dt,time}=now, meters=sunny(now,realm.camp.x);
    sunWay(sunHigh(Math.max(20,meters)),sun);
    const awe=awed(now);
    let n=0, seen=false;
    which.forEach((creature,c)=>{
      const [x,z]=there.creatures[creature] ?? [0,1e5], column=columns[c]!, {spots:line}=column, first=line[0];
      if (!first || Math.hypot(first.x-x,first.z-z)>12) {
        // Nobody has seen where they came from. That is out of the heat, or back to it.
        line.length=0;
        line.push({x,z},{x:x-40,z:z+4});
        column.stands=0;
      }
      const head=line[0]!, step=Math.hypot(x-head.x,z-head.z);
      // They turned round, and the last one is now the first.
      if (step>.004) {
        const second=line[1]!, ahead=(x-head.x)*(head.x-second.x)+(z-head.z)*(head.z-second.z);
        if (ahead<-.4*step*Math.hypot(head.x-second.x,head.z-second.z) && column.stands>2) {
          const last={...behind(column,(MANY-1)*APART)};
          line.length=0;
          line.push({x,z},{x:last.x,z:last.z});
          line.splice(1,1,{x:x-(x-head.x)/step*30,z:z-(z-head.z)/step*30});
        } else if (Math.hypot(head.x-second.x,head.z-second.z)>.35) line.unshift({x,z});
        else { head.x=x; head.z=z; }
        if (line.length>90) line.pop();
      }
      // Since the last picture, and not since the last place on its way: that is always a little ahead.
      const pace=Math.hypot(x-column.x,z-column.z)/Math.max(dt,.001);
      column.x=x; column.z=z;
      column.stands=pace>.12 ? 0 : column.stands+dt;
      column.gone+=step*34;
      // For as long as there is a piece of the sun over the horizon there.
      const away=Math.hypot(x-now.focus.x,z-now.focus.z), near=away<60, lit=rise(-95,-35,(there.dials[0] ?? 0)-(x-realm.camp.x));
      if (away<150) seen=true;
      // For a long time in one place, they are asleep in the sand, or at the water.
      // Everybody sees the same flash, so it goes by the clock.
      const rests=stood(c,there.phase);
      const long=rise(6,9,column.stands), wet=x>realm.camp.x-300, march=rise(.05,.4,pace);
      for (let i=0;i<MANY;i++, n++) {
        const {x: bx,z: bz,dx,dz}=behind(column,i*APART+.12*Math.sin(i*5)), drinks=wet ? long : 0, sleeps=wet ? 0 : long;
        // At the water they stand side by side.
        const side=(i%2 ? 1 : -1)*Math.ceil(i/2)*.48, px=bx+(x-dz*side-.2*Math.abs(side)*dx*.3-bx)*drinks, pz=bz+(z+dx*side-bz)*drinks;
        const flash=now.still ? .35 : Math.max(0,1-Math.abs(rests-.35-DOWN*i)/.15)*(1-long);
        // It turns its back to the sun for that, and lifts itself behind.
        const tips=rise(0,.3,rests)*(1-rise(2.6,3.2,rests))*(1-long);
        at.set(px,height(px,pz)-.085*sleeps*(1-awe)+.006+.02*awe,pz);
        // For the sun, all of them turn round where they stand, and sit up.
        way.set((.32*tips+.16*drinks*(1+.3*Math.sin(time*2+i)))*(1-awe)-.42*awe,toSun(Math.atan2(dx,dz)+.12*Math.sin(i*3.3)*(1-march)+.2*Math.sin(i*9)*sleeps,awe),.05*march*Math.sin(column.gone+i*2));
        crowd.setMatrixAt(n,matrix.compose(at,turn.setFromEuler(way),size.setScalar(near || away<150 ? .88+.24*speck(i,c+3) : 0)));
        mood.setXYZ(n,column.gone+i*2.1,march,0);
        // From far off the glare is larger than the beetle, and stands above the grass.
        const much=lit*flash*rise(150,90,away), glare=at.y+.2+.9*rise(12,45,away);
        spots.setXYZ(n,px,glare,pz);
        shades.setXYZ(n,much*1.4,much*1.1,much*.75);
        rays.setMatrixAt(n,matrix.makeScale(much,1,1).setPosition(px,glare,pz));
      }
      // A small, dry clatter of feet, and a bright tick for each flash.
      if (away<16 && !now.still && lit>.1) for (let i=0;i<MANY;i++) if (Math.abs(rests-.35-DOWN*i)<=dt/2) sound.tone(2350+70*i,.09,.016*(1-away/16),"sine",2600+70*i);
    });
    crowd.visible=rays.visible=seen;
    // The desert is still in their backs, so where they drink there is never any ice.
    const [ax,az]=there.creatures[which[0] ?? -1] ?? [0,1e5], rested=columns[0]?.stands ?? 0, atTarn=Math.abs(ax-TARN.x)<45 && Math.abs(az-TARN.z)<4 && rested>6;
    thawed.value.set(ax+(ax<TARN.x ? .9 : -.9),az,2.3*(atTarn ? rise(6,12,rested) : 0));
    // Whoever drinks with them goes down on one knee, and takes some of it in a hand.
    for (const mark of there.marks) {
      if (mark.kind!=="drinks") continue;
      const who=mark.which===1 ? now.you : (now.view.hikers ?? []).find(one=>Math.hypot(one.x-mark.x,one.z-mark.z)<1.5), age=mark.value;
      if (!who) continue;
      const water=[TARN,POOL].reduce((best,one)=>Math.hypot(one.x-who.x,one.z-who.z)<Math.hypot(best.x-who.x,best.z-who.z) ? one : best), up=rise(1.3,1.9,age), low=rise(0,.6,age)*(1-rise(2.9,3.7,age));
      cast.push({id:who.id,faces:{x:water.x,z:water.z},low,hand:{x:.12-.1*up,y:.2+.88*up,z:.66-.42*up},steady:rise(.2,.8,age)*(1-rise(2.6,3.1,age))});
      if (mark.which===1) sip(age);
    }
    for (const flash of flashes) flash.visible=seen;
    crowd.instanceMatrix.needsUpdate=mood.needsUpdate=rays.instanceMatrix.needsUpdate=spots.needsUpdate=shades.needsUpdate=true;
    sits(now);
  };
}

// ---- The one at the camp ----

/** Two round, dark glasses on a red frame, for somebody whose head is one wide. */
function sunglasses() {
  const one=new THREE.Group(), frame=matte(0xd8322a,{roughness:.35}), glass=matte(0x0a0a10,{roughness:.05,metalness:.3});
  for (const side of [-1,1]) {
    const lens=put(one,new THREE.CylinderGeometry(.27,.27,.05,24).rotateX(Math.PI/2),glass,side*.33,.1,.62);
    lens.rotation.y=side*.28;
    put(one,new THREE.TorusGeometry(.275,.045,8,26),frame,side*.33,.1,.64).rotation.y=side*.28;
    put(one,new THREE.BoxGeometry(.05,.06,.75),frame,side*.6,.14,.26);
    // The sun, twice, very small.
    put(one,new THREE.CircleGeometry(.05,10),new THREE.MeshBasicMaterial({color:0xfff0d8}),side*.33-.09,.19,.69);
  }
  put(one,new THREE.BoxGeometry(.16,.05,.05),frame,0,.14,.67);
  return one;
}

function camper(stage: Stage) {
  const place=stage.realm.things.find(one=>one.kind==="beetle")?.at[0], chair=stage.realm.things.find(one=>one.kind==="deckchair")?.at[0];
  if (!place || !chair) return ()=>{};
  const [x,z]=place, [cx,cz]=chair, {group,height,phone,close,sound}=stage, floor=height(x,z);
  const peek={seen:{value:null as THREE.Texture | null},share:{value:0}}, shape=beetle(phone ? 1 : 2), body=new THREE.Mesh(shape,polish(peek));
  // It looks at the lake, with its back to the chair.
  const away=Math.atan2(x-cx,z-cz);
  body.name="mirror-beetle";
  body.scale.setScalar(1.35);
  body.castShadow=true;
  group.add(body);
  const cue=cues(), at=new THREE.Vector3(), from=new THREE.Vector3(), aim=new THREE.Vector3();
  /** What is in its back: the evening, the chair, and somebody in it. */
  let room: { scene: THREE.Scene; camera: THREE.PerspectiveCamera; picture: THREE.WebGLRenderTarget; snake: Star } | null=null;
  const inside=()=>{
    const scene=new THREE.Scene(), camera=new THREE.PerspectiveCamera(48,1,.05,60), picture=new THREE.WebGLRenderTarget(phone ? 256 : 512,phone ? 256 : 512,{type:THREE.HalfFloatType});
    scene.background=new THREE.Color(0x54203a);
    const light=new THREE.DirectionalLight(0xffa060,3.2), sun=new THREE.Mesh(new THREE.CircleGeometry(2.6,40),new THREE.MeshBasicMaterial({color:0xff6a30}));
    light.position.set(6,3,4);
    scene.add(light,new THREE.HemisphereLight(0xd090a0,0x50302a,2.2));
    sun.position.set(-22,2.4,6);
    sun.rotation.y=Math.PI/2;
    const ground=new THREE.Mesh(new THREE.CircleGeometry(30,30).rotateX(-Math.PI/2),matte(0x8a5a42));
    scene.add(sun,ground);
    // The chair from in front, and whoever sits in it.
    const holds=new THREE.Group(), snake=star({group:holds},REGULAR,2.28);
    holds.add(deckchair());
    scene.add(holds);
    snake.object.visible=true;
    snake.wear(sunglasses());
    camera.position.set(2.25,1.05,-.1);
    camera.lookAt(0,.8,0);
    room={scene,camera,picture,snake};
    peek.seen.value=picture.texture;
    return room;
  };
  const above=new THREE.Vector3(8,1.3,-.4);
  // The picture is painted just before the shell that has it is drawn.
  let due=false, tries=0;
  body.onBeforeRender=renderer=>{
    if (!due || !room) return;
    due=false;
    const was=renderer.getRenderTarget(), shadows=renderer.shadowMap.autoUpdate, tone=renderer.toneMapping;
    renderer.shadowMap.autoUpdate=false;
    renderer.toneMapping=THREE.NoToneMapping;
    renderer.setRenderTarget(room.picture);
    renderer.render(room.scene,room.camera);
    renderer.setRenderTarget(was);
    renderer.toneMapping=tone;
    renderer.shadowMap.autoUpdate=shadows;
  };
  return (now: Now)=>{
    const {time,focus}=now, near=Math.hypot(focus.x-x,focus.z-z)<45, scene=playing(now,"sunglasses");
    body.visible=near;
    if (!near) return;
    // It is never quite shiny enough for its own liking.
    const rubs=now.still || scene ? 0 : rise(.55,.8,Math.sin(time*.4));
    body.position.set(x,floor+.004+.012*rubs*Math.abs(Math.sin(time*9)),z);
    body.rotation.set(0,away+.35*Math.sin(time*.17)*(scene ? 0 : 1)+.05*rubs*Math.sin(time*9),0);
    // It takes a moment to make what is in its back, so that is begun when somebody comes near.
    if (scene || Math.hypot(focus.x-x,focus.z-z)<7) {
      const {snake}=room ?? inside(), age=scene?.age ?? 0;
      // It looks up from its evening, straight at whoever is looking.
      snake.play({way:LIES,at:LIES.rests[0]!,neck:.38,tail:.3,looks:above,rattles:.25*rise(3,3.4,age)*(1-rise(4.2,4.8,age))},now);
      due=Boolean(scene) || (tries=(tries+1)%30)===1;
    }
    peek.share.value=scene ? rise(0,.8,scene.age)*scene.ending(.6) : 0;
    cue(scene,"looks",()=>{ sound.tone(990,.5,.03,"sine",1480); },.4);
    cue(scene,"turns",()=>sound.rustle(.35,.05,700));
    if (scene?.mine) {
      // First down to its back, a little from the side, because in the middle its wings part. And then round to the chair itself.
      const back=scene.through("turns",.9), {x: hx,z: hz}=now.you, side=(hx-x)*Math.cos(away)-(hz-z)*Math.sin(away)<0 ? 1 : -1, beside=away+Math.PI+side*.95;
      at.set(x+.5*Math.sin(beside),floor+.45,z+.5*Math.cos(beside));
      from.set(x-.4*Math.sin(away),floor+.78,z-.4*Math.cos(away)).lerp(at,1-back);
      aim.set(cx,height(cx,cz)+.68,cz).lerp(at.set(x,floor+.1,z),1-back);
      close(aim,from,rise(0,1.1,scene.age)*scene.ending(1.2));
    }
  };
}
