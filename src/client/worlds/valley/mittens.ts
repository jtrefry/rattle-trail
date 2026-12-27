// SPDX-License-Identifier: MIT

// The Mitten Problem, as anybody can see it: a notice, a drawer, a thread, and
// a nest. `knitter.ts` has the room below, and the end of it is here.
import * as THREE from "three";
import { carpentry } from "../../cellar.ts";
import { sawnPine } from "../../timber.ts";
import { oneSided, picture, write } from "../ink.ts";
import { loft } from "../loft.ts";
import { rise, speck } from "../painter.ts";
import { matte, put } from "../props.ts";
import { playing } from "../scene.ts";
import { openDen } from "./den.ts";
import { rest } from "./setting.ts";
import type { Build } from "./setting.ts";
import { visitor } from "./visitor.ts";
import { ball, mitten, RED, together, YARNS, yarn } from "./wool.ts";

const HAND='"Segoe Print","Bradley Hand","Comic Sans MS",cursive';

/** A sheet of paper that has been out in the weather, with its corners curling. */
function sheet(wide: number,high: number,map: THREE.Texture,curl=.02) {
  const shape=new THREE.PlaneGeometry(wide,high,10,12), at=shape.attributes.position!;
  for (let i=0;i<at.count;i++) {
    const u=at.getX(i)/wide*2, v=at.getY(i)/high*2;
    at.setZ(i,curl*(Math.max(0,Math.abs(u)-.55)**2*2.4*(v<0 ? 1.8 : .5)+Math.max(0,-v-.5)**2*1.6));
  }
  shape.computeVertexNormals();
  return new THREE.Mesh(shape,oneSided(new THREE.MeshStandardMaterial({map,roughness:.95,envMapIntensity:.4})));
}

/** Nailed to the post of the sign at Three Forks, under the board. The post faces west. */
export const notice: Build=()=>{
  const object=new THREE.Group(), iron=matte(0x57534c,{metalness:.7,roughness:.4});
  const map=picture(512,660,pen=>{
    pen.fillStyle="#e8dcc0"; pen.fillRect(0,0,512,660);
    for (let i=0;i<60;i++) { pen.fillStyle=`rgba(120,90,50,${.02+.05*speck(i,3)})`; pen.beginPath(); pen.ellipse(512*speck(i,1),660*speck(i,2),20+60*speck(i,4),14+40*speck(i,5),speck(i,6)*3,0,7); pen.fill(); }
    pen.fillStyle="#2f2a25"; pen.textAlign="center";
    pen.font="bold 104px Georgia,serif"; pen.fillText("LOST",256,122);
    pen.font="bold 45px Georgia,serif"; pen.fillText("one red mitten",256,186); pen.fillText("(left hand)",256,240);
    // A drawing of it, by somebody who misses it.
    pen.save(); pen.translate(250,360); pen.rotate(-.12); pen.fillStyle="#b0322b"; pen.strokeStyle="#5c1712"; pen.lineWidth=5; pen.beginPath();
    pen.moveTo(-44,52); pen.lineTo(-52,-20); pen.bezierCurveTo(-58,-96,52,-96,50,-20); pen.lineTo(44,52); pen.closePath(); pen.fill(); pen.stroke();
    pen.beginPath(); pen.moveTo(-50,0); pen.bezierCurveTo(-92,-34,-104,8,-46,42); pen.fill(); pen.stroke();
    pen.fillStyle="#efe5cd"; pen.fillRect(-48,50,96,30); pen.strokeRect(-48,50,96,30); pen.restore();
    pen.fillStyle="#2f2a25"; pen.textAlign="left"; pen.font=`33px ${HAND}`;
    write(pen,"This is the ninth. I am not angry. I would just like to know.",44,502,430,46);
  });
  const paper=sheet(.3,.39,map,.035);
  paper.position.set(-.135,1.2,0);
  paper.rotation.y=-Math.PI/2;
  paper.castShadow=true;
  object.add(paper);
  for (const z of [-.12,.12]) put(object,new THREE.SphereGeometry(.009,8,6),iron,-.142,1.375,z);
  // The other one of the pair hangs on a nail by its cuff.
  const left=mitten();
  left.position.set(-.2,.93,.02);
  left.rotation.set(Math.PI/2,-.1,Math.PI/2,"ZXY");
  object.add(left);
  put(object,new THREE.CylinderGeometry(.004,.004,.09,6),iron,-.17,.985,.02).rotation.z=Math.PI/2;
  return {object,move({time}) {
    paper.rotation.x=.012*Math.sin(time*2.1)+.008*Math.sin(time*3.7);
    left.rotation.x=Math.PI/2+.05*Math.sin(time*1.3);
  }};
};

