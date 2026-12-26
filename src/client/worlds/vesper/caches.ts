// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The caches along the trail into the dark. At each is a ring of stones for a
// tank, a flag, a lamp and a cup. Once somebody has left a better tank in the
// first, there is a note in the next, and far ahead a hiker with a lamp, who
// walks when they walk. `caches.rt` says how far somebody has come with it.
import * as THREE from "three";
import type { Look } from "../../api.ts";
import { rework } from "../../rework.ts";
import { stony } from "../clad.ts";
import { dots } from "../dots.ts";
import { noise, phone, rise, speck } from "../painter.ts";
import type { Model, Now, Stage } from "../painter.ts";
import { limb, matte, put, rock, weld } from "../props.ts";
import { cues, playing } from "../scene.ts";
import { writing } from "../writing.ts";

/** As in `caches.rt`: where each is, and what fits on a tag. */
const X=6000, CACHES=[[88,6],[160,-8.6],[262,11],[362,17.5],[533,52]].map(([x,z])=>({x:X+x!,z:z!})), WORDS=["IT IS NOT FAR NOW","SIT DOWN FOR A MINUTE"] as const;
/** The trail from the camp to the second ring. It never turns back, so how far east somebody is says where on it they are. */
const TRAIL=[[60,2],[180,-4],[300,10],[420,36],[540,56]] as const;
const trail=(x: number)=>{ const k=Math.max(1,TRAIL.findIndex(([to])=>to>=x-X)), [a,b]=TRAIL[k-1]!, [c,d]=TRAIL[k]!; return b+(d-b)*Math.max(0,Math.min(1,(x-X-a)/(c-a))); };
/** How near anybody ever comes to whoever is ahead, and how fast they can walk, in meters. */
const KEEPS=46, PACE=5.4;
/** What each thing stands on, from the middle of a cache. The tank is in front, for somebody who comes from the trail. */
const TANK={x:0,z:0,y:.13}, NOTE={x:.02,y:.44,z:0}, LAMP={x:-.62,z:-.2,y:.98};

const PAPER="#efe0bc", OLD="#d9b56a", INK="#34406a";
/** All of it is in one hand. Nobody has to notice that before the last one. */
const hand=(lines: readonly string[],wide: number,high: number,paper: string,ink=INK,also?: (pen: CanvasRenderingContext2D,scale: number) => void)=>writing(lines,{wide,high,paper,ink,crooked:1.3,seed:11,lit:.42,...also && {also}});

const warm=new Map<string, THREE.MeshStandardMaterial>();
/** For each camp, how far east it is, and how bright its lamp. All of them are drawn with the same few materials. */
const LIT={value:CACHES.map(({x})=>new THREE.Vector2(x,0))};
/** The lamp shines on whatever stands round it, as if it were a real light. A real one would cost every other thing in the world something. */
function lamplit(look: THREE.MeshStandardMaterial) {
  let one=warm.get(look.uuid);
  if (!one) {
    warm.set(look.uuid,one=look.clone());
    one.userData.alone=true;
    rework(one,"lamplit",shader=>{
      Object.assign(shader.uniforms,{camps:LIT});
      shader.vertexShader=`uniform vec2 camps[${CACHES.length}];varying float lit_;varying vec3 lamp_,faces_;\n`+shader.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
        float root_=modelMatrix[3].x;
        #ifdef USE_INSTANCING
          root_=(modelMatrix*instanceMatrix[3]).x;
        #endif
        lit_=.1;for (int i=0;i<${CACHES.length};i++) if (abs(camps[i].x-root_)<2.) lit_=.1+.9*camps[i].y;
        lamp_=vec3(${(LAMP.x+.1).toFixed(2)},${(LAMP.y+.17).toFixed(2)},${LAMP.z.toFixed(2)})-position;faces_=normal;`);
      shader.fragmentShader="varying float lit_;varying vec3 lamp_,faces_;\n"+shader.fragmentShader.replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
        float lampAway=length(lamp_);
        totalEmissiveRadiance+=lit_*(diffuseColor.rgb+.02)*vec3(1.,.60,.30)*(.22+.55*abs(dot(lamp_/lampAway,normalize(faces_))))/(.55+.9*lampAway*lampAway);`);
    });
  }
  return one;
}

