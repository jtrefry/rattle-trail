// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// What a bite, a burn, a chill and a cough do to a body, how a medicine looks
// on it, and two people while one of them treats the other. The rules are in
// `server/src/game/health.rt`. Each trouble has a pose of its own and
// something in the air around it, so nobody needs its color, or a sway.
import * as THREE from "three";
import type { Actor } from "./actor.ts";
import type { Hiker, Look, Trouble } from "./api.ts";
import { trailTime } from "./clock.ts";
import { inHand, putOn } from "./dressings.ts";
import { hang, lean, pinned, reach, relax, whereIs } from "./limbs.ts";
import { approach } from "./motion.ts";
import type { Puffs } from "./puffs.ts";
import type { Noise } from "./body-audio.ts";
import { underfoot } from "./worlds/painter.ts";

const V=THREE.Vector3;
/** One cough is three. When each begins, in seconds. */
export const COUGHS=[0,.42,.98];
const COUGHING=1.7;
/** How long somebody holds a vial, in milliseconds. Whoever drank the Frost Tonic is busy for longer. */
const SIPPING=1800;
/** How near a helper steps to whom they help, in meters. */
const CLOSE=.62;
/** Seconds between two breaths in the cold. Whoever is chilled breathes faster. */
export const BREATH=3.4;

/** How much of each thing a body shows now, on its way to how much it should. */
export interface Feels {
  chill: number; burn: number; cough: number; bite: number;
  salve: number;
  /** What the arms are doing, each from 0 to 1. */
  hug: number; shade: number; chest: number; leg: number; care: number;
  mouth: THREE.Object3D; temple: THREE.Object3D;
  props: Map<string, THREE.Object3D>;
  held: { what: string; object: THREE.Object3D } | null;
  next: Partial<Record<"breath" | "sweat" | "haze" | "leaf" | "teeth" | "wrap", number>>;
  coughed: number;
  /** The troubles they had when they were last drawn. */
  had: Trouble[];
  hack: number;
}

/** A hiker as they are seen, with whatever the page knows of them. */
export type Patient=Pick<Hiker, "id" | "x" | "z"> & Partial<Omit<Hiker, "look">> & { look?: Look | null; self?: boolean };

function feel(actor: Actor): Feels {
  const mouth=new THREE.Object3D(), temple=new THREE.Object3D(), brow=pinned(actor,"LEye");
  mouth.position.set(0,brow.y-.07,brow.z+.055);
  temple.position.set(0,brow.y+.045,brow.z-.01);
  hang(actor,"Head",mouth);
  hang(actor,"Head",temple);
  return {chill:0,burn:0,cough:0,bite:0,salve:0,hug:0,shade:0,chest:0,leg:0,care:0,mouth,temple,props:new Map(),held:null,next:{},coughed:0,had:[],hack:COUGHS.length};
}

/** How bad it still is: a trouble that is nearly over can still be seen. */
const share=(person: Patient,kind: Trouble)=>{
  const ail=person.health?.ails.find(one=>one.kind===kind);
  return ail ? .4+.6*ail.left : 0;
};

export type Troubles=ReturnType<typeof createTroubles>;

