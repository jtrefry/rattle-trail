// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The Night Shift, and how it ends. Somebody rings the bell, the Long Mound
// turns out to be a rattlesnake who has overslept by forty thousand years, and
// spring comes all at once. thaw.rt has the steps, and what each is for:
//
//   ring       rings go out over the snow, and the snow slides off the mound
//   eye        an eye opens, behind a pane of ice that makes it as large as a door
//   rises      fifteen meters of snake go round the bell, and stand up at the edge
//   rattles    once, properly
//   cracks     the ice breaks from the mound to the far shore
//   everybody  the Sleepers wake, one row after another, and the green comes behind
//   looks      it sees what it has missed
//   hides      behind a tree that is much too thin
//   dozes      it only wants to rest its eyes
import * as THREE from "three";
import { noise, rise, speck } from "../painter.ts";
import type { Creature, Now, Stage } from "../painter.ts";
import { overland } from "../parade.ts";
import type { Way } from "../parade.ts";
import { grain, lump, matte, painted, put, rock, weld } from "../props.ts";
import { playing } from "../scene.ts";
import type { Play } from "../scene.ts";
import { star } from "../star.ts";
import type { Star } from "../star.ts";
import { ACROSS, early, grows, MOUTH, rillAt, ROCKS, season, split, toll, X } from "./seasons.ts";
import { PACE } from "./sleepers.ts";

const LONG=15, BELL={x:X+408,z:-18}, EDGE={x:X+398.5,z:-23}, TREE={x:X+409,z:-33.5};
/** How fast the crack runs, in meters each second. */
const CRACK=38;
/** Spring comes early as far as the lake, and no farther. */
const FAR=262;
/** The one who overslept: pale, as everybody is here in winter, with a rattle of eight rings. */
const LOOK={palette:"slate",pattern:"diamond",contrast:"high",belly:"cream",build:"medium",headMark:"stripe",markSeed:47,rattleCount:8,finish:"thaw"};

/** How far a thing that was thrown has come after `t` seconds. It lies still where it lands. */
function thrown(out: THREE.Vector3,from: THREE.Vector3,speed: THREE.Vector3,t: number,floor: number,pull=9) {
  out.copy(from).addScaledVector(speed,t);
  out.y-=pull/2*t*t;
  if (out.y<floor) out.y=floor;
  return out;
}

// ---- The mound ----

