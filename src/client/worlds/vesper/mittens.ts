// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Single mittens in the dark, and where they were going. The fingers of each
// point to the next, along a track that something warm has melted into the
// frost. The last is still on its way: somebody has it in their mouth. At the
// end is a nest, where they hum, until a person comes in without knocking.
import * as THREE from "three";
import { rework } from "../../rework.ts";
import { stony } from "../clad.ts";
import { noise, phone, rise, speck, WORKED_RATE as RATE } from "../painter.ts";
import type { Model, Now, Stage } from "../painter.ts";
import { overland, parade, stranger } from "../parade.ts";
import type { Way } from "../parade.ts";
import { limb, matte, put, rock } from "../props.ts";
import { cues, playing } from "../scene.ts";
import { mitten, patterned, RED, together, wool, YARNS } from "../valley/wool.ts";
import { writing } from "../writing.ts";
import { glow } from "./caches.ts";

/** As in `mittens.rt`. */
const X=6000, NEST={x:X+366,z:-52};
const TRAIL=[[306,6.4],[312,-1.5],[321,-6],[328.5,-13],[328,-23],[335.5,-30],[345,-33.5],[350.5,-41]].map(([x,z])=>({x:X+x!,z:z!}));
/** Larger than life, as everything small is on this trail. */
const SIZE=1.6;

/** From 0 beyond it to 1 on the track, where nothing stands up. For `clearings.ts`. */
export function trodden(x: number,z: number) {
  if (x<X+302 || x>X+372 || z>10 || z<-58) return 0;
  let least=Math.hypot(x-NEST.x,z-NEST.z)-2;
  TRAIL.forEach((a,i)=>{
    const b=TRAIL[i+1] ?? NEST, dx=b.x-a.x, dz=b.z-a.z, part=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz)));
    least=Math.min(least,Math.hypot(x-a.x-part*dx,z-a.z-part*dz),Math.hypot(x-a.x,z-a.z)-.5);
  });
  return 1-rise(.35,.8,least);
}

/** Wool that keeps a little light, as whoever wore it was warm. */
const warm=new Map<number,THREE.MeshStandardMaterial>();
export function lit(one: THREE.Object3D,much=.34) {
  one.traverse(node=>{
    const mesh=node as THREE.Mesh<THREE.BufferGeometry,THREE.MeshStandardMaterial>;
    if (!mesh.isMesh) return;
    const color=mesh.material.color.getHex();
    let own=warm.get(color);
    if (!own) { own=wool(color).clone(); own.emissive.setHex(color); own.emissiveMap=own.map; own.emissiveIntensity=much; warm.set(color,own); }
    mesh.material=own;
  });
  return one;
}

/** Under each is a stone, so that it does not lie on the frost. The mittens themselves are below. */
export const lostMitten: Model=()=>{
  const one=new THREE.Group();
  put(one,rock(.2,77,{color:0x9aa6c0,top:0xffffff,cut:.2,detail:1}).scale(1.3,.22,1.6),stony("vesper-rock",{size:1,color:0xb8c4dc,deep:.7,black:.2}),0,.01,0);
  return one;
};

