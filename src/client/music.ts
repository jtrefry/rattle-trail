// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

import { soon } from "./patience.ts";

/** Where the player is, which decides what plays. */
export type Place = "camp" | "day" | "night" | "mine";
/** Songs that play wherever the player is, if they choose one. */
type Song = "saddle" | "creek" | "stars" | "canyon";
export type Piece = Place | Song | "danger";
/** What a player can choose: the music that follows them, or one piece for the whole trail. */
export type Choice = "trail" | Exclude<Piece, "danger">;

/** How long each piece is, in seconds. `tools/music/score.py` writes them all at 80 beats a minute, in one key. */
export const LENGTHS: Record<Piece, number> = { camp: 96, day: 144, night: 96, mine: 96, danger: 24, saddle: 96, creek: 96, stars: 96, canyon: 96 };
/** What each file repeats of its other end, before the start and after the end. */
const LEAD = .5;
/** Silence that an MP3 encoder and decoder put first, unless the browser takes it off: 1,105 samples. */
const PADDING = 1105 / 44100;
const BAR = 3;
/** Enough for music, and a third less memory than what a phone plays. */
const RATE = 32000;
const FADE = 3.2;
/** How long the hunt is heard after a rattle. */
const HUNT = 9;
/** For so many milliseconds a piece may come over a slow line. */
const LONG = 90000;

/**
 * Where a decoded file loops. Both ends fall at the same moment of the music, so there is
 * no seam to hear, and a decoder that adds silence only moves the two of them together.
 */
export function loopOf(piece: Piece, seconds: number) {
  const padded = seconds - LENGTHS[piece] - 2 * LEAD > PADDING / 2;
  const start = LEAD + (padded ? PADDING : 0);
  return { start, end: start + LENGTHS[piece] };
}

/** When the next bar starts, for a piece that has to keep time with the others. */
export function nextBar(now: number, began: number) {
  return began + Math.ceil(Math.max(0, now - began) / BAR) * BAR;
}

/** The night of the trail's day, a little inside what the server calls night. */
export const isNight = (sky: number | null | undefined) => sky != null && sky >= .71 && sky < .95;

interface Playing {
  source: AudioBufferSourceNode;
  level: GainNode;
  /** When it was first heard. */
  at: number;
}

/** Stay at the present level, whatever change was under way, so that nothing clicks. */
function hold(gain: AudioParam, now: number) {
  const value = gain.value;
  gain.cancelScheduledValues(now);
  gain.setValueAtTime(value, now);
}

export function createMusic(context: () => AudioContext) {
  let bus: GainNode | undefined, hush: GainNode | undefined;
  let place: Place | null = null, piece: Piece | null = null, choice: Choice = "trail", playing: Playing | null = null, hunt: Playing | null = null;
  let hunted = 0, volume = 1, began = 0, turn = 0;
  let danger: Promise<AudioBuffer> | null = null, calm: ReturnType<typeof setTimeout> | undefined;

  async function load(piece: Piece) {
    const answer = await fetch("/music/" + piece + ".mp3",soon(LONG));
    if (!answer.ok) throw new Error("no music");
    return new OfflineAudioContext(2, 1, RATE).decodeAudioData(await answer.arrayBuffer());
  }

  function outlet() {
    const ctx = context();
    if (!bus || !hush) {
      bus = ctx.createGain();
      hush = ctx.createGain();
      bus.gain.value = volume * volume;
      hush.connect(bus).connect(ctx.destination);
    }
    return { ctx, hush };
  }

  function begin(piece: Piece, buffer: AudioBuffer, fade: number): Playing {
    const { ctx, hush } = outlet();
    const source = ctx.createBufferSource(), level = ctx.createGain();
    const { start, end } = loopOf(piece, buffer.duration);
    source.buffer = buffer;
    source.loop = true;
    source.loopStart = start;
    source.loopEnd = end;
    const soon = ctx.currentTime + .06, at = began ? nextBar(soon, began) : soon;
    began ||= at;
    level.gain.setValueAtTime(0, at);
    level.gain.linearRampToValueAtTime(1, at + fade);
    source.connect(level).connect(hush);
    source.start(at, start);
    return { source, level, at };
  }

  /** Fade a piece out, from now or from when the next one is heard. */
  function end(old: Playing | null, fade: number, from = 0) {
    if (!old) return;
    const now = context().currentTime, at = Math.max(now, from);
    if (now < old.at) old.level.gain.cancelScheduledValues(now);
    else hold(old.level.gain, now);
    old.level.gain.setTargetAtTime(0, at, fade / 3);
    old.source.stop(at + fade * 2);
    old.source.onended = () => old.level.disconnect();
  }

  /** Dip the music, so that it never covers what a player has to hear. */
  function dip(depth: number, seconds: number) {
    const { ctx, hush } = outlet(), now = ctx.currentTime;
    hold(hush.gain, now);
    hush.gain.setTargetAtTime(depth, now, .05);
    hush.gain.setTargetAtTime(1, now + seconds, .7);
  }

  function stop(fade = .4) {
    turn++;
    end(playing, fade);
    end(hunt, fade);
    clearTimeout(calm);
    playing = hunt = null;
    place = piece = null;
    began = hunted = 0;
  }

  /**
   * Play what the player chose, or else what suits the place. Pieces blend as
   * a player walks, but a song they pick has to be heard at once.
   */
  async function change(atOnce = false) {
    if (!place || !volume) return;
    const next = choice === "trail" ? place : choice;
    if (next === piece) return;
    piece = next;
    const mine = ++turn;
    if (atOnce) {
      // The old song leaves while the new one loads, and its beat goes with it.
      end(playing, .3);
      end(hunt, .3);
      playing = hunt = null;
      began = 0;
    }
    try {
      const buffer = await load(next);
      if (mine !== turn) return;
      const old = playing;
      playing = begin(next, buffer, old ? FADE : atOnce ? .25 : 1.5);
      end(old, FADE, playing.at);
    } catch {
      // The game is whole without it. Try again at the next change of place.
      if (mine === turn) place = piece = null;
    }
  }

  return {
    /** Play what suits a place. It does nothing while that already plays. */
    play(next: Place) {
      if (next === place || !volume) return;
      place = next;
      return change();
    },
    /** Let this player hear `next` from now on. */
    choose(next: Choice) {
      choice = next;
      return change(true);
    },
    /** A rattle. The music gives way to it. */
    rattle(near: boolean) {
      if (volume && playing) dip(near ? .22 : .45, near ? 1.8 : 1.4);
    },
    /** Something here is worth more than music, for this many seconds. It says so again while it lasts. */
    hush(seconds: number) {
      if (volume && playing) dip(0, seconds);
    },
    /** A snake is close to a hiker. Drums join in, and leave when it has been quiet for a while. */
    async hunt() {
      if (!volume || !playing) return;
      hunted = Date.now() + HUNT * 1000;
      clearTimeout(calm);
      calm = setTimeout(() => { end(hunt, 4); hunt = null; hunted = 0; }, HUNT * 1000);
      if (hunt) return;
      const buffer = await (danger ||= load("danger")).catch(() => { danger = null; });
      if (buffer && !hunt && playing && Date.now() < hunted) hunt = begin("danger", buffer, 1.2);
    },
    /** From 0 to 1. At 0 nothing is loaded or played. */
    setVolume(value: number) {
      volume = Math.min(1, Math.max(0, value));
      if (bus) bus.gain.setTargetAtTime(volume * volume, context().currentTime, .05);
      if (!volume) stop();
    },
    stop,
  };
}