/** Hang a mitten over an edge: flat above it, round it, and then down. Its wrist stays inside. */
function drape(one: THREE.Group) {
  const ROUND=.016, OVER=.012;
  for (const mesh of one.children as THREE.Mesh[]) {
    const shape=mesh.geometry=mesh.geometry.clone(), spots=shape.attributes.position!;
    for (let i=0;i<spots.count;i++) {
      const along=spots.getZ(i)-OVER, turn=THREE.MathUtils.clamp(along/ROUND,0,Math.PI/2), rest=Math.max(0,along-ROUND*Math.PI/2);
      const thick=spots.getY(i)*THREE.MathUtils.lerp(.42,1,THREE.MathUtils.smoothstep(along,0,.05));
      spots.setY(i,ROUND*(Math.cos(turn)-1)-rest+thick*Math.cos(turn));
      spots.setZ(i,Math.min(0,along)+ROUND*Math.sin(turn)+thick*Math.sin(turn));
    }
    shape.computeVertexNormals();
  }
  return one;
}

/** A chest of drawers in the West Bank cabin. The top one is full, and nobody closes it properly. */
export const chest: Build=()=>{
  const object=new THREE.Group(), pine=sawnPine(0xb98a5c), dark=sawnPine(0x7d5b3b);
  const WIDE=.78, HIGH=.84, DEEP=.42, FACE=.21;
  const frame=carpentry(object,pine);
  for (const x of [-1,1]) frame.box(pine,x*(WIDE/2-.015),HIGH/2,0,.03,HIGH,DEEP);
  frame.box(pine,0,HIGH+.015,.01,WIDE+.06,.032,DEEP+.05);
  frame.box(dark,0,HIGH/2,-DEEP/2+.01,WIDE-.04,HIGH-.02,.018);
  for (const y of [.05,.315,.58]) frame.box(pine,0,y,0,WIDE-.04,.02,DEEP-.01);
  frame.finish();
  const drawer=(y: number,filled: boolean)=>{
    const one=new THREE.Group(), parts=carpentry(one,pine), face=dark;
    parts.box(face,0,0,DEEP/2-.012,WIDE-.075,FACE,.024);
    for (const x of [-1,1]) parts.box(pine,x*(WIDE/2-.055),-.01,0,.014,.17,DEEP-.05);
    parts.box(pine,0,-.09,0,WIDE-.1,.012,DEEP-.05);
    parts.box(pine,0,-.01,-DEEP/2+.035,WIDE-.1,.17,.014);
    for (const x of [-.17,.17]) { parts.box(parts.brass,x,0,DEEP/2+.012,.085,.012,.012); for (const s of [-.038,.038]) parts.box(parts.brass,x+s,0,DEEP/2+.004,.01,.014,.022); }
    parts.finish();
    one.position.y=y;
    const mittens=new THREE.Group();
    if (filled) for (let i=0;i<19;i++) {
      // Right hands, every one of them.
      const pair=mitten(YARNS[Math.floor(speck(i,1)*YARNS.length)]!);
      pair.rotation.set(-.25*speck(i,4),(speck(i,5)-.5)*1.5+(i%3 ? 0 : Math.PI),.4*(speck(i,6)-.5));
      // Set down by its middle, so that no tip goes through the front.
      pair.position.set(0,0,-.07).applyEuler(pair.rotation).add(new THREE.Vector3(-.27+.09*(i%7),-.06+.045*Math.floor(i/7)+.02*speck(i,2),-.05+.05*Math.floor(i/7)-.02*speck(i,3)));
      mittens.add(pair);
    }
    one.add(together(mittens));
    object.add(one);
    return one;
  };
  const top=drawer(.715,true);
  drawer(.45,false).position.z=.006;
  drawer(.182,false);
  // One hangs out over the front, thumb and all.
  const over=drape(mitten(RED));
  over.position.set(.12,FACE/2+.008,DEEP/2);
  over.rotation.y=.12;
  top.add(together(new THREE.Group().add(over)));
  return {object,reach:30,move(now) {
    const scene=playing(now,"drawer"), out=scene ? scene.through("open",1.1)*(.45+.55*scene.ending(1.5)) : 0;
    top.position.z=.045+Math.max(out*.27,now.known("drawer") ? .1 : 0);
    // It sticks, and then it does not.
    top.rotation.x=scene ? .05*Math.sin(Math.min(1,scene.since("open")/.5)*Math.PI) : 0;
  }};
};

