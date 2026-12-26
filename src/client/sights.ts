// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Look at something, and its name appears, with one line about it: under the
// mouse, at the tip of a finger, or by facing it for a moment. The server has
// the words, and only says those that this player may know: see `looks.rt`.
import * as THREE from "three";
import type { ToPlayer, ToTrail } from "./api.ts";
import { $ } from "./dom.ts";

/** Something to look at: where it stands, and how tall and wide it is, in meters. */
export interface Sight {
  /** What the server calls it. */
  what: string;
  x: number;
  y: number;
  z: number;
  tall: number;
  wide: number;
  /** 0 for a thing or a creature. What grows everywhere, 1, comes after those, and a bush, .1, only after what is as near. A whole place, 2, comes last. A room comes after its own walls. */
  rank: number;
}

type Point=readonly [x: number, y: number];
/** How near the camera nothing has a name, in meters. */
const LENS=1.6;

/** Of all these, the one that is drawn at a point on the screen. `spread` is how many pixels beside it still count. */
export function sightAt([px,py]: Point,sights: Sight[],camera: THREE.PerspectiveCamera,width: number,height: number,spread: number): Sight | null {
  const foot=new THREE.Vector3(), head=new THREE.Vector3(), lens=height/2/Math.tan(THREE.MathUtils.degToRad(camera.fov)/2);
  const onScreen=(at: THREE.Vector3)=>{ at.project(camera); return at.z<1 ? [(at.x+1)/2*width,(1-at.y)/2*height] as const : null; };
  let best: Sight | null=null, least=Infinity;
  for (const one of sights) {
    foot.set(one.x,one.y,one.z);
    const away=foot.distanceTo(camera.position), slope=Math.abs(camera.position.y-one.y)/away;
    // What is right in front of the lens is drawn as a mist, to see past it.
    if (away<LENS+Math.min(.5,one.wide/2)) continue;
    const low=onScreen(foot), high=onScreen(head.set(one.x,one.y+one.tall,one.z));
    if (!low || !high) continue;
    // It stands on a round piece of ground, which is as flat on the screen as the ground is.
    const half=one.wide/2*lens/away, flat=half*slope, beside=Math.abs(px-(low[0]+high[0])/2)/(half+spread);
    if (beside>1 || py<Math.min(high[1],low[1]-flat)-spread || py>low[1]+flat+spread) continue;
    // What is close, and what the point is in the middle of.
    const far=away*(1+2*beside)*4**one.rank;
    if (far<least) { least=far; best=one; }
  }
  return best;
}

/** Of all these, the one that somebody at `from` has in front of them. */
export function sightAhead(from: { x: number; z: number },yaw: number,sights: Sight[]): Sight | null {
  let best: Sight | null=null, least=Infinity;
  for (const one of sights) {
    const dx=one.x-from.x, dz=one.z-from.z, away=Math.hypot(dx,dz), near=one.rank ? 2.4 : 7+one.wide/2;
    if (one.rank>1 || away>near || away<.3) continue;
    const ahead=-(dx*Math.sin(yaw)+dz*Math.cos(yaw)), beside=Math.abs(dz*Math.sin(yaw)-dx*Math.cos(yaw));
    if (ahead<=0 || beside>one.wide/2+.18*ahead) continue;
    const far=Math.max(0,away-one.wide/2)+6*one.rank;
    if (far<least) { least=far; best=one; }
  }
  return best;
}

/** How long, in milliseconds, the mouse rests on something, and how long somebody faces it, before that counts as looking. */
const REST=280, FACED=1200;
/** How long a name stays, and how soon the same thing may be named again to somebody who only happens to face it. */
const STAYS=6000, AGAIN=120000;
/** Something may have a name later, or a better one. */
const ASK_AGAIN=4000;

interface Tools {
  canvas: HTMLCanvasElement;
  send(message: ToTrail): void;
  /** What there is near the player, and where it is on the screen. */
  sights(): Sight[];
  /** What a world wants to name by itself, once. */
  names(): string | null;
  at(point: Point,sights: Sight[],spread: number): Sight | null;
}