/** A hill that is a little nearer than last year. It breathes. */
export function mound(): Creature {
  const object=new THREE.Group(), hill=new THREE.Group(), moss=lump(2.7,72,.12,5).scale(1.28,.66,1.05);
  const at=moss.attributes.position!, shades=new Float32Array(3*at.count), tones=[0x4d6a2c,0x7c9a44,0xb4be62,0x6a5438].map(hex=>new THREE.Color(hex)) as [THREE.Color, THREE.Color, THREE.Color, THREE.Color], tone=new THREE.Color();
  for (let i=0;i<at.count;i++) {
    // Cushions of moss, with a little earth between them.
    const x=at.getX(i), y=at.getY(i), z=at.getZ(i), tuft=noise(x*2.3+y,z*2.3-y), fine=noise(x*6,z*6+y*3);
    at.setXYZ(i,x*(1+.035*tuft),y*(1+.05*tuft)+.03*fine,z*(1+.035*tuft));
    tone.copy(tones[0]).lerp(tones[1],rise(-.5,.3,tuft)).lerp(tones[2],.8*rise(.1,.7,tuft+.4*fine)).lerp(tones[3],.8*rise(-.35,-.75,tuft));
    shades.set([tone.r,tone.g,tone.b],3*i);
  }
  moss.setAttribute("color",new THREE.BufferAttribute(shades,3));
  moss.computeVertexNormals();
  put(hill,moss,painted({roughness:1}),0,.1,0);
  // Nobody has asked what this is, or why it is above the snow.
  const rings=new THREE.Group(), horn=[0xa07a48,0xdcc08a];
  for (let i=0;i<8;i++) {
    const wide=.21-.013*i, ring=new THREE.LatheGeometry([[.55,0],[.96,.03],[1,.06],[.82,.1],[.5,.14]].map(([r,y])=>new THREE.Vector2(r!*wide,y!)),12);
    put(rings,ring,matte(horn[i%2]!,{roughness:.55}),0,.125*i,0).scale.z=.72;
  }
  const tip=weld(rings);
  tip.position.set(2.7,.72,-1.1);
  tip.rotation.set(.2,.4,-.42);
  hill.add(tip);
  // The snow on it lies in slabs, each with a crack round it.
  const crisp=slabSnow();
  const slabs=Array.from({length:9},(_,i)=>{
    const turn=i<8 ? 2*Math.PI*i/8 : 0, top=i===8, shape=cap(moss,turn,top), mesh=put(hill,shape,crisp,0,.1,0);
    return {mesh,way:new THREE.Vector3(top ? .4 : Math.sin(turn),0,top ? .3 : Math.cos(turn)),begins:top ? .5 : 1.3+.42*((i*5)%8)};
  });
  object.add(hill);
  const window_=pane();
  // It leans on the side where the bell is.
  window_.object.position.set(-2.05,0,2.15);
  window_.object.rotation.y=-Math.PI/4;
  object.add(window_.object);
  return {object,move(now) {
    const play=playing(now,"wake"), up=play?.through("rises",3) ?? 0, back=play?.through("dozes",24) ?? 0, open=up*(1-rise(.72,1,back));
    // Creatures look where they go. This one goes nowhere, as far as anybody can prove, and it looks at its bell.
    object.rotation.y=0;
    // It opens like a bun.
    hill.scale.set(1+.22*open,1-.86*open,1+.22*open);
    hill.position.y=-.35*open;
    tip.visible=open<.03;
    if (!play) hill.scale.y=1+.025*Math.sin(now.time*.6);
    else if (!up) hill.position.x=.035*Math.sin(now.time*31)*play.through("eye",3);
    slabs.forEach(({mesh,way,begins})=>{
      const t=play ? Math.max(0,play.age-begins) : 0, gone=Math.min(5,.5*2.4*t*t);
      mesh.position.set(way.x*gone,.1-1.5*rise(.3,3.4,gone),way.z*gone);
      mesh.rotation.set(.16*gone*way.z,0,-.16*gone*way.x);
      mesh.scale.setScalar(1-rise(3.2,5,gone));
      mesh.visible=gone<5;
    });
    window_.show(now,play);
  }};
}

/** One slab of snow, cut from the shape of what is under it. `rim` is how far it is from each point to the edge of the slab: the material cuts there, so that the edge is smooth. */
function cap(under: THREE.BufferGeometry,turn: number,top: boolean) {
  const at=under.attributes.position!, way=under.attributes.normal!, faces=under.index!, spots: number[]=[], ways: number[]=[], rims: number[]=[], p=new THREE.Vector3();
  /** Neighbors ask the same question, so there is never a gap between two of them. */
  const inside=(n: number)=>{
    p.fromBufferAttribute(at,n);
    const out=Math.hypot(p.x,p.z), from=Math.atan2(p.x,p.z)+.16*noise(p.x*1.1+7,p.z*1.1)-turn, edge=1.25+.25*noise(p.x*1.3,p.z*1.3);
    return top ? edge-out : Math.min(out-edge,(Math.PI/8-Math.abs(Math.atan2(Math.sin(from),Math.cos(from))))*out);
  };
  for (let i=0;i<faces.count;i+=3) {
    const corners=[0,1,2].map(k=>faces.getX(i+k)), rim=corners.map(inside);
    if (Math.max(...rim)<0 || corners.every(n=>at.getY(n)<-1)) continue;
    corners.forEach((n,k)=>{
      p.fromBufferAttribute(at,n);
      // Thick, soft, and a little uneven, and thin where it ends.
      const thick=.05+.13*rise(-.05,.3,rim[k]!);
      spots.push(p.x*1.04,p.y*1.04+thick+.04*noise(p.x*1.7,p.z*1.7),p.z*1.04);
      ways.push(way.getX(n),way.getY(n)+.4,way.getZ(n));
      rims.push(rim[k]!);
    });
  }
  const shape=new THREE.BufferGeometry();
  shape.setAttribute("position",new THREE.Float32BufferAttribute(spots,3));
  shape.setAttribute("normal",new THREE.Float32BufferAttribute(ways,3));
  shape.setAttribute("rim",new THREE.Float32BufferAttribute(rims,1));
  shape.normalizeNormals();
  return shape;
}

