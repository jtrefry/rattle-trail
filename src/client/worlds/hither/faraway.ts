// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Whoever is over there, on the other world, when they answer. They are drawn
// flat, a little larger than life, and always with a dark edge, so that they
// can be made out by day and by night.
import * as THREE from "three";
import { rise } from "../painter.ts";
import { playing } from "../scene.ts";
import type { Play } from "../scene.ts";
import type { Now, Stage } from "../painter.ts";
import { SHEER } from "../vista.ts";
import { BLUE, fieldOf, GOLD } from "./lights.ts";
import { HOOP, SERPENT } from "./sign.ts";

const INK=0x0a0f1e;
let order=0;
/** One flat piece. What is added later lies in front. */
function piece(parent: THREE.Object3D,shape: THREE.BufferGeometry,color: number,extras: THREE.MeshBasicMaterialParameters={}) {
  const one=new THREE.Mesh(shape,new THREE.MeshBasicMaterial({color,...SHEER,...extras}));
  one.renderOrder=-16+.001*order++;
  one.frustumCulled=false;
  parent.add(one);
  return one;
}
/** A rounded bar from one place to another. */
function bar(ax: number,ay: number,bx: number,by: number,wide: number,grow=0) {
  const shape=new THREE.CapsuleGeometry(wide/2+grow,Math.hypot(bx-ax,by-ay),4,10).scale(1,1,.001);
  return shape.rotateZ(Math.atan2(ax-bx,by-ay)).translate((ax+bx)/2,(ay+by)/2,0);
}
const round=(x: number,y: number,wide: number,high=wide,grow=0)=>new THREE.CircleGeometry(1,28).scale(wide/2+grow,high/2+grow,1).translate(x,y,0);
/** The edge first, all of it, and then the inside. */
function solid(parent: THREE.Object3D,color: number,shapes: ((grow: number) => THREE.BufferGeometry)[]) {
  for (const shape of shapes) piece(parent,shape(.035),INK);
  for (const shape of shapes) piece(parent,shape(0),color);
}

/** Light that spreads on whatever is behind it. */
function shine(parent: THREE.Object3D,color: number,adds=true) {
  const uniforms={tint:{value:new THREE.Color(color)},much:{value:0}};
  const one=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({
    ...SHEER,uniforms,...(adds ? {blending:THREE.AdditiveBlending} : {}),
    vertexShader:"varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    // Rays, as anything very bright has.
    fragmentShader:`uniform vec3 tint;uniform float much;varying vec2 v;void main(){float d=max(0.,1.-length(v)),rays=${adds ? "max(0.,1.-14.*abs(v.x*v.y))*d*d" : "0."};
      gl_FragColor=vec4(tint*${adds ? "(d*d*.55+pow(d,7.)*1.6+rays*.5)*much,1." : "1.,smoothstep(0.,.55,d)*much"});}`,
  }));
  one.renderOrder=-16+.001*order++;
  one.frustumCulled=false;
  parent.add(one);
  return {mesh:one,much:uniforms.much};
}

/** Whoever does the repairs, one unit tall: gray overalls, a cap, and a red toolbox. Without the toolbox it is somebody like you. */
function person(repairs: boolean) {
  const all=new THREE.Group(), cloth=repairs ? 0x8fa0ae : 0xd9a066, skin=0xb98660;
  if (repairs) {
    solid(all,0xe04a36,[grow=>new THREE.PlaneGeometry(.34+2*grow,.17+2*grow).translate(-.36,.1,0)]);
    piece(all,bar(-.43,.23,-.29,.23,.03),0xe9eef2);
  } else solid(all,0x9c4a2f,[grow=>bar(-.15,.5,-.15,.66,.2,grow)]);
  solid(all,cloth,[grow=>bar(-.07,.06,-.06,.4,.12,grow),grow=>bar(.08,.06,.06,.4,.12,grow),grow=>bar(0,.43,0,.62,.25,grow),grow=>bar(-.13,.66,-.25,.36,.085,grow)]);
  solid(all,skin,[grow=>round(0,.84,.21,.23,grow)]);
  if (repairs) { piece(all,round(0,.92,.25,.13),0x5b6b78); piece(all,round(.09,.885,.2,.05),0x44525e); }
  else piece(all,round(0,.92,.23,.11),0x4a3224);
  const arm=new THREE.Group();
  arm.position.set(.12,.65,0);
  solid(arm,cloth,[grow=>bar(0,0,.1,.27,.085,grow)]);
  solid(arm,skin,[grow=>round(.115,.34,.1,.1,grow)]);
  all.add(arm);
  return {object:all,wave(time: number,much=1) { arm.rotation.z=-2.4+2.4*much+.38*much*Math.sin(time*6.5); }};
}

