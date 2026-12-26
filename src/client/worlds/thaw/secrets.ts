// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The small stories of Thaw, each where it happens: a question on a rock, a
// name in the ice, a bath in a kettle, a hill that somebody keeps an eye on,
// the first flower and the ten thousand after it, and a snake with a cup.
import * as THREE from "three";
import { cupBite } from "../cup.ts";
import { faceWest, noise, rise, speck } from "../painter.ts";
import type { Model, Now, Stage } from "../painter.ts";
import { limb, lump, matte, painted, put, weld } from "../props.ts";
import { playing } from "../scene.ts";
import { writing } from "../writing.ts";
import { taking } from "../taking.ts";
import { spoken } from "./spoken.ts";
import { tucks } from "./tucked.ts";
import { mossy } from "./land.ts";
import { frog } from "./life.ts";
import { BREAK, bunch, early, isFrozen, LAKE, phone, season, X, YEAR } from "./seasons.ts";
import { steam } from "./steam.ts";
import { drawOn } from "../../draw-on.ts";

const WOOD=0x6b4e38, STONE=0x7b8088;

/** Lets a sheet of writing appear from its left edge to its right, as if somebody wrote it now. */
function written(sheet: THREE.Mesh) {
  const drawn={value:0}, material=sheet.material as THREE.Material;
  material.onBeforeCompile=shader=>{
    shader.uniforms.drawn=drawn;
    shader.vertexShader="varying vec2 over;\n"+shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nover=uv;");
    shader.fragmentShader="uniform float drawn; varying vec2 over;\n"+shader.fragmentShader.replace("void main() {","void main() {\n  if (over.x+.02*sin(over.y*9.)>drawn) discard;");
  };
  material.customProgramCacheKey=()=>"written";
  return drawn;
}

// ---- What is winter? ----

const ROCK={wide:2.6,high:3.3,deep:.95};
/** From the top down, as they were cut: the newest is the highest, because each had to stand on what was there. */
const LINES=["NORTH, PAST THE LAKE","STILL NORTH.  WHAT IS WINTER?","NORTH, I WAS TOLD.  WHAT IS WINTER?","NORTH.  ANYBODY?  WHAT IS WINTER?","NORTH.  AND WHAT IS WINTER?"] as const;
// All of it, and the answer too, has to be in sight of somebody who stands in front of it and looks straight ahead.
const LOW={wide:2.1,high:.3,y:1.14}, LAST={wide:1.7,high:.32,y:.83};
const row=(i: number)=>2.46-.26*i;
const words=(line: string,wide: number,high: number,ink: string,seed: number)=>writing([line],{wide,high,ink,seed,crooked:1.3,lit:.3});

/** A standing stone with one flat side, which never sees the sun, and a hundred summers of directions on it. */
export const relayRock: Model=()=>{
  const one=new THREE.Group(), {wide,high,deep}=ROCK;
  const stone=new THREE.BoxGeometry(wide,high,deep,22,28,8), at=stone.attributes.position!;
  for (let i=0;i<at.count;i++) {
    const x=at.getX(i)/wide*2, y=at.getY(i)/high+.5, z=at.getZ(i)/deep*2;
    // Round at the shoulders, and flat only where it is read.
    const narrow=1-.2*rise(.8,1.02,y)*Math.abs(x)-.1*(1-rise(0,.1,y)), flat=z>.98 ? rise(.74,1,Math.max(Math.abs(x),Math.abs(y-.47)*1.9)) : 1;
    const rough=noise(x*2.1+z*3,y*4+z)*.12+noise(x*6+7,y*11+z*5)*.045;
    at.setXYZ(i,at.getX(i)*narrow+rough*(z>.98 ? 0 : .8),high*(y-.03)+.3*rise(.8,1,y)*(1-x*x)-.06,at.getZ(i)*(1-.35*rise(.8,1,Math.abs(x)))+rough*flat*1.2-.22*flat*rise(.98,1,z)*Math.max(0,Math.abs(x)-.7));
  }
  stone.computeVertexNormals();
  const parts=new THREE.Group();
  put(parts,stone,matte(0x757982));
  for (let i=0;i<9;i++) put(parts,mossy(lump(.2+.2*speck(i,3),i+61,.3,2)),painted({roughness:1}),(speck(i,1)-.5)*wide*1.15,.05,(speck(i,2)>.5 ? 1 : -1)*(.45+.1*speck(i,4))).scale.set(1.5,.42,.8);
  one.add(weld(parts));
  const front=deep/2+.012;
  LINES.forEach((line,i)=>{ const sheet=words(line,2.05,.3,["#fff6de","#efe6d2","#d9d4c8","#c4c3c1","#b0b1b4"][i]!,i+3); sheet.position.set(0,row(i),front); one.add(sheet); });
  const low=words("WHAT IS WINTER?",LOW.wide,LOW.high,"#e8ebf0",21);
  low.position.set(0,LOW.y,front);
  one.add(low);
  return faceWest(one);
};