/** Stones for a tank to stand between, a lamp on a stick, a cup, and a flag that was a leaf. */
export const cache: Model=()=>{
  const one=new THREE.Group(), look=()=>stony("vesper-rock",{size:1.1,color:0xf0dccc,deep:.8,black:.3}), wood=matte(0x8a6242,{roughness:.9});
  for (let i=0;i<9;i++) {
    const turn=.75+i*.6, out=.4+.05*speck(i,3);
    put(one,rock(.13+.05*speck(i,5),i+120,{color:0xd8c4b8,top:0xffffff,cut:.35,detail:phone ? 1 : 2}),look(),out*Math.sin(turn),.05,out*Math.cos(turn)).scale.y=.75;
  }
  put(one,rock(.36,131,{color:0xe0ccc0,top:0xffffff,cut:.3,detail:2}).scale(1,.32,1),look(),0,.02,0);
  put(one,limb([[LAMP.x,-.1,LAMP.z],[LAMP.x+.02,.6,LAMP.z],[LAMP.x-.05,1.24,LAMP.z+.01],[LAMP.x+.02,1.36,LAMP.z],[LAMP.x+.1,1.3,LAMP.z]],.022,.012,6,10),wood);
  // The lamp hangs from its bent end.
  const brass=matte(0xa87a3c,{metalness:.6,roughness:.4});
  put(one,new THREE.LatheGeometry([[.001,0],[.052,0],[.056,.02],[.044,.03],[.044,.036],[.04,.16],[.05,.17],[.03,.2],[.012,.215],[.001,.22]].map(([r,y])=>new THREE.Vector2(r!,y!)),12),brass,LAMP.x+.1,LAMP.y+.08,LAMP.z);
  put(one,new THREE.LatheGeometry([[.03,0],[.034,.012],[.036,.07],[.032,.07],[.03,.012],[.001,.01]].map(([r,y])=>new THREE.Vector2(r!,y!)),14),matte(0xe6dcc8,{side:THREE.DoubleSide}),.44,.2,.3);
  put(one,rock(.12,140,{color:0xd8c4b8,top:0xffffff,cut:.2,detail:1}).scale(1.2,.8,1),look(),.44,.1,.3);
  // Half a tent: a sheet over a ridge, tied down at the back, with a blanket rolled up in it.
  const sheet=new THREE.PlaneGeometry(1.9,1.75,14,10), spots=sheet.attributes.position!, dyes=new Float32Array(3*spots.count), dye=new THREE.Color();
  for (let i=0;i<spots.count;i++) {
    const x=spots.getX(i), down=(.875-spots.getY(i))/1.75, sag=.1*Math.sin(Math.PI*down)*(1-(x/.95)**2*.7)+.025*Math.sin(x*9+down*3)*down;
    spots.setXYZ(i,x*(1+.14*down),1.22-1.2*down-sag+.05*(x/.95)**2*(1-down),-.72-1.02*down);
    dye.setHex(Math.floor((x+.95)/1.9*7.99)%2 ? 0xd9c49a : 0xc2784a).multiplyScalar(.85+.3*speck(i,6)*down).toArray(dyes,3*i);
  }
  sheet.setAttribute("color",new THREE.BufferAttribute(dyes,3));
  sheet.computeVertexNormals();
  put(one,sheet,matte(0xffffff,{vertexColors:true,side:THREE.DoubleSide,roughness:.95,emissive:0x1c120a}));
  put(one,limb([[-1.06,1.2,-.72],[0,1.225,-.725],[1.06,1.21,-.72]],.02,.018,6,8),wood);
  for (const x of [-.92,.92]) for (const z of [-.22,.2]) put(one,limb([[x+z*.3,-.1,-.72+z*1.6],[x,1.28,-.72-z*.12]],.02,.014,6,4),wood);
  put(one,new THREE.CylinderGeometry(.13,.13,.95,14).rotateZ(Math.PI/2),matte(0x4a5a8c,{roughness:1}),-.1,.15,-1.02);
  for (const x of [-.36,.16]) put(one,new THREE.TorusGeometry(.133,.012,6,14).rotateY(Math.PI/2),matte(0x5a3a26),x,.15,-1.02);
  // The flag, on a pole that leans with the wind.
  put(one,limb([[1.02,-.1,-.7],[1,1.3,-.7],[.9,2.75,-.69]],.022,.013,6,8),wood);
  const cloth=new THREE.PlaneGeometry(.78,.44,10,5), at=cloth.attributes.position!, shades=new Float32Array(3*at.count), tone=new THREE.Color();
  for (let i=0;i<at.count;i++) {
    const x=at.getX(i)-.39, y=at.getY(i), out=-x/.78;
    at.setXYZ(i,x,y*(1-.55*out)-.13*out*out+.02*Math.sin(out*7),.07*out*Math.sin(out*8+y*4));
    tone.setHex(out>.86-.1*speck(i,2) || Math.abs(y)>.2 ? 0xe04a30 : 0xa02c24).toArray(shades,3*i);
  }
  cloth.setAttribute("color",new THREE.BufferAttribute(shades,3));
  cloth.computeVertexNormals();
  put(one,cloth,matte(0xffffff,{vertexColors:true,side:THREE.DoubleSide,roughness:.8,emissive:0x3a0c06}),.91,2.52,-.69);
  const whole=weld(one);
  whole.traverse(node=>{ const mesh=node as THREE.Mesh, look=mesh.material; if (look instanceof THREE.MeshStandardMaterial && look.vertexColors && !look.map) mesh.material=lamplit(look); });
  return whole;
};