/** Red yarn over the grass and into one end of a hollow log. Now and then somebody pulls it. */
export const thread: Build=(at,{ground})=>{
  const object=new THREE.Group(), mouth={x:15.55,z:33.02};
  const lay=(slack: number)=>Array.from({length:19},(_,i)=>{
    const t=i/18, x=at.x-2.3+(mouth.x-at.x+2.3)*t, z=at.z+.2+(mouth.z-at.z-.2)*t+slack*Math.sin(t*9.5+.6)*(1-t)**.7*.55;
    const lift=t>.86 ? (t-.86)/.14*.2 : .012;
    return new THREE.Vector3(x-at.x,ground(x,z)-at.y+lift,z-at.z);
  });
  const lines=[1,.86,.7].map(slack=>{ const line=yarn(lay(slack),RED,.0085); object.add(line); return line; });
  // Where it caught, on its way.
  const first=lay(1)[0]!, tuft=ball(RED,.045);
  tuft.position.copy(first).add(new THREE.Vector3(-.03,.03,0));
  tuft.scale.y=.7;
  object.add(tuft);
  const under=rest(object,.16);
  under.position.x=first.x; under.position.z=first.z; under.position.y=first.y+.004;
  return {object,reach:40,move({time,still}) {
    // Every eleven seconds: two short pulls, and it slides back a little.
    const t=time%11, pull=still ? 0 : t<.35 ? 1 : t<1 ? .4 : t<1.5 ? 2 : t<3 ? 1 : 0, which=Math.round(pull);
    lines.forEach((line,i)=>{ line.visible=i===which; });
    tuft.rotation.z=pull*.35;
    tuft.position.x=first.x-.03+pull*.035;
  }};
};

const LEAF=new THREE.Shape([[0,-.5],[.2,-.34],[.17,-.2],[.31,-.06],[.2,.06],[.24,.24],[.1,.3],[0,.5],[-.1,.3],[-.24,.24],[-.2,.06],[-.31,-.06],[-.17,-.2],[-.2,-.34]].map(([x,y])=>new THREE.Vector2(x!,y!)));

/** A dry oak leaf: darker at its edge, with its veins showing. */
function oakLeaf() {
  const map=picture(256,256,pen=>{
    const brown=pen.createRadialGradient(128,128,10,128,128,130);
    brown.addColorStop(0,"#b58a52"); brown.addColorStop(.6,"#94683a"); brown.addColorStop(1,"#5c3d22");
    pen.fillStyle=brown; pen.fillRect(0,0,256,256);
    for (let i=0;i<240;i++) { pen.fillStyle=`rgba(${speck(i,1)>.5 ? "60,36,18" : "214,176,120"},${.06+.12*speck(i,2)})`; pen.beginPath(); pen.arc(256*speck(i,3),256*speck(i,4),2+7*speck(i,5),0,7); pen.fill(); }
    pen.strokeStyle="#d9b67e"; pen.lineWidth=4; pen.beginPath(); pen.moveTo(128,0); pen.lineTo(128,256); pen.stroke();
    pen.lineWidth=2;
    for (let i=0;i<7;i++) for (const s of [-1,1]) { pen.beginPath(); pen.moveTo(128,40+30*i); pen.quadraticCurveTo(128+s*40,30+30*i,128+s*78,6+30*i); pen.stroke(); }
  });
  // A shape has its own meters for a picture. The leaf is one long, with its middle at 0.
  map.repeat.set(1,1); map.offset.set(.5,.5);
  return map;
}