/** Light goes up the lines, from the first summer to the last. Then it is back at the first question, and somebody answers. */
function question({group,height,sound}: Stage) {
  const here=new THREE.Group(), front=ROCK.deep/2+.02, glow=[...LINES.map((line,i)=>({line,y:row(i),wide:2.05,high:.3,seed:i+3})),{line:"WHAT IS WINTER?",y:LOW.y,wide:LOW.wide,high:LOW.high,seed:21}].map(({line,y,wide,high,seed})=>{
    const sheet=words(line,wide,high,"#ffd98a",seed);
    sheet.material=new THREE.MeshBasicMaterial({map:(sheet.material as THREE.MeshStandardMaterial).map,transparent:true,depthWrite:false,toneMapped:false});
    sheet.position.set(0,y,front);
    here.add(sheet);
    return sheet.material as THREE.MeshBasicMaterial;
  });
  const answer=writing(["IT IS QUIET.","YOU ARE MISSED."],{wide:LAST.wide,high:LAST.high,ink:"#ffffff",seed:33,crooked:1.6,lit:.75}), drawn=written(answer);
  answer.position.set(0,LAST.y,front);
  here.add(answer);
  here.position.set(X+84,height(X+84,-22),-22);
  group.add(here);
  let chips=0, cut=false;
  return (now: Now)=>{
    const scene=playing(now,"question");
    // What is cut in a stone stays there.
    here.visible=Boolean(scene) || cut;
    if (!scene) { if (cut) { for (const look of glow) look.opacity=0; drawn.value=1.05; } return; }
    const reads=scene.since("reads"), end=scene.ending(3);
    const back=rise(6.9,7.6,reads)*(.75+.25*Math.sin(now.time*2.4));
    glow.forEach((look,i)=>{ const first=i===glow.length-1, at=1.15*(glow.length-1-i); look.opacity=end*Math.max(first ? back : 0,rise(at,at+.35,reads)*(1-.9*rise(at+1,at+2.2,reads))); });
    const writes=scene.since("answers");
    drawn.value=writes<0 ? 0 : 1.05*rise(0,4.6,writes);
    cut||=writes>4.6;
    // A claw on stone, once for each letter.
    if (writes>0 && writes<4.4) { const at=Math.floor(writes*5); if (at!==chips) { chips=at; sound.tone(2100+500*speck(at,2),.035,.03,"triangle",1500); sound.rustle(.05,.05,3200); } }
  };
}

// ---- A name in the ice ----

const NAME={near:5,far:34,half:.44};
/** The part of the old crack that one skates: from where it begins to be deep, to here, near the trail. The same line is drawn in the ice in `seasons.ts`. */
const SKATE={from:-68,to:-30}, crackAt=(z: number)=>X+148+3*Math.sin(z/9);
/** How long the ice takes to write it, in seconds: a little longer than the way takes. */
const WRITES=11;
/** A sheet that lies on the ice and looks as if it stood upright, to whoever stands where it begins: letters on a road are made so too. */
function lying() {
  const {near,far,half}=NAME, shape=new THREE.PlaneGeometry(1,1,24,48), at=shape.attributes.position!;
  for (let i=0;i<at.count;i++) { const away=1/THREE.MathUtils.lerp(1/near,1/far,at.getY(i)+.5); at.setXYZ(i,2*at.getX(i)*half*away,0,-away); }
  return shape;
}
/** It is not yours, but it is very like it: one letter is held a little longer. */
export function like(name: string) {
  const at=Math.max(name.length>2 ? name.slice(1).search(/[aeiouy]/i)+1 : 0,Math.min(1,name.length-1));
  return name.slice(0,at+1)+(name[at] ?? "")+name.slice(at+1);
}