/** Whatever they lie on is as warm as they are. */
const snug=(look: THREE.MeshStandardMaterial,name: string)=>{
  // Its light is its own, so it is not made one with the rest.
  look.userData.alone=true;
  return rework(look,"snug-"+name,shader=>{
    shader.fragmentShader=shader.fragmentShader.replace("#include <emissivemap_fragment>","#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vec3(.42,.27,.15);");
  });
};
const bowl=(out: number)=>.05+.3*Math.exp(-(((out-1.12)/.33)**2))-.14*rise(1.4,1.9,out);
/** All that is there without the snakes: a bowl of felt and frozen straw, and forty mittens. The last is not here yet. */
export const mittenNest: Model=()=>{
  const one=new THREE.Group(), wools=new THREE.Group();
  const felt=new THREE.LatheGeometry(Array.from({length:19},(_,i)=>new THREE.Vector2(.001+i/18*1.95,bowl(i/18*1.95))),phone ? 28 : 48), at=felt.attributes.position!, shades=new Float32Array(3*at.count), tone=new THREE.Color();
  for (let i=0;i<at.count;i++) {
    const x=at.getX(i), z=at.getZ(i), out=Math.hypot(x,z);
    at.setY(i,at.getY(i)+.035*noise(x*5,z*5)*rise(0,.5,out));
    tone.setHex(0x6a5a74).lerp(new THREE.Color(0xc9a27a),.5+.5*noise(x*9,z*9)).multiplyScalar(.7+.3*speck(i,3)).toArray(shades,3*i);
  }
  felt.setAttribute("color",new THREE.BufferAttribute(shades,3));
  felt.computeVertexNormals();
  put(one,felt,snug(matte(0xffffff,{vertexColors:true,roughness:1,side:THREE.DoubleSide}).clone(),"felt"));
  const straw=matte(0xd8b98a,{roughness:.9,emissive:0x2a1a0c});
  for (let i=0;i<(phone ? 16 : 34);i++) {
    const turn=i*2.4, out=1.3+.3*speck(i,1), long=.35+.3*speck(i,2), way=turn+Math.PI/2+(speck(i,3)-.5)*.9;
    const x=out*Math.sin(turn), z=out*Math.cos(turn), y=bowl(out)+.02;
    put(one,limb([[x-long*Math.sin(way),y-.05,z-long*Math.cos(way)],[x,y+.05,z],[x+long*Math.sin(way),y+.02+.1*speck(i,4),z+long*Math.cos(way)]],.012,.005,4,3),straw).castShadow=false;
  }
  // One row over the rim with its fingers out, one inside it, and the rest for the floor. No two are a pair.
  for (let i=0;i<40;i++) {
    const [out,turn]=i<17 ? [1.08+.05*speck(i,1),i/17*2*Math.PI] : i<31 ? [.72+.05*speck(i,1),(i-17)/14*2*Math.PI+.2] : [.38*Math.sqrt((i-30)/9),i*2.4];
    const left=i%2===1, lies=mitten(YARNS[(i*3+Math.floor(i/7))%YARNS.length]!,{left}), y=bowl(out);
    lies.rotation.set(i<17 ? -.12 : i<31 ? -.55 : 0,turn+(speck(i,4)-.5)*(i<31 ? .35 : 6),(speck(i,5)-.5)*.3,"YXZ");
    lies.position.set((out-.1)*Math.sin(turn),y+(i<31 ? .035 : .02+.012*(i-30)),(out-.1)*Math.cos(turn));
    lies.scale.setScalar(SIZE*(.86+.3*speck(i,6)));
    wools.add(lies);
  }
  const knitted=together(wools), warmer=snug(patterned().clone(),"wool");
  knitted.traverse(node=>{ const mesh=node as THREE.Mesh; if (mesh.material===patterned()) mesh.material=warmer; });
  one.add(knitted);
  one.userData.fixed=true;
  return one;
};

// ---- What they hum ----

/** A lullaby in three for people who keep warm by shaking. Steps from the low F, and how many beats. */
const TUNE=[[0,2],[4,1],[7,2],[4,1],[5,1],[4,1],[2,1],[0,3],[2,2],[5,1],[9,2],[7,1],[5,1],[2,1],[4,1],[0,3],[0,0]] as const, UNDER=[0,0,-5,0,-7,-3,-5,0] as const;
const BEAT=.62;
/** Closed lips and a warm throat: hardly any overtones, and a flutter from the rattle that keeps time. */
function hum(hz: number,seconds: number) {
  const out=new Float32Array(Math.ceil((seconds+.25)*RATE));
  for (let i=0;i<out.length;i++) {
    const t=i/RATE, shape=Math.min(1,t/.13)*Math.min(1,(seconds+.25-t)/.3), sway=.006*Math.sin(2*Math.PI*5.1*t)*Math.min(1,t/.5)/5.1;
    let sum=0;
    for (const [times,loud] of [[1,.5],[2,.26],[3,.1],[4,.05]] as const) sum+=loud*Math.sin(2*Math.PI*hz*times*(t+sway));
    out[i]=sum*shape*shape*(3-2*shape)*(.9+.1*Math.sin(2*Math.PI*21*t));
  }
  return out;
}
const hums=new Map<string,Float32Array<ArrayBuffer>>();
const voice=(step: number,beats: number)=>{ const name=step+"/"+beats; let one=hums.get(name); if (!one) hums.set(name,one=hum(174.6*2**(step/12),beats*BEAT)); return one; };