/** A Looker, one unit tall, and nearly all of that is eyes. */
function farLooker() {
  const all=new THREE.Group(), fur=0xaeb6d4;
  const arm=new THREE.Group();
  arm.position.set(.24,.5,0);
  solid(arm,fur,[grow=>bar(0,0,.13,.26,.12,grow)]);
  solid(all,fur,[grow=>round(0,.33,.62,.68,grow),grow=>round(0,.77,.62,.46,grow),grow=>bar(-.24,.92,-.32,1.04,.05,grow),grow=>bar(.24,.92,.32,1.04,.05,grow)]);
  piece(all,round(0,.27,.34,.44),0xeef0fb);
  all.add(arm);
  const eyes=[-.145,.145].map(x=>{
    piece(all,round(x,.79,.29,.29),0xf4f2ff);
    const eye=new THREE.Group();
    eye.position.set(x,.79,0);
    piece(eye,round(0,0,.24,.24),0xffbe3c);
    piece(eye,round(0,0,.13,.13),INK);
    piece(eye,round(.03,.035,.045,.045),0xffffff);
    all.add(eye);
    // Closed, there is only a line.
    const lid=piece(all,new THREE.TorusGeometry(.1,.014,4,14,Math.PI).rotateZ(Math.PI).scale(1,.5,.001).translate(x,.8,0),INK);
    lid.visible=false;
    return {eye,lid};
  });
  piece(all,new THREE.CircleGeometry(.04,3).rotateZ(-Math.PI/2).translate(0,.69,0),INK);
  return {object:all,wave(time: number,much: number) { arm.rotation.z=-2.3+2.1*much+.3*much*Math.sin(time*6); },
    blink(closed: number) { for (const {eye,lid} of eyes) { eye.scale.y=Math.max(.02,1-closed); eye.visible=closed<.9; lid.visible=!eye.visible; } }};
}

/** On, and off, and on again: how bright a lamp is, this long after somebody took hold of it. */
export function flashes(age: number,still: boolean) {
  if (still) return rise(0,.6,age)*(1-rise(3.2,4,age));
  return [0,1.15,2.3].reduce((sum,from)=>Math.max(sum,rise(0,.07,age-from)*(1-rise(.5,.8,age-from))),0);
}
/** How far shut an eye is that blinks twice, slowly, as they do. */
export const blinks=(age: number)=>[.3,1.5].reduce((sum,from)=>Math.max(sum,rise(0,.16,age-from)*(1-rise(.42,.66,age-from))),0);

/** The hiker who stands nearest to this place, and no farther away than `most`. A scene does not say who began it. */
export function nearestTo({you,view}: Pick<Now,"you" | "view">,{x,z}: { x: number; z: number },most: number) {
  const away=(one: { x: number; z: number })=>Math.hypot(one.x-x,one.z-z);
  let best: { id: string; x: number; z: number } | null=null;
  for (const one of [...(you.role==="hiker" ? [you] : []),...(view.hikers ?? [])]) if (away(one)<(best ? away(best) : most)) best=one;
  return best;
}

/** An upright phone, which is narrow, and has words above. */
export const portrait=()=>innerWidth<innerHeight;

/** Turn toward a Looker, and past it, so that whoever stands before it does not hide it. */
export function lookBeside({glance}: Pick<Stage,"glance">,{you}: Pick<Now,"you">,{x,z}: { x: number; z: number }) {
  glance(Math.atan2(you.x-x,you.z-z),portrait() ? .13 : -.05,portrait() ? -.38 : -.6);
}

/** Whoever began a scene, or whoever is nearest to it if they are gone. */
export const whose=(now: Pick<Now,"you" | "view">,play: Play)=>(play.mine && now.you.role==="hiker" ? now.you : now.view.hikers?.find(({name})=>name===play.by)) ?? nearestTo(now,play,12);

/** Standing up from behind something, a little too fast. */
const rises=(age: number)=>age<=0 ? 0 : rise(0,.45,age)*(1+.16*Math.exp(-3*age)*Math.sin(age*11));

/** Where the other camp is on the page in front of the other world, which is a circle `wide` round. It drifts as the day turns. */
export const campOn=(wide: number,turned: number)=>({x:.34*wide*Math.cos(turned),y:-.16*wide});