/** Somebody skates along the old crack, and the ice opens behind them. At the end they look back. */
function signature({group,height,sound,stroll,glance}: Stage) {
  let sheet: THREE.Mesh | null=null, drawn={value:0}, beats=0, next=NaN, looked=false;
  const level=()=>height(LAKE.x,LAKE.z), [endX,endZ]=[crackAt(SKATE.to),SKATE.to];
  const make=(now: Now,x: number,z: number,mine: boolean)=>{
    const {you,view}=now, name=like((mine ? you.name : view.hikers?.find(one=>Math.hypot(one.x-x,one.z-z)<12)?.name ?? you.name).slice(0,14));
    const canvas=document.createElement("canvas");
    canvas.width=2048; canvas.height=720;
    const pen=drawOn(canvas);
    pen.lineCap=pen.lineJoin="round";
    pen.font='italic 400 340px "Snell Roundhand","Apple Chancery","Segoe Script","Brush Script MT","URW Chancery L","Comic Sans MS",cursive';
    const fit=Math.min(1.5,1720/pen.measureText(name).width);
    pen.translate(1024,330); pen.scale(fit,Math.min(1,fit)); pen.textAlign="center"; pen.textBaseline="middle";
    pen.fillStyle="#fff"; pen.strokeStyle="#fff"; pen.lineWidth=5;
    pen.fillText(name,0,0); pen.strokeText(name,0,0);
    // Under it goes the line that everybody makes at the end of their name, when they are pleased.
    pen.setTransform(1,0,0,1,0,0); pen.lineWidth=17;
    pen.beginPath(); pen.moveTo(170,560); pen.bezierCurveTo(700,500,1500,520,1880,590); pen.bezierCurveTo(1960,640,1500,640,1130,618); pen.bezierCurveTo(900,606,820,662,1010,676); pen.stroke();
    const map=new THREE.CanvasTexture(canvas);
    map.anisotropy=16;
    drawn={value:0};
    const uniforms={map:{value:map},drawn,fade:{value:1},time:season.time};
    const made=new THREE.Mesh(lying(),new THREE.ShaderMaterial({uniforms,transparent:true,depthWrite:false,
      vertexShader:"varying vec2 over; void main(){ over=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
      // Broken along its edges, dark where the water shows, and white where the ice has split.
      fragmentShader:`uniform sampler2D map; uniform float drawn, fade, time; varying vec2 over;
        float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
        float grain(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
        void main(){
          vec2 rough=.0045*vec2(grain(over*vec2(150.,70.))-.5,2.2*(grain(over*vec2(120.,60.)+9.)-.5));
          vec2 at=over+rough;
          float line=texture2D(map,at).a, wide=max(line,.92*texture2D(map,at,3.5).a), edge=drawn-over.x+.02*sin(over.y*17.);
          float shown=smoothstep(0.,.012,edge), fresh=exp(-max(0.,edge)*16.);
          float white=smoothstep(.12,.5,wide), dark=smoothstep(.55,.9,line);
          vec3 color=mix(vec3(.97,.99,1.),vec3(.02,.16,.27),dark*(1.-.9*fresh));
          float hair=smoothstep(.965,1.,1.-abs(grain(over*vec2(34.,20.))-.5)*2.)*smoothstep(.02,.3,texture2D(map,over,6.).a);
          gl_FragColor=vec4(color+.6*fresh,shown*fade*max(white,.55*hair));
          #include <colorspace_fragment>
        }`}));
    made.renderOrder=3;
    // It can be read from the end of the way, by whoever looks back along it.
    made.rotation.y=Math.atan2(crackAt(SKATE.from)-endX,SKATE.from-endZ)+Math.PI;
    made.position.set(endX,level()+.05,endZ);
    group.add(made);
    beats=0;
    return made;
  };
  return (now: Now)=>{
    const scene=playing(now,"signature");
    if (!scene) { next=NaN; looked=false; if (sheet) { sheet.removeFromParent(); sheet.geometry.dispose(); const {uniforms}=sheet.material as THREE.ShaderMaterial; (uniforms.map!.value as THREE.Texture).dispose(); (sheet.material as THREE.Material).dispose(); sheet=null; } return; }
    sheet??=make(now,scene.x,scene.z,scene.mine);
    const opens=scene.since("opens"), {x,z}=now.you, {focus}=now;
    if (scene.mine && scene.age<30) {
      // From one bend of it to the next. Whoever takes a step of their own is not sent on.
      if (Number.isNaN(next)) { next=Math.max(SKATE.from,z)+4; stroll(crackAt(next),next,true); }
      else if (next<endZ && Math.hypot(crackAt(next)-x,next-z)<1.6) { next=Math.min(endZ,next+5); stroll(crackAt(next),next,true); }
    }
    // Here one looks back, along all of it.
    if (!looked && scene.mine && (Math.hypot(endX-x,endZ-z)<1.8 || scene.since("reads")>-.4)) { looked=true; glance(Math.atan2(focus.x-crackAt(endZ-16),focus.z-(endZ-16)),-.2); }
    drawn.value=1.06*Math.min(1,Math.max(0,opens/WRITES));
    (sheet.material as THREE.ShaderMaterial).uniforms.fade!.value=scene.ending(4);
    // It goes in jerks, as ice does, and one hears it come.
    const beat=Math.floor(Math.max(0,opens)*2.6);
    if (opens>0 && opens<WRITES+.2 && beat!==beats) {
      beats=beat;
      const near=1-rise(30,120,Math.hypot(focus.x-endX,focus.z-(endZ-16)));
      if (near>0) { sound.tone(1900-120*(beat%7),.11,.07*near,"sawtooth",300); sound.tone(90,.5,.12*near,"sine",40); sound.rustle(.18,.12*near,2600); }
    }
  };
}

// ---- Who put the bath on? ----

