// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// What the robot is made of: a painted shell that has bumped into a great many
// racks, two tracks, a neck like a bellows, and hands with three fingers. All
// of it can move, and `robot.ts` decides when.
import * as THREE from "three";
import { cord, loft, mirrored } from "../loft.ts";
import type { Ring } from "../loft.ts";
import { picture } from "../ink.ts";
import { speck } from "../painter.ts";
import { matte, put, weld } from "../props.ts";

const V=THREE.Vector3, Q=THREE.Quaternion;
/** From shoulder to elbow, and from elbow to wrist. */
const UPPER=.31, FORE=.3;
/** The shoulders, from the bottom of its trunk. */
const SHOULDER=new V(.232,.475,.005), NECK=new V(0,.6,.005);
/** How high its trunk stands, and the middle of its head above that. */
const TRUNK=.335, HEAD=.8;
/** One track: half as long as its straight part, how round its ends are, and how many links it has. */
const TRACK={long:.175,round:.097,links:30,apart:.235};
const LOOP=4*TRACK.long+2*Math.PI*TRACK.round;

const rings=(rows: number[][],square: number)=>rows.map(([y,wide,high,z=0]): Ring=>({at:[0,y!,z],wide:wide!,high:high!,square}));

/** White paint, with panels, screws, and every rack it ever met. */
function paint() {
  const map=picture(1024,1024,pen=>{
    pen.fillStyle="#ece9e0"; pen.fillRect(0,0,1024,1024);
    for (let i=0;i<260;i++) { pen.fillStyle=`rgba(120,112,96,${.012+.03*speck(i,1)})`; pen.beginPath(); pen.ellipse(1024*speck(i,2),1024*speck(i,3),20+90*speck(i,4),12+50*speck(i,5),speck(i,6)*3,0,7); pen.fill(); }
    for (let i=0;i<150;i++) {
      // Scratches, all of them at the height of a rack's edge or a trolley's.
      const x=1024*speck(i,11), y=1024*speck(i,12), long=6+46*speck(i,13)**2, lean=(speck(i,14)-.5)*.5;
      pen.strokeStyle=speck(i,15)>.4 ? `rgba(110,118,122,${.2+.4*speck(i,16)})` : `rgba(255,255,255,${.4+.4*speck(i,16)})`;
      pen.lineWidth=.8+1.6*speck(i,17); pen.beginPath(); pen.moveTo(x,y); pen.lineTo(x+long,y+long*lean); pen.stroke();
    }
    pen.strokeStyle="#8f948f"; pen.lineWidth=3;
    for (const y of [330,1010]) { pen.beginPath(); pen.moveTo(0,y); pen.lineTo(1024,y); pen.stroke(); pen.strokeStyle="#fffdf6"; pen.beginPath(); pen.moveTo(0,y+3); pen.lineTo(1024,y+3); pen.stroke(); pen.strokeStyle="#8f948f"; }
    for (const y of [312,350]) for (let x=30;x<1024;x+=128) { pen.fillStyle="#9ba19f"; pen.beginPath(); pen.arc(x,y,6,0,7); pen.fill(); pen.fillStyle="#5e6564"; pen.fillRect(x-4,y-1,8,2); }
  });
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.repeat.set(1,1);
  return new THREE.MeshStandardMaterial({map,roughness:.38});
}

/** Everything on it that is not painted white. One kind of surface for all of them, so that each limb is drawn at once. */
const trim=(color: number)=>matte(color,{roughness:.48,metalness:.12});