/** A tank of air. The better one is clean, and has a new strap. */
function tank(better: boolean) {
  const one=new THREE.Group(), steel=better ? matte(0xdfe8e6,{metalness:.3,roughness:.28,emissive:0x3a2a1c}) : matte(0x9a7a5e,{metalness:.2,roughness:.75,emissive:0x24160c}), brass=matte(better ? 0xd9a348 : 0x8a6a40,{metalness:.35,roughness:.4,emissive:0x2c1a0a});
  put(one,new THREE.LatheGeometry([[.001,0],[.074,0],[.082,.02],[.082,.33],[.07,.385],[.04,.415],[.024,.425],[.024,.45],[.001,.45]].map(([r,y])=>new THREE.Vector2(r!,y!)),phone ? 12 : 20),steel);
  put(one,new THREE.CylinderGeometry(.03,.03,.03,12).rotateX(Math.PI/2),brass,0,.475,0);
  put(one,new THREE.CylinderGeometry(.008,.008,.12,6).rotateZ(Math.PI/2),brass,.03,.475,0);
  for (const y of [.09,.29]) put(one,new THREE.TorusGeometry(.0835,.008,6,phone ? 12 : 20).rotateX(Math.PI/2),matte(better ? 0xc8402c : 0x5a4030,{emissive:better ? 0x240804 : 0x140c06}),0,y,0);
  if (!better) for (let i=0;i<5;i++) put(one,new THREE.SphereGeometry(.018+.014*speck(i,2),6,5),matte(0x6a4c38),.076*Math.sin(i*2.1),.07+.27*speck(i,4),.076*Math.cos(i*2.1)).scale.setScalar(.7);
  return one;
}

