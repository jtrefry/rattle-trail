// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
//
// The profile of a snake or a hiker. Camp opens your own snake's, the player
// count opens everyone's to flip through, and a bite offers the biter's.
import { leadFor } from "../field-guide.ts";
import type { Biter, HikerPlaying, Players, Playing, SnakePlaying, SnakeProfile } from "./api.ts";
import type { Turns } from "./calm.ts";
import { $ } from "./dom.ts";

/** How long the offer to see a snake stays after a bite. */
const OFFER = 14000;

type Fields = Partial<SnakeProfile>;
interface Page { name: string; about: string; picture: string | null; facts: [string, string][]; become?: (() => void) | null; story?: () => void }

/** A trait's name as words: "goldenHour" is "golden hour". */
export function words(name: string) {
  return name.replace(/[A-Z]/g,letter=>" "+letter.toLowerCase());
}
const title = (name: string) => { const text = words(name); return text[0]!.toUpperCase()+text.slice(1); };

export function snakeName(snake: Fields) {
  if (snake.loaner) return "Standard diamondback";
  return (leadFor(snake.lineage)?.name || "Diamondback")+" #"+snake.markSeed;
}

export function pictureOf(snake: Fields) {
  if (snake.loaner) return "/diamondback.webp";
  const picture = snake.pictures?.[["newborn","juvenile","adult"].indexOf(snake.stage || "adult")];
  return picture ? `/pictures/${picture}.webp` : null;
}

/** What makes it special comes first, then how it looks. */
export function snakeFacts(snake: Fields): [string, string][] {
  const { epic, rare, stage, ageDays } = snake;
  const facts: [string, string | null | undefined][] = [
    ["Epic",epic && title(epic)],
    ["Rare",rare && title(rare)],
    ["Colors",snake.palette && title(snake.palette)],
    ["Pattern",snake.pattern && title(snake.pattern)],
    ["Eyes",snake.eye && title(snake.eye)+(snake.pupil && snake.pupil!=="slit" ? ", "+snake.pupil+" pupils" : "")],
    ["Fangs",title(snake.fangs || "ivory")],
    ["Head",snake.headMark && title(snake.headMark)],
    ["Build",snake.build && title(snake.build)],
    ["Temper",snake.temperament && title(snake.temperament)],
    ["Rattle",snake.rattleCount ? snake.rattleCount+(snake.rattleCount===1 ? " ring" : " rings") : null],
    ["Age",stage && title(stage)+(ageDays!=null ? ` · ${ageDays} d` : "")],
    ["Birthplace",snake.birthplace && title(snake.birthplace)],
    ["Distinction",snake.distinction],
  ];
  return facts.filter((fact): fact is [string, string]=>Boolean(fact[1]));
}

function snakePage(snake: Fields, about: string): Page {
  return { name:snakeName(snake), about, picture:pictureOf(snake), facts:snakeFacts(snake) };
}

function hikerPage(hiker: HikerPlaying): Page {
  return { name:hiker.name, about:hiker.flair ? `Hiker · ${hiker.flair.title}` : "Hiker", picture:null,
    facts:[...(hiker.flair ? [["Rank",String(hiker.flair.rank)] as [string, string]] : []),["Score this run",String(hiker.score)],["Bites",hiker.bites+" of 3"]] };
}

let pages: Page[] = [], at = 0;
function draw() {
  const page = pages[at];
  $("portrait-pages").hidden = pages.length<2;
  $("portrait-place").textContent = pages.length ? `${at+1} of ${pages.length}` : "";
  $("portrait-name").textContent = page?.name ?? "Nobody here now";
  $("portrait-owner").textContent = page?.about ?? "";
  $("portrait-morph").hidden = !page?.become;
  $("portrait-morph").onclick = page?.become ?? null;
  $("portrait-story").hidden = !page?.story;
  $("portrait-story").onclick = page?.story ?? null;
  const image = $("portrait-picture");
  image.hidden = !page?.picture;
  image.removeAttribute("src");
  if (page?.picture) {
    image.src = page.picture;
    image.alt = "Portrait of "+page.name;
  }
  $("portrait-traits").replaceChildren(...(page?.facts ?? []).map(([label,value])=>{
    const row = document.createElement("div"), term = document.createElement("dt"), detail = document.createElement("dd");
    term.textContent = label;
    detail.textContent = value;
    row.append(term,detail);
    return row;
  }));
}

function flip(by: number) {
  if (!pages.length) return;
  at = (at+by+pages.length)%pages.length;
  draw();
}

function open(list: Page[], roles: boolean, start = 0) {
  pages = list;
  at = start;
  $("portrait-roles").hidden = !roles;
  draw();
  if (!$("portrait").open) $("portrait").showModal();
}

export function openSnake(snake: Fields, about: string) {
  open([snakePage(snake,about)],false);
}

/** Flip through the player's own snakes. `become` gives what turns them into one, if anything can, and `story` opens its page in the journal. */
export function openSnakes<S extends Fields>(snakes: S[], start: number, story: (snake: S) => void, become?: (snake: S) => (() => void) | null) {
  open(snakes.map(snake=>({ ...snakePage(snake,snake.loaner ? "Free to play" : "Your snake"), become:become?.(snake), ...(snake.loaner ? {} : {story:()=>story(snake)}) })),false,start);
}

