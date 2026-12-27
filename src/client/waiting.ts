// SPDX-License-Identifier: MIT

// What the camp says of a run that somebody dropped out of. It waits for them
// (`server/src/game/absent.rt`), and most of them only for ten minutes, so
// whoever opens the page again has to hear of it.
import type { Legend, Role } from "./api.ts";
import { $, make } from "./dom.ts";

type Run = Legend["waits"][number];

/** Whether this run is that of a hiker, or of this snake. */
const isOf=(run: Run,role: Role,snake: string)=>run.role===role && (role==="hiker" || (run.snake || "local")===(snake || "local"));

/** What to say of a run, with this many milliseconds left for it, or as long as they like. */
export function waitingWords({role,where,finds}: Pick<Run,"role" | "where" | "finds">,left: number | null): string {
  // Whole ones, as nobody should count on more than there is.
  const minutes=left===null ? 0 : Math.floor(left/60000+.05);
  const carried=finds ? " with "+finds+(finds===1 ? " find" : " finds") : "";
  return `Your ${role} waits ${where}${carried}, just as you left them. `+
    (left===null ? "There is no hurry." : minutes>1 ? `The trail keeps them there for ${minutes} more minutes.` : minutes ? "The trail keeps them there for one more minute." : "The trail keeps them there for less than a minute.");
}

interface Tools {
  /** Who they would enter as now. */
  chosen(): { role: Role; snake: string };
  choose(role: Role,snake: string): void;
  /** One of them has waited too long. */
  over(): void;
}

export function setupWaiting({chosen,choose,over}: Tools) {
  let runs: { run: Run; until: number | null }[]=[], said="";

  function draw() {
    const now=performance.now();
    if (runs.some(({until})=>until!==null && until<=now)) {
      runs=runs.filter(({until})=>until===null || until>now);
      over();
    }
    const {role,snake}=chosen(), lines=runs.map(({run,until})=>({run,words:waitingWords(run,until===null ? null : until-now),here:isOf(run,role,snake)}));
    // Nobody can choose a form before the camp is open.
    const open=!$("outfit").hidden, key=JSON.stringify([open,lines.map(({words,here})=>[words,here])]);
    if (key===said) return;
    said=key;
    $("waits").hidden=!lines.length;
    // Under the button that begins, or over the forms to choose from.
    if (open) $("roles").before($("waits")); else $("sign").after($("waits"));
    $("waits").replaceChildren(...lines.map(({run,words,here})=>{
      const line=make("p","",words);
      if (!open) return line;
      if (here) { line.append(" Enter, and you go on."); return line; }
      const button=make("button","plain","Be the "+run.role);
      button.type="button";
      button.onclick=()=>{ choose(run.role,run.snake ?? ""); draw(); };
      line.append(" ",button);
      return line;
    }));
  }
  setInterval(()=>{ if (runs.length && !$("gate").hidden) draw(); },1000);

  return {
    /** What the server has just said of them. */
    hear(waits: Run[]) {
      const now=performance.now();
      runs=waits.map(run=>({run,until:run.left==null ? null : now+run.left}));
      draw();
    },
    draw,
    /** Whether this run is one that waits. */
    has:(role: Role,snake: string)=>runs.some(({run,until})=>isOf(run,role,snake) && (until===null || until>performance.now())),
    /** Whether they would go on with a run if they entered now. */
    goesOn() {
      const {role,snake}=chosen();
      return runs.some(({run})=>isOf(run,role,snake));
    },
  };
}