const POT={x:X+5,z:3,rim:.92,wide:.52};
/** Big enough for soup for twelve, or for one guest. */
export const kettle: Model=()=>{
  const one=new THREE.Group(), parts=new THREE.Group(), iron=matte(0x2f3338,{metalness:.5,roughness:.42});
  // Nobody who comes from the camp or along the trail has a leg of it in front of them.
  for (let i=0;i<3;i++) { const turn=i*2.09+1.05, x=Math.sin(turn), z=Math.cos(turn); put(parts,limb([[.95*x,-.1,.95*z],[.42*x,1.2,.42*z],[-.05*x,2.3,-.05*z]],.045,.035,6,4),matte(WOOD)); }
  put(parts,new THREE.TorusGeometry(.09,.025,6,12),matte(0xcbb88e),0,2.05,0).rotation.x=Math.PI/2;
  for (const x of [-.2,.2]) put(parts,limb([[0,2.02,0],[x*1.4,1.6,0],[x*2.55,.96,0]],.012,.012,5,4),iron);
  put(parts,new THREE.LatheGeometry([[.02,.24],[.34,.27],[.5,.44],[.55,.64],[.5,.84],[.46,.9],[.54,.93],[.53,.95],[.44,.92],[.46,.8],[.46,.76]].map(([x,y])=>new THREE.Vector2(x!,y!)),26),matte(0x2f3338,{metalness:.5,roughness:.42,side:THREE.DoubleSide}));
  put(parts,limb([[.48,.56,0],[.74,.66,0],[.84,.9,0]],.075,.045,8,4),iron);
  for (let i=0;i<9;i++) put(parts,lump(.17,i+50,.3,1),matte(STONE),.74*Math.sin(i*.7),.04,.74*Math.cos(i*.7)).scale.y=.75;
  for (let i=0;i<9;i++) put(parts,lump(.11,i+50,.3,1),matte(i%2 ? 0x2a2320 : 0xff7a35,i%2 ? {} : {emissive:0xff5a1c,emissiveIntensity:1.4}),.36*speck(i,1)*Math.sin(i*2.4)*1.4,.07,.36*speck(i,1)*Math.cos(i*2.4)*1.4);
  one.add(weld(parts));
  return faceWest(one);
};

/** The lid, always. In a frozen winter, now and then, somebody under it. */
function bath({group,height,sound}: Stage) {
  const here=new THREE.Group(), lid=new THREE.Group(), iron=matte(0x3a3f45,{metalness:.5,roughness:.4}), guest=frog(), cold=frog(), says=spoken(["IS IT SPRING?","NO?","THEN WHO PUT THE BATH ON?"]);
  const plates=new THREE.Group();
  put(plates,new THREE.SphereGeometry(.52,24,8,0,2*Math.PI,0,Math.PI/2).scale(1,.3,1),iron);
  put(plates,new THREE.CylinderGeometry(.525,.525,.025,24),iron);
  put(plates,new THREE.SphereGeometry(.07,10,8),matte(WOOD),0,.2,0);
  lid.add(weld(plates));
  here.add(lid,guest.group,cold.group,says.object);
  // Somebody has put one out here to thaw, on a stone by the fire. It has not helped yet.
  const seat={x:-1.28,z:.62};
  put(here,lump(.34,23,.1,2),matte(STONE),seat.x,.03,seat.z).scale.set(1.15,.5,1);
  cold.freeze(1);
  cold.speak(.5);
  cold.group.scale.setScalar(1.35);
  cold.group.position.set(seat.x,.17,seat.z);
  cold.group.rotation.y=Math.atan2(-POT.x+X-1+1.3,1);
  const water=put(here,new THREE.CircleGeometry(.455,24).rotateX(-Math.PI/2),matte(0x6fb7b4,{roughness:.1}),0,.8,0);
  water.castShadow=false;
  const puffs=steam(group,phone ? 14 : 24), ground=height(POT.x,POT.z);
  here.position.set(POT.x,height(POT.x,POT.z),POT.z);
  group.add(here);
  let clacks=0, said=false;
  return (now: Now)=>{
    const away=Math.hypot(now.focus.x-POT.x,now.focus.z-POT.z), scene=playing(now,"kettle"), {time}=now;
    here.visible=puffs.cloud.visible=away<110;
    if (!here.visible) return;
    const warm=scene ? .35+.65*scene.through("warms",4) : .3;
    puffs.each((i,set)=>{
      const t=(speck(i,7)+time*(.18+.2*warm))%1, up=scene ? scene.through("lid",.5) : 0, out=.5-.35*up;
      set(POT.x+out*Math.sin(i*2.4)+.3*t,ground+.95+(1.1+1.1*warm)*t,POT.z+out*Math.cos(i*2.4),.22+.75*t*(.6+warm),(.13+.42*warm)*Math.sin(Math.PI*t));
    });
    guest.group.visible=scene ? scene.since("in")<.95 || scene.since("lid")>=0 : false;
    water.visible=Boolean(scene);
    cold.group.visible=isFrozen() && (!scene || scene.since("in")<.02);
    says.hush();
    lid.position.set(0,POT.rim+.02,0);
    lid.rotation.set(0,.4,0);
    if (!scene) { said=false; return; }
    const {group:body}=guest, put=scene.since("in"), up=scene.through("lid",.45), soak=scene.through("soaks",2.2), ends=1-scene.ending(1.6), turn=Math.atan2(now.focus.x-POT.x,now.focus.z-POT.z);
    // In it goes, as hard as a glass, and rings on the rim. Then the lid goes on.
    const open=1-rise(1.35,1.9,put), over=rise(0,.55,put), drop=rise(.35,.9,put), rattle=scene.through("warms",3)*(1-up);
    guest.freeze(1-scene.through("warms",4));
    body.scale.setScalar(1.55);
    body.rotation.set(-.32*soak,turn+(up ? .75*Math.sin(Math.max(0,scene.since("lid")-1)*1.5)*(1-soak) : 0),0);
    const sits=up*(1-ends);
    // Up from its stone, over the rim, and in.
    body.position.set(seat.x*(1-over),(up>0 ? 1.9 : .17+1.73*over+.25*Math.sin(Math.PI*over))-1.62*drop+sits*(.44-.17*soak)+.018*Math.sin(time*2.2)*sits,seat.z*(1-over));
    if (up>0 && ends<1) {
      // It wears the lid as a hat, and does not take it off in the bath.
      lid.position.set(-.1*soak*Math.sin(turn),body.position.y+.66*(1-.02*soak)+.35*Math.sin(Math.PI*Math.min(1,up))*(up<1 ? 1 : 0),-.1*soak*Math.cos(turn));
      lid.rotation.set(-.18*soak,turn,.12*Math.sin(time*1.7)*up);
      lid.position.lerp(new THREE.Vector3(0,POT.rim+.02,0),ends);
    } else {
      lid.position.set(.62*open,POT.rim+.02+.5*open+.035*rattle*Math.abs(Math.sin(time*13)),.2*open);
      lid.rotation.set(.09*rattle*Math.sin(time*17),.4,-.7*open+.09*rattle*Math.sin(time*21));
    }
    const asks=scene.since("lid")-.5, which=asks<2.4 ? 0 : asks<4 ? 1 : 2;
    if (asks>0 && asks<7.6) { says.object.position.set(0,body.position.y+1.25,0); says.say(which,asks-[0,2.4,4][which]!,now.camera); }
    // One hears it as far as one can see it, and that is most of the way to the lake.
    const near=1-rise(14,110,away), clack=Math.floor(time*(3+6*rattle));
    if (rattle>.2 && clack!==clacks) { clacks=clack; sound.tone(700+260*speck(clack,1),.05,.035*near*rattle,"triangle",420); }
    if (put>.7 && put<1 && clacks!==-1) { clacks=-1; sound.tone(2600,.6,.07*near,"sine",2580); sound.rustle(.3,.12*near,1200); }
    if (asks>0 && asks<7 && (asks<2 || asks>4) && Math.floor(asks*3.1)!==Math.floor((asks-now.dt)*3.1)) { const deep=250+70*speck(Math.floor(asks*3.1),6); sound.tone(deep,.13,.2*near,"sawtooth",deep*1.5); sound.rustle(.06,.1*near,1400); }
    if (scene.since("lid")>.1 && !said) { said=true; sound.tone(240,.14,.12*near,"sawtooth",330); sound.tone(300,.2,.12*near,"sawtooth",470,.24); sound.tone(620,.5,.05*near,"triangle",610); }
  };
}

