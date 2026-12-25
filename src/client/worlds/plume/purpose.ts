// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The end of Plume's story. Somebody steps into the warm wind beside the
// tallest tree, with a snake on their staff, and nothing falls. The snake has
// something to say to all the others, and they take it to heart. `plume.rt`
// says when each step begins, and takes the hiker up.
import * as THREE from "three";
import type { SnakeSeen } from "../../api.ts";
import type { Traits } from "../../snake-skin.ts";
import { rise, speck } from "../painter.ts";
import type { Now, Stage } from "../painter.ts";
import { join, overland, parade, stranger, through, WAVES } from "../parade.ts";
import type { Parade, Way } from "../parade.ts";
import { between, posed, threaded } from "../posed.ts";
import type { Knot, Line, Posed } from "../posed.ts";
import { matte, swarm } from "../props.ts";
import { cues, playing } from "../scene.ts";
import type { Play } from "../scene.ts";
import { TOWER, UPDRAFT } from "./ground.ts";

const V=THREE.Vector3, UP=new V(0,1,0);
/** Where the fork is, on the staff's own axis. */
const FORK=.82;
/** How fast they go through the air, in meters a second. */
const GLIDES=8, OWN=5;
/** So many snakes are drawn with every scale. The others who hold one see each other's. */
const HOLDERS=3;

export function onPurpose(stage: Stage) {
  const {height,sound}=stage, crowd=below(stage), guests=Array.from({length:HOLDERS},()=>companion(stage)), cue=cues();
  const middle=new V(UPDRAFT.x,height(UPDRAFT.x,UPDRAFT.z),UPDRAFT.z), looks=new V();
  /** Turn the view up or down, and leave it to them which way. */
  const tilt=({camera}: Now,up: number)=>{ camera.getWorldDirection(looks); stage.glance(Math.atan2(-looks.x,-looks.z),up); };

  return (now: Now)=>{
    const play=playing(now,"up"), {focus,view,you}=now, away=Math.hypot(focus.x-middle.x,focus.z-middle.z);
    if (!play) {
      crowd.rest(away<60);
      const held=away<40 ? (view.snakes ?? []).filter(snake=>snake.carriedBy && snake.finish==="plume-glider" && Math.hypot(snake.x-middle.x,snake.z-middle.z)<12) : [];
      guests.forEach((guest,i)=>guest.meet(held[i] ?? null));
      cue(null,"",()=>{});
      return;
    }
    const people=[{id:you.id,x:you.x,z:you.z,up:you.up},...(view.hikers ?? [])];
    for (const guest of guests) guest.draw(now,play,people);
    crowd.draw(now,play);

    const flies=play.mine && (you.up ?? 0)>1;
    cue(play,"lift",()=>{ sound.rustle(6,.05,500); sound.tone(147,5,.04,"sine",220); });
    // Down first, at what they have left behind, and then out.
    cue(play,"lift",()=>{ if (flies) tilt(now,-.95); },4.2);
    if (!play.mine && away<70) cue(play,"leaves",()=>stage.glance(Math.atan2(focus.x-middle.x,focus.z-middle.z),.55));
    for (let i=0;i<4;i++) cue(play,"leaves",()=>sound.rustle(1.4,.035,1500+300*i),1.3*i);
    for (let i=0;i<4;i++) cue(play,"branches",()=>sound.rustle(1.8,.05,700+120*i),1.7*i);
    cue(play,"sun",()=>[293.7,349.2,440,587.3].forEach((hz,i)=>sound.tone(hz,6-i,.035,"sine",hz,.9*i)));
    cue(play,"sun",()=>{ if (flies) stage.glance(outward(now),-.14); },5.4);
    cue(play,"look",()=>{ if (flies) tilt(now,-.8); },.4);
    for (let i=0;i<14;i++) cue(play,"look",()=>sound.shake(.12+.02*i,1.6*speck(i,31)-.8,.7+.5*speck(i,32)),.22*i);
    for (let i=0;i<16;i++) cue(play,"rise",()=>{ sound.shake(.3,1.6*speck(i,33)-.8,.7+.5*speck(i,34)); sound.rustle(1.6,.02,900+90*i); },.75*i);
    cue(play,"rise",()=>{ if (flies) tilt(now,-.12); },6.2);
    cue(play,"drifters",()=>[98,73.4,110].forEach((hz,i)=>sound.tone(hz,5,.06,"sine",hz*1.12,2.4*i)),1);
  };
}
/** Along the rows, so that everybody sees that they are rows: whichever way is nearest, and not into the tallest tree. */
function outward({camera}: Now) {
  const to=camera.getWorldDirection(new V());
  return [[0,1],[1,0],[-1,0]].map(([x,z])=>({turn:Math.atan2(-x!,-z!),like:to.x*x!+to.z*z!})).reduce((a,b)=>a.like>b.like ? a : b).turn;
}