/** What becomes of the mittens. Each has been left, or put there, by somebody with time to spare. */
function strewn(height: Stage["height"]) {
  const all=TRAIL.slice(0,7).map(({x,z},i)=>{
    const one=new THREE.Group(), next=TRAIL[i+1] ?? NEST;
    one.position.set(x,height(x,z),z);
    one.rotation.y=Math.atan2(next.x-x,next.z-z);
    return one;
  });
  const lay=(i: number,color: number,left: boolean,size=SIZE)=>{ const one=lit(mitten(color,{left})); one.scale.setScalar(size); all[i]!.add(one); return one; };
  const frost=stony("vesper-frost",{size:.8,color:0xe8f0ff,deep:.3,black:.1});
  // Beside the trail, just as somebody lost it.
  lay(0,RED,false,SIZE*1.15).position.y=.05;
  // On a splinter of ice, like the hand of a signpost.
  put(all[1]!,limb([[0,-.2,0],[.02,.35,.01],[0,.78,.02]],.07,.02,6,6),frost);
  const sign=lay(1,YARNS[3]!,true);
  sign.position.set(0,.74,-.02);
  sign.rotation.set(-.3,0,.1);
  // Up out of the ground, and waving. Nobody has dared to look what holds it up.
  const waves=lay(2,YARNS[1]!,false);
  waves.rotation.set(-Math.PI/2,0,0);
  waves.position.y=.1;
  // The hat of a very small person of snow, who is looking the right way.
  const snow=matte(0xe6eeff,{roughness:.95,emissive:0x2a3450}), coal=matte(0x14121a);
  put(all[3]!,rock(.2,81,{color:0xffffff,top:0xffffff,cut:0,detail:2}),snow,0,.15,0);
  put(all[3]!,rock(.135,82,{color:0xffffff,top:0xffffff,cut:0,detail:2}),snow,0,.4,0);
  for (const s of [-1,1]) put(all[3]!,new THREE.SphereGeometry(.018,8,6),coal,s*.05,.44,.125);
  put(all[3]!,new THREE.ConeGeometry(.018,.11,7).rotateX(Math.PI/2),matte(0xe2703a,{emissive:0x501a08}),0,.4,.17);
  const hat=lay(3,YARNS[2]!,true,SIZE*.95);
  hat.rotation.set(-Math.PI/2+.5,0,0);
  hat.position.set(0,.57,-.02);
  // For a very small hand, on a stone of its own so that it is not overlooked, with a very large one after it.
  put(all[4]!,rock(.24,83,{color:0xb8c4dc,top:0xffffff,cut:.3,detail:1}).scale(1,.7,1),stony("vesper-rock",{size:1,color:0xb8c4dc,deep:.7,black:.2}),0,.1,0);
  lay(4,YARNS[5]!,false,SIZE*.42).position.set(0,.265,-.02);
  lay(5,YARNS[4]!,true,SIZE*3.4).position.y=.02;
  // Frozen stiff, on its cuff, with its thumb up.
  const stiff=lay(6,YARNS[6]!,false,SIZE*1.1);
  stiff.rotation.set(-Math.PI/2,0,.12);
  stiff.position.y=.1;
  return {all,waves};
}