/** Its face: dark glass, two eyes, and a line that moves when it talks. */
function glass() {
  const uniforms={gaze:{value:new THREE.Vector2()},open:{value:new THREE.Vector2(1,1)},lid:{value:0},talk:{value:0},read:{value:-1},time:{value:0},tint:{value:new THREE.Color(0x8ff0e0)}};
  const look=new THREE.ShaderMaterial({uniforms,vertexShader:"varying vec2 p;varying vec3 n;void main(){p=(uv-.5)*vec2(.272,.156);n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:`varying vec2 p;varying vec3 n;uniform vec2 gaze,open;uniform float lid,talk,read,time;uniform vec3 tint;
      float box(vec2 q,vec2 b,float r){vec2 d=abs(q)-b+r;return length(max(d,0.))+min(max(d.x,d.y),0.)-r;}
      void main(){
        vec2 q=p-gaze*vec2(.024,.018)-vec2(0.,.012);
        float side=sign(q.x), wide=side<0. ? open.x : open.y;
        vec2 e=vec2(abs(q.x)-.056,q.y);
        // Looking to one side makes the farther eye the smaller one.
        float near=1.+.14*side*gaze.x;
        float d=box(e,vec2(.0265,max(.0032,.036*wide))*near,.013*min(1.,wide+.25));
        // Upper lids that hang when it is tired, and slope in when it is not amused.
        float cut=e.y-(.036-.05*max(0.,lid)+min(0.,lid)*.0)*near-(lid>0. ? -.35*e.x : .5*e.x*lid);
        d=max(d,lid==0. ? d : cut);
        float lit=smoothstep(.0022,-.0022,d), glow=exp(-max(d,0.)*78.)*.32;
        // A light spot in each, where the lamps of the hall would be.
        lit*=1.-.34*smoothstep(.0085,.0055,length(e-vec2(-.009+gaze.x*.006,.014*wide)));
        float line=smoothstep(.0026,.0012,abs(p.y+.053-.0095*talk*sin(p.x*190.+time*31.)*sin(p.x*61.-time*17.)))*step(abs(p.x),.034)*min(1.,talk*4.);
        // Reading: a line of light goes from left to right.
        float bar=read<0. ? 0. : smoothstep(.006,.0,abs(p.x-mix(-.115,.115,read)))*.55;
        vec3 color=vec3(.012,.022,.026)+tint*(lit*1.25+glow+line+bar);
        color*=.93+.07*sin(p.y*2600.);
        // The glass itself.
        color+=vec3(.10,.115,.12)*smoothstep(.02,.0,abs(p.y-.058-.12*p.x))*.55+vec3(.05)*pow(1.-abs(n.z),2.);
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
      }`});
  return {look,uniforms};
}

export interface Arm {
  /** Where the wrist is to go, from the bottom of the trunk, and how the hand is turned. Its fingers point along +z. */
  to: THREE.Vector3;
  turn: THREE.Quaternion;
  /** Meters between the fingers and the thumb. */
  grip: number;
  /** From 0 to 1, how much one finger points. */
  points: number;
}

/** It faces +z and stands on y = 0. */
export function robotBody() {
  const object=new THREE.Group(), trunk=new THREE.Group(), head=new THREE.Group();
  const white=paint(), rubber=trim(0x23282b), gray=trim(0x66727a), pale=trim(0xb8c0c3), orange=trim(0xe0702a), brass=trim(0xb98f4a);
  trunk.position.y=TRUNK;
  object.add(trunk);

  // ---- What it goes about on ----
  const low=new THREE.Group();
  put(low,loft(rings([[.105,.12,.19],[.12,.15,.225],[.2,.158,.232],[.245,.15,.22],[.262,.115,.17]],3.2),{around:36,up:[0,0,1]}),gray);
  put(low,loft(rings([[.255,.125,.125],[.27,.142,.142],[.3,.142,.142],[.315,.12,.12]],1),{around:32,up:[0,0,1]}),rubber);
  for (const s of [-1,1]) {
    // Wheels, the plate that holds them, and a mudguard, though it has never met mud.
    for (const [z,r] of [[-TRACK.long,.074],[TRACK.long,.074],[-.06,.045],[.06,.045]] as const) {
      const wheel=put(low,loft([[-.052,r*.9],[-.045,r],[.045,r],[.052,r*.9]].map(([x,wide]): Ring=>({at:[s*TRACK.apart+x!,r>.05 ? TRACK.round+.012 : .058,z],wide:wide!,high:wide!})),{around:22}),gray);
      wheel.receiveShadow=true;
      put(low,loft([[.05,.026],[.062,.024],[.066,.012]].map(([x,wide]): Ring=>({at:[s*(TRACK.apart+x!),r>.05 ? TRACK.round+.012 : .058,z],wide:wide!,high:wide!})),{around:14}),orange);
    }
    put(low,loft([-.2,-.17,0,.17,.2].map((z,i): Ring=>({at:[s*TRACK.apart,.1,z],wide:.03,high:i%4 ? .05 : .03,square:2})),{around:12}),rubber);
    put(low,loft(Array.from({length:15},(_,i): Ring=>{ const t=i/14*2-1; return {at:[s*(TRACK.apart+.004),.232-.062*Math.max(0,Math.abs(t)-.62)**1.5*4.2,t*.292],wide:.084-(i%14 ? 0 : .012),high:i%14 ? .0085 : .004,square:2.4}; }),{around:16}),white);
  }
  object.add(weld(low));
  // The links lie in a loop, and go round as it rolls.
  const link=new THREE.Group();
  put(link,loft([[-.0195,.055,.0055],[-.016,.061,.0085],[.016,.061,.0085],[.0195,.055,.0055]].map(([z,wide,high]): Ring=>({at:[0,0,z!],wide:wide!,high:high!,square:2.6})),{around:8}),rubber);
  put(link,loft([[-.006,.05,.004],[0,.052,.009],[.006,.05,.004]].map(([z,wide,high]): Ring=>({at:[0,.009,z!],wide:wide!,high:high!,square:2.6})),{around:6}),rubber);
  const links=new THREE.InstancedMesh((weld(link).children[0] as THREE.Mesh).geometry,rubber,TRACK.links*2), one=new THREE.Object3D();
  links.receiveShadow=true;
  links.frustumCulled=false;
  object.add(links);
  const rolled=[NaN,NaN];
  function roll(which: number,gone: number) {
    if (Math.abs(rolled[which]!-gone)<.0004) return;
    rolled[which]=gone;
    for (let i=0;i<TRACK.links;i++) {
      let s=((i/TRACK.links*LOOP-gone)%LOOP+LOOP)%LOOP, y=0, z=0, lean=0;
      const straight=2*TRACK.long, bend=Math.PI*TRACK.round;
      if (s<straight) { z=TRACK.long-s; lean=Math.PI; }
      else if ((s-=straight)<bend) { const a=s/TRACK.round; z=-TRACK.long-TRACK.round*Math.sin(a); y=TRACK.round*(1-Math.cos(a)); lean=Math.PI-a; }
      else if ((s-=bend)<straight) { z=-TRACK.long+s; y=2*TRACK.round; }
      else { const a=(s-straight)/TRACK.round; z=TRACK.long+TRACK.round*Math.sin(a); y=TRACK.round*(1+Math.cos(a)); lean=-a; }
      one.position.set((which ? 1 : -1)*TRACK.apart,y+.014,z);
      one.rotation.set(-lean,0,0);
      one.updateMatrix();
      links.setMatrixAt(which*TRACK.links+i,one.matrix);
    }
    links.instanceMatrix.needsUpdate=true;
  }
  roll(0,0); roll(1,0);

  // ---- Its trunk ----
  const shell=new THREE.Group();
  put(shell,loft(rings([[.0,.12,.105],[.012,.158,.135],[.07,.2,.166],[.17,.224,.186],[.29,.23,.19],[.4,.221,.182],[.49,.198,.161],[.55,.16,.13],[.585,.11,.092],[.6,.07,.064]],2.35),{around:52,up:[0,0,1]}),white);
  // A stripe that somebody was proud of, and the seams above and below.
  for (const [y,w,d,look] of [[.118,.2145,.1785,orange],[.1005,.2095,.1745,rubber],[.1365,.2193,.1822,rubber],[.505,.1935,.157,rubber]] as const) {
    const high=look===orange ? .015 : .0026;
    put(shell,loft(rings([[y-high,w-.003,d-.003],[y-high,w+.0022,d+.0022],[y+high,w+.0052,d+.0045],[y+high,w,d]],2.35),{around:52,up:[0,0,1],open:true}),look);
  }
  // Vents, low on the front, and fins on its back, where the heat goes out.
  for (let i=0;i<5;i++) put(shell,loft([-.05,-.044,.044,.05].map((x,k): Ring=>({at:[x,.2+.018*i,.1875+.0018*i],wide:.0045,high:k%3 ? .0042 : .002,square:1.6})),{around:8}),rubber);
  for (let i=0;i<9;i++) put(shell,loft([[.19,.004],[.205,.014],[.4,.012],[.415,.004]].map(([y,deep]): Ring=>({at:[-.076+.019*i,y!,-.186],wide:.0032,high:deep!,square:1.7})),{up:[0,0,-1],around:8}),gray);
  for (const [x,y] of [[-.105,.17],[.105,.17],[-.105,.435],[.105,.435]] as const) put(shell,new THREE.SphereGeometry(.0085,12,8),pale,x,y,-.172);
  // Where it is plugged in at night. A cable goes from here to the small of its back.
  const coil=Array.from({length:70},(_,i)=>{ const t=i/69, a=t*2*Math.PI*9; return new V(.128+.018*Math.cos(a)*Math.min(1,t*8,8-8*t),.12+.2*t-.05*Math.sin(Math.PI*t),-.17-.022*Math.sin(Math.PI*t)+.018*Math.sin(a)*Math.min(1,t*8,8-8*t)); });
  put(shell,cord(coil,.0052,{steps:170,around:5}),rubber);
  // A belt loop on its left hip, for the wrench.
  put(shell,cord([new V(.212,.2,.085),new V(.246,.198,.092),new V(.246,.168,.092),new V(.212,.166,.085)],.006,{steps:12}),brass);
  const plate=picture(512,256,pen=>{
    pen.fillStyle="#e0b03e"; pen.fillRect(0,0,512,256); pen.strokeStyle="#26221c"; pen.lineWidth=10; pen.strokeRect(12,12,488,232);
    pen.fillStyle="#26221c"; pen.textAlign="center"; pen.font="800 92px system-ui,sans-serif"; pen.fillText("DO NOT",256,112); pen.fillText("ASK",256,206);
  });
  const sign=put(shell,new THREE.PlaneGeometry(.082,.041),new THREE.MeshStandardMaterial({map:plate,roughness:.6}),-.092,.374,.1868);
  sign.rotation.set(-.075,0,0);
  sign.castShadow=false;
  put(shell,new THREE.TorusGeometry(.021,.0045,10,28),pale,.088,.374,.1855).rotation.set(-.075,0,0);
  trunk.add(weld(shell));
  // One small lamp over its middle, which goes slowly brighter and darker, all day.
  const heart=new THREE.MeshBasicMaterial({color:0x8ff0e0,toneMapped:false});
  put(trunk,new THREE.CircleGeometry(.0185,24),heart,.088,.374,.1872).rotation.set(-.075,0,0);
  trunk.children.at(-1)!.castShadow=false;

  // ---- Its neck and its head ----
  const folds=new THREE.InstancedMesh(new THREE.TorusGeometry(.0485,.0125,8,24).rotateX(Math.PI/2),rubber,8);
  folds.receiveShadow=true;
  folds.frustumCulled=false;
  trunk.add(folds,head);
  const skull=new THREE.Group(), box=(z: number,wide: number,high: number)=>({at:[0,0,z] as [number, number, number],wide,high,square:3.1});
  put(skull,loft([box(-.118,.07,.045),box(-.114,.105,.068),box(-.095,.137,.089),box(-.04,.159,.103),box(.045,.166,.107),box(.092,.164,.105),box(.106,.156,.098)],{around:56}),white);
  // A rubber edge, all round the glass.
  const edge=Array.from({length:48},(_,i)=>{ const a=i/48*2*Math.PI, soft=(value: number)=>Math.sign(value)*Math.abs(value)**(1/3.1); return new V(.1475*soft(Math.cos(a)),.0905*soft(Math.sin(a)),.1075); });
  put(skull,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(edge,true),72,.0095,6,true),rubber);
  for (const s of [-1,1]) {
    put(skull,loft([[.155,.05],[.176,.052],[.186,.046],[.19,.03]].map(([x,wide]): Ring=>({at:[s*x!,-.004,-.012],wide:wide!,high:wide!})),{around:28}),gray);
    put(skull,loft([[.186,.027],[.196,.025],[.199,.014]].map(([x,wide]): Ring=>({at:[s*x!,-.004,-.012],wide:wide!,high:wide!})),{around:20}),orange);
  }
  // Slits for its voice, and a seam over the top.
  for (let i=-2;i<=2;i++) put(skull,loft([-.007,0,.007].map((z,k): Ring=>({at:[.017*i,-.1035,.062+z],wide:.0045,high:k===1 ? .003 : .001})),{around:8}),rubber);
  put(skull,cord(Array.from({length:13},(_,i)=>{ const a=(i/12-.5)*2.1; return new V(.1675*Math.sin(a)*1.02,.1085*Math.cos(a)**.42,-.04); }),.0022,{steps:40}),gray);
  head.add(weld(skull));
  const {look,uniforms}=glass(), pane=new THREE.PlaneGeometry(.272,.156,18,10), bulge=pane.attributes.position!;
  for (let i=0;i<bulge.count;i++) bulge.setZ(i,.0125*(1-(bulge.getX(i)/.15)**2)*(1-(bulge.getY(i)/.1)**2));
  pane.computeVertexNormals();
  const face=put(head,pane,look,0,0,.109);
  face.castShadow=false;
  // A brow that can come down. It does most of the talking.
  const brow=new THREE.Group();
  brow.position.set(0,.062,.02);
  put(brow,loft(Array.from({length:21},(_,i): Ring=>{ const a=(i/20-.5)*2.9; return {at:[.1705*Math.sin(a)/Math.max(.0001,Math.max(Math.abs(Math.sin(a)),.62))*.62*1.45,.052*Math.cos(a)**.5-.008,.098],wide:.005+(i%20 ? .001 : -.002),high:.034,square:2.2}; }),{around:12,up:[0,0,1]}),orange);
  head.add(brow);
  // A spring, with a ball on it that is always a little late.
  const spring=new THREE.Group(), wire=put(spring,cord(Array.from({length:60},(_,i)=>{ const a=i/59*2*Math.PI*6; return new V(.0085*Math.cos(a),.075*i/59,.0085*Math.sin(a)); }),.0019,{steps:130,around:4}),pale), knob=put(spring,new THREE.SphereGeometry(.0165,20,14),orange,0,.088,0);
  spring.position.set(.128,.088,-.045);
  head.add(spring);

  // ---- Its arms ----
  // All six fingers are the same two pieces.
  const inner=new THREE.Group(), outer=new THREE.Group();
  put(inner,loft([[-.006,.0095,.0095],[0,.0115,.0115],[.034,.0098,.0102],[.046,.0088,.0088]].map(([z,wide,high]): Ring=>({at:[0,0,z!],wide:wide!,high:high!,square:1.4})),{around:12}),pale);
  put(inner,loft([[-.0115,.0092],[.0115,.0092]].map(([k,wide]): Ring=>({at:[k!,0,.046],wide:wide!,high:wide!})),{around:12}),brass);
  put(outer,loft([[.004,.008,.0085],[.014,.0098,.0102],[.034,.0092,.0092],[.0435,.0062,.0062],[.046,.002,.002]].map(([z,wide,high]): Ring=>({at:[0,0,z!],wide:wide!,high:high!,square:1.2})),{around:12}),rubber);
  const [inners,outers]=[inner,outer].map(piece=>{
    const {geometry,material}=weld(piece).children[0] as THREE.Mesh, six=new THREE.InstancedMesh(geometry,material,6);
    six.receiveShadow=true;
    six.frustumCulled=false;
    trunk.add(six);
    return six;
  }) as [THREE.InstancedMesh, THREE.InstancedMesh];
  const arms=[-1,1].map(s=>{
    const upper=new THREE.Group(), fore=new THREE.Group(), wrist=new THREE.Group();
    trunk.add(upper);
    upper.position.set(s*SHOULDER.x,SHOULDER.y,SHOULDER.z);
    const joint=new THREE.Group();
    put(joint,new THREE.SphereGeometry(.056,24,18),gray);
    put(joint,loft([[.03,.045,.045],[.05,.049,.049],[.085,.046,.046],[.2,.036,.036],[.262,.034,.034],[.275,.027,.027]].map(([z,wide,high]): Ring=>({at:[0,0,z!],wide:wide!,high:high!,square:1.25})),{around:24}),white);
    put(joint,loft([[.09,.0475],[.112,.0462]].map(([z,wide]): Ring=>({at:[0,0,z!],wide:wide!,high:wide!,square:1.25})),{around:24}),orange);
    // An elbow with a pin through it.
    put(joint,loft([[-.036,.03],[-.033,.034],[.033,.034],[.036,.03]].map(([x,wide]): Ring=>({at:[x!,0,UPPER],wide:wide!,high:wide!})),{around:22}),gray);
    put(joint,loft([[-.041,.012],[.041,.012]].map(([x,wide]): Ring=>({at:[x!,0,UPPER],wide:wide!,high:wide!})),{around:14}),brass);
    upper.add(weld(joint),fore);
    fore.position.z=UPPER;
    const below=new THREE.Group();
    put(below,loft([[.022,.022,.024],[.045,.031,.033],[.1,.0375,.0385],[.18,.035,.035],[.24,.028,.028],[.252,.022,.022]].map(([z,wide,high]): Ring=>({at:[0,0,z!],wide:wide!,high:high!,square:1.3})),{around:24}),white);
    put(below,loft([[.247,.024],[.256,.0275],[.272,.0275],[.28,.022]].map(([z,wide]): Ring=>({at:[0,0,z!],wide:wide!,high:wide!})),{around:18}),rubber);
    // The rod that moves the hand.
    put(below,cord([new V(0,.036,.035),new V(0,.046,.11),new V(0,.034,.235)],.0058,{steps:14}),pale);
    fore.add(weld(below),wrist);
    wrist.position.z=FORE;
    const palm=new THREE.Group();
    put(palm,loft([[-.03,.017,.017],[-.018,.0225,.024],[.02,.037,.0265],[.05,.038,.025],[.058,.03,.019]].map(([z,wide,high]): Ring=>({at:[0,0,z!],wide:wide!,high:high!,square:1.9})),{around:20}),gray);
    wrist.add(weld(palm));
    // Two fingers above and a thumb below, each with two joints and a soft tip.
    const fingers=[[-.021,.02,1],[.021,.02,1],[0,-.02,-1]].map(([x,y,way])=>{
      const root=new THREE.Group(), tip=new THREE.Group();
      root.position.set(x!,y!,.05);
      tip.position.z=.046;
      root.add(tip); wrist.add(root);
      return {root,tip,way:way!};
    });
    const arm: Arm & { side: number }={side:s,to:new V(s*.3,.13,.16),turn:new Q(),grip:.05,points:0};
    return {arm,upper,fore,wrist,fingers};
  });
  // Its wrench. It hangs from the belt until there is something to point out with it.
  const wrench=new THREE.Group(), jaw=loft(Array.from({length:19},(_,i): Ring=>{ const a=-.75+i/18*(2*Math.PI-1.05); return {at:[.019*Math.sin(a),.019*Math.cos(a)+.2,0],wide:.0075+(i%18 ? 0 : -.001),high:.0065,square:1.8}; }),{around:10,up:[0,0,1]});
  put(wrench,loft([[0,.009],[.012,.0125],[.05,.0095],[.15,.0085],[.182,.013]].map(([y,wide]): Ring=>({at:[0,y!,0],wide:wide!,high:.0052,square:2})),{around:12,up:[0,0,1]}),pale);
  put(wrench,jaw,pale);
  put(wrench,mirrored(new THREE.TorusGeometry(.011,.0045,8,18)),pale,0,-.006,0);
  const spanner=weld(wrench);
  trunk.add(spanner);

  // ---- How it moves ----
  const from=new V(), way=new V(), pole=new V(), elbow=new V(), turn=new Q(), basis=new THREE.Matrix4(), x=new V(), y=new V(), z=new V(), bend=new V(), low3=new V(), high3=new V();
  /** Turn `part` so that its +z points along `ahead`, with its -y toward the outside of the elbow. */
  const aim=(part: THREE.Object3D,ahead: THREE.Vector3,out: THREE.Vector3,parent: THREE.Quaternion | null)=>{
    z.copy(ahead).normalize();
    x.crossVectors(y.copy(out).negate(),z).normalize();
    y.crossVectors(z,x);
    part.quaternion.setFromRotationMatrix(basis.makeBasis(x,y,z));
    if (parent) part.quaternion.premultiply(turn.copy(parent).invert());
  };
  function reach({arm,upper,fore,wrist,fingers}: typeof arms[number]) {
    from.copy(upper.position);
    way.copy(arm.to).sub(from);
    const far=THREE.MathUtils.clamp(way.length(),.12,UPPER+FORE-.004);
    way.normalize();
    // Its elbows go out and down, like anybody's.
    pole.set(arm.side*.72,-1,-.42).addScaledVector(way,-pole.dot(way)).normalize();
    pole.addScaledVector(way,-pole.dot(way)).normalize();
    const along=(UPPER**2+far**2-FORE**2)/(2*far), off=Math.sqrt(Math.max(0,UPPER**2-along**2));
    elbow.copy(way).multiplyScalar(along).addScaledVector(pole,off);
    bend.copy(way).multiplyScalar(far).sub(elbow);
    aim(upper,elbow,pole,null);
    aim(fore,bend,pole,upper.quaternion);
    wrist.quaternion.copy(upper.quaternion).multiply(fore.quaternion).invert().multiply(arm.turn);
    const wide=THREE.MathUtils.clamp(arm.grip/.088,0,1.25);
    fingers.forEach(({root,tip,way: up},i)=>{
      const one=THREE.MathUtils.lerp(-.06,.5,wide), two=.62, straight=i===1 ? arm.points : 0, curled=i===1 ? 0 : arm.points;
      // Up is a turn to the left around x, so a finger above opens with a smaller angle.
      root.rotation.x=-up*(one*(1-straight)*(1-curled)-.35*curled);
      tip.rotation.x=up*(two*(1-straight)*(1-curled)+1.75*curled);
    });
  }
  // Its shadow is that of its body and its arms. Nobody can tell a finger in it.
  for (const small of [spring,brow,spanner,...arms.map(({wrist})=>wrist)]) small.traverse(node=>{ node.castShadow=false; });
  let wobble=0, shake=0, wasYaw=0, wasPitch=0;
  return {object,trunk,head,arms: arms.map(({arm})=>arm),wrench:spanner,
    /** The end of the right hand, for a tool to be put in. */
    hand:arms[0]!.wrist,
    roll,
    /** How its face looks. `lid` above 0 is tired, and under 0 is not amused. */
    face({gaze,open,lid,brow: down,talk,read,time}: { gaze: [number, number]; open: [number, number]; lid: number; brow: number; talk: number; read: number; time: number }) {
      uniforms.gaze.value.set(...gaze); uniforms.open.value.set(...open);
      uniforms.lid.value=lid; uniforms.talk.value=talk; uniforms.read.value=read; uniforms.time.value=time;
      brow.rotation.x=.42*down;
      brow.position.y=.062-.012*down;
    },
    /** Put every joint where `arms`, `trunk`, and `look` say. */
    settle({yaw,pitch,tip,rise,dt,time}: { yaw: number; pitch: number; tip: number; rise: number; dt: number; time: number }) {
      heart.color.setHex(0x8ff0e0).multiplyScalar(.45+.4*(.5+.5*Math.sin(time*1.3)));
      head.position.set(.05*Math.sin(yaw)*(.3+Math.max(0,pitch)),HEAD+rise,.018+.045*Math.max(0,pitch)*Math.cos(yaw));
      head.rotation.set(pitch,yaw,tip,"YXZ");
      low3.set(0,-.1,-.018).applyEuler(head.rotation).add(head.position);
      for (let i=0;i<8;i++) {
        const t=i/7, u=1-t;
        // From straight up out of the shoulders to straight into the head.
        one.position.copy(NECK).multiplyScalar(u*u*u+3*u*u*t).add(high3.set(0,.045,0).multiplyScalar(3*u*u*t)).addScaledVector(low3,3*u*t*t+t*t*t).addScaledVector(high3.set(0,-.045,0).applyEuler(head.rotation),3*u*t*t);
        one.quaternion.identity().slerp(head.quaternion,t);
        one.scale.set(1.1-.16*Math.sin(Math.PI*t),1,1.1-.16*Math.sin(Math.PI*t));
        one.updateMatrix();
        folds.setMatrixAt(i,one.matrix);
      }
      one.scale.setScalar(1);
      folds.instanceMatrix.needsUpdate=true;
      arms.forEach(reach);
      trunk.updateWorldMatrix(true,true);
      const back=basis.copy(trunk.matrixWorld).invert();
      arms.forEach(({fingers},hand)=>fingers.forEach(({root,tip},i)=>{
        inners.setMatrixAt(3*hand+i,one.matrix.multiplyMatrices(back,root.matrixWorld));
        outers.setMatrixAt(3*hand+i,one.matrix.multiplyMatrices(back,tip.matrixWorld));
      }));
      inners.instanceMatrix.needsUpdate=outers.instanceMatrix.needsUpdate=true;
      // The ball on its spring stays behind whenever the head moves.
      const jolt=((yaw-wasYaw)*1.6+(pitch-wasPitch))/Math.max(dt,.004);
      wasYaw=yaw; wasPitch=pitch;
      shake+=(-wobble*330-shake*5.5-jolt*2.2)*Math.min(dt,.03);
      wobble=THREE.MathUtils.clamp(wobble+shake*Math.min(dt,.03),-.55,.55);
      spring.rotation.set(wobble*.5,0,wobble);
      wire.scale.y=1-.12*Math.abs(wobble); knob.position.y=.088*(1-.12*Math.abs(wobble));
    }};
}
export type RobotBody=ReturnType<typeof robotBody>;