// ---- All the others ----

/** They come out from under the leaves, lie down, and listen. Then each has a column of its own. */
function below(stage: Stage) {
  const {phone,group,height,realm}=stage, count=phone ? 34 : 48, each=phone ? 4 : 7;
  const looks: Traits[]=Array.from({length:count},(_,i)=>stranger(400+i,"plume-glider"));
  const drift=swarm(group,new THREE.CircleGeometry(.36,5),matte(0xd9b45a,{side:THREE.DoubleSide,emissive:0x6b4a10,emissiveIntensity:.4}),count*each);
  // The air that each of them rides, and the sun in the eyes of whoever looks up.
  const shaft=swarm(group,new THREE.CylinderGeometry(1,.8,1,14,1,true).translate(0,.5,0),haze(),count), glints=sparks(count);
  shaft.mesh.renderOrder=5;
  group.add(glints.points);
  const show=(on: boolean)=>{ drift.mesh.visible=shaft.mesh.visible=glints.points.visible=on; };
  show(false);
  let snakes: Parade | null=null;
  const taken=realm.things.flatMap(({at})=>at.map(([x,z])=>[x!,z!] as const)).filter(([x,z])=>Math.hypot(x-UPDRAFT.x,z-UPDRAFT.z)<60);
  const free=(x: number,z: number)=>Math.hypot(x-TOWER.x,z-TOWER.z)>10 && taken.every(one=>Math.hypot(one[0]-x,one[1]-z)>2.6);

  /** One snake's whole evening: a bed, a column, how high it goes, and the way through all of it. */
  interface Course { way: Way; rest: number; loops: number; round: number; x: number; z: number; wide: number; top: number; base: number }
  const courses: (Course | undefined)[]=[];
  function course(i: number): Course {
    const turn=i*2.4;
    let out=10+34*((i+.5)/count)**.8, x=0, z=0;
    do { x=UPDRAFT.x+out*Math.sin(turn); z=UPDRAFT.z+out*Math.cos(turn); out+=1.3; } while (!free(x,z));
    // It leaves its bed along `d`, and goes round something that is to one side of that.
    const long=snakes!.long(i), leaves=6.28*speck(i,21), dx=Math.sin(leaves), dz=Math.cos(leaves), hand=speck(i,22)<.5 ? 1 : -1, nx=-dz*hand, nz=dx*hand;
    // Once round is a whole number of its waves, so that it closes.
    const wave=long/WAVES, round=wave*Math.round(2*Math.PI*(3+1.8*speck(i,23))/wave), wide=round/(2*Math.PI);
    const from=[x+2.4*dx,z+2.4*dz] as const, cx=from[0]+nx*wide, cz=from[1]+nz*wide, base=height(cx,cz), top=22+29*speck(i,24);
    const path=[new V(x+1.6*dx,height(x+1.6*dx,z+1.6*dz),z+1.6*dz)], step=2*Math.PI/22;
    const place=(angle: number,up: number)=>path.push(new V(cx-nx*wide*Math.cos(angle)+dx*wide*Math.sin(angle),base+up,cz-nz*wide*Math.cos(angle)+dz*wide*Math.sin(angle)));
    let angle=0;
    for (let up=.15;up<top-.12;angle+=step) {
      place(angle,up);
      up+=.62*wide*step*Math.min(1,.12+angle/2.4)*Math.min(1,.04+(top-up)/5);
    }
    for (let k=0;k<=22;k++) place(angle+k*step,top);
    const bed=Math.hypot(x-UPDRAFT.x,z-UPDRAFT.z), ax=(x-UPDRAFT.x)/bed, az=(z-UPDRAFT.z)/bed, start=[x+5.4*ax+2*az,z+5.4*az-2*ax] as const;
    const ground=overland((px,pz)=>height(px,pz)-1.4*(1-rise(.2,2.6,Math.hypot(px-start[0],pz-start[1]))),[start,[x+3*ax+.9*az,z+3*az-.9*ax],[x,z,"coil"],[x+1.6*dx,z+1.6*dz]],long/1.2);
    const way=join(ground,through(path,.45));
    return {way,rest:ground.rests[0]!,loops:way.long-round,round,x:cx,z:cz,wide,top,base};
  }

  const eyes=new V(), spot=new V(), column=new THREE.Matrix4();
  function prepare() { snakes ??= parade(stage,looks,{middle:UPDRAFT,size:4.8}); }
  return {
    /** Nothing happens yet. Whoever comes near makes sure that it can. */
    rest(near: boolean) {
      show(false);
      if (!near) return;
      prepare();
      const next=courses.length;
      if (next<count) courses[next]=course(next);
    },
    draw(now: Now,play: Play) {
      if (Math.abs(now.focus.x-UPDRAFT.x)>230) return show(false);
      prepare();
      show(true);
      eyes.copy(now.focus).setY(now.focus.y+.5);
      const rises=play.since("rise"), leaves=play.since("away")-rises;
      for (let i=0;i<count;i++) {
        const {way,rest,loops,round,x,z,wide,top,base}=courses[i] ??= course(i), late=9*speck(i,25);
        /** How far it has come, so long after it began to rise. */
        const far=(after: number)=>after<=0 ? rest : rest+GLIDES*(after-1.7*(1-Math.exp(-after/1.7)));
        const t=rises-late, raw=far(t), last=far(leaves-late+1.6*speck(i,26));
        const rounds=Math.max(0,Math.floor((Math.min(raw,last)-loops)/round));
        const come=rise(0,1,(play.age-.5-9*speck(i,27))/11), since=play.since("look")-.9*speck(i,28), up=rise(0,.8,since)*(1-rise(0,1.1,t));
        const at=t>0 ? raw-rounds*round : rest*come;
        if (raw>way.long+260) { glints.set(i,eyes,0); continue; }
        snakes!.put(i,{
          way,at,neck:1.15*up+.12*(t>0 ? 0 : rise(.9,1,come)),tail:.14*up,looks:up>.2 ? eyes : null,flat:rise(.9,2.2,t),
          rattles:now.still ? 0 : Math.max(up*(.55+.45*Math.sin(play.age*5+i)),t>0 ? .75*(1-rise(5,9,t))+(Math.sin(play.age*.7+i*2)>.8 ? .6 : 0) : 0),
        });
        glints.set(i,snakes!.head(i,spot),up*(now.still ? .7 : .45+.55*Math.abs(Math.sin(play.age*(1.6+speck(i,29))+i*2))));
        const blows=rise(-1,2,t)*(1-rise(-6,4,play.since("away")));
        shaft.mesh.setMatrixAt(i,column.makeScale(wide*1.15*blows,top+4,wide*1.15*blows).setPosition(x,base-.3,z));
        for (let k=0;k<each;k++) {
          const climbs=((speck(k,i)*(top+3)+4*play.age)%(top+3)), way=2*Math.PI*speck(k,i+50)+climbs*.7, out=wide*(.35+.4*speck(k,i+90));
          drift.place(i*each+k,x+out*Math.sin(way),base+climbs,z+out*Math.cos(way),rise(-1,1.4,t)*play.ending(4)*(.6+.8*speck(k,i+30)),way*3);
        }
      }
      shaft.mesh.instanceMatrix.needsUpdate=true;
      snakes!.draw(now);
    },
  };
}