/** The same snow as on the ground, in slabs. In spring each one goes from its edges inward. */
function slabSnow() {
  const snow=new THREE.MeshStandardMaterial({roughness:.82,side:THREE.DoubleSide});
  snow.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{snow:season.snow,grain:{value:grain()}});
    shader.vertexShader="attribute float rim;varying float in_;varying vec3 lies;\n"+shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nin_=rim;lies=position;");
    shader.fragmentShader="uniform sampler2D grain;uniform float snow;varying float in_;varying vec3 lies;\n"+shader.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
      float fine=texture2D(grain,lies.xz*.5+lies.y*.3).r, crumbs=texture2D(grain,lies.xz*2.1+lies.y).r, inside=in_-.03*(fine-.5)-1.3*(1.-snow);
      if (inside<0.) discard;
      // Steps that the wind has cut, and blue where one looks into the edge.
      float cut=abs(fract(lies.y*2.6+.9*fine+.25*sin(lies.x*1.3+lies.z))-.4);
      diffuseColor.rgb=mix(vec3(.70,.82,.97),vec3(1.,.985,.96),clamp(.35+.9*cut+.55*crumbs,0.,1.));
      diffuseColor.rgb=mix(vec3(.42,.66,.90),diffuseColor.rgb,smoothstep(0.,.07,inside));`);
  };
  return snow;
}

/** Clear old ice, as large as a door and as thick as a lens. Whatever lies behind it looks enormous. */
function pane() {
  const object=new THREE.Group(), wall=new THREE.Group(), wide=.78, high=1.12, uniforms={open:{value:0},gaze:{value:new THREE.Vector2()},pupil:{value:.05},frost:{value:1},time:season.time};
  const frame=grows(season.snow,{vertexColors:true,roughness:.2,emissive:0x1a5078,emissiveIntensity:.35});
  // It stands in what is left of a wall of ice.
  for (const [x,y,w,h,lean] of [[-.98,.62,.42,1.05,.16],[.96,.5,.46,.86,-.2],[-.72,1.72,.34,.62,.5],[.86,1.5,.3,.7,-.34],[.18,2.2,.62,.26,-.12],[-1.35,.28,.4,.5,.3],[1.42,.24,.42,.42,-.3],[-.1,.06,1.1,.24,0]] as const)
    put(wall,rock(1,Math.round(90+x*20),{color:0x6fb4de,top:0xf4fbff,cut:.75,detail:3}).scale(w,h,.42).rotateZ(lean).translate(x,y,-.12),frame);
  object.add(weld(wall));
  const bulge=new THREE.SphereGeometry(1,40,28,0,Math.PI).scale(wide,high,.3), glass=new THREE.MeshStandardMaterial({roughness:.06,metalness:0});
  glass.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms);
    shader.vertexShader="varying vec3 at;\n"+shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nat=position;");
    shader.fragmentShader=`varying vec3 at;uniform float open,pupil,frost,time;uniform vec2 gaze;
      float hash(vec2 p){return fract(sin(dot(p,vec2(12.99,78.23)))*4375.5);}
      float soft(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
      vec3 shine=vec3(0.);\n`+shader.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
      vec2 p=at.xy-gaze; float r=length(p*vec2(1.,.92)),turn=atan(p.y,p.x);
      // Scales round the eye, each as large as a hand behind this much ice.
      vec2 g=vec2(turn*3.2+floor(r*7.)*.5,r*7.),f=fract(g)-.5;
      vec3 color=mix(vec3(.10,.15,.22),vec3(.46,.56,.66),smoothstep(.55,.2,length(f)))*(.6+.6*hash(floor(g)));
      color=mix(color,vec3(.015,.02,.03),smoothstep(.66,.62,r));
      // The iris: gold, with fibers that run to the slit.
      float fibers=soft(vec2(turn*26.,r*5.))*.6+.4*soft(vec2(turn*70.,r*9.));
      vec3 iris=mix(vec3(.95,.52,.06),vec3(1.,.86,.34),smoothstep(.55,.15,r)*.7+.3*fibers)*(.35+.9*fibers);
      iris=mix(iris,vec3(.25,.08,.01),smoothstep(.46,.6,r));
      float slit=abs(p.x)/max(.001,pupil*sqrt(max(0.,1.-pow(p.y/.52,2.))))-1.,hole=smoothstep(.12,-.05,abs(p.y)<.52 ? slit : 1.);
      vec3 eye=mix(iris,vec3(.004),hole);
      color=mix(color,eye,smoothstep(.62,.6,r));
      // It opens from the middle, and what is over it still sleeps.
      float lids=smoothstep(-.03,.03,abs(p.y+.05*sin(p.x*3.))-.68*open*sqrt(max(0.,1.-p.x*p.x*1.9)));
      vec3 lid=mix(vec3(.16,.22,.30),vec3(.40,.50,.60),smoothstep(.5,.1,abs(fract(p.y*8.+.4*sin(p.x*9.))-.5)));
      color=mix(color,lid*(.8+.4*soft(at.xy*9.)),lids);
      shine=color*(1.-lids)*smoothstep(.62,.5,r)*.55;
      // The ice over it: blue, cracked, and white with frost until something warm looks through.
      float rim=smoothstep(.55,1.02,length(at.xy/vec2(${wide.toFixed(2)},${high.toFixed(2)})));
      color=mix(color,vec3(.35,.68,.90),.14+.5*rim);
      float feather=soft(at.xy*7.)+.5*soft(at.xy*21.)+.25*soft(at.xy*53.);
      float white=smoothstep(-.12,.12,feather/1.75-1.15+1.35*frost+.55*rim*frost);
      diffuseColor.rgb=mix(color,vec3(.74,.86,.98)*(.62+.38*feather),white); shine*=1.-white;`)
      .replace("#include <roughnessmap_fragment>","float roughnessFactor=mix(.05,.7,white);")
      .replace("#include <emissivemap_fragment>","totalEmissiveRadiance+=shine;");
  };
  const lens=put(object,bulge,glass,0,high+.02,0);
  lens.castShadow=false;
  // It breaks from inside.
  const pieces=new THREE.InstancedMesh(new THREE.TetrahedronGeometry(1).scale(1,1.3,.3),matte(0xbfe6f8,{roughness:.08,transparent:true,opacity:.8,emissive:0x2a78a8,emissiveIntensity:.3}),18), piece=new THREE.Object3D();
  pieces.frustumCulled=pieces.visible=false;
  object.add(pieces);
  const shards=Array.from({length:pieces.count},(_,i)=>{
    const u=2*speck(i,31)-1, v=speck(i,32);
    return {wide:.16+.2*speck(i,33),from:new THREE.Vector3(u*wide*.8,.2+v*2*high*.9,.15),speed:new THREE.Vector3(u*2.2,1.5+3.5*speck(i,34),2.5+3*speck(i,35)),spin:3+6*speck(i,36)};
  });
  const spot=new THREE.Vector3();
  return {object,show({time,camera}: Now,play: Play | null) {
    const t=play ? play.since("eye") : -1, broke=play ? play.since("rises") : -1;
    object.visible=season.snow.value>.05 && broke<6;
    lens.visible=!(broke>0);
    uniforms.frost.value=play ? .66-.66*rise(-2.5,1.2,t) : .66+.02*Math.sin(time*.6);
    uniforms.open.value=rise(.9,2,t)*(1-.75*rise(2.6,2.75,t)*(1-rise(2.8,3.1,t)));
    // Bright, after so long: the slit goes from wide to very narrow.
    uniforms.pupil.value=.045+.34*rise(.9,1.6,t)*(1-rise(2,2.7,t));
    object.worldToLocal(spot.copy(camera.position)).normalize();
    const sees=rise(3.6,4.1,t), looks=.13*Math.sin(t*2.6)*rise(1.6,2,t)*(1-sees);
    uniforms.gaze.value.set(looks+.16*spot.x*sees,.12*spot.y*sees);
    pieces.visible=broke>0 && broke<6;
    if (!pieces.visible) return;
    shards.forEach(({wide: size,from,speed,spin},i)=>{
      piece.position.copy(thrown(spot,from,speed,broke,.05));
      piece.rotation.set(i+spin*Math.min(broke,1.1),spin*Math.min(broke,1.1),i);
      piece.scale.setScalar(size*(1-rise(3.5,6,broke)));
      piece.updateMatrix();
      pieces.setMatrixAt(i,piece.matrix);
    });
    pieces.instanceMatrix.needsUpdate=true;
  }};
}

