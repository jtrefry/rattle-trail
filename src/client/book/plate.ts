// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The plate in the book that turns: one of the player's own snakes, or one that
// bit them, drawn in ink as they look. It turns by itself, by a finger or the
// mouse, and by the arrow keys. All that pages share one, since a browser has
// only so many canvases to draw a world on.
import { make } from "../dom.ts";
import { drawOn } from "../draw-on.ts";
import type { Traits } from "../snake-skin.ts";
import { snakeLookKey, snakeQuality } from "../snake.ts";
import { journalWorker } from "../workers.ts";
import type { Answer, Ask } from "./easel-worker.ts";
import type { Seen } from "./easel.ts";
import { FRONT } from "./sit.ts";

/** How long a snake takes to turn once by itself, in seconds, and how long it stays where somebody turned it. */
const ONCE=40, STAYS=5;
/** The time between two drawings, in milliseconds. A hand is not faster, and the game goes on behind the book. */
const EACH=90;
const TURNS: Partial<Record<string, [number, number]>>={ArrowLeft:[-.2,0],ArrowRight:[.2,0],ArrowUp:[0,.12],ArrowDown:[0,-.12]};

/** Somebody with a pencil: a worker, or on an old browser the page itself, which then draws only when it is asked to. */
async function hire(paper: HTMLCanvasElement,hear: (answer: Answer) => void): Promise<{ ask(ask: Ask): void; quick: boolean }> {
  if ("transferControlToOffscreen" in paper) {
    const worker=journalWorker("snakes"), sheet=paper.transferControlToOffscreen();
    worker.onmessage=({data}: MessageEvent<Answer>)=>hear(data);
    worker.onerror=()=>hear({trouble:-1});
    worker.postMessage({paper:sheet} satisfies Ask,[sheet]);
    return {ask:ask=>worker.postMessage(ask),quick:true};
  }
  const {createEasel}=await import("./easel.ts"), easel=createEasel(paper);
  return {quick:false,ask(ask) {
    if ("look" in ask) easel.seat(ask.look,ask.light).then(sits=>{ if (sits) hear({ready:ask.ticket}); },()=>hear({trouble:ask.ticket}));
    else if ("seen" in ask) { easel.draw(ask.seen); hear({drawn:true}); }
  }};
}

export function createPlate() {
  const paper=make("canvas"), message=make("p","waiting","One moment. It is sitting down."), hold=make("div","specimen","",paper,message);
  const calm=matchMedia("(prefers-reduced-motion: reduce)"), seen: Seen={...FRONT,shade:0,wide:0,high:0};
  let artist: Awaited<ReturnType<typeof hire>> | undefined, key="", ticket=0, soon=0, ready=false, busy=false, asked=true, wanted=0, turned=-1e9, last=0, frame=0;
  paper.tabIndex=0;
  // It turns with the arrow keys, so the book leaves those alone.
  paper.dataset.keys="";
  paper.setAttribute("role","img");

  function hear(answer: Answer) {
    if ("drawn" in answer) {
      busy=false;
      if (ready) hold.classList.add("drawn");
    }
    else if ("ready" in answer ? answer.ready!==ticket : answer.trouble!==ticket && answer.trouble>0) return;
    else if ("ready" in answer) { ready=asked=true; busy=false; }
    else { key=""; message.textContent="It would not sit still. Open this page again, and it may."; }
    go();
  }
  function step(now: number) {
    frame=0;
    // On a leaf that has been turned away, it rests.
    if (!ready || !paper.clientWidth) return;
    const slow=calm.matches || !artist!.quick, spent=Math.min(.2,(now-last)/1000);
    if (!busy && now-last>=EACH) {
      last=now;
      if (!slow && now-turned>STAYS*1000) { seen.turn+=spent*2*Math.PI/ONCE; asked=true; }
      if (seen.shade!==wanted) {
        const most=slow ? 2 : spent*.8;
        seen.shade+=Math.max(-most,Math.min(most,wanted-seen.shade));
        asked=true;
      }
      const fine=Math.min(1.5,devicePixelRatio), wide=Math.round(paper.clientWidth*fine), high=Math.round(paper.clientHeight*fine);
      if (asked || wide!==seen.wide || high!==seen.high) {
        Object.assign(seen,{wide,high});
        asked=false;
        busy=true;
        artist!.ask({seen});
      }
    }
    // With nothing left to do, it waits to be asked.
    if (!slow || asked || busy || seen.shade!==wanted) go();
  }
  function go() { frame||=requestAnimationFrame(step); }
  function turn(by: number,up: number) {
    turned=performance.now();
    seen.turn+=by;
    seen.rise=Math.max(.06,Math.min(1.36,seen.rise+up));
    asked=true;
    go();
  }
  function seat(look: Traits) {
    if (key===snakeLookKey(look)) return;
    key=snakeLookKey(look);
    const mine=++ticket;
    ready=false;
    hold.classList.remove("drawn");
    message.textContent="One moment. It is sitting down.";
    Object.assign(seen,FRONT,{shade:0});
    // Nobody has to wait for the snakes that they only leaf past.
    clearTimeout(soon);
    soon=window.setTimeout(async ()=>{
      artist??=await hire(paper,hear);
      artist.ask({look,light:snakeQuality(look,false)==="light",ticket:mine});
    },200);
  }
  new ResizeObserver(go).observe(paper);
  paper.onpointerdown=event=>paper.setPointerCapture(event.pointerId);
  paper.onpointermove=event=>{ if (paper.hasPointerCapture(event.pointerId)) turn(-event.movementX*.014,event.movementY*.008); };
  paper.onkeydown=event=>{
    const by=TURNS[event.key];
    if (!by) return;
    event.preventDefault();
    turn(...by);
  };

  return {
    lay(caption: string) {
      // The leaf that is turning away keeps the last drawing.
      if (hold.isConnected && ready) {
        const still=make("canvas");
        still.width=paper.width; still.height=paper.height;
        drawOn(still).drawImage(paper,0,0);
        hold.replaceWith(make("div","specimen drawn","",still));
      }
      return [hold,make("p","caption",caption)];
    },
    /** Call it once the plate lies in the page, since a drawing needs to know its size. */
    show(look: Traits,name: string,shade=0) {
      paper.setAttribute("aria-label",`${name}, turning slowly. The arrow keys turn it.`);
      wanted=shade;
      go();
      seat(look);
    },
    /** Somebody is about to ask for one of them. The first one takes the longest. */
    ahead(look: Traits) { if (!key) seat(look); },
    shade(to: number) { wanted=to; go(); },
  };
}