/** Where something warm has gone by, over and over: the frost is gone, and what is under it is wet. */
function track(height: Stage["height"]) {
  const stops=[...TRAIL,NEST], curve=new THREE.CatmullRomCurve3(stops.map(({x,z})=>new THREE.Vector3(x-NEST.x,0,z-NEST.z)),false,"centripetal"), count=phone ? 160 : 320, long=curve.getLength();
  const spots: number[]=[], shades: number[]=[], faces: number[]=[], way=new THREE.Vector3(), at=new THREE.Vector3(), tone=new THREE.Color(0x1a1620);
  for (let i=0;i<=count;i++) {
    curve.getPointAt(i/count,at); curve.getTangentAt(i/count,way);
    const swing=.17*Math.sin(i/count*long*2.7)+.08*noise(i*.21,3), here=rise(0,.05,i/count)*(.75+.25*noise(i*.5,9));
    [-1,-.55,0,.55,1].forEach((side,k)=>{
      const out=side*(.23+.05*noise(i*.8,k*3))+swing, x=at.x-way.z*out, z=at.z+way.x*out;
      spots.push(x,height(x+NEST.x,z+NEST.z)+.018,z);
      shades.push(tone.r,tone.g,tone.b,Math.abs(side)>.9 ? 0 : here*(side ? .62 : .8));
      if (i<count && k<4) { const a=i*5+k, b=a+5; faces.push(a,a+1,b,a+1,b+1,b); }
    });
  }
  const shape=new THREE.BufferGeometry().setAttribute("position",new THREE.Float32BufferAttribute(spots,3)).setAttribute("color",new THREE.Float32BufferAttribute(shades,4)).setIndex(faces);
  shape.computeVertexNormals();
  const one=new THREE.Mesh(shape,new THREE.MeshStandardMaterial({vertexColors:true,transparent:true,depthWrite:false,roughness:.16,envMapIntensity:1.3,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2}));
  one.position.set(NEST.x,0,NEST.z);
  one.receiveShadow=true;
  one.renderOrder=1;
  return one;
}

/** Light from the wool, on whoever lies in it: dark scales would only be dark in the dark. */
const warmed=(blaze: { value: number },from: THREE.Vector3)=>(shader: Parameters<THREE.Material["onBeforeCompile"]>[0])=>{
  Object.assign(shader.uniforms,{blaze,lamp:{value:from}});
  shader.fragmentShader=`uniform float blaze;uniform vec3 lamp;\n`+shader.fragmentShader.replace("#include <lights_fragment_end>",`#include <lights_fragment_end>
    {
      vec3 to=(viewMatrix*vec4(lamp,1.)).xyz+vViewPosition,sees=normalize(vViewPosition);float far=length(to);to/=far;
      float falls=blaze/(.5+far*far);
      reflectedLight.directDiffuse+=(diffuseColor.rgb*1.25+.03)*vec3(1.,.62,.34)*falls*(.25+.75*max(0.,dot(normal,to)));
      reflectedLight.directSpecular+=vec3(1.,.66,.36)*falls*(.35*pow(max(0.,dot(normal,normalize(to+sees))),26.)+.10*pow(1.-max(0.,dot(normal,sees)),3.));
    }`);
};