// ---- A hill that is nearer than last year ----

/** Whoever keeps an eye on it puts in a stake beside it, once a year. `mound` in thaw.rt says where it is then. In the sixth year it goes back, and takes them with it. */
const STAKES=["IT IS HERE","NO, HERE","HERE","HERE NOW","HM","HELLO"] as const, EYE={x:X+392,z:8};
function stakes({group,height}: Stage) {
  // To the right of it, for whoever stands on the stone, so that none is ever in front of its face.
  const posts=new THREE.Group(), ASIDE=5.9;
  STAKES.forEach((word,i)=>{
    const c=i/(STAKES.length-1), hx=X+427-9*c, hz=-36+10*c, turn=Math.atan2(EYE.x-hx,EYE.z-hz);
    const x=hx+ASIDE*Math.cos(turn), z=hz-ASIDE*Math.sin(turn), post=new THREE.Group();
    put(post,limb([[0,-.4,0],[.02,.7,0],[0,1.5,0]],.05,.04,6,3),matte(WOOD));
    const board=writing([word],{wide:1.15,high:.4,paper:"#d8bd90",seed:50+i});
    board.position.set(0,1.28,.055);
    post.add(board);
    post.position.set(x,height(x,z),z);
    post.rotation.set(.05*(speck(i,3)-.5),turn,.16*(speck(i,2)-.5));
    posts.add(post);
  });
  group.add(posts);
  return ({focus,there}: Now)=>{
    posts.visible=Math.hypot(focus.x-EYE.x,focus.z-EYE.z)<90;
    posts.children.forEach((post,i)=>{ post.visible=i/(STAKES.length-1)<(there.dials[3] ?? 0)+.02; });
  };
}

/** A flat stone to stand on, worn in two places the size of feet. */
export const flatStone: Model=()=>{
  const one=new THREE.Group();
  put(one,lump(1,19,.08,3).scale(1,.22,.85),matte(0x969ba3),0,.02,0);
  for (const x of [-.2,.2]) put(one,new THREE.CylinderGeometry(.11,.11,.012,16).scale(1,1,1.7),matte(0x7c828b),x,.225,0).castShadow=false;
  return faceWest(one);
};