/** What somebody sleeps in: a deep ring of dry leaves, and in it a lining of mittens. */
export function bed() {
  const object=new THREE.Group(), leaves=new THREE.ShapeGeometry(LEAF).rotateX(-Math.PI/2);
  const bend=leaves.attributes.position!;
  for (let i=0;i<bend.count;i++) bend.setY(i,.16*Math.abs(bend.getX(i))+.1*bend.getZ(i)**2);
  leaves.computeVertexNormals();
  const litter=new THREE.InstancedMesh(leaves,new THREE.MeshStandardMaterial({map:oakLeaf(),roughness:.86,side:THREE.DoubleSide,envMapIntensity:.3}),260);
  const place=new THREE.Object3D(), shade=new THREE.Color();
  for (let i=0;i<litter.count;i++) {
    // A deep ring, thin in the middle, with a few that fell outside.
    const turn=i*2.39996, out=i>240 ? .62+.3*speck(i,1) : .29+.25*speck(i,1), up=Math.max(0,1-Math.abs(out-.4)/.2);
    place.position.set(out*Math.sin(turn),.015+up*(.03+.12*speck(i,2)),out*Math.cos(turn));
    place.rotation.set((speck(i,3)-.5)*1.1-.3*up,turn+speck(i,4)*2,(speck(i,5)-.5)*1.1);
    place.scale.setScalar(.1+.07*speck(i,6));
    place.updateMatrix();
    litter.setMatrixAt(i,place.matrix);
    litter.setColorAt(i,shade.setHSL(.045+.06*speck(i,7),.35+.3*speck(i,8),.34+.3*speck(i,9)));
  }
  litter.castShadow=litter.receiveShadow=true;
  object.add(litter);
  const lining=new THREE.Group();
  for (let i=0;i<15;i++) {
    const inner=i>9, turn=inner ? i*2.1 : i/10*2*Math.PI, one=mitten(YARNS[(i*3)%YARNS.length]!,{tucked:true});
    const out=inner ? .1 : .27;
    one.position.set(out*Math.sin(turn),inner ? .055 : .045+.02*(i%2),out*Math.cos(turn));
    // They overlap like tiles, each one leaning on the rim.
    one.rotation.set(inner ? 0 : -.32,turn+(inner ? .6 : 0),0,"YXZ");
    lining.add(one);
  }
  object.add(together(lining));
  return object;
}

