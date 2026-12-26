// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// What hikers say to each other: the buttons, the bubbles, and the log. The
// phrases are the page's own, and the trail knows no others.
import type { Said, ToTrail, View, You } from "./api.ts";
import { trailTime } from "./clock.ts";
import { $ } from "./dom.ts";
import { called } from "./names.ts";

/** How long the trail makes a hiker wait between phrases. */
const QUIET_MS = 3000;
/** How long a bubble stays, however late the next view is. */
const SHOWN_MS = 5000;
/** In place of when something was said, for a hiker whom nobody is playing just now. */
const GONE = -1;

interface Stage {
  /** Where to put words over someone, or null if they are out of the picture. */
  above(id: string): { x: number; y: number } | null;
}

interface Heard {
  at: number;
  until: number;
  bubble: HTMLElement;
}

export function setupTalk(send: (message: ToTrail) => void,log: (name: string,text: string) => void) {
  const box = $("talk"), list = $("phrases"), toggle = $("talk-toggle");
  const heard = new Map<string, Heard>();

  function open(shown: boolean) {
    list.hidden = !shown;
    toggle.setAttribute("aria-expanded",String(shown));
  }
  toggle.onclick = () => {
    open(list.hidden);
    // Space and Enter belong to the game.
    toggle.blur();
  };
  list.onclick = event => {
    const phrase = (event.target as Element).closest<HTMLElement>("[data-phrase]")?.dataset.phrase;
    if (!phrase || toggle.disabled) return;
    send({ type: "say", phrase });
    open(false);
    toggle.disabled = true;
    setTimeout(() => toggle.disabled = false,QUIET_MS);
  };
  $("play").addEventListener("pointerdown",event => {
    if (!box.contains(event.target as Node)) open(false);
  });

  function note(id: string,name: string,says: Said | null | undefined,gone = false) {
    const last = heard.get(id), at = says ? says.at : gone ? GONE : null;
    if (at===null) return forget(id);
    if (last?.at===at) return;
    forget(id);
    const bubble = document.createElement("span");
    bubble.textContent = says ? says.text : "Not here just now";
    bubble.classList.toggle("gone",!says);
    bubble.hidden = true;
    $("speech").append(bubble);
    heard.set(id,{ at, until: says ? performance.now()+SHOWN_MS : Infinity, bubble });
    if (says) log(called(name,"A hiker"),says.text);
  }
  function forget(id: string) {
    heard.get(id)?.bubble.remove();
    heard.delete(id);
  }

  return {
    /** Take what the last view says. */
    watch(you: You,hikers: View["hikers"]) {
      // A hiker who has just arrived is hidden, so nobody would hear.
      box.hidden = you.role!=="hiker" || Boolean(you.cellar) || you.finished || trailTime()<you.spawnUntil;
      if (box.hidden) open(false);
      note(you.id,"You",you.says);
      // Nobody holds the controls of one whose connection is gone, and nothing can bite them. So a snake sees that before it strikes.
      for (const hiker of hikers) note(hiker.id,hiker.name,hiker.says,Boolean(hiker.gone));
      for (const id of heard.keys()) if (id!==you.id && !hikers.some(hiker => hiker.id===id)) forget(id);
    },
    /** Keep each bubble over its hiker. */
    draw(stage: Stage) {
      for (const [id,{ until, bubble }] of heard) {
        const at = performance.now()<until ? stage.above(id) : null;
        bubble.hidden = !at;
        if (at) bubble.style.transform = `translate(${at.x.toFixed(1)}px,${at.y.toFixed(1)}px) translate(-50%,-100%)`;
      }
    },
    /** Whether a key was for the phrases. */
    key(key: string,repeat: boolean) {
      if (box.hidden) return false;
      if (key==="v") {
        if (!repeat) toggle.click();
        return true;
      }
      if (list.hidden) return false;
      if (key==="escape") {
        open(false);
        return true;
      }
      const button = /^[0-9]$/.test(key) && list.querySelector<HTMLElement>(`[data-digit="${key}"]`);
      if (!button) return false;
      if (!repeat) button.click();
      return true;
    },
    clear() {
      open(false);
      for (const id of heard.keys()) forget(id);
    },
  };
}
