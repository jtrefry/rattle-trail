// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Notices when the trail has gone quiet, and finds the way back to it.
//
// A dead connection looks like a quiet one: nothing comes, and nothing says
// so. So the page asks every second, and the trail answers. The trail does the
// same with the page: nobody breathes, and nothing bites, while nobody holds
// the controls (`server/src/game/absent.rt`).

/** How often the page asks, and how long an answer may take, in milliseconds. */
const ASKS = 1000, PATIENCE = 2000;
/** How often to try another connection, and how long each gets to say something. */
const TRIES = 700, JOINS = 4000;
/** A slow connection is not a dead one, so it gets this much longer before there is a new one. */
const SLOW = 1500;
/** After this long, the camp is a better place to wait. */
const GIVES_UP = 20000;
/** How often to look at the clock. A page that hung for longer heard nothing in that time, and that is not the trail's fault. */
const TICK = 200;

interface Line {
  /** Whether somebody is out there on a run. */
  playing(): boolean;
  /** Ask the trail whether it is there. */
  ask(): void;
  /** Open another connection in place of this one. Nothing else tells whether the trail is there: a plain question can go down the same dead wire. */
  again(): void;
  /** Say it, or stop saying it. */
  show(why: string | null): void;
  giveUp(why: string): void;
}

export function keepLine(line: Line) {
  let last = performance.now(), asksAt = 0, asked = false, waited = 0;
  /** Why it is quiet, for how long nobody has heard anything, and when to try again. */
  let why: string | null = null, away = 0, triesAt = 0;

  /** `wait` is how long until the next try. One that could not be opened is as much as an answer. */
  function lost(reason: string, wait = TRIES) {
    triesAt = Math.min(why === null ? Infinity : triesAt, performance.now() + wait);
    if (why !== null) return;
    [why, away] = [reason, 0];
    line.show(reason);
  }
  function heard() {
    [asked, waited] = [false, 0];
    if (why === null) return;
    why = null;
    line.show(null);
  }
  setInterval(() => {
    const now = performance.now(), step = Math.min(now - last, TICK * 1.5);
    last = now;
    if (!line.playing()) return heard();
    if (now >= asksAt) {
      asksAt = now + ASKS;
      line.ask();
      asked = true;
    }
    if (why === null) {
      if (asked && (waited += step) > PATIENCE) lost("", SLOW);
      return;
    }
    // Nobody is put back on the trail in a window that they do not see.
    if (document.hidden) return;
    away += step;
    if (away > GIVES_UP) {
      const reason = why;
      heard();
      return line.giveUp(reason);
    }
    if (now < triesAt) return;
    triesAt = now + JOINS;
    line.again();
  }, TICK);

  return {
    /** Something came from the trail. */
    heard,
    /** The connection is gone, and this is what is known of it. */
    lost: (reason: string) => lost(reason),
    quiet: () => why !== null,
  };
}