// ---- Everything else ----

export function nightShift(stage: Stage) {
  const {height,sound}=stage, bell=alarmBell(stage), spray=fountains(stage);
  let sleeper: Star | null=null, way: Way | null=null, rests: number[]=[], lies={x:NaN,z:NaN}, rattled=0, before=-1;
  const eyes=new THREE.Vector3(), aim=new THREE.Vector3(), west=new THREE.Vector3(X+150,2,-20), sun=new THREE.Vector3(X-500,330,-300);

  /** The whole walk: out of bed, round the bell to the edge, behind the tree, and home. */
  function plan(from: { x: number; z: number }) {
    way=overland(height,[[from.x-6,from.z-2.5],[from.x,from.z,"coil"],[from.x-6,from.z-1],[X+406,-28.5],[EDGE.x,EDGE.z,"coil"],[EDGE.x-3,-30],[X+402,-36],[TREE.x+.2,TREE.z-2.7,"coil"],[TREE.x+5,TREE.z-6],[from.x-4,from.z-4],[from.x,from.z,"coil"]],LONG/1.2);
    rests=way.rests;
  }

  return (now: Now)=>{
    const play=playing(now,"wake"), {there,dt,focus}=now, bed=there.creatures[3];
    bell(play,now);
    spray(play,now);
    // It takes a moment to build, so it is ready before anybody can ring.
    if (!sleeper && (play || season.minute>19 && season.minute<23)) sleeper=star(stage,LOOK,LONG);
    if (!play || !bed) {
      early.value.w=toll.value.w=0;
      split.value=-1;
      before=-1;
      if (way && sleeper) {
        // It has been in there all the time.
        sleeper.object.visible=Math.hypot(focus.x-BELL.x,focus.z-BELL.z)<70;
        if (sleeper.object.visible) sleeper.play({way,at:rests[0]!},now);
      }
      if (bed && !(Math.hypot(bed[0]-lies.x,bed[1]-lies.z)<.5)) plan(lies={x:bed[0],z:bed[1]});
      return;
    }
    const since=play.since;

    // The sound of the bell goes out over the snow.
    toll.value.set(BELL.x-X,BELL.z,21*play.age,rise(0,.6,play.age)*(1-rise(7,16,play.age)));
    // The great crack.
    const run=Math.min(ACROSS+60,CRACK*since("cracks"));
    split.value=since("cracks")>0 ? run : -1;
    // Everybody, and the green.
    early.value.set(bed[0]-X,bed[1],Math.min(FAR,PACE*Math.max(0,since("everybody"))),since("everybody")>0 ? play.ending(6) : 0);

    // Somebody may come into the world in the middle of it.
    if (!way) plan(lies={x:bed[0],z:bed[1]});
    if (sleeper) {
      const [bedAt,edgeAt,treeAt,homeAt]=rests as [number, number, number, number], at=(from: number,to: number,step: string,seconds: number)=>(to-from)*play.through(step,seconds);
      const s=bedAt+at(bedAt,edgeAt,"rises",11.5)+at(edgeAt,treeAt,"hides",11)+at(treeAt,homeAt,"dozes",17);
      const stands=rise(10,13.5,since("rises"))*(1-rise(0,3,since("hides"))), tucks=rise(9.5,12.5,since("hides"))*(1-rise(0,2.5,since("dozes"))), nods=1-rise(16,21,since("dozes"));
      const mad=since("rattles"), rattles=rise(0,.35,mad)*(1-rise(2.5,3,mad)), peeks=Math.max(0,Math.sin(play.age*.33));
      eyes.set(focus.x,focus.y+1.2,focus.z);
      // At you, at the sun, and then for a long time at what it has missed.
      if (since("rattles")<0) aim.copy(eyes).lerp(sun,rise(12.6,13.4,since("rises")));
      else if (since("looks")<0) aim.copy(west);
      else {
        const looks=since("looks"), pan=THREE.MathUtils.lerp(-70,60,.5+.5*Math.sin(looks*.7));
        aim.set(X+250,ROCKS.high-6,pan).lerp(eyes,Math.max(rise(8.5,9.3,looks),0));
      }
      sleeper.object.visible=true;
      const out=rise(0,4,since("rises"));
      sleeper.play({
        way:way!,at:s,
        neck:4.7*stands+(2.7+.5*peeks)*tucks+.25*out*nods,
        tail:.25+1.7*Math.max(stands,.8*tucks),
        looks:stands>.4 || tucks>.4 ? aim : null,
        gape:.34*rise(1,2,since("looks"))*(1-rise(7.5,8.5,since("looks"))),
        rattles,
      },now);
    }

    // ---- What one hears ----
    const near=1-rise(60,420,Math.hypot(focus.x-BELL.x,focus.z-BELL.z)), step=(name: string)=>before<play.age-since(name) && since(name)>=0;
    if (before>=0 || play.age<2) {
      if (step("ring")) { sound.tone(147,7,.26*near,"sine",146); sound.tone(294.5,5,.13*near,"sine",293); sound.tone(441,3.2,.09*near,"sine",439); sound.tone(784,1.6,.05*near,"triangle",780); sound.rustle(3.5,.12*near,420,1.4); sound.rustle(2.5,.1*near,700,3); }
      if (step("rises")) { sound.rustle(.5,.3*near,4200); for (let i=0;i<7;i++) sound.tone(1900+500*speck(i,2),.25,.04*near,"triangle",900,.06*i); sound.rustle(9,.12*near,900,.5); sound.tone(46,3,.2*near,"sine",38,.3); }
      if (step("cracks")) {
        sound.tone(64,1.2,.34*near,"sine",22); sound.rustle(.35,.34*near,3100);
        // It goes away down the valley, and then all of the lake answers.
        for (let i=0;i<9;i++) { sound.tone(150-9*i,.5,(.16-.012*i)*near,"triangle",40,.25+.62*i); sound.rustle(.3,(.2-.016*i)*near,2600-190*i,.25+.62*i); }
        sound.tone(40,7,.34*near,"sine",19,5.6); sound.rustle(9,.2*near,520,5.8); sound.rustle(6,.12*near,1900,6.4);
      }
      if (step("everybody")) for (let i=0;i<34;i++) sound.tone(620+1500*speck(i,4),.09+.1*speck(i,5),.035*near,i%3 ? "sine" : "triangle",900+1400*speck(i,6),.5+i*.42+.4*speck(i,7));
      if (step("looks")) { sound.tone(118,1.6,.1*near,"sine",92,.6); sound.tone(98,1.4,.08*near,"sine",70,2.6); }
      if (step("hides")) sound.rustle(8,.12*near,800);
      if (step("dozes")) sound.rustle(12,.08*near,700);
    }
    rattled-=dt;
    if (since("rattles")>.1 && since("rattles")<2.9 && rattled<=0) { rattled=.055; sound.rustle(.05,.3*near,2300); sound.rustle(.04,.16*near,5200,.02); }
    before=play.age;
  };
}