/**
 * Everybody over there. `page` faces the player, in front of the other world,
 * which is a circle `round` wide on it. `turn` is which way that is.
 */
export function faraway(page: THREE.Object3D,wide: number,{glance,sound,cast}: Stage,here: "hither" | "yon",[turn]: readonly [turn: number, up: number]) {
  const scene=(now: Now,world: "hither" | "yon",id: string)=>playing(now,here===world ? id : world+"/"+id);
  // ---- The lamp, and who looks after it ----
  const camp=new THREE.Group(), pool=shine(camp,0xffcf86,false), burst=shine(camp,0xffe0a0);
  pool.mesh.scale.set(8,2.7,1); pool.mesh.position.set(1.8,-.1,0);
  // The same lamp as here: a brass bowl with a chimney, on three poles that cross under it.
  solid(camp,0x7d634a,[grow=>bar(-.8,0,.12,1.9,.15,grow),grow=>bar(.8,0,-.12,1.9,.15,grow),grow=>bar(.05,.05,0,1.8,.13,grow)]);
  solid(camp,0xc4924a,[grow=>bar(.45,3.3,.5,3.75,.2,grow),grow=>round(0,2.7,1.8,1.8,grow)]);
  piece(camp,round(0,2.7,1.5,1.5),0x4a3a26);
  const flame=piece(camp,round(0,2.7,1.4,1.4),0xffedc4), waves=person(true);
  for (const y of [2.32,2.57,2.82,3.07]) piece(camp,bar(-.6,y,.6,y,.035),0x6b4526);
  waves.object.scale.setScalar(5.2);
  waves.object.position.set(4.4,-.4,0);
  camp.add(waves.object);
  burst.mesh.position.set(0,2.7,0);
  const dot=shine(page,0xffe2a0);
  page.add(camp);
  // ---- A row of friends on the edge of the world ----
  const edge=[-.86,-.42,.02,.44,.88].map((turn,i)=>{
    const one=here==="yon" && i===2 ? {...person(false),blink() {}} : farLooker(), stand=new THREE.Group();
    stand.position.set(wide*.985*Math.sin(turn),wide*.985*Math.cos(turn),0);
    stand.rotation.z=-turn;
    stand.add(one.object);
    page.add(stand);
    return {...one,stand};
  });
  const watcher=farLooker(), post=new THREE.Group();
  post.position.set(wide*.985*Math.sin(.32),wide*.985*Math.cos(.32),0);
  post.rotation.z=-.32;
  post.add(watcher.object);
  page.add(post);
  // ---- What is sown in light ----
  const field=(dots: typeof HOOP,color: number,every: number)=>fieldOf(dots.map((at,i)=>({at,color,turn:i*every})),15);
  const next=field(HOOP,GOLD,0), sownThere=field(SERPENT,BLUE,1);
  page.add(next.object,sownThere.object);
  /** Turn the player toward it. On an upright phone the words come down further, so they look higher up. */
  const look=(up: number,phone: number,aside=0)=>glance(turn,portrait() ? phone : up,aside);
  let before=-1, seen="";
  /** Whether this many seconds after a step have just gone by, for whoever is part of it. */
  const just=(play: Play,step: string,after: number)=>play.since(step)>=after && before>=0 && play.since(step)-(play.age-before)<after;

  return (now: Now,{turned,day,hidden}: { turned: number; day: number; hidden: number })=>{
    const {time,still}=now;
    const lamp=scene(now,"hither","lamp"), wave=scene(now,"hither","wave"), looks=scene(now,"hither","looker-3"), sown=scene(now,"hither","sown");
    const play=lamp ?? wave ?? looks ?? sown, id=play ? (lamp ? "lamp" : wave ? "wave" : looks ? "looker-3" : "sown") : "";
    // It may step back a little when a message comes.
    if (!play || seen!==id || play.age<before-1) { before=play && play.age<2 ? 0 : -1; seen=id; }

    // Somebody over there has a lamp, on the side where it is night. On, and off, and on again.
    const {x,y}=campOn(wide,turned);
    dot.mesh.position.set(x,y+1.9*.55,0);
    dot.mesh.scale.setScalar(2.6);
    dot.much.value=play || day<=.2 || hidden>=.5 ? 0 : still ? .8 : rise(.1,.4,Math.sin(time*1.3));
    camp.visible=Boolean(lamp);
    if (lamp) {
      // Where it was when this began, or it would drift as the night does.
      camp.position.set(campOn(wide,turned-2*Math.PI*lamp.age/1620).x,y,0);
      const out=lamp.ending(3), home=here==="yon", first=home ? lamp.since("flash") : lamp.since("answer"), on=flashes(first,still), stays=rise(0,.8,first-4), comes=home ? 0 : rises(lamp.since("waves"));
      camp.scale.setScalar(1);
      burst.much.value=on*1.5*out+.55*stays*out*(home ? 0 : 1);
      burst.mesh.scale.setScalar(5+6*on);
      flame.visible=on>.1 || stays*out>.1;
      pool.much.value=out*(home ? .5*on : Math.max(.55*on,.6*stays));
      for (const child of camp.children) if (child!==pool.mesh && child!==burst.mesh && child!==flame) child.visible=first>0 && out>.05;
      waves.object.visible=comes>0 && out>.05;
      waves.object.scale.set(5.2,5.2*Math.max(.01,comes),1);
      waves.wave(time,rise(.5,1.1,lamp.since("waves"))*out);
      if (lamp.mine && !home) {
        if (just(lamp,"flash",.5)) look(.3,.42);
        for (const from of [0,1.15,2.3]) if (just(lamp,"answer",from+.02)) sound.tone(1180,.5,.022,"sine",1170);
        if (just(lamp,"waves",.1)) { sound.tone(784,.35,.02,"triangle"); sound.tone(1046,.6,.02,"triangle",1046,.16); }
      }
    }

    edge.forEach((one,i)=>{
      const age=wave ? wave.since("there")-.45*Math.abs(i-2) : -1;
      one.stand.visible=age>0 && wave!.ending(1.2)>.02;
      if (!one.stand.visible) return;
      one.object.scale.set(4.9,4.9*Math.max(.01,rises(age)*wave!.ending(1.2)),1);
      one.wave(time+i*.37,rise(.5,1,age));
      one.blink(Math.sin(time*.7+i*2.1)>.985 ? 1 : 0);
    });
    // First to the Looker, which waves with whoever waved, and then up. The far ones stand below the words.
    if (wave?.mine && just(wave,"wave",.05)) lookBeside({glance},now,wave);
    if (wave?.mine && just(wave,"beside",3.3)) look(.6,.76);
    // Whoever began it waves, and you with them if it is yours too.
    if (wave && here==="hither") {
      const first=whose(now,wave), other=wave.mine && now.view.hikers?.find(({name})=>name===wave.by && name!==now.you.name), much=rise(0,.4,wave.age)*wave.ending(1.5)*(wave.age<3.6 || wave.age>6 ? 1 : .82);
      for (const one of [first,other]) if (one) cast.push({id:one.id,hand:{x:.52+(still ? 0 : .13*Math.sin(wave.age*7)),y:2.06,z:.1},steady:much});
    }
    if (wave && just(wave,"there",.1)) [523,659,784].forEach((hz,i)=>sound.tone(hz,.4,.018,"triangle",hz,.45*i));

    post.visible=Boolean(looks && looks.since("blinks")>1.6 && looks.ending(1)>.02);
    if (looks && post.visible) {
      const age=looks.since("blinks")-1.6;
      watcher.object.scale.set(8,8*Math.max(.01,rises(age)*looks.ending(1)),1);
      watcher.wave(0,0);
      // First it answers. After that they do it both at once, as they have every night.
      watcher.blink(Math.max(blinks(looks.since("back")),blinks(looks.since("always")-.8),blinks(looks.since("always")-6)));
      if (looks.mine && just(looks,"blinks",1.7)) look(.57,.72,-.09);
      if (just(looks,"back",.4)) sound.tone(392,.5,.02,"sine",370);
    }

    // The next shape comes on all at once, goes off, and comes on again. Then it stays for a while.
    if (sown && here==="hither") {
      const age=sown.since("next");
      next.show(age>0 ? 1 : 0,Math.max(flashes(age,still),rise(3.3,4,age))*sown.ending(4),time);
      if (sown.mine && just(sown,"next",-.6)) look(.2,.45);
      if (just(sown,"next",.05)) { sound.tone(988,.9,.025,"sine"); sound.tone(1318,1.1,.018,"sine",1318,.1); }
    } else next.show(0,0,time);
    if (sown && here==="yon") sownThere.show(Math.max(0,sown.since("up"))*4.6,sown.ending(4),time);
    else sownThere.show(0,0,time);
    if (play) before=Math.max(before,play.age);
  };
}