/** Warm air, as thin as it can be and still be seen. It is gone at its edges. */
const haze=()=>new THREE.ShaderMaterial({
  transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
  vertexShader:`varying float up,edge,away;
    void main(){
      vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);
      vec3 out_=normalize(vec3(position.x,0.,position.z));
      up=position.y;away=distance(w.xyz,cameraPosition);edge=max(0.,dot(out_,normalize(cameraPosition-w.xyz)));
      gl_Position=projectionMatrix*viewMatrix*w;
    }`,
  fragmentShader:`varying float up,edge,away;
    void main(){ gl_FragColor=vec4(vec3(1.,.88,.55)*.11*edge*edge*smoothstep(0.,.3,up)*(1.-smoothstep(.6,1.,up))*smoothstep(3.,10.,away)*(1.-smoothstep(120.,260.,away)),1.); }`,
});

/** One small star for each, as large on the screen from anywhere. */
function sparks(count: number) {
  const shape=new THREE.BufferGeometry(), at=new THREE.BufferAttribute(new Float32Array(3*count),3), bright=new THREE.BufferAttribute(new Float32Array(count),1);
  shape.setAttribute("position",at);
  shape.setAttribute("bright",bright);
  const points=new THREE.Points(shape,new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:"attribute float bright;varying float on;void main(){on=bright;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=bright>.01 ? 30. : 0.;}",
    fragmentShader:"varying float on;void main(){vec2 p=gl_PointCoord-.5;float star=max(0.,1.-7.*length(p))+.5*max(0.,1.-2.2*abs(p.x)-26.*abs(p.y))+.5*max(0.,1.-2.2*abs(p.y)-26.*abs(p.x));gl_FragColor=vec4(vec3(1.,.95,.7)*star*on,1.);}",
  }));
  points.frustumCulled=false;
  points.position.set(UPDRAFT.x,0,UPDRAFT.z);
  return {points,set(i: number,{x,y,z}: THREE.Vector3,on: number) { at.setXYZ(i,x-UPDRAFT.x,y+.12,z-UPDRAFT.z); bright.setX(i,on); at.needsUpdate=bright.needsUpdate=true; }};
}