/** The bell itself swings. Its frame and its card stand in `things.ts`. */
function alarmBell({group,height}: Stage) {
  const parts=new THREE.Group(), brass=matte(0xc9973a,{metalness:.75,roughness:.28,side:THREE.DoubleSide});
  const line=[[.03,0],[.08,-.02],[.3,-.05],[.42,-.27],[.48,-.67],[.62,-1.02],[.86,-1.25],[.89,-1.31],[.83,-1.32]].map(([r,y])=>new THREE.Vector2(r,y));
  put(parts,new THREE.LatheGeometry(line,36),brass);
  for (const [r,y] of [[.47,-.62],[.72,-1.12]] as const) put(parts,new THREE.TorusGeometry(r,.018,6,36).rotateX(Math.PI/2),brass,0,y,0);
  put(parts,new THREE.CylinderGeometry(.03,.03,.3,6),brass,0,.1,0);
  const swings=weld(parts), tongue=new THREE.Group(), iron=matte(0x5a4a34,{metalness:.6,roughness:.5});
  put(tongue,new THREE.CylinderGeometry(.018,.018,1.1,5),iron,0,-.55,0);
  put(tongue,new THREE.SphereGeometry(.13,14,10),iron,0,-1.14,0);
  const clapper=weld(tongue);
  swings.add(clapper);
  swings.position.set(BELL.x,height(BELL.x,BELL.z)+1.72,BELL.z);
  group.add(swings);
  return (play: Play | null,{still,time}: Now)=>{
    const t=play?.age ?? 99, wide=still ? 0 : .55*Math.exp(-t*.16)*rise(0,.15,t);
    swings.rotation.x=wide*Math.sin(t*3.7)+.012*Math.sin(time*.9);
    clapper.rotation.x=-1.3*wide*Math.sin(t*3.7-.5);
  };
}