// ---- A strap in eleven colors ----

/** The mask at the bottom of the Blue Crack has a strap that somebody made longer each year, to have something to mend. One sees it from the edge. */
function strap({group,height}: Stage) {
  const at={x:X-236,z:-51}, floor=height(at.x,at.z)-7+.02, parts=new THREE.Group(), WIDE=.085;
  const way=new THREE.CatmullRomCurve3([[0,.1],[.5,.5],[1.1,.1],[1.5,.7],[.9,1.3],[.1,1.1],[-.6,1.6],[-1.3,1.2],[-1.7,.3],[-1.1,-.4]].map(([x,z])=>new THREE.Vector3(x,0,z)));
  [0xd8452f,0xf0b93a,0x2f86a8,0x5da23c,0xe07a98,0xf4ead0,0x8a4f24,0x3a55c0,0xf07a26,0x8a48a8,0x6fcaa0].forEach((color,i,all)=>{
    const spots: number[]=[], faces: number[]=[], CUTS=9;
    for (let k=0;k<=CUTS;k++) {
      const t=(i+k/CUTS)/all.length, on=way.getPointAt(t), ahead=way.getTangentAt(t), wide=WIDE*(1-.35*rise(.8,1,Math.abs(2*k/CUTS-1)));
      for (const side of [-1,1]) spots.push(on.x-side*ahead.z*wide,.02+.03*speck(k+i*9,side+2),on.z+side*ahead.x*wide);
      if (k) { const b=2*k; faces.push(b-2,b-1,b, b-1,b+1,b); }
    }
    const shape=new THREE.BufferGeometry();
    shape.setAttribute("position",new THREE.Float32BufferAttribute(spots,3));
    shape.setIndex(faces);
    shape.computeVertexNormals();
    const cloth=matte(color,{roughness:1,side:THREE.DoubleSide,emissive:color,emissiveIntensity:.35});
    put(parts,shape,cloth);
    // A knot where one ends and the next begins.
    const knot=way.getPointAt(i/all.length);
    put(parts,lump(.06,i+3,.3,1),cloth,knot.x,.045,knot.z).scale.y=.7;
  });
  parts.position.set(at.x,floor,at.z);
  group.add(parts);
  return ({focus,there}: Now)=>{ parts.visible=Math.hypot(focus.x-at.x,focus.z-at.z)<60 && there.caches.some(({ledge,lies})=>ledge==="old-mask" && lies); };
}

// ---- Ten thousand flowers ----

const FIRST={x:86,z:14};
/** One petal or leaf, as a strip that is bent along its length and hollow across it. `at` gives how wide, how far out, and how high. */
function blade(turn: number,at: (s: number) => [number, number, number],colors: [number, number, number],hollow: number) {
  const LONG=9, WIDE=6, spots: number[]=[], shades: number[]=[], faces: number[]=[], shade=new THREE.Color(), [base,middle,rim]=colors.map(color=>new THREE.Color(color)) as [THREE.Color, THREE.Color, THREE.Color];
  for (let i=0;i<=LONG;i++) for (let k=0;k<=WIDE;k++) {
    const s=i/LONG, t=k/WIDE*2-1, [wide,out,up]=at(s), side=t*wide, high=up+hollow*t*t*wide;
    spots.push(out*Math.sin(turn)+side*Math.cos(turn),high,out*Math.cos(turn)-side*Math.sin(turn));
    // Fine lines run along it.
    shade.copy(base).lerp(middle,rise(.05,.45,s)).lerp(rim,rise(.55,1,Math.max(s,Math.abs(t)*.9))).multiplyScalar(k%2 ? 1 : .93); shades.push(shade.r,shade.g,shade.b);
    if (i && k) { const b=i*(WIDE+1)+k, a=b-1, d=b-WIDE-1, c=d-1; faces.push(c,d,a, d,b,a); }
  }
  const shape=new THREE.BufferGeometry();
  shape.setAttribute("position",new THREE.Float32BufferAttribute(spots,3)); shape.setAttribute("color",new THREE.Float32BufferAttribute(shades,3));
  shape.setIndex(faces); shape.computeVertexNormals();
  return shape;
}