/** `noise` is for what is heard from a place. */
export function createTroubles(puffs: Puffs,still: boolean,noise: (what: Noise,at: THREE.Vector3,person: Patient) => void) {
  const spot=new V(), way=new V();
  const random=(size: number)=>(Math.random()-.5)*2*size;

  /** Say when something may happen again. Reduced motion has the same puffs, only slower. */
  function due(feels: Feels,what: keyof Feels["next"],time: number,every: number) {
    if (time<(feels.next[what] ?? 0)) return false;
    feels.next[what]=time+every*(.8+.4*Math.random())*(still ? 1.5 : 1);
    return true;
  }

  function dress(actor: Actor,feels: Feels,person: Patient) {
    const wanted=new Set((person.health?.worn ?? []).filter(what=>what!=="salve"));
    for (const what of wanted) if (!feels.props.has(what)) {
      const object=putOn(actor,what);
      if (object) feels.props.set(what,object);
    }
    for (const [what,object] of feels.props) if (!wanted.has(what)) {
      object.removeFromParent();
      feels.props.delete(what);
    }
  }

  /** A hand of the body goes to a place that is seen from the body. */
  const hand=(actor: Actor,side: "L" | "R",at: THREE.Vector3,along: [number, number, number],palm: [number, number, number],much: number,curl=.2,elbow?: [number, number, number])=>
    reach(actor,side,at,{along,palm,curl,...(elbow && {elbow})},much);

  /** One person puts a medicine on another, or on themselves. */
  function tend(actor: Actor,person: Patient,other: Actor | null,feels: Feels,time: number) {
    const care=person.health!.care!, much=feels.care, turn=still ? .8 : time*4.6, own=care.whom===person.id, whom=own ? actor : other;
    if (!whom?.bones) return;
    /** Where a bone of the patient is, as seen from whoever helps. */
    const on=(name: string)=>{
      const bone=whom.bones!.get(name);
      return bone ? actor.group.worldToLocal(bone.getWorldPosition(new V())) : new V(0,1.2,.5);
    };
    const circle=(size: number,side=1)=>new V(Math.cos(turn)*size*side,Math.sin(turn)*size,0);
    if (care.what==="antivenom") {
      const leg=on("R_Calf").lerp(on("R_Foot"),.36);
      if (own) {
        lean(actor,"Spine1",.5*much,-.18*much);
        lean(actor,"Neck",.25*much);
      } else lean(actor,"Neck",.3*much);
      const round=new V(Math.sin(turn)*.085,.02*Math.sin(turn*.5),Math.cos(turn)*.085);
      hand(actor,"R",leg.clone().add(round).add(new V(-.02,.02,-.06)),[.3,-.45,.8],[.8,.3,.1],much,.8);
      hand(actor,"L",leg.clone().sub(round).add(new V(.05,.03,-.05)),[-.3,-.5,.8],[-.8,.3,.1],much,.55);
    } else if (care.what==="salve") {
      const face=on("LEye").lerp(on("REye"),.5).add(new V(0,-.05,0));
      if (own) {
        lean(actor,"Neck",.12*much);
        hand(actor,"R",face.clone().add(new V(-.085,-.075,.085)).add(circle(.014)),[.18,.9,-.1],[.75,.05,-.7],much,.12,[-.7,-.8,.35]);
        hand(actor,"L",face.clone().add(new V(.085,-.075,.085)).add(circle(.014,-1)),[-.18,.9,-.1],[-.75,.05,-.7],much,.12,[.7,-.8,.35]);
      } else {
        const back=new V(0,0,-.17);
        hand(actor,"R",face.clone().add(back).add(new V(-.055,-.055,0)).add(circle(.02)),[.12,.72,.7],[.2,-.5,.8],much,.12);
        hand(actor,"L",on("R_UpperArm").add(new V(.02,.03,-.13)),[-.1,.5,.86],[0,-.95,.2],much,.12);
      }
    } else if (care.what==="wrap") {
      const neck=on("Neck");
      if (own) {
        const round=still ? .5 : .5+.5*Math.sin(turn*.7);
        hand(actor,"R",neck.clone().add(new V(-.13+.10*round,-.05,.135)),[.8,.35,.1],[.1,.2,-1],much,.75);
        hand(actor,"L",neck.clone().add(new V(.13-.10*round,-.07,.145)),[-.8,.35,.1],[-.1,.2,-1],much,.75);
      } else {
        const round=still ? 0 : .05*Math.sin(turn*.8);
        hand(actor,"R",neck.clone().add(new V(-.13,.01+round,-.10)),[.35,.3,.9],[.6,-.7,0],much,.6);
        hand(actor,"L",neck.clone().add(new V(.13,.01-round,-.10)),[-.35,.3,.9],[-.6,-.7,0],much,.6);
      }
    } else {
      const mouth=on("LMouthBottom").lerp(on("RMouthBottom"),.5), near=still ? 0 : .015*Math.sin(turn*.5);
      if (own) {
        lean(actor,"Spine2",-.10*much);
        hand(actor,"R",mouth.clone().add(new V(-.055,-.115,.10+near)),[.45,.85,.05],[.25,.1,-1],much,.45,[-.8,-.8,.3]);
        hand(actor,"L",on("Spine2").add(new V(.07,.0,.20)),[-.95,.25,0],[0,0,-1],much,.1);
      } else {
        hand(actor,"R",mouth.clone().add(new V(-.05,-.105,-.14-near)),[.35,.75,.55],[.2,-.2,1],much,.45);
        hand(actor,"L",on("R_UpperArm").add(new V(.02,.03,-.13)),[-.1,.5,.86],[0,-.95,.2],much,.12);
      }
      feels.next.leaf ??=0;
      if (due(feels,"leaf",time,.22)) {
        whom.feels!.mouth.getWorldPosition(spot).add(way.set(random(.06),-.05+random(.03),random(.06)));
        puffs.emit({shape:"leaf",at:spot,way:way.set(random(.12),.22,random(.12)),size:.035,color:0x9fdc7a,alpha:.95,lasts:1.1});
      }
    }
  }

  /** The hand that holds the medicine shows it. */
  function hold(actor: Actor,feels: Feels,what: string | null) {
    if (feels.held?.what===what) return;
    feels.held?.object.removeFromParent();
    feels.held=null;
    const palm=actor.bones?.get("R_Hand");
    if (!what || !palm) return;
    const object=inHand(what);
    object.position.set(.085,.035,0);
    object.rotation.set(0,0,what==="salve" ? 0 : -.25);
    palm.add(object);
    feels.held={what,object};
  }

  return {
    /** Before the animation takes its next step. */
    relax,
    /** Whoever is cold, burned, coughing, helping, or helped has no hand for a staff. It waits on the pack. */
    emptied<P extends Patient>(person: P,treated: boolean): P {
      const {health,kit}=person;
      const sip=health?.sip && health.sip.id!=="last" && trailTime()-health.sip.at<(health.sip.id==="frost" ? 1e4 : SIPPING);
      if (!kit || !(treated || health?.care || health?.ails.some(one=>one.kind!=="bite") || sip)) return person;
      return {...person,kit:{...kit,hand:"empty"}};
    },
    /** Whether they kneel to reach a leg. */
    kneels:(person: Patient)=>person.health?.care?.what==="antivenom",
    /** Whom they look at while one of them treats the other, and how far to step toward them. */
    faces(person: Patient,people: Patient[]) {
      const care=person.health?.care;
      const other=care && care.whom!==person.id ? people.find(one=>one.id===care.whom) : people.find(one=>one.id!==person.id && one.health?.care?.whom===person.id);
      if (!other) return null;
      const away=Math.hypot(other.x-person.x,other.z-person.z);
      return {x:other.x,z:other.z,step:care && care.whom!==person.id ? Math.max(0,away-CLOSE) : 0};
    },
    /** Lay everything over the animation. `other` is the patient, if it is somebody else, `treated` is when somebody else is at work on this body, and `eyes` is where this body's own player looks from. */
    pose(actor: Actor,person: Patient,other: Actor | null,treated: boolean,dt: number,time: number,eyes: THREE.Camera | null) {
      if (!actor.bones?.size || !actor.marks) return;
      const now=trailTime(), health=person.health, air=underfoot.chill(person.x,person.z);
      if (!actor.feels) {
        // Bites are counted apart, so somebody who is only bitten has no other record. Whoever is only cold can see their breath.
        if (!health && !person.bites && !air) return;
        actor.feels=feel(actor);
      }
      const feels=actor.feels, marks=actor.marks, down=Boolean(actor.fallen);
      const ease=(name: "chill" | "burn" | "cough" | "bite" | "salve" | "hug" | "shade" | "chest" | "leg" | "care",to: number,quick=.25)=>{ feels[name]=approach(feels[name],to,dt,quick); if (feels[name]<.002 && !to) feels[name]=0; return feels[name]; };
      const chill=ease("chill",share(person,"chill"),.6), burn=ease("burn",share(person,"burn"),.6), cough=ease("cough",share(person,"cough")), bite=ease("bite",Math.min(2,person.bites ?? 0));
      marks.frost.value=chill;
      marks.burn.value=burn;
      marks.salve.value=ease("salve",health?.worn.includes("salve") ? 1 : 0,.5);
      marks.bitten.value.set(Math.min(1,bite),Math.max(0,bite-1));
      dress(actor,feels,person);

      const care=health?.care && now<health.care.until ? health.care : null, caring=ease("care",care && !down ? 1 : 0,.12);
      if (actor.tool && care) actor.tool.visible=false;
      else if (actor.tool) actor.tool.visible=true;
      hold(actor,feels,care && !down ? care.what : null);
      if (down) return;

      // ---- Which arms are free, and what they do ----
      const busy=person.kit?.busy ? person.kit.busy>now : false;
      // A burning lamp and an open sunshade are always in the left hand.
      const lit=person.gear?.some(one=>one.on && (one.id==="lamp" || one.id==="sunshade"));
      // A patient keeps their arms out of the way.
      const right=!care && !treated && !busy && !person.line && !person.carrying && !actor.tool && !actor.heldPick?.visible, left=!care && !treated && !busy && !person.line && !person.carrying && !actor.torch?.visible && !lit;
      const swims=person.water==="swim", stride=actor.stride ?? 0, run=stride*(actor.sprint ?? 0), afoot=!person.jumping && !swims && !treated;
      const burst=health?.coughedAt ? (now-health.coughedAt)/1000 : Infinity, hacking=burst>=0 && burst<COUGHING;
      const hug=ease("hug",afoot && chill && !hacking ? 1-.45*run : 0,.18);
      const shade=ease("shade",afoot && burn && !hacking && !(chill && !right) ? 1-.75*run : 0,.18);
      const chest=ease("chest",cough && afoot && !hacking && !chill ? .9-.6*stride : 0,.2);
      const leg=ease("leg",bite && afoot && !hacking && !chill && !burn && !cough && (actor.crouch ?? 0)<.2 ? 1-.3*stride-.7*run : 0,.22);

      // ---- The body ----
      if (bite) {
        // A bitten leg is spared at every step, and held all the way, except by somebody who runs.
        const spare=whereIs(actor,"L_Foot")!.z-whereIs(actor,"R_Foot")!.z, sore=Math.min(1.3,bite);
        lean(actor,"Spine1",.42*leg*sore+.05*sore,0,stride*sore*(.07+.36*THREE.MathUtils.clamp(-spare,0,.45)));
        lean(actor,"Neck",-.20*leg*sore);
      }
      if (chill) {
        const fit=still ? 0 : (.55+.45*Math.sin(time*1.9+actor.group.id))*chill, fast=Math.sin(time*67), slow=Math.sin(time*53+1);
        lean(actor,"Spine1",.21*chill);
        lean(actor,"Spine2",.02*chill+.012*fit*fast,.020*fit*slow,.016*fit*fast);
        lean(actor,"Neck",.10*chill+.02*fit*slow,.035*fit*fast);
        for (const side of ["L","R"]) lean(actor,side+"_Clavicle",0,0,(side==="L" ? 1 : -1)*(.07*chill+.02*fit*slow));
      }
      if (burn) {
        lean(actor,"Neck",.16*burn);
        lean(actor,"Head",.10*burn);
      }
      if (cough) lean(actor,"Spine1",.09*cough);
      let hack=0;
      if (hacking) {
        // Three jerks, or one long bow for whoever wants less motion.
        for (const at of COUGHS) { const t=burst-at; if (t>=0 && t<.55) hack=Math.max(hack,Math.min(1,t/.06)*(1-THREE.MathUtils.smoothstep(t,.12,.55))); }
        const bow=Math.min(1,burst/.15)*(1-THREE.MathUtils.smoothstep(burst,1.3,COUGHING));
        const bent=still ? bow*.8 : bow*.45+hack*.55;
        lean(actor,"Spine",.10*bent);
        lean(actor,"Spine1",.32*bent);
        lean(actor,"Neck",.28*bent);
        if (left || right) {
          const side=right ? "R" : "L", out=right ? -1 : 1, mouth=actor.group.worldToLocal(feels.mouth.getWorldPosition(new V()));
          hand(actor,side,mouth.add(new V(.075*out,-.075,.055)),[-.72*out,.62,-.05],[-.1*out,.05,-1],bow,1,[.9*out,-.75,.3]);
        }
      }

      // ---- The arms ----
      const shake=still ? 0 : .006*chill*Math.sin(time*61);
      if (hug) {
        // Each hand rubs the other arm.
        const rub=still ? 0 : .028*Math.sin(time*7)*(1-.5*stride);
        for (const side of ["L","R"] as const) {
          if (!(side==="L" ? left : right)) continue;
          const out=side==="L" ? 1 : -1, there=whereIs(actor,side==="L" ? "R_UpperArm" : "L_UpperArm")!, high=side==="L" ? .0 : -.055;
          const at=there.add(new V(out*.055,-.135+high+rub*out+shake,side==="L" ? .135 : .165));
          hand(actor,side,at,[-out*.93,.26,-.30],[-out*.15,.1,-1],hug,.3,[out*.55,-1,.55]);
        }
      }
      if (shade && (right || left)) {
        const side=right ? "R" : "L", out=right ? -1 : 1, brow=actor.group.worldToLocal(feels.temple.getWorldPosition(new V()));
        hand(actor,side,brow.add(new V(out*.135,-.005+shake,.045)),[-out*.95,.17,.26],[0,-.96,-.25],shade,.06,[out*1.2,-.45,.35]);
      }
      if (chest && (left || right)) {
        // The left hand, unless it has something to hold.
        const out=left ? 1 : -1;
        hand(actor,left ? "L" : "R",whereIs(actor,"Spine2")!.add(new V(.075*out,.05,.19)),[-.93*out,.32,.05],[0,.05,-1],chest,.12);
      }
      if (leg && right) {
        const knee=whereIs(actor,"R_Calf")!.lerp(whereIs(actor,"R_Thigh")!,.34);
        hand(actor,"R",knee.add(new V(-.03,.055,.10)),[.25,-.8,.45],[.1,-.35,-.9],leg*Math.min(1,bite),.35,[-1,-.1,-.5]);
      } else if (leg && left) {
        // The other hand has the staff to lean on.
        const thigh=whereIs(actor,"R_Calf")!.lerp(whereIs(actor,"R_Thigh")!,.42);
        hand(actor,"L",thigh.add(new V(.045,.05,.17)),[-.55,-.78,.1],[0,-.25,-1],leg*Math.min(1,bite),.3,[1,-.2,.5]);
      }
      if (caring && health?.care) tend(actor,person,other,feels,time);

      // ---- What is in the air ----
      const mouth=feels.mouth.getWorldPosition(new V()), ahead=new V(0,0,1).applyQuaternion(actor.group.quaternion);
      const own=person.self && eyes;
      if (own) {
        // Through the player's own eyes the head is not where the animation has it.
        ahead.set(0,0,-1).applyQuaternion(eyes.quaternion);
        mouth.copy(eyes.position).addScaledVector(ahead,.34).add(way.set(0,-.17,0));
      }
      const scale=own ? .55 : 1;
      const has=health?.ails.map(one=>one.kind) ?? [];
      if (feels.had.some(one=>!has.includes(one)) && health) {
        // It is over: one long breath out, and everything lets go.
        noise("better",mouth,person);
        for (let i=0;i<9;i++) puffs.emit({shape:"breath",at:mouth,way:way.copy(ahead).multiplyScalar(.25+.5*Math.random()).add(new V(random(.12),.16+random(.08),random(.12))),size:.09*scale,grows:3.4,color:0xfff4e2,alpha:.38,lasts:1.5});
      }
      feels.had=has;
      if (chill && person.self && due(feels,"teeth",time,3.4)) noise("teeth",mouth,person);
      if (care && due(feels,"wrap",time,.75)) noise("wrap",mouth,person);
      if ((chill || air>.1) && due(feels,"breath",time,chill ? 1.9 : BREATH)) for (let i=0;i<7;i++) {
        const t=i/7;
        puffs.emit({shape:"breath",at:mouth.clone().addScaledVector(ahead,.03+.05*t),
          way:way.copy(ahead).multiplyScalar(.62-.3*t).add(new V(random(.09),.10+random(.05),random(.09))),size:(.075+.03*Math.random())*scale,grows:4.2,color:0xeaf4ff,alpha:.31*(chill ? .5+.5*chill : .85*air),lasts:1.5+.5*t});
      }
      if (burn && due(feels,"sweat",time,.34)) {
        const side=random(1);
        feels.temple.getWorldPosition(spot);
        if (own) spot.copy(mouth).add(way.set(0,.30,0));
        spot.add(way.set(side*.085*(own ? 2 : 1),random(.02),.0).applyQuaternion(actor.group.quaternion)).addScaledVector(ahead,.045);
        puffs.emit({shape:"drop",at:spot,way:way.set(side*.32,.42,0).applyQuaternion(actor.group.quaternion).addScaledVector(ahead,.10),falls:2.4,size:.034*scale,color:0xbfe9ff,alpha:.95,lasts:.85});
      }
      if (cough && !hacking && due(feels,"haze",time,.42)) {
        puffs.emit({shape:Math.random()<.35 ? "spore" : "breath",at:mouth.clone().addScaledVector(ahead,.12),
          way:way.copy(ahead).multiplyScalar(.16).add(new V(random(.10),.12,random(.10))),size:.085*scale,grows:2.1,color:0x9ccb5a,alpha:.42,lasts:2.2});
      }
      if (health?.coughedAt && health.coughedAt!==feels.coughed) { feels.coughed=health.coughedAt; feels.hack=burst<COUGHING ? 0 : COUGHS.length; if (burst<COUGHS[1]!) noise("cough",mouth,person); }
      while (feels.hack<COUGHS.length && burst>=COUGHS[feels.hack]!) {
        feels.hack++;
        for (let i=0;i<13;i++) {
          const seed=i%3!==0;
          puffs.emit({shape:seed ? "spore" : "breath",at:mouth.clone().addScaledVector(ahead,.05),
            way:way.copy(ahead).multiplyScalar(.7+1.1*Math.random()).add(new V(random(.5),.12+random(.32),random(.5))),size:(seed ? .026+.022*Math.random() : .12)*scale,grows:seed ? 1.4 : 3.4,
            color:seed ? 0xb7e069 : 0x86b84c,alpha:seed ? .95 : .42,lasts:1+.7*Math.random()});
        }
      }
      actor.hacking=still ? 0 : hack;
    },
  };
}