// ---- And the one who said so ----

/** The snake on somebody's staff, from the first gust until it lets go. */
function companion(stage: Stage) {
  const {group,sound,cast}=stage, staff=new THREE.Matrix4(), words=balloon("On purpose."), cue=cues();
  const hang=new V(), fork=new V(), axis=new V(), across=new V(), low=new V(), spot=new V();
  let snake: Posed | null=null, wanted="", holder="", flight: { line: Line; long: number; round: number } | null=null;
  words.visible=false;
  group.add(words);

  function hide() { if (snake) snake.object.visible=false; words.visible=false; flight=null; }
  /** Straight across the fork, as stiff as another staff. */
  const straight=(long: number,shiver: number): Line=>(behind,at,back)=>{
    const along=.5*long-behind;
    at.copy(fork).addScaledVector(across,along).addScaledVector(UP,.05+.014*shiver*Math.sin(along*9)-.05*(along/long)**2);
    back.copy(UP);
  };
  /** Round the fork, with its head up and its tail down, as anybody would sit there. */
  function seated(sway: number): Line {
    const beside=(up: number,round: number): Knot=>{ const side=across.clone().multiplyScalar(Math.cos(round)).addScaledVector(low,Math.sin(round)); return [fork.clone().addScaledVector(axis,up).addScaledVector(side,.08),side]; };
    const coil=Array.from({length:21},(_,i)=>beside(-.02-.17*i/20,Math.PI/2+2*Math.PI*1.25*i/20)), first=coil[0]![0], [last,aside]=coil[20]!;
    const head=first.clone().addScaledVector(UP,.3+.02*sway).addScaledVector(axis,.17).addScaledVector(across,.05*sway);
    const neck=new THREE.CatmullRomCurve3([head,head.clone().addScaledVector(UP,-.1).addScaledVector(axis,-.12),first.clone().addScaledVector(UP,.07),first],false,"centripetal").getPoints(10).map((at): Knot=>[at,low]);
    const tail=[.16,.5,.85,1.2,1.6].map((far): Knot=>[last.clone().addScaledVector(UP,-far).addScaledVector(across,(.05+.05*sway)*far),aside]);
    return threaded([...neck.slice(0,-1),...coil,...tail]).line;
  }
  /** The front of it stands up from the staff to speak, and the rest stays as it was. */
  function speaking(long: number,shiver: number): Line {
    const from=straight(long,shiver), at=new V(), back=new V(), bend=.42*long, knots: Knot[]=[];
    from(bend,at,back);
    const foot=at.clone(), head=foot.clone().addScaledVector(UP,.68*bend).addScaledVector(across,.24*bend);
    const neck=new THREE.CubicBezierCurve3(head,head.clone().addScaledVector(across,-.16).addScaledVector(UP,-.06),foot.clone().addScaledVector(across,.62*bend).addScaledVector(UP,-.01),foot).getSpacedPoints(14);
    neck.forEach((point,i)=>knots.push([point,UP.clone().addScaledVector(across,-.9*(1-i/14))]));
    for (let far=bend+.1;far<long+.2;far+=.1) { from(far,at,back); knots.push([at.clone(),UP]); }
    return threaded(knots).line;
  }
  /** Off the end of the staff, down a little, and then round and round whoever held it. All of it is measured from `hang`. */
  function off(long: number) {
    const start=fork.clone().sub(hang), knots: THREE.Vector3[]=[], wide=3.3, out=start.clone().addScaledVector(across,.5*long);
    for (const back of [long+.4,.66*long,.33*long,0]) knots.push(out.clone().addScaledVector(across,-back));
    // From beside them it falls in with the circle, ahead of them and to the side.
    const way=Math.atan2(out.x,out.z), hand=Math.sign(across.clone().cross(out).y) || 1;
    knots.push(out.clone().addScaledVector(across,1.1).setY(out.y-.35));
    const place=(turn: number,up: number)=>knots.push(new V(wide*Math.sin(way-hand*turn),up,wide*Math.cos(way-hand*turn)));
    for (let k=3;k<=16;k++) place(k*.4,-.75+1.5*rise(3,14,k));
    const from=16*.4;
    for (let k=1;k<=16;k++) place(from+k*2*Math.PI/16,.75);
    const curve=new THREE.CatmullRomCurve3(knots,false,"centripetal"), spots=curve.getSpacedPoints(Math.ceil(curve.getLength()/.12));
    const line=threaded(spots.map((at): Knot=>[at,UP.clone().addScaledVector(new V(-at.x,0,-at.z).normalize(),.35)]).reverse());
    return {...line,round:2*Math.PI*wide};
  }

  return {
    /** Somebody has come with one. Its own colors take a moment to put on. */
    meet(seen: SnakeSeen | null) {
      hide();
      if (!seen || (wanted===seen.id && holder===seen.carriedBy)) return;
      holder=seen.carriedBy!;
      if (wanted===seen.id) return;
      wanted=seen.id;
      posed({...seen,stance:undefined} as Traits,UPDRAFT).then(made=>{
        if (wanted!==seen.id) return made.free();
        snake?.free();
        snake=made;
        made.object.visible=false;
        group.add(made.object);
      }).catch(error=>console.error(error));
    },
    draw(now: Now,play: Play,people: readonly { id: string; x: number; z: number; up?: number | null }[]) {
      const hiker=people.find(one=>one.id===holder), {age,since}=play;
      if (!hiker || !snake || Math.hypot(hiker.x-UPDRAFT.x,hiker.z-UPDRAFT.z)>40) return hide();
      const goes=since("own"), hands=rise(0,1.1,age)*(1-rise(1.5,3.2,goes));
      if (hands>0) cast.push({id:holder,staff,steady:hands});
      // Where the staff is gets written as they are drawn, so it is known a frame later.
      snake.object.visible=age>.1 && staff.elements[15]===1 && Math.hypot(staff.elements[12]!-hiker.x,staff.elements[14]!-hiker.z)<4;
      if (!snake.object.visible) return;
      const {long}=snake, sway=now.still ? 0 : Math.sin(now.time*1.3);
      // What the circle goes round: their chest.
      hang.set(hiker.x,stage.height(hiker.x,hiker.z)+(hiker.up ?? 0)+1.35,hiker.z);
      fork.set(0,FORK,0).applyMatrix4(staff);
      axis.set(0,1,0).transformDirection(staff);
      across.crossVectors(axis,UP).normalize();
      low.crossVectors(across,axis).normalize();
      if (goes>=0) {
        flight ??= off(long);
        const {line:path,long:total,round}=flight, far=long+.4+OWN*(goes-1.1*(1-Math.exp(-goes/1.1)));
        const left=since("away"), stay=far-OWN*Math.max(0,left), rounds=Math.max(0,Math.ceil((stay-total)/round));
        if (left>30) return hide();
        const head=far-rounds*round;
        const line: Line=(behind,at,back)=>{ path(total-head+behind,at,back); at.add(hang); };
        snake.pose({line,looks:goes<2.4 ? spot.copy(hang).setY(hang.y+.3) : null,rattles:goes<4 || Math.sin(age*.8)>.6 ? .8 : 0},now.time,now.dt);
      } else {
        const stiff=rise(0,.45,since("stiff")), says=since("says"), shiver=stiff*(1-.6*rise(0,2,says))*(now.still ? 0 : Math.sin(now.time*41));
        const stands=rise(-2.6,-.7,says);
        let line: Line=stiff<1 ? between(seated(sway),straight(long,shiver),stiff,long) : straight(long,shiver);
        if (stands>0) line=between(line,speaking(long,shiver),stands,long);
        // Over the edge. Oh. Then at everybody.
        const drops=since("leaves")>0 && since("stiff")<0, peeks=rise(-1.2,-.7,says)*(1-rise(-.35,0,says));
        spot.copy(snake.head).addScaledVector(across,1).setY(snake.head.y+.12);
        if (drops || peeks>.5) spot.copy(snake.head).addScaledVector(across,.5).setY(snake.head.y-2.4);
        // Ahem. Ahem. And two words, of three parts.
        const parts=[.1,.62,1.7,2.05,2.4].reduce((open,from)=>Math.max(open,from<1 ? .3*rise(from,from+.08,says)*(1-rise(from+.1,from+.26,says)) : .75*rise(from,from+.1,says)*(1-rise(from+.16,from+.32,says))),0);
        snake.pose({line,looks:stiff>0 && stands===0 ? null : spot,gape:parts,rattles:says>-.1 && says<.7 ? .9 : says>2.7 && says<4.4 ? 1 : 0},now.time,now.dt);
        if (Math.hypot(now.focus.x-hang.x,now.focus.z-hang.z)<30) {
          cue(play,"stiff",()=>sound.tone(880,.12,.05,"triangle",1320));
          for (const from of [.1,.62]) cue(play,"says",()=>{ sound.rustle(.14,.09,420); sound.shake(.4,0,.95); },from);
          [392,523.3,466.2].forEach((hz,i)=>cue(play,"says",()=>sound.tone(hz,i===1 ? .42 : .22,.07,"triangle",hz*.97),1.7+.35*i));
        }
      }
      const shown=rise(1.65,1.85,since("says"))*(1-rise(5.6,6.4,since("says")));
      words.visible=shown>0;
      if (!words.visible) return;
      const far=now.camera.position.distanceTo(snake.head);
      words.position.copy(snake.head).setY(snake.head.y+.34*Math.max(1,far/7));
      words.scale.set(1.5,.5,1).multiplyScalar(shown*Math.max(1,far/7));
    },
  };
}

/** What somebody says, over their head, for everybody to read. */
function balloon(text: string) {
  const canvas=document.createElement("canvas"), pen=canvas.getContext("2d")!;
  canvas.width=480; canvas.height=160;
  pen.fillStyle="#fffdf4"; pen.strokeStyle="#2c3a22"; pen.lineWidth=5;
  pen.beginPath();
  pen.roundRect(6,6,468,112,40);
  pen.fill(); pen.stroke();
  pen.beginPath();
  pen.moveTo(214,115); pen.lineTo(236,154); pen.lineTo(262,115);
  pen.fill(); pen.stroke();
  pen.fillRect(212,104,52,13);
  pen.fillStyle="#23301b"; pen.font="600 62px system-ui,sans-serif"; pen.textAlign="center"; pen.textBaseline="middle";
  pen.fillText(text,240,64);
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;
  const one=new THREE.Sprite(new THREE.SpriteMaterial({map,transparent:true,depthTest:false,fog:false,toneMapped:false}));
  one.center.set(.5,0);
  one.renderOrder=20;
  return one;
}