/** The first flower of the year. It came up through the snow, so there is a hole in the snow, and a little of it on one petal. */
function blossom(one: THREE.Group) {
  const HIGH=.46, head=new THREE.Group(), top=new THREE.Group(), leaf=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.6}), petal=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.45,emissive:0xffe9f2,emissiveIntensity:.22});
  const leaves=Array.from({length:4},(_,i)=>blade(i*1.57+.4,s=>[.062*Math.sin(Math.PI*Math.min(1,.12+.88*s))**.8,.03+.3*s,.02+.2*Math.sin(2.1*s)],[0x3f6a33,0x5c8f45,0x86b060],.35));
  const petals=Array.from({length:12},(_,i)=>{ const inner=i%2, long=inner ? .17 : .225; return blade(i*Math.PI/6,s=>[.056*Math.sin(Math.PI*(.1+.86*s**.8))**.75,.012+long*s*(1-.12*s),(inner ? .05 : .012)*s+(inner ? .16 : .075)*s*s],[0xf3d27a,0xfffaf6,0xf3b3cf],.55); });
  for (const shape of leaves) put(head,shape,leaf);
  put(head,limb([[0,-.02,0],[.02,.2,.01],[-.01,HIGH*.8,.03],[0,HIGH,.05]],.013,.011,7,10),matte(0x7d9a55));
  for (const shape of petals) put(top,shape,petal);
  put(top,lump(.032,5,.12,2),matte(0xc99a26),0,.02,0);
  const gold=matte(0xffcf3d,{emissive:0x8a5200,emissiveIntensity:.5});
  for (let i=0;i<16;i++) { const turn=i*2.4, out=.018+.028*Math.sqrt(speck(i,1)); put(top,limb([[.4*out*Math.sin(turn),.02,.4*out*Math.cos(turn)],[out*Math.sin(turn),.075+.02*speck(i,2),out*Math.cos(turn)]],.0022,.0022,4,2),matte(0xf6e8b0)); put(top,new THREE.IcosahedronGeometry(.0075,0),gold,out*Math.sin(turn),.08+.02*speck(i,2),out*Math.cos(turn)); }
  put(top,lump(.05,9,.2,2).scale(1,.35,.7),matte(0xf6faff),.13,.05,.09);
  top.position.set(0,HIGH,.05);
  top.rotation.set(.5,0,.12);
  head.add(top);
  const ring=new THREE.Group();
  put(ring,new THREE.CircleGeometry(.2,20).rotateX(-Math.PI/2),matte(0x4a3b26),0,.012,0);
  for (let i=0;i<11;i++) put(ring,lump(.075+.02*speck(i,4),i+20,.25,2).scale(1.3,.5,.9),matte(0xf1f6fc),.225*Math.sin(i*.571),.015,.225*Math.cos(i*.571)).rotation.y=i*.571;
  // Big enough to be seen from where the snow begins.
  const parts={head:new THREE.Group(),ring:weld(ring)};
  parts.head.add(weld(head)); parts.head.scale.setScalar(1);
  one.add(parts.head,parts.ring);
  one.scale.setScalar(1.5);
  return parts;
}

/** How much of it can be seen by this player, from 0 to 1. */
export const firstFlower={up:0};

/** One is picked, and from that place they open, further than one can see. They stay, because by then it is their time anyway. */
function flowers(stage: Stage) {
  const {group,height,sound}=stage, one=new THREE.Group(), {head,ring}=blossom(one);
  let notes=0, picked=false;
  one.position.set(X+FIRST.x,height(X+FIRST.x,FIRST.z),FIRST.z);
  // The one in the hand of whoever picks theirs. A hand is half way up it.
  const HALF=.35, inHand=new THREE.Group(), stem=head.clone();
  stem.scale.copy(one.scale);
  stem.position.y=-HALF;
  inHand.add(stem);
  inHand.visible=false;
  group.add(one,inHand);
  const pick=taking(stage,inHand,one.position.clone().setY(one.position.y+HALF));
  return (now: Now)=>{
    const scene=playing(now,"first-flower"), grown=season.first.value;
    // They have a hand on it for as long as they are at it, and then it is theirs.
    inHand.visible=pick(now,scene,now.you.chance?.id==="first-flower" && Boolean(now.you.chance.done));
    // There is one each. Whoever has picked theirs sees it again next year.
    if (scene?.mine) picked=true; else if (season.snow.value>.95 && grown<.05) picked=false;
    one.visible=grown>.02 && !picked;
    firstFlower.up=one.visible ? grown : 0;
    if (one.visible) {
      head.scale.setScalar(grown);
      head.rotation.set(.05*Math.sin(now.time*1.7),0,.07*Math.sin(now.time*1.1+1));
      ring.visible=season.snow.value>.2;
    }
    if (!scene || early.value.w>0) return;
    const opens=Math.max(0,scene.since("opens"));
    early.value.set(FIRST.x,FIRST.z,15+opens*(4+2.2*opens),rise(0,.6,opens)*scene.ending(40));
    const note=Math.floor(opens*7);
    if (opens<6 && note!==notes) { notes=note; const near=1-rise(30,100,Math.hypot(now.focus.x-X-FIRST.x,now.focus.z-FIRST.z)); if (near>0) sound.tone(620*2**([0,2,4,7,9][note%5]!/12+Math.floor(note/10)/3),.22,.035*near,"sine",640*2**([0,2,4,7,9][note%5]!/12+Math.floor(note/10)/3)); }
  };
}

// ---- When the booms come close together ----