let everyone: Players | null = null;
function press(shown: "snakes" | "hikers" | "bite") {
  for (const role of ["snakes","hikers","bite"] as const)
    $(`show-${role}`).setAttribute("aria-pressed",String(role===shown));
}
function showRole(role: "snakes" | "hikers", me: string) {
  if (!everyone) return;
  const mine = (id: string,text: string) => id===me ? text+" · You" : text;
  press(role);
  $("show-snakes").textContent = `Snakes · ${everyone.snakes.length}`;
  $("show-hikers").textContent = `Hikers · ${everyone.hikers.length}`;
  open(role==="snakes"
    ? everyone.snakes.map((one: SnakePlaying)=>snakePage(one.snake,mine(one.id,"Played by "+one.owner)))
    : everyone.hikers.map(one=>({ ...hikerPage(one), about:mine(one.id,hikerPage(one).about) })),true);
}

/** The last snake that bit this player. The server keeps it with the account. */
let last: Omit<Biter, "type"> | null = null;

/** "brown striped diamondback". One with diamonds needs no other word for that. */
export const kindOf = (snake: Fields) => [words(snake.palette || ""),snake.pattern==="diamond" ? "" : words(snake.pattern || ""),"diamondback"].filter(Boolean).join(" ");

function bitePage({ owner, snake }: Omit<Biter, "type">): Page {
  if (!owner) return { ...snakePage(snake,"Wild snake · Last to bite you"), name:`Wild ${kindOf(snake)}` };
  return snakePage(snake,`Played by ${owner} · Last to bite you`);
}

/** Every way to the last bite shows once there is one. */
function showBiteButtons() {
  for (const id of ["show-bite","menu-bite","camp-bite"] as const) $(id).hidden = !last;
}

/** What the server keeps for this account, or null when nothing has bitten it. */
export function setLastBite(bite: Omit<Biter, "type"> | null) {
  last = bite;
  showBiteButtons();
}

function openBite() {
  if (last) open([bitePage(last)],false);
}

/** Say what bit this hiker, and offer the profile if a player owns it. */
/** Somebody new has enough to read after a bite, so they are only told of a snake that somebody plays. */
export function bitten({ owner, snake }: Biter,turns: Turns,wild: boolean) {
  const kind = kindOf(snake);
  const owned = Boolean(owner && !snake.loaner);
  setLastBite({ owner, snake });
  const name = "Bitten by "+(owned ? snakeName(snake) : owner ? `${owner}'s standard diamondback` : `a wild ${kind}`);
  const special = snake.epic ? "Epic "+words(snake.epic) : snake.rare ? "Rare "+words(snake.rare) : kind;
  $("result-biter").hidden = !owned;
  const bitten = performance.now();
  if (!owned && !wild) return;
  turns.say({
    // Who it was matters while it still hurts.
    soon: true,
    still: () => owned || performance.now()-bitten < 20000,
    draw() {
      $("biter-name").textContent = name;
      $("biter-traits").textContent = owned ? `${special} · Played by ${owner}` : "";
      $("biter-open").hidden = !owned;
      $("biter").hidden = false;
    },
    erase() { $("biter").hidden = true; },
    ms: owned ? OFFER : 5000,
  });
}

/** Start a run with no fresh bite. The last one can still be opened. */
export function forgetBite() {
  $("biter").hidden = $("result-biter").hidden = true;
}

/** Keep the count current. */
export function showPlaying({ hikers, snakes }: Playing) {
  const text = `${hikers} hiker${hikers===1 ? "" : "s"} · ${snakes} snake${snakes===1 ? "" : "s"}`;
  if ($("players-count").textContent!==text) $("players-count").textContent = text;
}

/** `ask` asks the trail who is on it. The answer comes to `hearPlayers`. */
export function setupProfiles(ask: () => void, me: () => string) {
  $("players-btn").onclick = ask;
  $("menu-players").onclick = () => { $("menu").close(); ask(); };
  $("show-snakes").onclick = () => showRole("snakes",me());
  $("show-hikers").onclick = () => showRole("hikers",me());
  $("portrait-back").onclick = () => flip(-1);
  $("portrait-next").onclick = () => flip(1);
  $("portrait").addEventListener("keydown",event=>{
    if (event.key==="ArrowLeft") flip(-1);
    if (event.key==="ArrowRight") flip(1);
  });
  $("biter-open").onclick = $("result-biter").onclick = () => {
    $("biter").hidden = true;
    openBite();
  };
  $("menu-bite").onclick = () => { $("menu").close(); openBite(); };
  $("camp-bite").onclick = openBite;
  $("show-bite").onclick = () => {
    if (!last) return;
    press("bite");
    open([bitePage(last)],true);
  };
  showBiteButtons();
  return {
    hearPlayers(players: Players) {
      everyone = players;
      showRole(players.snakes.length ? "snakes" : "hikers",me());
    },
  };
}