/** A light that can be seen from far away, and the ground that it lights, this far below. */
export function glow(reach: number,below=LAMP.y+.05) {
  const much={value:0}, one=new THREE.Group();
  const ball=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{much},
    vertexShader:"varying vec2 v;void main(){v=uv*2.-1.;vec4 at=modelViewMatrix*vec4(0.,0.,0.,1.);at.xy+=position.xy*(.62+.02*length(at.xyz));gl_Position=projectionMatrix*at;}",
    fragmentShader:"uniform float much;varying vec2 v;void main(){float edge=max(0.,1.-length(v));gl_FragColor=vec4((vec3(1.,.56,.2)*(.55*edge*edge+.7*pow(edge,6.))+vec3(1.,.9,.7)*pow(edge,18.))*much,1.);}"}));
  ball.renderOrder=6;
  one.add(ball);
  if (reach) {
    const pool=new THREE.Mesh(new THREE.CircleGeometry(reach,28).rotateX(-Math.PI/2),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-3,uniforms:{much},
      vertexShader:`varying float v;void main(){v=length(position.xz)/${reach.toFixed(2)};gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:"uniform float much;varying float v;void main(){float edge=max(0.,1.-v);gl_FragColor=vec4(vec3(1.,.5,.18)*.3*edge*edge*much,1.);}"}));
    pool.position.y=.06-below;
    one.add(pool);
  }
  return {one,much};
}

export function caches(stage: Stage) {
  const {group,height,sound,glance}=stage, once=cues();
  const camps=CACHES.map(({x,z},which)=>{
    const all=new THREE.Group(), lamp=glow(3.4), y=height(x,z);
    all.position.set(x,y,z);
    // Each is open toward the trail.
    all.rotation.y=which===0 || which===2 ? Math.PI : 0;
    all.updateMatrixWorld();
    lamp.one.position.set(LAMP.x+.1,LAMP.y+.17,LAMP.z);
    all.add(lamp.one);
    group.add(all);
    return {which,x,y,z,all,lamp,shown:"",note:null as THREE.Mesh | null,tank:null as THREE.Group | null,lit:0};
  });
  const steam=new THREE.Points(new THREE.BufferGeometry().setAttribute("position",new THREE.BufferAttribute(new Float32Array(3*18),3)),dots({color:0xfff0e0,size:.05,opacity:.22}));
  steam.frustumCulled=false;
  group.add(steam);
  const held=glow(0), haze=glow(0), pool=glow(6.5,0), lantern=new THREE.Group();
  put(lantern,new THREE.CylinderGeometry(.045,.05,.17,10),matte(0xa87a3c,{metalness:.6,roughness:.4,emissive:0xc06a20,emissiveIntensity:.8}));
  lantern.add(held.one);
  // Seen from here, the light round them is behind them.
  haze.one.children[0]!.scale.setScalar(5);
  pool.one.children[0]!.visible=false;
  group.add(lantern,haze.one,pool.one);
  const looks=new THREE.Vector3(), stands=new THREE.Vector3(), spot=new THREE.Vector3();
  /** Whoever is ahead: how far along the trail, how long they have stood still, and how high they hold the lamp. */
  let far=0, still=0, lifts=0, waits=-1, near=0;

  /** What stands in a cache now. A new note is only drawn when somebody comes near. */
  function dress(camp: typeof camps[number],state: number,words: number,name: string) {
    const says=camp.which===4 ? name+words : camp.which===0 && state>1 ? String(words) : "", want=state+"/"+says;
    if (camp.shown===want) return;
    camp.shown=want;
    for (const old of [camp.note,camp.tank]) if (old) { camp.all.remove(old); old.traverse(node=>{ const mesh=node as THREE.Mesh; mesh.geometry?.dispose(); }); }
    camp.note=camp.tank=null;
    if (!state) return;
    const {which}=camp, better=which>0 ? which===4 : state>1;
    camp.tank=tank(better);
    camp.tank.position.set(TANK.x,TANK.y,TANK.z);
    camp.tank.rotation.y=.5;
    if (which===4) { camp.tank.rotation.set(.1,.5,1.45); camp.tank.position.set(.5,.19,.14); }
    camp.all.add(camp.tank);
    const own=(WORDS[words] ?? WORDS[0]).split(" "), half=Math.ceil(own.length/2), both=[own.slice(0,half).join(" "),own.slice(half).join(" ")];
    const note=which===0 ? state===2 ? hand([""],.17,.1,PAPER) : state>2 ? hand(both,.2,.11,PAPER) : hand(["TAKE IT IF","YOU NEED IT.","LEAVE A BETTER","ONE IF YOU CAN."],.2,.15,PAPER,"#5a4030")
      : which===1 ? hand(["THANK YOU","FOR THE TANK.","IT WAS BETTER","THAN MINE."],.3,.24,PAPER)
      : which===2 ? hand(["YOU WALK","FASTER THAN","I DID.","",""],.3,.34,PAPER,INK,boots)
      : which===3 ? hand(["ONE MORE CAMP.","DO NOT RUN.","I TRIED THAT."],.3,.24,PAPER)
      : hand([...both,"",name],.3,.26,OLD,"#6a5a4a",(pen,scale)=>{ const {width,height}=pen.canvas; for (let i=0;i<24;i++) { pen.fillStyle=`rgba(110,70,20,${.03+.08*speck(i,3)})`; pen.beginPath(); pen.arc(width*(i%2 ? speck(i,1) : Math.round(speck(i,1))),height*speck(i,2),scale*.05*speck(i,4),0,7); pen.fill(); } });
    note.position.set(NOTE.x,which ? NOTE.y-(which===4 ? .16 : .06) : .3,which ? .16 : .1);
    note.rotation.set(-.32,which ? .12 : .3,which ? -.05 : .08);
    if (which===4) note.position.set(-.1,.27,.1);
    camp.all.add(note);
    camp.note=note;
  }

  return (now: Now)=>{
    const {there,you,view,focus,dt,time}=now, yours=playing(now,"cache-5"), close=yours ?? [2,3,4].map(i=>playing(now,"cache-"+i)).find(Boolean) ?? null, taken=playing(now,"cache-1"), left=playing(now,"cache-left"), scene=close ?? left ?? taken;
    const states=there.marks.filter(one=>one.kind==="cache"), ahead=there.marks.find(one=>one.kind==="camp") ?? (left && left.since("answers")>=0 ? {which:1,value:left.mine ? 1 : 2} : undefined);
    const name=scene && !scene.mine ? scene.by : you.name;
    for (const camp of camps) {
      const away=Math.hypot(focus.x-camp.x,focus.z-camp.z);
      camp.all.visible=away<130;
      if (!camp.all.visible) continue;
      const told=states.find(one=>one.which===camp.which)?.value ?? 0, here=scene && Math.hypot(scene.x-camp.x,scene.z-camp.z)<1 ? scene : null, state=here ? Math.max(1,camp.which || here===taken ? 1 : 3,told%10) : told%10;
      if (away<40) dress(camp,here===taken ? 1 : state,Math.floor(told/10)%10,name);
      // A lamp is lit wherever somebody is expected, or has been.
      const waited=ahead?.which===camp.which || state>=1 && (camp.which>0 || state>2), lit=waited ? here===left && here ? here.through("sets",2.4)>.85 ? 1 : 0 : 1 : 0;
      if (lit>camp.lit+.5 && camp.lit<.04 && away<30) { sound.tone(1320,.12,.03,"triangle",1500); sound.rustle(.4,.03,1800,.05); }
      camp.lit+=(lit-camp.lit)*Math.min(1,dt*2.4);
      camp.lamp.much.value=camp.lit*(camp.which && state===2 ? .7 : 1)*(1+.07*noise(time*3.1,camp.which)+.05*Math.sin(time*11+camp.which));
      camp.lamp.one.visible=camp.lit>.01;
      LIT.value[camp.which]!.y=camp.lamp.much.value;
      if (!here || !camp.tank) { if (camp.tank && camp.which===0) camp.tank.visible=true; continue; }
      // ---- The first tank goes with them, and the better one is stood in its place ----
      const hip=camp.all.worldToLocal(spot.set(you.x,camp.y+.95,you.z));
      if (here===taken) {
        const part=here.through("lifts",1.3);
        camp.tank.position.set(TANK.x+(hip.x-TANK.x)*part,TANK.y+(hip.y-TANK.y)*part+.35*Math.sin(Math.PI*part),TANK.z+(hip.z-TANK.z)*part);
        camp.tank.rotation.y=.5+2.4*part;
        camp.tank.visible=camp.note!.visible=part<.985;
        camp.note!.position.copy(camp.tank.position).add(stands.set(0,.17,.1));
        once(here,"lifts",()=>{ sound.rustle(.5,.05,900); sound.tone(410,.2,.04,"triangle",380,.05); sound.rustle(1.4,.05,3200,1.2); });
      } else if (here===left) {
        const part=1-here.through("sets",.9);
        camp.tank.position.set(TANK.x+(hip.x-TANK.x)*part,TANK.y+(hip.y-TANK.y)*part+.2*Math.sin(Math.PI*part),TANK.z+(hip.z-TANK.z)*part);
        once(here,"sets",()=>{ for (let i=0;i<7;i++) sound.rustle(.05+.05*speck(i,2),.03,2600+600*speck(i,3),.1*i); sound.tone(240,.25,.06,"triangle",190,.8); });
      }
    }
    // ---- The note, from close by. It is small, and it is all that matters now ----
    let share=0;
    if (close?.mine) {
      const camp=camps.find(one=>Math.hypot(close.x-one.x,close.z-one.z)<1)!, own=close===yours, until=own ? 8 : 4.6;
      share=rise(0,.7,close.age)*(1-rise(until-.8,until,close.age));
      if (camp.note && share>0) {
        camp.note.getWorldPosition(looks);
        spot.set(0,0,1).applyQuaternion(camp.note.getWorldQuaternion(new THREE.Quaternion()));
        const slide=own ? close.through("own",1.6) : 0;
        stands.copy(looks).addScaledVector(spot,.62+.28*slide).add(new THREE.Vector3(.1*slide,.1+.06*slide,0));
        looks.x+=.26*slide; looks.y-=.04*slide;
        stage.close(looks,stands,share);
      }
      once(close,"reads",()=>{ sound.rustle(.35,.05,2400); sound.rustle(.25,.04,3000,.3); });
      if (own) once(close,"own",()=>{ for (const [i,hz] of [392,370,294,196].entries()) sound.tone(hz,1.6,.035,"sine",hz,.34*i); });
    }
    // ---- Whoever is one camp on ----
    const wave=close && !yours ? close.since("ahead") : left ? left.since("answers") : -1;
    if (ahead && (scene?.mine)) for (const [play,step] of [[close,"ahead"],[left,"answers"]] as const) if (play && play!==yours) once(play,step,()=>{
      const to=CACHES[ahead.which]!, x=Math.max(to.x,you.x+KEEPS);
      glance(Math.atan2(you.x-x,you.z-trail(x)),.02,.3);
      sound.tone(587,.5,.018,"sine",587,.9); sound.tone(784,.8,.018,"sine",784,1.25);
    });
    if (!close && !left && !taken) once(null,"",()=>{});
    let figure=false;
    if (ahead) {
      const camp=CACHES[ahead.which]!, last=ahead.which===CACHES.length-1;
      if (waits!==ahead.which) { if (waits<0) far=camp.x+1.4; waits=ahead.which; }
      // They stand at the next camp, until somebody comes too near. Then they go on, no faster than anybody walks.
      const goal=Math.max(camp.x+1.4,Math.min(you.x+KEEPS,last ? camp.x+6 : 1e9)), step=Math.max(-PACE*dt,Math.min(PACE*dt,goal-far));
      if (Math.abs(far-camp.x)>150) far=goal; else far+=step;
      const moves=Math.abs(goal-far)>.08, z=trail(far), away=Math.hypot(far-you.x,z-you.z), whose: Look | null | undefined=ahead.value>=2 ? view.hikers.filter(one=>one.look).sort((a,b)=>Math.hypot(a.x-you.x,a.z-you.z)-Math.hypot(b.x-you.x,b.z-you.z))[0]?.look : you.look;
      still=moves ? 0 : still+dt;
      // At the last camp there is nobody. There is only the lamp.
      figure=Boolean(whose) && away<136 && !(last && away<KEEPS-2);
      if (figure && whose) {
        lifts+=((wave>.8 && wave<7.5 || !moves && still%9>6 ? 1 : 0)-lifts)*Math.min(1,dt*2.6);
        const turn=moves ? Math.atan2(1,(trail(far+1)-z)) : Math.atan2(you.x-far,you.z-z), high=1.02+.92*lifts, sway=lifts>.6 ? .14*Math.sin(time*3.4) : .03*Math.sin(time*5), at={x:.3+sway,y:high,z:.26+.12*lifts};
        stage.cast.push({id:"one-camp-on",extra:{look:whose,x:far,z},...moves ? {} : {faces:{x:you.x,z:you.z}},hand:at});
        lantern.position.set(far+at.x*Math.cos(turn)+at.z*Math.sin(turn),height(far,z)+at.y-.14,z-at.x*Math.sin(turn)+at.z*Math.cos(turn));
        held.much.value=(.8+.5*lifts)*(1+.06*Math.sin(time*13));
        const line=Math.atan2(far-you.x,z-you.z);
        haze.one.position.set(far+.9*Math.sin(line),height(far,z)+1.2,z+.9*Math.cos(line));
        haze.much.value=.42*held.much.value*near;
        pool.one.position.set(far,height(far,z),z);
        pool.much.value=1.5*held.much.value*near;
        // Down the trail to them, and back. Each time they let somebody come a little nearer.
        if (scene?.mine && scene!==yours && wave>0) {
          const share=rise(.5,2,wave)*(1-rise(4.9,6,wave)), from=far-(left ? 15 : 13-2.6*ahead.which);
          if (share>0) stage.close(looks.set(far,height(far,z)+1.3,z),stands.set(from,height(from,trail(from)+.8)+2.3,trail(from)+.8),share);
        }
      }
    } else { waits=-1; far=0; }
    near+=((figure ? 1 : 0)-near)*Math.min(1,dt*3);
    held.much.value*=near;
    lantern.visible=haze.one.visible=pool.one.visible=near>.02;
    // ---- What is still warm ----
    const cup=camps.find(camp=>camp.all.visible && camp.which && camp.shown.startsWith("1") && Math.hypot(focus.x-camp.x,focus.z-camp.z)<24);
    steam.visible=Boolean(cup);
    if (cup) {
      const at=steam.geometry.attributes.position as THREE.BufferAttribute, face=Math.cos(cup.all.rotation.y);
      for (let i=0;i<at.count;i++) { const part=(time*.35+i/at.count)%1; at.setXYZ(i,cup.x+face*.44+.05*Math.sin(part*7+i)-.12*part,cup.y+.28+.42*part,cup.z+face*.3+.04*Math.cos(part*6+i*2)); }
      at.needsUpdate=true;
    }
  };
}

/** Somebody has drawn round their boots, and the pencil slipped twice. */
function boots(pen: CanvasRenderingContext2D) {
  const {width,height}=pen.canvas;
  pen.strokeStyle=INK;
  pen.lineWidth=width*.012;
  for (const s of [-1,1]) {
    pen.save();
    pen.translate(width*(.5+s*.15),height*.79);
    pen.rotate(s*.1);
    pen.scale(s*width*.0028,width*.0028);
    for (const [grow,slip] of [[1,0],[1.05,2]] as const) {
      pen.beginPath();
      pen.moveTo(-12*grow,42);
      pen.bezierCurveTo(-17*grow,16,-13*grow,2,-18*grow,-14);
      pen.bezierCurveTo(-23*grow,-40,-8,-52*grow,3,-50*grow);
      pen.bezierCurveTo(21*grow,-46,23*grow,-24+slip,17*grow,-6);
      pen.bezierCurveTo(12*grow,10,15*grow,24,12*grow,42);
      pen.bezierCurveTo(8,56*grow,-8,56*grow,-12*grow,42);
      pen.stroke();
      pen.globalAlpha=.5;
    }
    pen.globalAlpha=.75;
    for (let i=0;i<5;i++) { pen.beginPath(); pen.moveTo(-12,-32+i*9); pen.lineTo(12,-34+i*9); pen.stroke(); }
    pen.restore();
  }
}