/** Seconds after the lake begins to speak. Anybody who listens hears where this is going. */
const BOOMS=[0,3.4,5.9,7.7,8.9,9.7,10.2,10.6,10.9] as const;
/** The ice answers itself, faster and faster, and with each boom the cracks in all of it light up. */
function booming({sound}: Stage) {
  let heard=0, next=6, rings=9;
  /** One long note that falls, as when somebody throws a stone over new ice, and the deep one under it. */
  const boom=(high: number,loud: number)=>{ sound.tone(74+3*high,1.5,.17*loud,"sine",30); sound.tone(520-30*high,.6,.045*loud,"sine",85,.05); sound.rustle(.3,.05*loud,2200,.02); };
  /** All winter it sings, now and then. The nearer the end, the more often: whoever listens knows how late it is. */
  const sings=({focus,dt}: Now)=>{
    if (!isFrozen()) { next=4; rings=9; return; }
    const left=(BREAK-season.minute+YEAR)%YEAR, near=1-rise(70,300,Math.hypot(focus.x-LAKE.x,focus.z-LAKE.z));
    rings+=dt;
    next-=dt;
    if (next<=0) { const luck=speck(Math.round(season.minute*600),3); next=(2.4+2.1*left)*(.7+.6*luck); rings=0; if (near>0) boom(7*luck,near); }
    season.strain.value=Math.max(season.strain.value,.9*Math.exp(-rings*2.2));
  };
  return (now: Now)=>{
    const scene=playing(now,"hauler-3");
    if (!scene) { heard=0; sings(now); return; }
    const since=scene.since("booms"), near=1-rise(50,170,Math.hypot(now.focus.x-LAKE.x,now.focus.z-LAKE.z));
    let flash=0;
    BOOMS.forEach((at,i)=>{ const t=since-at; if (t>0) flash=Math.max(flash,Math.exp(-t*1.9)*(.55+.05*i)); });
    if (isFrozen()) season.strain.value=Math.max(season.strain.value,1.7*flash*scene.ending(2));
    const said=BOOMS.filter(at=>since>at).length;
    if (said>heard && near>0) boom(said,near);
    heard=said;
  };
}

// ---- One white drop ----

/** A snowflake with six arms, as wide as this. */
function flake(size: number) {
  const parts: [THREE.BufferGeometry, number][]=[];
  for (let i=0;i<6;i++) for (const [at,long,turn] of [[.5,1,0],[.62,.36,.9],[.62,.36,-.9]] as const) {
    const bar=new THREE.BoxGeometry(size*.07,size*long*.5,size*.03).translate(0,turn ? size*long*.25 : 0,0).rotateZ(turn).translate(0,size*(turn ? at*.5 : .25),0);
    parts.push([bar.rotateZ(i*Math.PI/3),0xffffff]);
  }
  return bunch(parts);
}

function cups(stage: Stage) {
  const {group}=stage, white=new THREE.MeshStandardMaterial({color:0xffffff,emissive:0xdff2ff,emissiveIntensity:1.1,roughness:.15}), shape=flake(.3), clear=new THREE.MeshBasicMaterial({color:0xf4fbff,transparent:true,depthWrite:false,side:THREE.DoubleSide,toneMapped:false});
  const flakes=Array.from({length:14},()=>{ const one=put(group,shape,clear); one.castShadow=one.receiveShadow=one.visible=false; return one; });
  // One snowflake comes up out of the cup, large enough to look at, and then a very small snowfall.
  const also: NonNullable<Parameters<typeof cupBite>[3]["also"]>=(scene,now,cup)=>{
    const t=scene.since("drop")-.45;
    clear.opacity=rise(0,.4,t)*(1-rise(5.5,7,t));
    flakes.forEach((one,i)=>{
      one.visible=t>0 && t<7;
      if (!one.visible) return;
      if (i===0) { one.position.set(cup.x,cup.y+.12+.3*rise(0,1.6,t),cup.z); one.scale.setScalar(.55*rise(0,1.2,t)); one.rotation.set(.1,Math.atan2(now.camera.position.x-cup.x,now.camera.position.z-cup.z),now.time*.5); return; }
      const fall=(speck(i,2)+t*.32)%1, wide=.16*speck(i,3);
      one.position.set(cup.x+wide*Math.sin(i*2.4+t),cup.y+.62-.6*fall,cup.z+wide*Math.cos(i*2.4+t));
      one.scale.setScalar(.12*rise(.4,1.4,t));
      one.rotation.set(t+i,t*1.3+i,0);
    });
  };
  const hide=(now: Now)=>{ if (!playing(now,"thaw-cup") && !playing(now,"thaw-cup-west")) for (const one of flakes) one.visible=false; };
  const both=[
    cupBite(stage,"thaw-cup",{x:X+238,z:14},{finish:"thaw",drop:white,also}),
    // This one looks at the sky, to see how late it is.
    cupBite(stage,"thaw-cup-west",{x:X-206,z:-10},{finish:"thaw",drop:white,also,after(cup,out) { out.set(cup.x-6,cup.y+7,cup.z-5); }}),
  ];
  return (now: Now)=>{ hide(now); for (const one of both) one(now); };
}

export function secrets(stage: Stage) {
  const all=[question(stage),signature(stage),bath(stage),stakes(stage),flowers(stage),booming(stage),cups(stage),strap(stage),tucks(stage)];
  return (now: Now)=>{ for (const one of all) one(now); };
}