export function mittens(stage: Stage) {
  const {group,height,sound}=stage, once=cues(), ground=height(NEST.x,NEST.z);
  const {all,waves}=strewn(height), melted=track(height), fire=glow(4.6,.5), lights=TRAIL.map(({x,z})=>{ const one=glow(1.5,.12); one.one.position.set(x,height(x,z)+.12,z); one.one.children[0]!.visible=false; group.add(one.one); return one; });
  group.add(melted,...all);
  fire.one.position.set(NEST.x,ground+.5,NEST.z);
  fire.one.children[0]!.scale.setScalar(1.8);
  group.add(fire.one);

  // ---- Whoever lives there: four at home, and one on the way ----
  const COUNT=5, LAST=COUNT-1, SMALL=1.75, blaze={value:1}, lamp=new THREE.Vector3(NEST.x,ground+1.25,NEST.z);
  const snakes=parade(stage,Array.from({length:COUNT},(_,i)=>stranger(640+i,"vesper-dark")),{middle:NEST,size:SMALL,shine:0xffa040,also:warmed(blaze,lamp)});
  const floor=(x: number,z: number)=>{ const out=Math.hypot(x-NEST.x,z-NEST.z); return height(x,z)+(out<1.9 ? bowl(out)+.05 : .01); };
  const seat=(turn: number,out=.56)=>[NEST.x+out*Math.sin(turn),NEST.z+out*Math.cos(turn),"coil"] as const, turns=[.5,2.05,3.6,5.2];
  const homes=turns.map(turn=>overland(floor,[seat(turn)],SMALL));
  const from=TRAIL[7]!, behind=TRAIL[6]!, home=overland(floor,[[behind.x+1.6,behind.z-1.4],[behind.x+3.2,behind.z-3.8],[from.x,from.z],[from.x+4.6,from.z-2.4],[from.x+8.4,from.z-7],[NEST.x-3.4,NEST.z-1.6],[NEST.x-1.7,NEST.z-.9],[NEST.x,NEST.z,"coil"]],SMALL);
  const starts=home.steps.reduce((best,step,i)=>{ const away=Math.hypot(step[0]-from.x,step[2]-from.z); return away<best.away ? {away,i} : best; },{away:1e9,i:0}).i*home.long/Math.max(1,home.steps.length-1), ends=home.rests[0] ?? home.long;
  /** How far the last mitten has come, and how long somebody has been staring at whoever has it. */
  let gone=starts, caught=0, moved: { ways: Way[] } | null=null, note=0, next=0, name="", tag: THREE.Mesh | null=null, quiet=0, shakes=0;
  const yours=lit(mitten(RED,{left:true}),.4) as THREE.Group, held=new THREE.Group();
  held.add(yours);
  held.scale.setScalar(SIZE*1.15);
  group.add(held);
  const head=new THREE.Vector3(), eyes=new THREE.Vector3(), aim=new THREE.Vector3(), rests=new THREE.Vector3(), above=new THREE.Vector3(), turn=new THREE.Quaternion(), flat=new THREE.Quaternion(), look=new THREE.Matrix4(), up=new THREE.Vector3(0,1,0);

  return (now: Now)=>{
    const {you,view,focus,time,dt,still}=now, away=Math.hypot(focus.x-NEST.x,focus.z-NEST.z), near=away<95;
    for (const one of [...all,melted,fire.one,held,...lights.map(({one})=>one)]) one.visible=near;
    if (!near) { gone=starts; caught=0; moved=null; return; }
    const found=playing(now,"mittens"), knocked=playing(now,"knocked"), scene=knocked ?? found, people=[you,...view.hikers].filter(one=>!("role" in one) || one.role==="hiker");
    lights.forEach(({much},i)=>{ much.value=(.5+.12*Math.sin(time*1.3+i*2))*(i===7 ? 1.5*(1-rise(ends-2,ends,gone)) : 1); });
    // It waves to whoever comes near.
    const greets=people.some(one=>Math.hypot(one.x-TRAIL[2]!.x,one.z-TRAIL[2]!.z)<9);
    waves.rotation.z+=((greets ? .42*Math.sin(time*5.2) : .05*Math.sin(time*.8))-waves.rotation.z)*Math.min(1,dt*7);

    // ---- The one with the mitten. It holds quite still, as if that helped, and then it goes ----
    const watched=people.reduce((least,one)=>Math.min(least,Math.hypot(one.x-from.x,one.z-from.z)),1e9), here=people.reduce((least,one)=>Math.min(least,Math.hypot(one.x-NEST.x,one.z-NEST.z)),1e9);
    if (gone<=starts && (watched<9.5 || here<7)) { caught+=dt; if (caught>1.3 || here<7) gone=here<7 ? Math.max(starts+.01,ends-3.4) : starts+.01; }
    if (gone>starts && gone<ends) gone=Math.min(ends,gone+dt*(scene ? 4.6 : 1.9)*rise(0,.6,gone-starts+.12)*(.45+.55*rise(0,2.4,ends-gone)));
    const going=gone>starts && gone<ends-.05, lost=caught>0 && gone<=starts+.02;
    if (caught>0 && !quiet) {
      quiet=1; next=0;
      sound.shake(.3);
      if (here>7 && Math.hypot(you.x-from.x,you.z-from.z)<11) stage.glance(Math.atan2(you.x-from.x,you.z-from.z),-.06,.22);
    }
    // It rattles as it goes, because it is embarrassed.
    if (going && time>shakes) { shakes=time+.55; sound.shake(.16*Math.max(.15,1-Math.hypot(you.x-head.x,you.z-head.z)/40)); }
    if (gone<=starts && !caught) quiet=0;

    // ---- Everybody else, and what they think of it ----
    const guest=people.reduce((best,one)=>Math.hypot(one.x-NEST.x,one.z-NEST.z)<Math.hypot(best.x-NEST.x,best.z-NEST.z) ? one : best,you as { x: number; z: number; stance: string });
    eyes.set(guest.x,height(guest.x,guest.z)+(guest.stance==="crouch" ? 1 : 1.6),guest.z);
    const stare=found ? rise(.15,.6,found.age)*found.ending(2) : 0, shows=found ? found.through("yours",1)*(1-rise(5.6,7,found.since("yours"))) : 0;
    if (knocked && !moved && knocked.since("moves")>0) {
      // Everybody moves away from where the guest stands, by one person.
      const side=Math.atan2(guest.x-NEST.x,guest.z-NEST.z), order=turns.map((own,i)=>({i,off:Math.atan2(Math.sin(own-side),Math.cos(own-side))}));
      const ways: Way[]=[];
      for (const {i,off} of order) ways[i]=overland(floor,[seat(turns[i]!),seat(side+Math.sign(off || 1)*(1.15+.55*Math.abs(off)))],SMALL);
      moved={ways};
    }
    if (!knocked && moved && !still && away>30) moved=null;
    // Whoever looks at them from close by gets a little more light to do it.
    const seen=scene ? rise(.3,1.4,scene.age)*scene.ending(2) : 0;
    const sways=.5+.5*Math.sin(time*2*Math.PI/(BEAT*6));
    for (let i=0;i<LAST;i++) {
      const way=moved?.ways[i] ?? homes[i]!, part=moved ? knocked ? knocked.through("moves",2.6) : 1 : 0, a=way.rests[0]!, b=way.rests[1] ?? a;
      const looks=stare>.05 || knocked && knocked.since("hums")<0 || here<3.4;
      snakes.put(i,{way,at:a+(b-a)*part,winds:.6,neck:.26+.16*stare+.03*(looks ? 0 : Math.sin(sways*Math.PI+i)),tail:.15,looks:looks ? eyes : null,rattles:knocked && knocked.since("moves")>0 ? .7*(1-rise(2.2,3.2,knocked.since("moves")))+.16 : looks && stare ? .0 : .16+.1*Math.sin(time*3+i),glow:.45+.35*seen});
    }
    const coiled=rise(ends-1.2,ends,gone);
    snakes.put(LAST,{way:home,at:gone,neck:going || lost ? .36 : .12+coiled*(.18+.34*shows+.1*stare),tail:.16,looks:lost || stare>.05 || coiled>.9 && here<3.4 ? eyes : null,rattles:lost ? .9 : going ? .35 : .1,gape:.24,glow:.45+.35*seen});
    blaze.value=1.1+1.1*seen+.12*Math.sin(time*2.1);
    lamp.set(NEST.x+.55*Math.sin(Math.atan2(eyes.x-NEST.x,eyes.z-NEST.z)),ground+1.25,NEST.z+.55*Math.cos(Math.atan2(eyes.x-NEST.x,eyes.z-NEST.z)));
    snakes.draw(now);

    // ---- The last mitten: in its mouth, held up to be seen, or under it ----
    snakes.head(LAST,head);
    aim.subVectors(eyes,head).setY(0).normalize();
    // Held up, the back of the hand faces whoever it belongs to, fingers up.
    look.makeBasis(new THREE.Vector3().crossVectors(aim,up).normalize(),aim,up);
    turn.setFromRotationMatrix(look);
    const step=home.steps[Math.min(home.steps.length-1,Math.floor(gone/home.long*(home.steps.length-1))+3)]!;
    aim.set(step[0]-head.x,0,step[2]-head.z).normalize();
    if (aim.lengthSq()<.5) aim.set(0,0,1);
    flat.setFromAxisAngle(up,Math.atan2(aim.x,aim.z)+1.2);
    const under=coiled*(1-shows), side=Math.atan2(guest.x-NEST.x,guest.z-NEST.z);
    held.quaternion.copy(flat).slerp(turn,shows);
    lights[7]!.one.position.set(head.x,head.y-.12,head.z);
    // It has it by the cuff, so that nothing is in front of the name.
    held.position.copy(head).add(rests.subVectors(eyes,head).setY(0).normalize().multiplyScalar(.07*shows)).add(rests.set(0,-.05+.09*shows,0));
    if (under>0) {
      // It lies on the rim before them, where they can see that it is there.
      const out=.98; rests.set(NEST.x+out*Math.sin(side),floor(NEST.x+out*Math.sin(side),NEST.z+out*Math.cos(side))+.1,NEST.z+out*Math.cos(side));
      if (found && found.since("yours")>0 || now.there.known.includes("mittens")) { held.position.lerp(rests,under*(found ? rise(5.6,7,found.since("yours")) : 1)); }
    }
    const owner=found && !found.mine ? found.by : you.name;
    if (owner!==name) {
      name=owner;
      if (tag) { yours.remove(tag); tag.geometry.dispose(); const {map}=tag.material as THREE.MeshStandardMaterial; map?.dispose(); }
      // Sewn on by somebody who had to guess how letters go.
      tag=writing([name],{wide:.078,high:.034,paper:"#f4ead2",ink:"#7a2018",crooked:1.2,seed:5,lit:.5});
      tag.rotation.set(-Math.PI/2,0,Math.PI,"YXZ");
      tag.position.set(0,.0465,.062);
      yours.add(tag);
    }

    // ---- To look at it from close by, and to hear them stop ----
    if (found?.mine) {
      // All of them, then what they have, and then all of them again.
      const share=rise(.35,1.1,found.age)*(1-rise(11.6,12.2,found.age)), small=rise(2.2,3.2,found.age)*(1-rise(7.6,8.8,found.age));
      if (share>0) {
        aim.subVectors(eyes,rests.set(NEST.x,eyes.y,NEST.z)).setY(0).normalize();
        rests.set(NEST.x,ground+.62,NEST.z).lerp(above.copy(head).addScaledVector(up,.06),small);
        stage.close(rests,eyes.copy(rests).addScaledVector(aim,2.5-.95*small).addScaledVector(up,1.05-.7*small),share);
      }
    } else if (knocked?.mine) {
      const share=rise(1.3,2.1,knocked.age)*(1-rise(11.8,12.6,knocked.age));
      if (share>0) {
        aim.subVectors(eyes,rests.set(NEST.x,eyes.y,NEST.z)).setY(0).normalize();
        stage.close(rests.set(NEST.x,ground+.6,NEST.z),eyes.copy(rests).addScaledVector(aim,2.4).addScaledVector(up,1.35),share);
      }
    }
    once(scene,scene===found ? "hush" : "knocks",()=>{
      if (scene===found) { sound.hush(9); return; }
      for (const late of [0,.34]) { sound.tone(210,.11,.16,"triangle",120,late); sound.tone(1750,.05,.06,"triangle",1500,late); sound.rustle(.04,.05,3600,late); }
    });
    if (scene===found) once(found,"yours",()=>{ sound.shake(.3); });
    else once(knocked,"moves",()=>{ for (let i=0;i<5;i++) sound.rustle(.3,.03,1400+300*i,.32*i); });
    if (knocked) {
      const hand=people.find(one=>one.name===knocked.by) ?? you;
      if (knocked.age<1) stage.cast.push({id:hand.id,faces:NEST,hand:{x:.2,y:.95+.06*Math.abs(Math.sin(knocked.age*9.2)),z:.52},steady:rise(0,.25,knocked.age)*(1-rise(.75,1,knocked.age))});
    }
    // They stop when somebody walks in, and begin again once they have been seen, or when somebody knocks.
    const silent=lost || Boolean(found && found.age<11) || Boolean(knocked && knocked.since("hums")<0);
    if (silent) { note=0; next=Math.max(next,time+.4); }
    else if (time>next && away<60) {
      const [step,beats]=TUNE[note%TUNE.length]!, loud=.5*(1-away/60)**1.7, right=now.camera.matrixWorld.elements, pan=Math.max(-.8,Math.min(.8,((NEST.x-you.x)*right[0]!+(NEST.z-you.z)*right[2]!)/Math.max(3,away)));
      if (beats) { sound.play(voice(step,beats),loud,pan); if (note%2===0) sound.play(voice(UNDER[(note>>1)%UNDER.length]!,Math.max(2,beats)),.5*loud,pan,.03); }
      next=time+(beats || 5)*BEAT;
      note++;
    }
    fire.much.value=(.62+.1*Math.sin(time*2.1)+.05*noise(time*2,5))*(1+.55*seen)*(1-.3*stare)*(knocked ? 1+.5*knocked.through("hums",1.4)*knocked.ending(3) : 1);
  };
}