/** The nest. Every mitten in it lies neatly, with its thumb tucked in. The last part of the story happens here. */
export const nest: Build=(at,setting)=>{
  openDen(setting.forest,setting.ground,at.x,at.z);
  at.y=setting.ground(at.x,at.z);
  const object=new THREE.Group();
  rest(object,1.5,1.35,.02);
  object.add(bed());

  // Two that were left on purpose, at the edge.
  const pair=[mitten(RED),mitten(RED,{left:true})], places=[new THREE.Vector3(-.2,.042,.84),new THREE.Vector3(.14,.042,.76)], OPENS=2.3;
  // The one that stays is open on the side from which it is looked at.
  pair.forEach((one,i)=>{ one.position.copy(places[i]!); one.rotation.y=i ? .75 : OPENS; rest(one,.2,.28,.006); object.add(one); });
  const paid=rattle();
  object.add(paid);
  const snake=visitor(setting,{markSeed:417,build:"slender"},{size:.66,floor:(x,z)=>setting.ground(x,z)+.015+.13*(1-THREE.MathUtils.smoothstep(Math.hypot(x-at.x,z-at.z),.34,.62))});
  const from=new THREE.Vector3(at.x+.35,0,at.z-2.1), head=new THREE.Vector3();
  // For what is small enough to miss from behind one's own back.
  const eye=new THREE.Vector3(at.x-.75,at.y+1.05,at.z+1.7), middle=new THREE.Vector3(at.x+.1,at.y+.12,at.z+.3);
  const nearer=new THREE.Vector3(at.x-.66,at.y+.46,at.z+1.36), payment=new THREE.Vector3(at.x-.22,at.y+.05,at.z+.86);

  let rolled=-1;
  return {object,leave:()=>snake.hide(),move(now) {
    const gift=playing(now,"gift"), end=playing(now,"ending"), here=now.known("gift"), done=now.known("ending");
    if (now.away<40) snake.ready();
    const mine=[gift,end].find(one=>one?.mine);
    if (mine) now.close(end?.mine ? payment : middle,end?.mine ? nearer : eye,rise(0,1,mine.age)*mine.ending(2));
    const laid=gift ? gift.through("lay",.8) : here ? 1 : 0, taken=gift ? gift.since("take") : here ? 99 : -1;
    pair[0]!.visible=laid>0;
    pair[1]!.visible=laid>0 && taken<4.4;
    pair.forEach((one,i)=>{ one.position.copy(places[i]!); one.position.y=.042+.5*(1-laid); one.position.z+=.25*(1-laid); });

    // The rattle is in the one that stayed.
    const tipped=end ? end.through("tip",1)*(1-rise(.8,1.8,end.since("out"))) : 0, out=end ? end.through("out",1.2) : 0;
    pair[0]!.rotation.x=-.5*tipped;
    pair[0]!.position.y+=.05*tipped;
    paid.visible=end!==null || done;
    // It slides out, turns its side to whoever looks, rolls to and fro, and lies still.
    const slid=.05+.17*Math.max(out,!end && done ? 1 : 0), rolls=end ? Math.max(0,end.since("out")-.7) : 0;
    paid.position.copy(places[0]!).add(new THREE.Vector3(-slid*Math.sin(OPENS),-.012,-slid*Math.cos(OPENS)));
    paid.rotation.set(0,OPENS-Math.PI+1.5*(slid-.05)/.17,rolls>0 ? 1.3*Math.exp(-1.6*rolls)*Math.sin(9*rolls) : 0);
    paid.scale.setScalar(1.4);
    if (end && rolls>0 && rolls<2.2 && Math.floor(rolls*2.9)!==rolled) setting.sound.rustle(.16,.05*Math.exp(-rolls),4200);
    rolled=end ? Math.floor(rolls*2.9) : -1;

    if (!gift || gift.since("come")<0) return snake.hide();
    // Out from behind the leaves, up to the left one, and back with it.
    const come=gift.through("come",3.4), go=THREE.MathUtils.smoothstep(taken,1.2,6.4), goal=places[1]!;
    const x=THREE.MathUtils.lerp(from.x,at.x+goal.x,come)*(1-go)+from.x*go+.25*Math.sin(come*5+go*5)*(1-go)*come*(1-come)*3;
    const z=THREE.MathUtils.lerp(from.z,at.z+goal.z-.02,come)*(1-go)+(from.z-.8)*go;
    snake.show(x,z,go>.02 ? Math.PI : 0,now,{rattling:gift.since("still")>0 && gift.since("come")<.6});
    // First the mitten, and then whoever left it.
    snake.look(taken<1 ? head.set(at.x+goal.x,at.y+goal.y,at.z+goal.z) : taken<2.4 ? now.camera.position : null);
    if (taken>1 && snake.head(head)) {
      const one=pair[1]!;
      one.position.set(head.x-at.x,head.y-at.y-.03,head.z-at.z);
      one.position.lerp(goal,1-rise(1,1.35,taken));
    }
  }};
};

/** Seven rings, shed and polished. It lies along z with its small end first, and each ring sits loosely in the next. */
export function rattle() {
  const object=new THREE.Group(), horn=new THREE.MeshStandardMaterial({color:0x9c6f3a,roughness:.3,envMapIntensity:.4}), dark=new THREE.MeshStandardMaterial({color:0x3a2412,roughness:.7,envMapIntensity:.2});
  for (let i=0;i<7;i++) {
    const wide=.0165+.0021*i, z=-.0128*i;
    // Two swellings and a waist to each ring, as with the real ones.
    put(object,loft([[0,.6],[.0012,.9],[.003,1],[.005,.97],[.0063,.87],[.0074,.88],[.0088,.84],[.0098,.62]].map(([dz,k])=>({at:[0,0,z+dz!],wide:wide*k!,high:wide*.66*k!,square:1.15})),{around:20}),horn);
    put(object,loft([[-.004,.55],[.002,.55]].map(([dz,k])=>({at:[0,0,z+dz!],wide:wide*k!,high:wide*.66*k!})),{around:14}),dark);
  }
  rest(object,.07,.12,-.012).position.z=-.03;
  return object;
}