/** Water and broken ice, thrown up along the crack as it runs, and slabs that stand up and lie down again. */
function fountains({group,height,phone}: Stage) {
  const count=phone ? 700 : 2200, from=new Float32Array(3*count), run=new Float32Array(count), kick=new Float32Array(4*count);
  for (let i=0;i<count;i++) {
    // A third of them on the way down the hill, and the rest where the lake is.
    const onRill=i%5<2, s=onRill ? MOUTH*Math.sqrt(speck(i,1)) : 0, {x,z,wide}=rillAt(s), side=2*speck(i,2)-1;
    let px=x+side*wide*.7, pz=z+side*wide*.4, far=s;
    if (!onRill) {
      // In heaps, along a few long lines.
      const heap=Math.floor(speck(i,3)*46), across=speck(heap,8), along=speck(heap,9);
      px=X+186-76*across+3*(speck(i,4)-.5); pz=-88+142*along+3*(speck(i,5)-.5);
      if (heap%2) { px=X+148+3*Math.sin(pz/9)+2.5*(speck(i,4)-.5); pz=-92+150*along; }
      const mouth=rillAt(MOUTH);
      far=MOUTH+Math.hypot(px-mouth.x,pz-mouth.z);
    }
    from.set([px-X,height(px,pz)+.1,pz],3*i);
    run[i]=far/CRACK+.25*speck(i,6);
    const strong=onRill ? 3+4*s/MOUTH : 9+7*speck(i,7);
    kick.set([(speck(i,11)-.5)*3.2,strong*(.35+.65*speck(i,12)),(speck(i,13)-.5)*3.2,(onRill ? .22 : .7)*(.6+speck(i,14))],4*i);
  }
  const shape=new THREE.BufferGeometry(), uniforms={age:{value:-1},tall:{value:900}};
  shape.setAttribute("position",new THREE.BufferAttribute(from,3));
  shape.setAttribute("run",new THREE.BufferAttribute(run,1));
  shape.setAttribute("kick",new THREE.BufferAttribute(kick,4));
  const cloud=new THREE.Points(shape,new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,fog:true,uniforms:{...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),...uniforms},
    vertexShader:`attribute float run;attribute vec4 kick;uniform float age,tall;varying float thin;
      #include <fog_pars_vertex>
      void main(){
        float t=age-run,lasts=kick.y/3.4; vec3 at=position+kick.xyz*t-vec3(0.,4.2*t*t,0.);
        thin=t<0. ? 0. : smoothstep(0.,.12,t)*(1.-smoothstep(lasts*.55,lasts,t));
        vec4 mvPosition=modelViewMatrix*vec4(at,1.);
        gl_Position=thin>0. ? projectionMatrix*mvPosition : vec4(2.,2.,2.,1.);
        gl_PointSize=min(160.,tall*kick.w*(1.+1.3*t)/max(1.,-mvPosition.z));
        #include <fog_vertex>
      }`,
    fragmentShader:`varying float thin;
      #include <fog_pars_fragment>
      void main(){
        vec2 p=gl_PointCoord*2.-1.; float r=dot(p,p); if (r>1.) discard;
        gl_FragColor=vec4(mix(vec3(.80,.91,1.),vec3(1.),.5-.5*p.y),(1.-r)*thin*.62);
        #include <fog_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  cloud.position.x=X;
  cloud.frustumCulled=false;
  cloud.renderOrder=3;
  group.add(cloud);

  const some=phone ? 60 : 150, ice=painted({roughness:.12,emissive:0x1c5a84,emissiveIntensity:.35}), slabs=new THREE.InstancedMesh(rock(1,77,{color:0x5fb2e2,top:0xf4fbff,cut:.9,detail:1}).scale(1,.2,.8),ice,some);
  const places=Array.from({length:some},(_,i)=>{
    const z=-88+138*speck(i,21), x=X+148+(speck(i,22)-.5)*70*Math.sqrt(Math.max(0,1-((z+16)/86)**2)), mouth=rillAt(MOUTH);
    return {x,z,at:(MOUTH+Math.hypot(x-mouth.x,z-mouth.z))/CRACK,size:1.2+2.2*speck(i,23),turn:6.283*speck(i,24)};
  });
  slabs.frustumCulled=false;
  slabs.castShadow=false;
  slabs.position.x=X;
  group.add(slabs);
  const matrix=new THREE.Matrix4(), turn=new THREE.Quaternion(), tip=new THREE.Euler(), size=new THREE.Vector3(), spot=new THREE.Vector3();
  return (play: Play | null,{camera,time}: Now)=>{
    const age=play ? play.since("cracks") : -1;
    cloud.visible=age>0 && age<16;
    slabs.visible=age>0 && season.ice.value>.3;
    uniforms.age.value=age;
    uniforms.tall.value=.5*innerHeight*Math.min(2,devicePixelRatio)/Math.tan((camera as THREE.PerspectiveCamera).fov*Math.PI/360);
    if (!slabs.visible) return;
    places.forEach(({x,z,at,size: wide,turn: way},i)=>{
      const t=age-at, up=t>0 ? Math.sin(Math.PI*Math.min(1,t/2.6))*Math.exp(-t*.25) : 0;
      // Afterward they float, and lean a little.
      tip.set(1.25*up+.07*Math.sin(time*.9+i),way,.05*Math.sin(time*.7+2*i));
      matrix.compose(spot.set(x-X,-.12+1.3*up*wide*.5+.03*Math.sin(time+i),z),turn.setFromEuler(tip),size.setScalar(t>0 ? wide*rise(.35,.75,season.ice.value) : 0));
      slabs.setMatrixAt(i,matrix);
    });
    slabs.instanceMatrix.needsUpdate=true;
  };
}