export function setupSights({canvas,send,sights,names,at}: Tools) {
  /** Names that the server has said, in the world that the player is in. */
  const known=new Map<string, { name: string; line: string; more: boolean }>();
  const asked=new Map<string, number>(), named=new Map<string, number>();
  let world="", now=0, looked=0;
  /** Where the mouse is, since when, and whether a finger or a click has just asked. */
  let mouse: { at: Point; since: number } | null=null, tap: Point | null=null, down: { at: Point; when: number } | null=null;
  let faced: { what: string; since: number } | null=null;
  /** What the player looks at now, and until when: with the mouse at rest on it, by a tap, or only because it is in front of them. */
  type How="rests" | "taps" | "faces";
  let looking: { what: string; until: number; how: How } | null=null;
  /** What a world would like to name, as soon as nothing else is up, and since when. */
  let wants: { what: string; since: number } | null=null;
  /** What was told at the edge of the screen a moment ago. */
  let told={text:"",when:-Infinity};

  const spot=(event: PointerEvent): Point=>{ const box=canvas.getBoundingClientRect(); return [event.clientX-box.left,event.clientY-box.top]; };
  canvas.addEventListener("pointermove",event=>{
    if (event.pointerType!=="mouse") return;
    // Whoever drags is turning round.
    if (event.buttons) { mouse=null; return; }
    const point=spot(event);
    if (!mouse || Math.hypot(point[0]-mouse.at[0],point[1]-mouse.at[1])>3) mouse={at:point,since:performance.now()};
  });
  canvas.addEventListener("pointerleave",()=>{ mouse=null; });
  canvas.addEventListener("pointerdown",event=>{ down={at:spot(event),when:performance.now()}; });
  canvas.addEventListener("pointerup",event=>{
    const point=spot(event);
    if (down && performance.now()-down.when<400 && Math.hypot(point[0]-down.at[0],point[1]-down.at[1])<9) tap=point;
    down=null;
  });

  function look(what: string,how: How) {
    looking={what,until:now+STAYS,how};
    named.set(what,now);
    // What was true of it some time ago may be wrong by now.
    if (known.get(what)?.more && stale(what)) known.delete(what);
    ask(what);
  }
  const stale=(what: string)=>now-(asked.get(what) ?? -Infinity)>=ASK_AGAIN;
  function ask(what: string) {
    if (known.get(what)?.more===false || !stale(what)) return;
    asked.set(what,now);
    send({type:"look",what});
  }

  function draw() {
    const words=looking && known.get(looking.what), box=$("sight");
    box.hidden=!words;
    if (!words) return;
    const [name,line]=box.children as unknown as [HTMLElement, HTMLElement];
    // If the same words are at the edge of the screen, once is enough.
    const text=words.line===told.text && now-told.when<9000 ? "" : words.line;
    if (name.textContent!==words.name) name.textContent=words.name;
    if (line.textContent!==text) line.textContent=text;
  }

  return {
    /** Call for each frame. `careful` is whether the player has something better to look at, and `reading` whether a message is up.
     *  With `once`, nothing that somebody only faces is named to them again. */
    tick(time: number,place: string,from: { x: number; z: number },yaw: number,careful: boolean,reading: boolean,once=false) {
      now=time;
      if (place!==world) { world=place; known.clear(); asked.clear(); named.clear(); looking=faced=null; }
      const next=names();
      if (next) wants={what:next,since:now};
      if (careful) { looking=faced=tap=null; return draw(); }
      if (wants && now-wants.since>STAYS) wants=null;
      if (wants && !reading && looking?.how!=="rests") { look(wants.what,"faces"); wants=null; }
      if (tap || now-looked>200) {
        looked=now;
        const all=sights();
        // What only the dark shows is gone as soon as there is light.
        if (looking?.what==="arrow" && !all.some(one=>one.what==="arrow")) looking=null;
        if (tap) {
          const one=at(tap,all,26);
          tap=null;
          looking=null;
          if (one) look(one.what,"taps");
        } else if (mouse && now-mouse.since>REST) {
          const one=at(mouse.at,all,5);
          if (one) { if (looking?.what!==one.what || looking.how!=="rests") look(one.what,"rests"); else { looking.until=now+STAYS; ask(one.what); } }
          else if (looking?.how==="rests") looking=null;
        }
        const ahead=sightAhead(from,yaw,all)?.what;
        if (faced?.what!==ahead) faced=ahead ? {what:ahead,since:now} : null;
        if (!looking && !reading && faced && now-faced.since>FACED && (once ? !named.has(faced.what) : now-(named.get(faced.what) ?? -Infinity)>AGAIN)) look(faced.what,"faces");
      }
      if (looking && (now>looking.until || (reading && looking.how==="faces"))) looking=null;
      draw();
    },
    hear(message: ToPlayer) {
      if (message.type==="name") known.set(message.what,message);
      if (message.type==="tale") told={text:message.text,when:performance.now()};
    },
    clear() { looking=faced=tap=null; draw(); },
  };
}
