// SPDX-License-Identifier: MIT

import { api, connect } from "./api.ts";
import type { Connection, Home, Join, Leaders, Life, Look, Progress, Ranked, RankedSnake, Rankings, Role, Snake, NewbornSeen, SnakeSeen, Status, ToPlayer, ToTrail, View, You } from "./api.ts";
import { $, button, make, setText } from "./dom.ts";
import type { Cell } from "../mines.ts";
import type { Point } from "../layout.ts";
import { passkeysWork, setupAccount } from "./account.ts";
import { inspect, setupSwaps, showMarks } from "./records.ts";
import { distinction } from "../reputation.ts";
import { createWorld, createPreview } from "./world.ts";
import { awaking } from "./sips.ts";
import { over, turnAtEnd } from "./brink.ts";
import { STEP_MS, MAX_STEP_MS, SPRINT_MS, RECOVERY_MS, recover } from "../stride.ts";
import { createSnakePreview } from "./specimen.ts";
import { bitten as showBiter, forgetBite, openSnake, pictureOf, setLastBite, setupProfiles, showPlaying, snakeName, words } from "./profile.ts";
import { countOf, setupDen } from "./den.ts";
import { LEAD_COST } from "../standings.ts";
import { AMETHYST, GUIDE, knownForms, leadFor, needsStone, tracking } from "../field-guide.ts";
import { createAudio } from "./audio.ts";
import { isNight } from "./music.ts";
import { setupMusic, showPlace } from "./music-controls.ts";
import { setupPanels } from "./panels.ts";
import { tellEarly } from "./early.ts";
import { soon } from "./patience.ts";
import { BANKS, CAST_MS, castPoint, gathering, nearFishing } from "../fishing.ts";
import { fissureAt } from "../passages.ts";
import { tools, cabinName, nearHatch } from "../pack.ts";
import { cabinZone, sweepZone, gateRefuge, logMouth, CABINS, atRange, nearClimb, refuge, STARTS, FINISHES, MIN_X, MAX_X } from "../layout.ts";
import { VEINS, MINES, MINE_HITS, RAIL_END, mineAt, entranceAt, nearExit, veinAt } from "../mines.ts";
import { setupAtlas } from "./book/atlas.ts";
import { createBook } from "./book/book.ts";
import { openRings } from "./book/leaf.ts";
import { patterns, six } from "./book/patterns.ts";
import { share } from "./book/words.ts";
import { addSnakes } from "./book/snakes.ts";
import { setupLegend } from "./legend.ts";
import { sayWhileLost } from "./lost.ts";
import { setupGuide } from "./guide.ts";
import { setupSights } from "./sights.ts";
import { makeSpare } from "./spare.ts";
import { createFirstWalk } from "./first-walk.ts";
import { createCalm, createTurns, inDanger, seesAnEnd, skyShows, watches } from "./calm.ts";
import { drawFarPanel } from "./far-panel.ts";
import { withAfar } from "./afar.ts";
import { setupTags } from "./tags.ts";
import { setupTalk } from "./talk.ts";
import { hands, keyed, setupMoves } from "./keys.ts";
import { footKeys } from "./legs.ts";
import { createLoop } from "./loop.ts";
import { hunted } from "./ambush.ts";
import { setupPad } from "./pad.ts";
import { nameHand, useHand } from "./press.ts";
import { steering } from "./glide.ts";
import { makeTicks } from "./hiding.ts";
import { directionArrow, updateCompass, drawMap, drawPlayer, recordSurvey } from "./navigation.ts";
import { setupFar } from "./far-hud.ts";
import { drawRealm, realmKey } from "./far-map.ts";
import { goalKey } from "./goal.ts";
import { makeSteps } from "./company.ts";
import { PAINTERS } from "./worlds/index.ts";
import { underfoot } from "./worlds/painter.ts";
import { JUMP_MS } from "./height.ts";
import { catchUp, setClock, trailTime } from "./clock.ts";
import { leaving } from "./leaving.ts";
import { hearLasting, justLeft } from "./lasting.ts";
import { keepLine } from "./unheard.ts";
import { setupWaiting } from "./waiting.ts";
import { hearVoice, setupVoices } from "./voices.ts";
import { localSnake, normalizeLook, LOOK_COLORS, LOOK_BODIES, LOOK_CLOTH, LOOK_HAIRS, LOOK_SKINS } from "../look.ts";

/** The choosers `fillLookChoices` adds to the page. */
const lookField = (field: "skin" | "hair" | "shirt" | "pants" | "boots" | "pack") => document.getElementById("look-" + field) as HTMLSelectElement;
const gate = $("gate");
const play = $("play");
const canvas = $("trail");
const statusEl = $("status");
const keys = new Set<string>();
const pad = setupPad();
/** A phone, or anything else worked with a finger. */
const touch = window.matchMedia("(pointer: coarse)"), reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
/** Stop moving, whatever is held. */
function letGo() {
  keys.clear();
  pad.letGo();
}

/** A chore at the river bank. */
type Work = "tools" | "cut" | "chop" | "twist" | "craft";
type ViewMode = "eyes" | "follow" | "trail";
type World = ReturnType<typeof createWorld>;
type Player = Pick<You, "guide" | "collected">;

let trail: Connection<"/ws"> | null = null;
/** Until when a bite takes all of their attention. */
let reeling=0;
let you: You | null = null;
let view = { hikers: [], snakes: [], newborns: [], gems: [], food: [] } as Partial<View> as View;
let world: World | null = null;
let running = false;
let lastStepAt = 0;
let staminaAt = 0;
let lastTurnAt = 0;
const audio = createAudio();
setupMusic(audio, () => !gate.hidden);
const surveyed = new Set<Cell>();
let preview: Awaited<ReturnType<typeof createPreview>> | undefined;
let snakePreview: ReturnType<typeof createSnakePreview> | undefined;
let specimens: Snake[] = [];
let foundForms: string[]=[];
let records=new Map<string, Life>();
let savedLeads: string[] = [];
let myJournal: Progress | null | undefined;
let rankings: Rankings | null | undefined;
let leaders: Leaders | null = null;
let board: keyof Rankings = "total";
let role: Role = "hiker";
/** Who somebody was last in this tab. Each form has a run of its own, so whoever reloads the page has to come back as the same one to go on. */
const FORM="trail-form";
function rememberForm(snake?: string) {
  try { sessionStorage.setItem(FORM,JSON.stringify({role,snake:snake ?? ""})); } catch { /* They choose again. */ }
}
function lastForm(): {role: Role; snake: string} {
  try {
    const {role,snake}=JSON.parse(sessionStorage.getItem(FORM) ?? "{}") as {role?: unknown; snake?: unknown};
    return {role:role==="snake" ? "snake" : "hiker",snake:typeof snake==="string" ? snake : ""};
  } catch { return {role:"hiker",snake:""}; }
}
/** Whether somebody has played in this tab, so that a run of theirs may wait. */
const played=()=>{ try { return sessionStorage.getItem(FORM)!==null; } catch { return false; } };
let practice = false;
let saved = false;
let heartbeat: ReturnType<typeof setInterval> | undefined;
let lastMine = 0;
let atRock = false;
let runStarted = 0;
let runEnded = 0;
let resultAfter = 0;
let routeTarget: Point & { fast?: boolean } | null | undefined;
const mayStep = makeSteps();
const ticks = makeTicks();
let messageUntil = 0;
/** When `keepMessage` last looked at the message. */
let lookedAt = 0;
/** When the message was said. */
let saidAt = 0;
/** Until when a sign of a snake stays in the line at the bottom. */
let signUntil = 0;
/** Say `message` in place of what went wrong. */
const failing = (message: string) => () => { throw new Error(message); };

api("GET /config",undefined,soon()).then(async settings => {
  practice = settings.practice;
  // Without an account there is nothing to ask for.
  let known = played();
  openRings(rings = settings.worlds);
  $("how-practice").hidden = !practice;
  $("practice").hidden = !practice;
  if (practice) {
    $("start-point").add(new Option("River · Fishing practice","3"));
    MINES.forEach((m,i)=>$("start-point").add(new Option(m.name+" · Upper cave practice",String(4+i))));
    $("start-point").add(new Option("Cabin · Chase practice","6"));
  }
  else {
    $("account-button").hidden = false;
    $("passkey-sign-in").hidden = !passkeysWork();
    const {signedIn} = await api("GET /session",undefined,soon());
    known = signedIn;
    if (signedIn) {
      const {username,passkeys} = await account.load();
      $("sign-label").textContent = "Play as "+username;
      if (passkeys.length) $("passkey-sign-in").textContent = "Use another account";
    }
  }
  $("sign").disabled = false;
  // Whoever reloads the page hears at once that their run is still there.
  if (known) legend.refresh();
}).catch(() => showGateError("Could not load the trail. Refresh to retry."));

/** The ways to other worlds are open. */
let rings = false;
/** What stands in the valley for its stories. Null while the ways are shut. */
let home: Home | null = null;
const book = createBook();
/** Messages for the middle of the screen take turns, and wait for a calm moment. */
const turns = createTurns(), calm = createCalm(), small = matchMedia("(max-width:800px),(max-height:500px)");
const atlas = setupAtlas({book,way:to=>far.way(to),notes:page=>legend.notes(page),first:(world,name)=>legend.first(world,name),kinds:()=>legend.data()?.kinds ?? []});
const far = setupFar({
  send,audio,realm:()=>world?.realm() ?? null,expect:id=>world?.expect(id),item:id=>legend.item(id),
  look:to=>atlas.look(to),
  say:words=>{ notice(words,7000); world?.nod(); },
  done:tip=>lessons.done(tip),
});
const first = createFirstWalk({tell:(title,detail)=>legend.moment("rank","While you walked",title,detail),hint:()=>refreshHint(),send});
const waiting = setupWaiting({
  chosen:()=>({role,snake:$("snake-choice").value}),
  choose(to,snake) {
    if (to==="snake") $("snake-choice").value=snake==="local" ? "" : snake;
    $(to).click();
  },
  over:()=>legend.refresh(),
});
const legend = setupLegend({audio,book,atlas,turns,first,playing:()=>!play.hidden,waits(runs) { waiting.hear(runs); nameStart(); },packed:()=>far.repacked()});
const lessons = setupGuide(turns,send,() => you && view ? {you,view} : null,() => legend.points(),(x,z) => world?.sees(x,z) ?? true,id => first.explains(id));
/** The names of what the player looks at. */
const names = setupSights({canvas,send,sights:()=>world && you ? world.sights(you,view,legend.landmarks()) : [],names:()=>world?.named() ?? null,at:(point,all,spread)=>world?.sightAt(point,all,spread) ?? null});
const moves = setupMoves(send);
const tags = setupTags();
const talk = setupTalk(send,(name,text)=>legend.toast("say",name,text));
const carried = setupVoices((name,text)=>legend.toast("say",name,text));
fillLookChoices();
const account = setupAccount({
  changed({username,passkeys}) {
    $("player-name").textContent = username;
    saved = passkeys.length>0;
    showUnsaved();
  },
  switched() { $("signin").requestSubmit(); },
  left() { location.reload(); },
  async snakes() {
    const {signedIn} = await api("GET /session",undefined,soon());
    if (!signedIn || (await account.load()).passkeys.length) return false;
    const {collection} = await api("GET /account",undefined,soon()).catch(failing("Your snakes could not be checked. Try again."));
    return collection.length>0;
  },
});
/** Nobody enters the live trail without a passkey: a guest's snakes are lost with the browser's cookie. */
function showUnsaved() {
  $("unsaved").hidden = practice || saved;
  $("start").textContent = startLabel();
}
const startLabel = () => !practice && !saved ? "Create a passkey and enter →" : waiting.goesOn() ? "Go on where you were →" : "Enter the trail →";
/** Another form may have a run that waits. While the button says what it is doing, it keeps its words. */
function nameStart() {
  waiting.draw();
  if (!$("start").disabled) $("start").textContent=startLabel();
}
$("have-passkey").onclick = () => $("back").click();
for (const [id,anywhere] of [["passkey-sign-in",false],["passkey-elsewhere",true]] as const) $(id).onclick = async () => {
  const buttons = [$("passkey-sign-in"),$("passkey-elsewhere")];
  $("gate-error").hidden = true;
  for (const button of buttons) button.disabled = true;
  try {
    const result = await account.signIn(anywhere);
    $("no-passkey").hidden = result!=="none here";
  } catch (error) {
    showGateError((error as Error).message);
  } finally {
    for (const button of buttons) button.disabled = false;
  }
};
$("signin").onsubmit = async event => {
  event.preventDefault();
  $("gate-error").hidden = true;
  $("sign").disabled = true;
  try {
    await openSession();
    if (!practice) await account.load();
    writeLookForm(normalizeLook(await api("GET /look",undefined,soon()).catch(failing("Your saved hiker is unavailable. Try again."))));
    const last=lastForm();
    await loadCollection(last.snake);
    legend.refresh();
    if (practice) $("player-name").textContent = $("name").value.trim() || "Your hiker";
    $("signin").hidden = true;
    $("outfit").hidden = false;
    // The button that they pressed is gone, and this is the one that goes on. A finger needs no scrolling to it.
    tellEarly(()=>$("start").focus({preventScroll:matchMedia("(pointer:coarse)").matches}));
    // For the list, nothing means nobody in particular.
    if (last.snake==="local") $("snake-choice").value="";
    $(last.role).click();
    preview ||= await createPreview($("preview"));
    preview(readLookForm());
  } catch (error) {
    showGateError((error as Error).message);
  } finally {
    $("sign").disabled = false;
  }
};
$("back").onclick = () => {
  $("outfit").hidden = true;
  $("signin").hidden = false;
  $("gate-error").hidden = true;
};
$("choices").oninput = event => {
  const select = event.target as HTMLSelectElement;
  const field = select.id.slice(5);
  colorSelect(select);
  if (field === "height") updateHeight();
  preview?.(readLookForm(), field);
};
function updateHeight() {
  $("height-value").textContent = $("look-height").value + "%";
}
function showSnake() {
  if (role !== "snake") return;
  const chosen = specimens.find(item => item.id === $("snake-choice").value);
  const snake = chosen || localSnake() as Snake;
  const life=records.get(chosen?.id!);
  $("life-button").hidden=!life;
  showMarks(life);
  $("swap-button").hidden=!practice || !specimens.length;
  if (life) $("life-button").textContent=distinction(life)+" · History";
  $("portrait-button").hidden=!snake.pictures;
  $("snake-stage").textContent = chosen ? snake.stage! : "Standard · Free to play";
  for (const card of $("characters").children as HTMLCollectionOf<HTMLButtonElement>) card.setAttribute("aria-pressed",String(card.value===$("snake-choice").value));
  $("snake-description").textContent = snake.stage === "newborn"
    ? "Stay within eight meters of your nest. Your range grows as you age."
    : "Follow newborn scent and "+hands("press F","tap Coil and bond")+" to coil beside a snake. Stay still to bond and add it to your collection. You can also ambush hikers and hunt prey.";
  snakePreview ||= createSnakePreview($("diamondback"),$("snake-loading"));
  snakePreview.show(snake);
}
$("snake-choice").onchange = () => { showSnake(); nameStart(); };
/** One card for the standard snake and one for each the player has claimed. */
function fillCharacters(preferred: string) {
  const kept = [preferred,$("snake-choice").value].find(id=>specimens.some(snake=>snake.id===id));
  const card = (id: string,name: string,detail: string,source: string | null | undefined) => {
    const button = document.createElement("button"), image = document.createElement("img");
    const title = document.createElement("strong"), note = document.createElement("span");
    button.type = "button";
    button.value = id;
    // Pictures are large, so only the cards in sight load theirs.
    image.loading = "lazy";
    image.alt = "";
    image.hidden = !source;
    if (source) image.src = source;
    title.textContent = name;
    note.textContent = detail;
    button.append(image,title,note);
    button.onclick = () => { $("snake-choice").value = id; showSnake(); nameStart(); };
    return button;
  };
  $("snake-choice").replaceChildren(new Option("Standard diamondback",""),...specimens.map(snake=>new Option(snakeName(snake),snake.id)));
  $("characters").replaceChildren(card("","Standard diamondback","Free to play","/diamondback.webp"),
    ...specimens.map(snake=>card(snake.id,snakeName(snake),
      (snake.epic ? "Epic " + words(snake.epic) : snake.rare ? "Rare " + words(snake.rare) : words(snake.palette+" "+snake.pattern))+" · "+snake.stage,
      pictureOf(snake))));
  $("snake-choice").value = kept ?? (practice ? "" : specimens[0]?.id ?? "");
}
// Each snake has a picture for each age, in the scene of its birthplace.
$("portrait-button").onclick=()=>{
  const snake=specimens.find(item=>item.id===$("snake-choice").value)!;
  openSnake(snake,"Your snake");
};
const profiles=setupProfiles(()=>{ letGo(); send({type:"players"}); },()=>you?.id ?? "");
const den=setupDen({snakes:()=>specimens,waits:()=>waiting.has("snake",""),refresh:async()=>{ await Promise.all([loadCollection(),legend.ask()]); },you:()=>play.hidden ? null : you,send,story:id=>{ void legend.open("snakes","own-"+id); }});
$("life-button").onclick=()=>inspect(records.get($("snake-choice").value)!);
setupSwaps({selection:()=>$("snake-choice").value,record:id=>records.get(id!),refresh:loadCollection});
for (const option of ["hiker", "snake"] as const) {
  $(option).onclick = () => {
    // Out there the trail says which one they are.
    if (gate.hidden) return;
    role = option;
    $("hike").hidden = role === "snake";
    $("snake-info").hidden = role !== "snake";
    if (role === "snake") showSnake();
    for (const name of ["hiker","snake"] as const) $(name).setAttribute("aria-pressed", String(name === role));
    nameStart();
  };
}
$("start").onclick = enter;
$("pick").onclick = () => send({ type:"pick" });
$("shaft").onclick = () => send({type:"shaft"});
$("torch").onclick = () => send({type:"torch"});
function aimAtVein() {
  if (!you || !world) return;
  const target = veinAt(you.x,you.z);
  if (target) world.faceMine({x:you.x-target.x,z:you.z-target.z});
}
$("mine").onclick = () => {
  if (!you || trailTime() < you.miningUntil) return;
  aimAtVein();
  send({ type:"mine" });
};
$("claim-gem").onclick = () => claimFind("gem");
/** The map of where they are, with the next step of the journal on it. Returns whether there is one. */
function drawChart(): boolean {
  if (!you) return false;
  const goal = legend.goal(), next = goal ? " " + goalKey(goal) : "";
  $("chart").hidden = false;
  if (you.there) {
    const realm = world!.realm();
    if (!realm || realm.loops) {
      notice(realm ? "There is no map of this place" : "The map is still being drawn");
      return false;
    }
    const yaw = world!.yaw();
    $("field-notes").hidden=true;
    const known=(id: string)=>far.reached.has(id) || you!.there!.found.includes(id);
    drawRealm($("chart"),realm,you,known,goal,(ctx,x,z)=>drawPlayer(ctx,x,z,yaw));
    $("map-title").textContent=realm.name;
    $("map-note").textContent=realmKey(realm,known)+next;
    return true;
  }
  drawMap($("chart"), you, world!.yaw(), surveyed, you.legend ? legend.landmarks() : [], view.omen?.quiet ? null : view.omen ?? null, goal);
  const mine = mineAt(you.x);
  if (mine) $("field-notes").hidden=true;
  else showNotes(you);
  $("map-title").textContent = mine ? mine.name + " · Survey" : "Trail map";
  $("map-note").textContent = mine ? "Surveyed only · Gold rails · Teal caves · Violet upper routes" : role === "hiker"
    ? "You’re the white arrow. Cross to any gold gate on the right. Both mine entrances face south."
    : "Follow scent and fresh vibrations. "+hands("Press F near a newborn to coil and bond.","Tap Coil and bond near a newborn.")+" Moving or striking breaks the bond.";
  if (!mine && role==="hiker" && tracking(you).length) $("map-note").textContent = "Read the field notes below. Follow fresh signs in the brush. Reach an eastern gate to keep new clues.";
  if (!mine) $("map-note").textContent += next;
  return true;
}
/** On a phone the valley is wider than the screen. Somebody wants to see where they are, and more than that, where to go. */
function showPart() {
  const chart=$("chart"), box=chart.parentElement!, goal=legend.goal();
  const over=(x: number)=>(x-MIN_X)/(MAX_X-MIN_X)*chart.clientWidth, here=over(you!.x), there=goal ? over(goal.x) : here;
  const both=Math.abs(here-there)<.8*box.clientWidth;
  box.scrollLeft=you!.there || mineAt(you!.x) ? 0 : (both ? (here+there)/2 : there)-box.clientWidth/2;
}
$("map-btn").onclick = () => {
  if (!drawChart()) return;
  $("map").showModal();
  showPart();
  // They may have done it since the journal was last asked.
  if (you!.legend) legend.ask().then(() => { if ($("map").open && drawChart()) showPart(); }).catch(() => {});
};
/** What this player knows of the six patterns: on the trail, and at camp. */
const known = (): Player => you?.guide ? you : {guide:{owned:foundForms,clues:savedLeads,earned:myJournal?.leads ?? [],hints:{},pressure:0},collected:[]};
addSnakes(book,{owned:()=>specimens,data:legend.data,worlds:atlas.reached,notes:legend.notes,patterns:() => ({
  id:"patterns", title:"The six patterns", about:share(known().guide.owned.length,GUIDE.length) + " found",
  plate:() => six({...known(),practice}),
  words:() => [patterns({...known(),practice,role,charted:false,view:lineage => specimens.some(snake => snake.lineage===lineage) ? () => {
      book.close();
      $("snake-choice").value = specimens.find(snake => snake.lineage===lineage)!.id;
      $("snake").click();
    } : undefined}),
  ],
})});
$("snake-journal").onclick = $("journal").onclick = () => legend.open("snakes","patterns");
/** Beside the map lie the signs that somebody is following. All the patterns are in the journal. */
function showNotes(player: Player) {
  const notes = $("field-notes");
  notes.hidden = !player.guide;
  if (notes.hidden) return;
  const signs = patterns({...player,practice,role,charted:true}), some = signs.children.length>0;
  const all = button("The six patterns, in your journal",() => { $("map").close(); legend.open("snakes","patterns"); });
  notes.replaceChildren(...(some ? [make("h3","","Signs to follow" + (player.guide.pressure ? " · Tracks fade faster" : "")),signs] : []),all);
}
$("reset-hiker").onclick = () => {
  send({type:"trainer",yaw:world!.yaw(),mode:$("behavior").value,pace:Number($("pace").value)});
  messageUntil=0;
  $("menu").close();
};
$("hatch").onclick=()=>send({type:"descend"});
CABINS.forEach((_,exit)=>{
  const btn=document.createElement("button");
  btn.textContent=(exit+1)+" · "+cabinName(exit)+" cabin";
  btn.onclick=()=>send({type:"ascend",exit});
  $("ladders").append(btn);
});
$("bag-btn").onclick=()=>{
  letGo();
  routeTarget=null;
  fillBag();
  $("bag-says").textContent = "";
  $("bag").showModal();
};

const glyphs: Record<string, string>={
  staff:"M4 29 22 10 24 3M22 10l7-3M9 23l2 2m0-5 3 2",
  pick:"M5 29 23 7M10 4Q22 2 29 18L18 9Z",
  axe:"M7 28 23 5M14 5l12 10 4-9-12-3Z",
  rod:"M3 28Q16 6 27 4v19q0 5-4 1M5 23l4 3",
  knife:"M4 26l4 3 8-11-4-3ZM12 15 28 3q-1 9-12 15",
};
function fillBag() {
  // A snake has no bag, and whoever turns into one has just closed theirs.
  if (!you?.kit) return $("bag").close();
  const kit=you.kit, slots=$("gear-slots");
  const locked=Boolean(you.carrying || you.line || kit.busy>trailTime() || you.miningUntil>trailTime());
  const items=tools({kit,pick:you.pick});
  const key=JSON.stringify([items,kit.hand,locked]);
  if (slots.dataset.key!==key) {
    slots.dataset.key=key;
    slots.replaceChildren();
    for(const [id,label] of items) {
      const on=kit.hand===id;
      const btn=document.createElement("button");
      btn.disabled=locked;
      btn.setAttribute("aria-pressed",String(on));
      const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
      const path=document.createElementNS(svg.namespaceURI,"path");
      svg.setAttribute("width","27");
      svg.setAttribute("height","27");
      svg.setAttribute("viewBox","0 0 32 32");
      svg.setAttribute("aria-hidden","true");
      path.setAttribute("d",glyphs[id]);
      path.setAttribute("stroke","currentColor");
      path.setAttribute("stroke-width","2");
      path.setAttribute("fill","none");
      svg.append(path);
      const hint=document.createElement("span");
      hint.textContent=on ? "In hand · Stow" : "Equip";
      btn.append(svg,label,hint);
      btn.onclick=()=>send({type:"equip",item:on ? "empty" : id});
      slots.append(btn);
    }
  }
  const stash: string[]=[];
  if (you.torch) stash.push(you.lit ? "Torch (lit)" : "Torch (unlit)");
  else if (you.stowed) stash.push("Mine gear (stowed)");
  if (!kit.rod && kit.cuts) stash.push("Willow "+kit.cuts+"/3");
  if (!kit.rod && kit.flax) stash.push(kit.twine ? "Flax line" : "Flax");
  if (kit.meal) stash.push((kit.meal==="raw" ? "Raw " : "Cooked ")+kit.species);
  if (kit.doseReady) stash.push("Dose ready at cabin");
  for(const gem of VEINS) if (you.collected.includes(gem.id)) stash.push(gem.name);
  $("supplies").textContent=stash.join("  ·  ") || "No supplies yet";
  $("bag-help").textContent=locked ? "Finish your current action to change equipment." :
    "Select a tool to equip it. Select it again to stow it. The trail stays live while your bag is open.";
}

setupPanels();
$("menu-btn").onclick = () => {
  $("menu-morph").textContent=$("morph-btn").firstChild!.textContent!.trim();
  $("menu-morph").hidden=$("morph-btn").hidden;
  $("menu").showModal();
};
for (const button of document.querySelectorAll<HTMLButtonElement>(".close")) button.onclick = () => button.closest("dialog")!.close();
$("resume").onclick = () => $("menu").close();
$("leave").onclick = () => {
  letGo();
  routeTarget=null;
  $("depart-detail").textContent=leaving(you);
  $("depart").showModal();
};
for (const [here,there] of [["menu-morph","morph-btn"],["menu-leave","leave"]] as const) $(here).onclick=()=>{ $("menu").close(); $(there).click(); };
$("stay").onclick=()=>$("depart").close();
sayWhileLost(canvas,$("dark"),$("dark-soon"),$("dark-long"));
$("dark-reload").onclick=()=>location.reload();
$("depart-confirm").onclick=()=>{
  // Without this it would be a dropped connection, and the run would wait.
  send({type:"depart"});
  returnToCamp();
};
for (const type of ["staff","sweep","kin"] as const) $(type).onclick=()=>send({type});
$("again").onclick = () => returnToCamp();
$("full-again").onclick = () => { $("full").close(); enter(); };
$("rerun").onclick = () => { returnToCamp(); enter(); };
$("result").oncancel = event => event.preventDefault();
// A long press on a phone would open the browser's menu, and let go of the button.
play.addEventListener("contextmenu",event=>event.preventDefault());
function progressText(journal: Progress) {
  const covered = new Set([...foundForms,...savedLeads,...journal.leads]);
  if (covered.size>=GUIDE.length) return "All patterns covered";
  const left = journal.next-journal.total;
  return left>0 ? left+" pts to next habitat clue" : "Awaiting a new pattern";
}

function displayOffer({offer,help,journal}: Status) {
  const tip=$("search-help");
  tip.hidden=!help!.hiker && !help!.snake;
  tip.textContent=help!.snake ? "Snakes can sense newborns farther away and bond faster this run." :
    "Hikers can see tracks farther away and claim from a little farther back this run.";
  myJournal=journal;
  $("career").hidden=$("menu-ranks").hidden=false;
  $("lead-status").textContent=journal!.total+" pts · "+progressText(journal!);
  for (const id of ["hiker","snake"] as const) {
    const label=id==="snake" ? "Rattlesnake" : "Hiker";
    $(id).textContent=label+(offer![id] ? " +"+offer![id]+"%" : "");
  }
}

const rankingGuide="Cross the trail as a hiker or score bites and hunts as a snake. Every "+LEAD_COST+" banked points unlock a private habitat clue when a new pattern is available. Find it on foot or bond with it as a snake. A first bond banks 250 points before bonuses. The less played role can earn up to 25% extra.";
/** The live trail ranks players as hikers and as snakes. */
function drawLeaders() {
  const snakes=board==="snake";
  for (const tab of $("rank-tabs").children as HTMLCollectionOf<HTMLElement>) {
    tab.hidden=!["hiker","snake"].includes(tab.dataset.board!);
    tab.setAttribute("aria-pressed",String(tab.dataset.board===board));
  }
  $("rank-list").replaceChildren();
  $("rank-help").textContent=snakes ? "Earn points as a snake: bite hikers, stop their crossing, hunt prey and bond with newborns."
    : "Earn points as a hiker: cross to an eastern gate, with as few bites as you can, and claim newborns on the way.";
  if (!leaders) {
    $("rank-scope").textContent="Loading scores…";
    return;
  }
  const rows=snakes ? leaders.snakes : leaders.hikers, mine=leaders.you[snakes ? "snake" : "hiker"];
  $("rank-scope").textContent=(rows.length ? "All time · Top 20" : "Nobody has scored yet. Be the first.")+" · You have "+mine.toLocaleString("en-US")+" pts";
  for (const row of rows) {
    const item=document.createElement("li"), name=document.createElement("span"), points=document.createElement("strong");
    name.textContent=row.name+(row.mine ? " · You" : "");
    points.textContent=row.points.toLocaleString("en-US")+" pts";
    if (row.mine) item.className="self";
    item.append(name,points);
    $("rank-list").append(item);
  }
}

function drawStandings() {
  if (!practice) return drawLeaders();
  for (const tab of $("rank-tabs").children as HTMLCollectionOf<HTMLElement>) tab.setAttribute("aria-pressed",String(tab.dataset.board===board));
  // Only a snake's row has a life and a place.
  const rows: (Ranked & Partial<RankedSnake>)[] | undefined=rankings?.[board];
  $("rank-list").replaceChildren();
  $("rank-help").textContent=board==="individual"
    ? "Each credited bite, stop, hunt or bond counts once. A stop means a hiker you bit failed the crossing. Open a snake’s history to see its best rank. Trades and role bonuses add nothing."
    : rankingGuide;
  $("rank-scope").textContent=board==="run" ? "Active runs · Top 20 on this trail" : "All time · Top 20 on this trail";
  if (!rows) {
    $("rank-scope").textContent="Loading scores…";
    return;
  }
  if (!rows.length) $("rank-scope").textContent=board==="run" ? "No active run has scored yet." : "No points banked here yet.";
  for (const row of rows) {
    const item=document.createElement("li");
    const name=document.createElement(row.life ? "button" : "span");
    const points=document.createElement("strong");
    name.textContent=row.name+(row.self ? row.life ? " · Yours" : " · You" : "");
    if (row.life) {
      item.dataset.place=String(row.place).padStart(2,"0");
      name.className="plain";
      name.onclick=()=>inspect(row.life!);
    }
    points.textContent=row.points.toLocaleString("en-US")+(row.life ? " total" : " pts");
    if (row.self) item.className="self";
    item.append(name,points);
    $("rank-list").append(item);
  }
}

for (const tab of $("rank-tabs").children as HTMLCollectionOf<HTMLElement>) tab.onclick=()=>{
  board=tab.dataset.board as keyof Rankings;
  drawStandings();
};
$("camp-ranks").onclick=$("menu-ranks").onclick=async ()=>{
  rankings=null;
  leaders=null;
  board=!practice ? role : play.hidden ? "total" : "run";
  drawStandings();
  $("ranks").showModal();
  try {
    if (practice) rankings=(await api("GET /account",undefined,soon())).rankings;
    else leaders=await api("GET /leaders",undefined,soon());
    drawStandings();
  } catch {
    $("rank-scope").textContent="Scores unavailable. Reopen to retry.";
  }
};

/** Asking with the offer keeps it: the server holds what it quoted to this player. */
const accountWithOffer = () => api("GET /account",undefined,{...soon(),headers:{"X-Role-Offer":"yes"}});

async function loadCollection(preferred="") {
  const account = await accountWithOffer().catch(failing("Your snakes could not be loaded. Try again."));
  const {collection=[],clues=[]} = account;
  specimens = collection;
  den.count();
  $("career").hidden=$("menu-ranks").hidden=false;
  setLastBite(account.lastBite ?? null);
  foundForms=account.found ?? knownForms(collection);
  savedLeads=clues ?? [];
  if (!practice) {
    fillCharacters(preferred);
    showUnsaved();
    if (role==="snake" && !$("outfit").hidden) showSnake();
    return;
  }
  records=new Map(account.records!.map(row=>[row.id,row]));
  displayOffer(account);
  $("snake-journal").hidden=$("journal").hidden = false;
  $("snake-journal").textContent=$("journal").textContent = "Field guide · " + foundForms.length + "/" + GUIDE.length;
  $("collection").textContent="Choose your snake"+(collection.length ? " · "+knownForms(collection).length+"/"+GUIDE.length+" patterns owned" : "");
  fillCharacters(preferred);
  if (role==="snake" && !$("outfit").hidden) showSnake();
}
// Refresh the server quote without disturbing the selected snake or outfit.
setInterval(async ()=>{
  if (!practice || gate.hidden || $("outfit").hidden || $("start").disabled || document.hidden) return;
  try {
    const account=await accountWithOffer();
    if (!gate.hidden) displayOffer(account);
  } catch { /* Keep the last offer while reconnecting. */ }
},45000);

/** What the camp says while the server is away. It asks again by itself. */
const AWAY="The trail is away for a moment. Your snakes are safe, and come back with it.";
let fetching=false;
async function fetchSnakes() {
  if (fetching) return;
  fetching=true;
  // Until somebody plays again: then the list is loaded on their return.
  while (!gate.hidden) {
    if (await loadCollection().then(()=>true,()=>false)) {
      if ($("gate-error").textContent===AWAY) $("gate-error").hidden=true;
      break;
    }
    if (!looking && $("gate-error").hidden && !$("start").disabled) showGateError(AWAY);
    await pause(1500);
  }
  fetching=false;
}

function returnToCamp(message?: string) {
  lessons.stop();
  legend.refresh();
  void fetchSnakes();
  // What they have just brought home may still be on its way into the records.
  setTimeout(() => { if (play.hidden) void fetchSnakes(); }, 2500);
  audio.quiet();
  far.quiet();
  clearInterval(heartbeat);
  loop.stop();
  running = false;
  // Only then does the trail know that a run waits, and what was won in it.
  trail?.socket.addEventListener("close",()=>legend.refresh());
  trail?.socket.close();
  trail = null;
  you = null;
  routeTarget = null;
  letGo();
  for (const dialog of document.querySelectorAll<HTMLDialogElement>("dialog[open]")) dialog.close();
  play.hidden = true;
  gate.hidden = false;
  $(role).click();
  audio.place("camp");
  showPlace("camp");
  $("start").disabled = false;
  $("start").textContent = startLabel();
  if (message) showGateError(message);
}
$("claim").addEventListener("click", () => claimFind("snake"));
$("hide").addEventListener("click", () => send({ type: "hide" }));
$("rattle").addEventListener("click", () => send({ type: "rattle" }));
$("strike").addEventListener("click", () => jumpBite());
$("coil").addEventListener("click", () => send({ type: "coil" }));
$("hunt").addEventListener("click", () => send({ type: "hunt" }));
$("view-eyes").addEventListener("click", () => setView("eyes"));
$("view-follow").addEventListener("click", () => setView("follow"));
$("view-trail").addEventListener("click", () => setView("trail"));
$("zoom-in").addEventListener("click", () => {
  if (world) world.zoomIn();
});
$("zoom-out").addEventListener("click", () => {
  if (world) world.zoomOut();
});
$("zoom-reset").addEventListener("click", () => {
  if (world) world.resetZoom();
});
$("mute").addEventListener("click", () => {
  const button = $("mute");
  const muted = button.textContent === "Mute sounds";
  audio.setMuted(muted);
  button.textContent = muted ? "Play sounds" : "Mute sounds";
});
let tap: { x: number, y: number } | null | undefined;
canvas.addEventListener("pointerdown",e=>{tap={x:e.clientX,y:e.clientY};});
canvas.addEventListener("pointermove",e=>{
  if (tap && Math.hypot(tap.x-e.clientX,tap.y-e.clientY)>6) tap=null;
});
canvas.addEventListener("click", onCanvasClick);
window.addEventListener("keydown", (event) => {
  if (play.hidden || !you || you.finished) return;
  const key = event.key.toLowerCase();
  if (key==="i" && $("bag").open && !event.repeat) return $("bag").close();
  if (key === "m" && $("map").open) return $("map").close();
  if (key === "j" && $("journal-book").open) return $("journal-book").close();
  if (document.querySelector("dialog[open]")) return;
  first.knows(key);
  if (talk.key(key,event.repeat)) return event.preventDefault();
  if (key === "escape") {
    event.preventDefault();
    return $("menu-btn").click();
  }
  if (you.cellar) {
    if (!event.repeat && /^[1-9]$/.test(key)) ($("ladders").children[Number(key)-1] as HTMLElement | undefined)?.click();
    if (!["w","a","s","d","arrowup","arrowdown","arrowleft","arrowright"].includes(key)) return;
  }
  if (key==="i" && !event.repeat && !$("bag-btn").hidden) return $("bag-btn").click();
  if (key==="h" && !event.repeat && !$("hatch").hidden) return $("hatch").click();
  if (key === "t" && !event.repeat) return $("torch").click();
  if (key === "l" && !event.repeat) return $("lamp-btn").click();
  if (key === "k" && !event.repeat && !$("cook").hidden) return $("cook").click();
  if (key === "u" && !event.repeat) return $("sunshade-btn").click();
  if (key === "g" && !event.repeat) return document.querySelector<HTMLElement>("#care-acts button")?.click();
  if (key === "x" && !event.repeat && !$("morph-btn").hidden) return $("morph-btn").click();
  if (key === "m") return $("map-btn").click();
  if (key === "j" && you.legend) return $("journal-btn").click();
  if (!event.repeat && useHand(key)) return;
  if (/^[1-9]$/.test(key) && !event.repeat && !$("doors").hidden) return document.querySelectorAll<HTMLElement>("#doors .stone")[Number(key)-1]?.click();
  if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright", " ", "c", "e", "+", "=", "-", "0"].includes(key)) {
    event.preventDefault();
  }
  if (world && you && !event.repeat) {
    if (key === "+" || key === "=") world.zoomIn();
    if (key === "-") world.zoomOut();
    if (key === "0") world.resetZoom();
  }
  // At the end of a branch there is only one way on.
  if (!event.repeat && you?.climbed != null && key === " ") send({ type: "jump" });
  else if (!event.repeat && you && you.role === "hiker") {
    if (key==="q" && !$("staff").hidden) $("staff").click();
    if (key==="r" && !$("sweep").hidden) $("sweep").click();
    if (key === "c") send({ type: "crouch" });
    if (key === " ") send({ type: "jump" });
    if (key === "e") send({ type: "climb" });
  }
  if (!event.repeat && you && you.role === "snake") {
    if (key==="b") $("kin").click();
    if (key === "c") send({ type: "coil" });
    if (key === " " && you.climbed == null) jumpBite();
  }
  keys.add(key);
});
window.addEventListener("keyup", (event) => keys.delete(event.key.toLowerCase()));
window.addEventListener("blur", letGo);
document.addEventListener("visibilitychange", () => {
  // Nobody reads a page that is behind another.
  turns.rest(performance.now());
  legend.rest(performance.now());
  if (document.hidden) {
    audio.quiet();
    running = false;
    letGo();
    loop.stop();
  }
  else if (play.hidden) audio.place("camp");
  else {
    running = true;
    loop.start();
  }
});

/** The server knows this browser by a signed cookie, and makes a new account without one. */
async function openSession() {
  await api("POST /session",undefined,soon()).catch(failing("The trail could not sign you in. Try again."));
}

/** When the player last pressed the button here, by the clock of this device, which goes on while it sleeps. */
let askedAt = 0;
function enter() {
  askedAt = Date.now();
  void start();
}

/** Join the trail. The page does this by itself when it has lost the trail and found it again. */
async function start() {
  const snake=looking?.role===role ? looking.snake : undefined;
  // Whoever is being looked for reads on.
  if (!looking) $("gate-error").hidden = true;
  audio.unlock();
  try {
    $("start").disabled = true;
    if (!practice && !saved) {
      $("start").textContent = "Waiting for your passkey…";
      await account.first();
    }
    $("start").textContent = "Opening trail…";
    if (role === "hiker") await saveLook(true);
    if (rings && !home) home = await api("GET /home",undefined,soon()).catch(failing("The trail could not be laid out. Try again."));
  } catch (err) {
    return notYet(err instanceof DOMException ? "The trail did not answer. Try again." : (err as Error).message || "The trail could not open. Try again.",snake);
  }
  joinAs(snake ?? $("snake-choice").value);
}

/** Whether whoever plays can see the trail yet. */
let drawn = false;
/** This page, and which of its connections is the latest. An older one can still reach the server after it, and must not take over. */
const PAGE=Array.from({length:4},()=>Math.random().toString(36).slice(2)).join("");
let turn = 0;
/** Which of them the trail has welcomed. Until then the page still has the last view of the one before, and that may be of another world. */
let welcomed = 0;
/** Join the trail, as `snakeId` if this is a snake. */
function joinAs(snakeId: string) {
  let mine: NonNullable<typeof trail> & {turn: number};
  try {
    // One that has been given up may still have something to say.
    trail = mine = Object.assign(connect("/ws", data => { if (trail === mine) hear(data); }),{turn:++turn});
  } catch {
    showGateError("This network cannot play Rattle Trail.");
    return;
  }
  const {socket} = mine;
  socket.addEventListener("open", () => {
    if (trail !== mine) return;
    const join: Join = {
      type: "join",
      page: PAGE,
      turn: mine.turn,
      asked: askedAt ? Math.max(0,Date.now()-askedAt) : 0,
      name: $("name").value,
      role,
      start: Number($("start-point").value),
      snakeId,
    };
    mine.send(join);
    // Building the world can take seconds, and nobody holds the controls yet. It may be another one than before.
    drawn=false;
    mine.send({type:"here",drawn});
    clearInterval(heartbeat);
    let ping=0;
    heartbeat=setInterval(()=>{
      const now=performance.now();
      // The trainer can send views faster than the ordinary heartbeat.
      // Keep checking the coil until the server confirms completion.
      const bonding=Boolean(you?.bond);
      const refresh=you && (you.carrying || you.carriedBy || cabinZone(you) && !you.cellar || nearFishing(you) || mineAt(you.x) || you.there || you.chance || you.kit?.cooking) && now-staminaAt>120;
      if (now>=ping || (you && !you.finished && !document.hidden && (bonding || refresh))) {
        send({type:"heartbeat"});
        ping=now+15000;
      }
    },150);
  });
  socket.addEventListener("error", () => {
    // The close that follows says the same to whoever is out there.
    if (trail === mine && !line.quiet()) void notYet("This network cannot play Rattle Trail.",snakeId);
  });
  socket.addEventListener("close", ({code}) => {
    if (trail !== mine) return;
    clearInterval(heartbeat);
    // The next try starts anew.
    trail=null;
    const playing=!play.hidden && !you?.finished;
    if (code===ELSEWHERE) {
      // They pressed the button of another page since. This one stops looking, and only their own hand brings them back here.
      looking=null;
      if (playing) return returnToCamp(ELSEWHERE_SAYS);
      showGateError(ELSEWHERE_SAYS);
    }
    // Without a word from the server, it crashed or the network did. A page that was asleep has been closed with one.
    else if (playing) return line.lost(code===RESTART ? "The trail stops for a moment" : "");
    $("start").disabled = false;
    $("start").textContent = startLabel();
  });
}

/** What the server closes a socket with when it stops to start again. */
const RESTART=1012;
/** The same player has gone on in another page. Whatever else closes a connection, this page looks for the trail again. */
const ELSEWHERE=4001, ELSEWHERE_SAYS="You went on in another window. Enter here, and you go on here.";
/** The dialog that the words about a dead connection are over. */
let under: Element | undefined;
/** An open dialog covers all the page, so those words go on top of the last one. */
function raiseUnheard() {
  const box=$("unheard"), top=box.hidden ? undefined : [...document.querySelectorAll("dialog[open]")].at(-1);
  if (top===under) return;
  if (under) box.hidePopover();
  under=top;
  if (top) box.showPopover();
}
/** What the trail says when it has gone quiet. */
const line=keepLine({
  playing:()=>!play.hidden && Boolean(you) && !you?.finished,
  ask() {
    trail?.send({type:"here",drawn});
    if (line.quiet()) raiseUnheard();
  },
  again() {
    trail?.socket.close();
    joinAs(you?.snake?.id ?? "");
  },
  show(why) {
    play.classList.toggle("unheard",why!==null);
    $("unheard").hidden=why===null;
    raiseUnheard();
    if (why===null) return;
    letGo();
    routeTarget=null;
    $("unheard-why").textContent=why || "The trail cannot be heard";
    $("unheard-safe").textContent=(why ? "" : "Looking for it. ")+(you?.along ? "You go along with it meanwhile, for a minute. Your place and your finds are safe." : you?.there && role==="hiker" ? "Nothing happens to you meanwhile. Your place, your finds, and your air are safe." : "Nothing happens to you meanwhile. Your place and your finds are safe.");
  },
  giveUp(why) {
    const words=why ? why+", and keeps your place. No need to press anything." : "Lost the trail. Looking for it. No need to press anything.";
    const snake=you?.snake?.id;
    returnToCamp(words);
    void goOn(words,snake);
  },
});
/** Who the page is looking for the server for, and what it says meanwhile. */
let looking: {role: Role; snake?: string; words: string} | null = null;
const pause=(ms: number)=>new Promise(done=>setTimeout(done,ms));
const answers=()=>api("GET /config",undefined,soon(5000)).then(()=>true,()=>false);
/** Somebody could not enter. With nobody there to answer, it is neither their network nor their look: say so, and wait for the server. */
async function notYet(message: string, snake = $("snake-choice").value) {
  const there=await answers();
  if (looking) return showGateError(looking.words);
  // In after all.
  if (gate.hidden) return;
  if (there) return showGateError(message);
  // A first passkey takes a press of their own.
  if (!practice && !saved) return showGateError("The trail cannot be reached just now. Try again in a moment.");
  const words="The trail cannot be reached just now. The page keeps looking, so no need to press anything.";
  showGateError(words);
  await goOn(words,snake);
}
/** The longest wait between two looks, in milliseconds. */
const LOOKS=10000;
/** The network of this device is back, so there is nothing to wait for. */
let online=false;
addEventListener("online",()=>{ online=true; });
/** Say when the page looks again, or that it does so now. A screen reader reads the words once, and not every number. */
function countDown(words: string,seconds: number) {
  showGateError(words);
  const error=$("gate-error");
  let count=error.querySelector("span");
  if (!count) {
    error.append(count=make("span"));
    count.setAttribute("aria-hidden","true");
  }
  setText(count,!seconds ? " Looking now." : ` The next look is in ${seconds} second${seconds===1 ? "" : "s"}.`);
}
/** Wait for the server, and go on as soon as it is there. Whatever else goes wrong meanwhile, such as a server that answers and does not listen yet, or one that stops again, is no reason to give up: only the waits get longer. Whoever turns to something else is left alone. */
async function goOn(words: string, snake?: string) {
  const mine=looking={role,snake,words};
  for (let wait=1500;;wait=Math.min(wait*1.4,LOOKS)) {
    online=false;
    for (let left=wait;left>0 && !online;left-=500) {
      if (wait>5000 && !trail) countDown(mine.words,Math.ceil(left/1000));
      await pause(500);
      if (looking!==mine) return;
      if (role!==mine.role || $("outfit").hidden) {
        looking=null;
        return showGateError("The trail keeps your place. Enter when you are ready.");
      }
    }
    // Nobody is put on the trail in a window that they do not see, or while they read.
    while (document.hidden || document.querySelector("dialog[open]")) await pause(500);
    if (looking!==mine) return;
    if (trail || $("start").disabled) continue;
    if (wait>5000) countDown(mine.words,0);
    if (await answers()) await start();
    if (!trail && looking===mine) showGateError(mine.words);
  }
}

/** Act on one message from the trail. */
function hear(data: ToPlayer) {
  // Whatever it is, the server is there.
  looking=null;
  line.heard();
  if (data.type === "heard") return;
  if (data.type === "error") {
    if (gate.hidden) return returnToCamp(data.message);
    showGateError(data.message);
    trail?.socket.close();
    return;
  }
  if (data.type === "full") {
    trail?.socket.close();
    returnToCamp();
    $("full").showModal();
    return;
  }
  if (data.type === "clock") return setClock(data.now);
  if (data.type === "lasting") {
    hearLasting(data);
    // Whoever plants something sees it, also with their back to it.
    const mine=you && justLeft(you);
    if (mine?.mine) world?.turnTo({x:mine.x-you!.x,z:mine.z-you!.z});
    return;
  }
  if (data.type === "carried") return hearVoice(data);
  if (data.type === "welcome") {
    setClock(data.now);
    welcomed=turn;
    surveyed.clear();
    // They were out there all along, and only the connection is new.
    const still=!play.hidden;
    legend.begin(still);
    talk.clear();
    tags.clear();
    carried.clear();
    lessons.begin(still);
    // Whoever only lost the connection has had their first steps.
    if (play.hidden) first.begin(lessons.hear);
    names.clear();
    forgetBite();
    messageUntil=0;
    $("training").hidden = !practice || role!=="snake";
    $("behavior").value="search";
    $("pace").value="2.8";
    // The first view brings the rest.
    if (you?.id) world?.again(you.id,data.id);
    you = { id: data.id } as You;
    gate.hidden = true;
    play.hidden = false;
    try { world ||= createWorld(canvas,audio,home); }
    catch (error) {
      console.error(error);
      returnToCamp((error as Error).message);
      return;
    }
    you.role = role;
    if (!still) {
      setView("follow");
      if(data.cabinDrill) world.faceMine();
      else world.faceEast();
      world.resetZoom();
      runStarted = trailTime();
    }
    runEnded = resultAfter = 0;
    showControls();
    running = true;
    loop.start();
  }
  first.saw(data);
  if (data.type!=="tip" || !first.keeps(data)) lessons.hear(data);
  names.hear(data);
  if (legend.hear(data)) return;
  if (data.type==="strike" && role==="snake") {
    if (data.outcome==="bite") notice("You landed a bite! · " + data.bites + "/3 bites");
    if (data.outcome==="miss") notice("Missed · " + data.seconds + " s cooldown");
    if (data.outcome==="prey") notice("Prey caught");
  }
  if (data.type === "warning" && world) {
    if (audio.rattle(data.sector ?? null,world.yaw(),data.distant ?? false) && role==="hiker") {
      notice(data.distant ? "Amethyst · A distant rattle" : you && far.rattles(you,view,world.yaw()) || "A rattle nearby");
      if (!data.distant) audio.hunted();
    }
  }
  if (data.type === "players") return profiles.hearPlayers(data);
  if (data.type === "biter") return showBiter(data,turns,first.has("views"));
  if (data.type === "notice") notice(data.message);
  if (data.type === "noise" && you) world?.noise(data,you);
  if (data.type === "outfit") {
    far.outfit(data);
    world?.chalk(data);
  }
  if (data.type === "view") applyView(withAfar(data,view));
}

/** Show what this role can do. */
function showControls() {
  $("snake-controls").hidden = role !== "snake";
  $("stamina").hidden = role !== "hiker";
  pad.begin(role==="snake");
  refreshHint();
}

/** The player has just changed between a hiker and a snake. */
function takeForm(now: You) {
  role=now.role;
  routeTarget=null;
  letGo();
  if (now.snake?.id && now.snake.id!=="local") $("snake-choice").value=now.snake.id;
  else if (role==="snake") $("snake-choice").value="";
  showControls();
  // What they were a moment ago waits for them now.
  legend.refresh();
  notice(role==="snake" ? "You are a snake · You can bite in 3 seconds" : "You are a hiker again");
}

function fillLookChoices() {
  fillSelect("look-body", LOOK_BODIES);
  for (const field of ["skin","hair","shirt","pants","boots","pack"]) {
    const label = document.createElement("label");
    label.htmlFor = "look-" + field;
    label.textContent = field;
    const select = document.createElement("select");
    select.id = label.htmlFor;
    const box = document.createElement("div");
    const wrapper = document.createElement("div");
    wrapper.className = "swatch-field";
    wrapper.append(select);
    box.append(label,wrapper);
    $("colors").append(box);
  }
  fillSelect("look-skin", LOOK_SKINS);
  fillSelect("look-hair", LOOK_HAIRS);
  for (const id of ["look-shirt", "look-pants", "look-boots", "look-pack"] as const) fillSelect(id, LOOK_CLOTH);
}

function fillSelect(id: string, values: string[]) {
  const select = document.getElementById(id) as HTMLSelectElement;
  select.replaceChildren(...values.map((value) => {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = id === "look-body" ? value.split("_")[0]! : value[0]!.toUpperCase() + value.slice(1);
    return option;
  }));
}

function readLookForm() {
  return {
    body: $("look-body").value,
    height: Number($("look-height").value),
    skin: lookField("skin").value,
    hair: lookField("hair").value,
    shirt: lookField("shirt").value,
    pants: lookField("pants").value,
    boots: lookField("boots").value,
    pack: lookField("pack").value,
  };
}

function writeLookForm(look: Look) {
  if (!look) return;
  $("look-body").value = look.body;
  $("look-height").value = String(look.height || 100);
  lookField("skin").value = look.skin;
  lookField("hair").value = look.hair;
  lookField("shirt").value = look.shirt;
  lookField("pants").value = look.pants;
  lookField("boots").value = look.boots;
  lookField("pack").value = look.pack;
  document.querySelectorAll<HTMLSelectElement>("#colors select").forEach(colorSelect);
  updateHeight();
}

function colorSelect(select: HTMLSelectElement) {
  const color = LOOK_COLORS[select.value];
  if (color) select.parentElement!.style.setProperty("--swatch","#" + color.toString(16).padStart(6, "0"));
}

async function saveLook(fromGate: boolean) {
  const look = await api("PUT /look", readLookForm(), soon());
  writeLookForm(look);
  if (!fromGate) statusEl.textContent = "Hiker look saved.";
  return look;
}

function showGateError(message: string) {
  $("start").disabled = false;
  $("start").textContent = startLabel();
  const error = $("gate-error");
  if (!error.hidden && error.firstChild?.textContent === message) return;
  error.hidden = false;
  error.textContent = message;
  // On a phone it is below the fold.
  error.scrollIntoView({block:"center"});
}

function applyView(data: View) {
  if (!world) return;
  const oldMine = mineAt(you?.x!);
  const bitten = you?.bites! < data.you.bites;
  const previous=you;
  // The first view of a run that goes on is no news: what is in it happened before.
  const before=previous?.x===undefined ? data.you : previous;
  const claimed = data.you.claimedId && before.claimedId !== data.you.claimedId;
  const changed=data.you.role!==role;
  const lifted=(one: typeof you)=>[one?.flight?.wing,one?.climbed==null ? "" : one.climbed<1].join();
  if (role==="snake" && data.signal?.fresh && !view.signal?.fresh && world)
    audio.rattle(null,world.yaw(),true);
  you = data.you;
  // What nobody could read before they left a world is not true in the next one. What is said on the way comes right before the view.
  if (previous?.x!==undefined && previous.there?.id!==you.there?.id && trailTime()-saidAt>1000) messageUntil=0;
  catchUp(data,JUMP_MS/underfoot.gravity);
  if (changed) takeForm(you);
  // The first view, or another form.
  if (previous?.x===undefined || changed || previous.snake?.id!==you.snake?.id) rememberForm(you.snake?.id);
  refreshHint();
  if (lifted(previous)!==lifted(you)) {
    // A phone has no room for the hint.
    if (you.flight && !previous?.flight && flights++<2 && matchMedia("(pointer:coarse)").matches) notice("Lean with the round control, and pull it back to slow down. You land where your shadow is");
  }
  den.watch(you);
  // Nobody learns anything of a screen with nothing on it.
  if (world?.seen(you)) first.watch(you,data);
  talk.watch(you,data.hikers);
  moves(you);
  if (previous?.id===you.id && previous.there?.id!==you.there?.id) {
    // Through the ring.
    letGo();
    routeTarget=null;
    world.resetZoom();
    setView("follow");
  }
  if (Boolean(previous?.cellar)!==Boolean(you.cellar)) {
    letGo();
    routeTarget=null;
    world.faceMine();
    setView("follow");
    if (!you.cellar) notice("Safe arrival · "+cabinName(CABINS.indexOf(refuge(you)!)));
  }
  if ($("bag").open) fillBag();
  if (you.kit?.fedUntil && you.kit.fedUntil!==before.kit?.fedUntil) notice("Salmon · Double sprint time for 45 s");
  if (you.kit?.meal==="raw" && !before.kit?.meal) notice(you.kit.species==="trout" ? "Trout landed · Cook for healing" : "Salmon landed · Cook for endurance");
  if (you.healed!>(before.healed || 0)) notice("One bite healed · "+you.bites+"/3 bites");
  if (you.kit?.cooking && !previous?.kit?.cooking) audio.gear("cook");
  if (you.kit?.busy && you.kit.busy!==previous?.kit?.busy) audio.gear(you.kit.job!);
  if (you.line?.age!>=CAST_MS && previous?.line?.age!<CAST_MS) audio.gear("splash");
  if (you.line?.tug && !previous?.line?.tug) audio.gear("tug");
  if (you.slipped && you.slipped.at!==previous?.slipped?.at) audio.gear("fade");
  recordSurvey(surveyed,you);
  staminaAt = performance.now();
  view = data;
  legend.watch(you,data);
  world.enter(you);
  far.watch(you,view);
  const hiker = you.role === "hiker";
  const mine = mineAt(you.x);
  const entrance = entranceAt(you.x,you.z);
  const vein = hiker && veinAt(you.x,you.z);
  if (oldMine !== mine) {
    letGo();
    if(!mine || !previous) setView(mine ? "eyes" : "follow");
    world.resetZoom();
    if (mine) world.faceMine();
    else world.faceEast();
  }
  $("shaft").hidden = !entrance && !nearExit(mine,you.x,you.z);
  keyed($("shaft"),mine ? "Return to daylight" : "Enter " + (entrance?.name || "mine"),"F");
  $("torch").hidden = !you.torch;
  keyed($("torch"),you.lit ? "Torch on" : "Torch off","T");
  $("bag-btn").hidden=!hiker || Boolean(you.cellar);
  $("journal-btn").hidden=!you.legend;
  showPlaying(data.playing);
  $("ladders").hidden=!you.cellar;
  $("stamina").hidden=!hiker || Boolean(you.cellar);
  $("progress").parentElement!.hidden=Boolean(you.cellar || you.there);
  for(const id of ["guide","views","map-btn","hint"] as const) $(id).hidden=Boolean(you.cellar);
  if (world.realm()?.loops) $("map-btn").hidden=true;
  play.classList.toggle("far",Boolean(you.there));
  $("slots").hidden=true;
  if (you.there) drawFarPanel(you,world.realm());
  else $("objective").textContent = you.cellar ? "Basement · Choose an exit" : mine ? mine.name+(you.drill ? " · Practice" : "") : you.drill ? "Practice" : hiker ? "East crossing" : "Western diamondback";
  if (hiker && !you.there) $("stats-row").textContent = `${you.bites}/3 bites`+(first.has("points") ? `　 ${you.score} pts　 ${you.total} total` : "");
  $("honors").hidden=!you.honors?.length;
  if (you.honors?.length) {
    $("honors").textContent="◇ "+you.honors.at(-1);
    if (previous?.id===you.id && previous.honors && previous.honors.length<you.honors.length)
      notice("New distinction · "+you.honors.at(-1));
  }
  $("banked").hidden=!practice || you.drill || Boolean(you.there);
  if (practice && !you.drill) {
    const current=you.journal || myJournal;
    $("banked").textContent=(you.bonus ? "+"+you.bonus+"% · " : "")+
      (hiker ? "" : current!.total+" total · ")+progressText(current!);
  }
  const length = FINISHES[0]!.x - STARTS[0]!.x;
  $("progress").style.width = Math.max(0, Math.min(100, (you.x - STARTS[0]!.x) * 100 / length)) + "%";
  $("traits").textContent = traitLine(data);
  $("pick").hidden = !hiker || you.pick || !entrance;
  $("mine").hidden = you.drill || !vein || !you.pick || you.collected.includes(vein.id) || data.gems.length > 0 ||
    !(you.legend || needsStone(you.guide,vein.id));
  $("claim-gem").hidden = you.drill || !vein || !data.gems.length;
  $("claim").hidden = !you.bond && !data.newborns.some(n=>n.inReach);
  $("claim").firstChild!.textContent=hiker ? "Claim newborn" : !you.bond ? "Coil and bond" : "Cancel bond";
  $("bond-meter").hidden=!you.bond;
  if (vein && you.pick && !atRock) {
    setView("eyes");
    aimAtVein();
  }
  atRock = Boolean(vein && you.pick);
  if (you.miningUntil && you.miningUntil !== lastMine) {
    lastMine = you.miningUntil;
    setTimeout(() => audio.chip(), 580);
  }
  if (!hiker && !claimed && you.journal?.leads.length!>(previous?.journal || myJournal)?.leads.length!)
    notice("Habitat clue unlocked · The map tracks it");
  if (claimed) {
    const gain=you.claimPoints ? " · +"+you.claimPoints+" pts" : "";
    notice((leadFor(you.claimedForm)?.name || "Newborn")+(hiker ? " claimed" : " bonded")+gain+
      (you.journal?.leads.length!>(previous?.journal || myJournal)?.leads.length! ? " · New clue on M" : "")+
      " · You own "+countOf(specimens.length+1));
    // The new snake is in the player's collection from now on.
    loadCollection().catch(()=>{});
  }
  if (hiker) {
    $("balance").hidden=!you.bites || you.bites>=3;
    $("balance").textContent=you.bites===1 ? "Unsteady footing" : "Losing balance";
    $("balance").classList.toggle("severe",you.bites===2);
  } else $("balance").hidden=true;
  if (bitten) {
    // Nobody lifts a snake while they stumble from its teeth.
    reeling=trailTime()+1500;
    notice("Snakebite · " + you.bites + " of 3");
  }
  nameHand();
  if (you.finished && !runEnded) {
    runEnded=trailTime();
    $("fish").hidden=true;
    letGo();
    if (you.bites>=3) {
      for (const dialog of document.querySelectorAll<HTMLDialogElement>("dialog[open]")) dialog.close();
      if (world.view()!=="follow") setView("follow");
      world.resetZoom();
    }
  }
}

function showResult(you: You, world: World) {
  if (you.bites>=3) {
    // Wait for the last rendered pose, even on a slow device.
    if (world.falling(you.id)) return;
    resultAfter ||= performance.now()+800;
    if (performance.now()<resultAfter) return;
  }
  if (!$("result").open && you.scoreSaved !== undefined) {
    $("outcome").textContent = you.bites >= 3 ? "Three bites" : you.clean ? "Clean crossing" : "Crossing complete";
    $("tally").textContent = `+${you.score} points${you.bites<3 && you.scoreSaved ? " banked" : ""} · ${you.total} total`;
    const unlocked=you.journal ? you.journal.leads.length-myJournal!.leads.length : 0;
    if (unlocked>0 && first.has("clue")) $("tally").textContent+=" · "+unlocked+" new habitat clue"+(unlocked===1 ? "" : "s");
    const took=Math.floor((runEnded-runStarted)/1000);
    $("record").textContent = you.scoreSaved
      ? `${took<120 ? took+" seconds" : Math.floor(took/60)+" min "+took%60+" s"} · ${you.bites+(you.healed || 0)} ${you.bites+(you.healed || 0)===1 ? "bite" : "bites"}${you.collected.length ? " · Gems " + you.collected.length : ""}`
      : "The trail recorded your score. The private API could not confirm the save.";
    for (const dialog of document.querySelectorAll<HTMLDialogElement>("dialog[open]")) dialog.close();
    audio.quiet();
    if (you.bites<3 && you.scoreSaved) audio.crossing();
    $("rerun").hidden=!you.legend;
    if (you.legend) legend.result();
    else $("spoils").hidden=true;
    $("result").showModal();
  }
}

/** Whatever takes longer to read stays longer. */
function notice(text: string,ms=Math.max(3000,1000+55*text.length)) {
  statusEl.textContent = text;
  // These cover the trail, so they say the same themselves, for as long as they are open.
  if ($("bag").open) $("bag-says").textContent = text;
  if ($("stove").open) $("stove-says").textContent = text;
  lookedAt = saidAt = trailTime();
  messageUntil = lookedAt + ms;
}
/**
 * A message lasts for as long as somebody can read it. No time passes for it
 * behind a dialog or the words about a dead connection, until there is
 * something to see of a new world, or while the picture stands still, as it
 * does for seconds when a world is new.
 * Returns whether the words are hidden now.
 */
function keepMessage(you: You) {
  const now=trailTime(), since=now-lookedAt, hidden=Boolean(document.querySelector("dialog[open]")) || !$("unheard").hidden || !world?.seen(you);
  if (messageUntil>lookedAt) messageUntil+=hidden ? since : Math.max(0,since-1000);
  lookedAt=now;
  return hidden;
}

function showStamina(you: You, now: number) {
  if (!you.stamina) return;
  const {ms,running,locked} = you.stamina;
  const elapsed = now-staminaAt;
  const active = running && !locked && elapsed < MAX_STEP_MS && (keys.has("shift") || pad.running())
    && (routeTarget || pad.way() || ["w","a","s","d","arrowup","arrowleft","arrowright","arrowdown"].some(k=>keys.has(k)));
  const charge = active ? Math.max(0,ms-elapsed*(you.kit?.fedUntil!>trailTime() ? .5 : 1)) : recover(ms,elapsed);
  const waiting = locked && charge < SPRINT_MS;
  const remaining = waiting ? (1-charge/SPRINT_MS)*RECOVERY_MS : charge+Math.min(charge,Math.max(0,(you.kit?.fedUntil || 0)-trailTime())/2);
  const text = waiting ? "Recover" : "Sprint";
  if ($("stamina-label").textContent !== text) $("stamina-label").textContent = text;
  $("stamina").classList.toggle("spent",waiting);
  // A far world shows it only while it is less than full.
  $("stamina").classList.toggle("full",!waiting && charge>=SPRINT_MS);
  $("energy").style.transform = "scaleX(" + charge/SPRINT_MS + ")";
  const seconds = Math.ceil(remaining/1000) + " s";
  if ($("energy-time").textContent !== seconds) $("energy-time").textContent = seconds;
}

let bellAt=0;
$("fish").onclick=()=>{
  const job=$("fish").dataset.job;
  if (!job || you?.finished) return;
  const yaw=world!.yaw();
  routeTarget=null;
  if (job==="bell") {
    if(trailTime()-bellAt>3500) {
      bellAt=trailTime();
      audio.bell();
      notice("The bell echoes across the chasm");
    }
    return;
  }
  if (job==="cover") {
    if (world!.view()==="eyes" && logMouth(you!)) setView("follow");
    send({type:"cover"});
    return;
  }
  if (job==="cast") setView("follow");
  send({type:"fish",job,dx:-Math.sin(yaw),dz:-Math.cos(yaw)});
};

function fieldAction(you: You, world: World, now: number) {
  const button=$("fish"), kit=you.kit;
  button.hidden=true;
  button.dataset.job="";
  button.classList.toggle("tug",Boolean(you.line?.tug));
  $("kit").hidden=true;
  function offer(job: string,label: string) {
    button.hidden=false;
    button.dataset.job=job;
    if (button.firstChild!.textContent!==label) button.firstChild!.textContent=label;
  }
  if (you.role==="snake") {
    $("kit").hidden=false;
    $("kit").textContent=(now<you.boostUntil! ? "Burst · "+Math.ceil((you.boostUntil!-now)/1000)+" s" :
      now<you.recoverUntil! ? "Slowed · "+Math.ceil((you.recoverUntil!-now)/1000)+" s" : (touch.matches ? "Tap twice" : "Shift")+" · Burst ready")+
      (you.biteCredits==null ? "" : "　 Kin "+you.biteCredits+"/3");
    if (you.carriedBy) return "On the fork · One attempt every 10 s";
    if (now<you.stunUntil!) return "Stunned · "+Math.ceil((you.stunUntil!-now)/1000)+" s";
    if (you.bond) {
      const remaining=Math.max(0,you.bond.ms-performance.now()+staminaAt);
      ($("bond-meter").firstChild as HTMLElement).style.transform="scaleX("+(1-remaining/you.bond.duration)+")";
      return "Hold still · Bonding "+(remaining/1000).toFixed(1)+" s";
    }
    if (!$("claim").hidden) return "Newborn in reach · Stay still to bond";
    if (you.passageUntil) return "Slipping through the fissure…";
    if (you.hollow) {
      const dx=you.x-you.hollow.x;
      offer("cover","Leave log");
      return Math.abs(dx)<.85 ? "Concealed · Crawl to either end" : "Concealed · Aim "+(dx>0 ? "east" : "west")+" and strike";
    }
    if (!you.latched && you.snake?.stage!=="newborn" && !you.cooldownMs && !you.jumping) {
      if (logMouth(you)) {
        offer("cover","Slip inside");
        return "Hollow log · Strike from either end";
      }
      if (fissureAt(you) && !(now<you.nextPassage!)) {
        offer("cover","Enter fissure");
        return "Snake passage · Loose stones give you away";
      }
    }
    if (you.latched) {
      offer("release","Let go");
      return "Attached · Stay on for a surprise bite";
    }
    if (view.canLatch) {
      offer("latch","Latch onto hook");
      return "Hide under the float";
    }
    if (practice && view.trainer?.mode==="fish" && view.trainer.bites<3) return "Rowan is fishing · Swim to the red float";
    return;
  }
  if (!kit || you.there) return;
  const fed=Math.ceil((kit.fedUntil-now)/1000);
  if (kit.tools) {
    $("kit").hidden=false;
    $("kit").textContent=kit.meal ? "Pack · "+kit.meal+" "+kit.species : fed>0 ? "Salmon · Double sprint · "+fed+" s" : kit.rod ? "Willow rod · Flax line" :
      "Axe & knife · Willow "+kit.cuts+"/3 · "+(kit.twine ? "Flax line" : "Flax "+Number(kit.flax)+"/1");
  }
  if (you.carrying) {
    const after=hands(" · Q to release","");
    if (atRange(you)) return kit.doseUsed ? "Dose already used"+after : kit.doseReady ? "Dose ready"+after : "Cabin cup · Collect venom"+hands(" with Q","");
    const nearest=Math.min(...CABINS.map(c=>Math.hypot(you.x-c.x,you.z-c.z)));
    return "Cabin cup · "+Math.round(nearest)+" m · Watch for escape bites";
  }
  if(atRange(you) && kit.doseReady) return you.bites ? "Q · Use prepared cabin dose" : "Dose ready · Return here if bitten";
  if (you.cellar) return;
  if (nearHatch(you) && !kit.cooking) return "Basement hatch · Safe passage between cabins";
  if (view.canFling && view.canFork) return "Porch guard · Fling it away or lift it for the cabin cup";
  if (view.canFling) return "Safe line · Fling the pursuer or wait for it to settle";
  if (view.canFork && cabinZone(you)) return "Q · Lift the waiting guard";
  if (cabinZone(you) && kit.hand!=="staff") return "I · Equip your walking stick to lift or fling guards";
  if (you.cabinDrill) {
    if(kit.doseUsed || you.sweepUntil) return "Practice complete · Hatch beside the back left wall";
    if(!cabinZone(you)) return "Run straight to the cabin · Stop on the porch";
    if(view.canFork) return hands("Q to lift","Lift")+" the guard · Carry it to the cup by the stove";
    return "Stay on the porch near the brass line";
  }
  // Keep the interaction key available for a nearby claim or mine entrance.
  if (!you.line && (["claim","shaft","mine","claim-gem"] as const).some(id=>!$(id).hidden)) return;
  if(you.z<0) {
    const place=mineAt(you.x)?.cells.find(c=>c.high && c.name && Math.hypot(you.x-c.x,you.z-c.z)<3.8);
    // Around midnight something answers it, and that has a button of its own.
    if(place?.name==="Bell tower" && !you.chance && now-bellAt>3500) {
      offer("bell","Ring the bell");
      return "Bell tower · Pull the rope";
    }
    if(place?.name==="Star grotto") return "Look up at the glow above the opals";
    if(place?.name==="Survey camp") return "Survey camp · Both stairways lead back to the bridge";
  }
  if (view.dust?.length) return "Loose stones shifting near a fissure";
  if (kit.meal==="raw") {
    if (kit.cooking) return "Cooking "+kit.species+" · Stay at the range · "+Math.max(0,(kit.cooking-now)/1000).toFixed(1)+" s";
    if (atRange(you)) {
      offer("cook","Cook "+kit.species);
      return "Cabin refuge · Iron range";
    }
    if (refuge(you)) return "Cabin refuge · Approach the iron range";
    if (!mineAt(you.x)) {
      const d=(c: Point)=>Math.hypot(you.x-c.x,you.z-c.z-3);
      const c=CABINS.reduce((a,b)=>d(a)<d(b) ? a : b);
      return "Cook it in a cabin · "+directionArrow(Math.atan2(you.x-c.x,you.z-c.z-3)-world.yaw())+" "+Math.ceil(d(c))+" m to its porch";
    }
  }
  if (kit.meal==="cooked" && kit.species==="trout") {
    if (kit.troutUsed || !you.bites) {
      offer("eat","Clear pack");
      return kit.troutUsed ? "Trout recovery already used" : "Keep trout for your next bite";
    }
    offer("eat","Eat trout · Heal one bite");
    return "One trout recovery per crossing";
  }
  if (kit.meal==="cooked" && fed<=0) {
    offer("eat","Eat salmon · 45 s");
    return "Cooked salmon · 24 seconds of sprint";
  }
  if (refuge(you)) return "Cabin refuge · Safe from bites";
  if (you.safeUntil!>now) return "Nothing bites you for "+Math.ceil((you.safeUntil!-now)/1000)+" s";
  if (you.line) {
    const line=you.line;
    if (line.reel!=null) return "Reeling in…";
    offer("release",line.tug ? "Drop line" : "Pull in line");
    if (line.tug) return "A tug! · Auto-reel in "+(Math.max(0,line.tug-performance.now()+staminaAt)/1000).toFixed(1)+" s";
    return line.age<CAST_MS ? "Casting…" : "Watch the float · A snake can take the hook";
  }
  if (kit.busy>now) return {tools:"Taking tools…",cut:"Cutting flax…",chop:"Chopping willow…",twist:"Twisting fibers…",craft:"Binding the rod…"}[kit.job as Work];
  const task=gathering(you);
  if (task) {
    offer(task.action,task.label);
    const how=hands("Click or press F","Tap");
    return {tools:"Fishing tools · West bank",chop:hands("Click or press F to swing","Tap to swing"),cut:"Cut blue flax · "+how,twist:"Roll the fibers · "+how,craft:"Bind the line · "+how}[task.action as Work];
  }
  if (!nearFishing(you)) return;
  if (kit.rod && !you.water && !kit.meal) {
    if (castPoint(you,-Math.sin(world.yaw()),-Math.cos(world.yaw()))) {
      offer("cast","Cast line");
      return "Stand still after casting";
    }
    if (Math.abs(you.x-40)<10) return "Face open water from the bank";
  }
  if (!kit.rod && BANKS.some(b=>Math.hypot(you.x-b.willow.x,you.z-b.willow.z)<8))
    return beside(!kit.tools ? "A willow like this makes a fishing rod. Look for the axe on a stump" : kit.cuts<3 ? "Find the willow with two gold bands" : "Look for blue flax near the river");
}

/** What a place says to whoever comes to it. It does not go on saying it while they stay. */
const besides={words:"",since:0,seen:0};
function beside(words: string) {
  const now=performance.now();
  if (words!==besides.words || now-besides.seen>40000) Object.assign(besides,{words,since:now});
  besides.seen=now;
  return now-besides.since<9000 ? words : undefined;
}

function guide(you: You, world: World) {
  keepMessage(you);
  const now = trailTime();
  $("mine").disabled = now < you.miningUntil;
  $("claim-gem").disabled = now < you.miningUntil;
  const mine = mineAt(you.x);
  const entrance = MINES.find(m => Math.hypot(you.x-m.x,you.z-m.z)<9);
  const vein = veinAt(you.x,you.z);
  const snake = you.role === "snake", kit = you.kit;
  if (snake) {
    const wait=Math.ceil((you.cooldownMs-(performance.now()-staminaAt))/1000);
    const status=you.hidden && !(wait>0) && now>=you.jumpUntil ? "Hidden" : now<you.uncoilUntil! ? "Uncoiling" : you.carriedBy ? "Held" : wait>0 ? wait+" s cooldown" : now<you.jumpUntil ? "Striking" : you.stance==="coil" ? "360° bite" : "Forward bite";
    const stats=(you.there ? "" : you.score+" pts　 ")+you.stance+"　 "+status;
    if ($("stats-row").textContent!==stats) $("stats-row").textContent=stats;
  }
  let meters = you.there ? far.meters(you,world.yaw()) : snake ? (you.water || "On land") : updateCompass(you, world.yaw(), !first.has("progress"));
  if (snake && view.signal && !you.bond) {
    const arrow=directionArrow(view.signal.sector*Math.PI/4-world.yaw());
    meters=arrow+(view.signal.fresh ? " Fresh vibrations" : " Newborn scent");
  }
  if (you.cellar) meters="From "+cabinName(you.cellar.home)+" · 1 west, 2 east";
  legend.hud(you,view,world.yaw());
  far.tick(you,world!.yaw());
  const tick=ticks.hear(you,view.snakes,world.yaw(),performance.now()/1000);
  if (tick) {
    audio.tick(tick.side,.05+.16*tick.near);
    if (now>=messageUntil) notice(tick.words,1700);
  }
  audio.ambience(you,mine || you.cellar || you.there ? 0 : 20);
  const here = you.finished || you.cellar ? "camp" : you.there ? PAINTERS[you.there.id]?.music ?? "mine" : mine ? "mine" : isNight(view.sky) ? "night" : "day";
  audio.place(here);
  showPlace(here);
  if (mine) {
    const landmark = mine.cells.find(c => surveyed.has(c) && c.name && Math.hypot(you.x-c.point.x,you.z-c.point.z)<7);
    meters = (landmark?.name || (you.z<-52.5 ? "High gallery" : you.z<0 ? "Upper passage" : you.z<RAIL_END ? "Natural cavern" : "Gallery")) + " · " + Math.round(Math.hypot(you.x-mine.exit.x,you.z-mine.exit.z)) + " m to exit";
  }
  if ($("meters").textContent !== meters) $("meters").textContent = meters;
  const carried=Boolean(you.carriedBy);
  $("fangs").hidden=!carried;
  if (carried) {
    const flash=!you.attempted && now>=you.flashAt! && now<you.flashAt!+850;
    $("fangs").classList.toggle("open",flash);
    $("fangs").lastElementChild!.textContent=flash ? hands("Bite now · Space","Bite now") : you.attempted ? "Attempt used" : "Wait for the flash";
  }
  $("kin").hidden=!snake || carried || you.biteCredits!==3;
  const ready=!snake && atRange(you) && you.bites && kit?.doseReady;
  $("staff").hidden=snake || you.bites>=3 || now<reeling || Boolean(you.line) || !(you.carrying || view.canFork || ready);
  keyed($("staff"),you.carrying ? (atRange(you) && !kit?.doseUsed && !kit?.doseReady
    ? "Collect venom" : "Release") : ready ? "Use cabin dose" : "Lift snake","Q");
  $("sweep").hidden=snake || !sweepZone(you) || !view.canFling;
  $("hatch").hidden=snake || Boolean(you.cellar || you.carrying || you.line || kit?.cooking) || !nearHatch(you);
  const safe=you.cellar ? "Safe underground" : !snake && cabinZone(you) ? (refuge(you) ? "Safe inside cabin" : "Safe · Porch") : now<you.spawnUntil ? "Invisible · Protected "+Math.ceil((you.spawnUntil-now)/1000)+" s" :
    !snake && !you.there && gateRefuge(you.x,you.z) ? (you.x>0 ? "Safe · Cross the gate to bank points" : "Safe trailhead") : "";
  $("protection").hidden=!safe;
  $("protection").textContent=safe;
  const contextual=fieldAction(you,world,now);
  if (you.there && now>=messageUntil) {
    const text=far.company(you) || (you.there.haven ? far.haven(you,world.yaw()) : far.rattles(you,view,world.yaw()) || (you.hidden ? HIDES : ""));
    if (statusEl.textContent!==text) statusEl.textContent=text;
    return;
  }
  if (contextual && (you.line || you.latched || you.bond || now>=messageUntil)) {
    if (statusEl.textContent!==contextual) statusEl.textContent=contextual;
    return;
  }
  if (now < messageUntil) return;
  let text = "";
  if (mine) {
    if (nearExit(mine,you.x,you.z)) text = "Follow the rails"+hands(" · M for survey map","");
    if (you.z<4 && you.z>=-10) text = "Side passages beside the seams lead to the upper stairs";
    if (you.z<-10) text = you.z<-52.5 ? "High gallery · Descend the stairs to return" :
      you.z<-24 ? "Cross the span or climb higher"+hands(" · M for your route","") : "Walk up the timber steps";
    if (vein && !snake && !you.drill) {
      text = view.gems.length ? "Gem exposed" : vein.name + " · " + (you.strikes[vein.id] || 0) + " / " + MINE_HITS + " strikes";
      if (!you.pick) text = "Pickaxe at the entrance";
      if (now < you.miningUntil) text = "Striking…";
      if (you.guide) {
        const lead = leadFor(vein.id)!;
        const report = you.guide.hints?.[vein.id];
        if (vein.id===AMETHYST) {
          if (you.collected.includes(vein.id)) text="Amethyst · Distant hearing active · Finish to save";
          else if (you.guide.clues.includes(vein.id)) text="Amethyst · Distant hearing active";
          else if (now>=you.miningUntil) text+=" · Hear distant rattles";
        } else if (you.collected.includes(vein.id)) text = (report?.habitat || "No recent signs") + hands(" · M for field notes","");
        else if (you.guide?.owned.includes(vein.id)) text = lead.name + " · Already collected";
        else if (you.guide?.clues.includes(vein.id) || you.guide?.earned?.includes(vein.id)) text = (report?.habitat || lead.stone) + " · Clue saved";
        else if (!view.gems.length && now >= you.miningUntil) text += practice ? " · Tracks " + lead.name : " · Habitat clue";
      } else if (you.collected.includes(vein.id)) text = "Gem collected · +50 pts";
    }
  } else if (snake) {
    text = you.legend ? hunted(you,view,world.yaw()) || traitLine(view) : view.trainer ? "Rowan · " + view.trainer.mode + " · " + view.trainer.bites + "/3 bites"+hands(" · Esc to reset","") : traitLine(view);
    if (!you.legend && view.trainer?.bites===1) text="Rowan · 1/3 bites · Unsteady footing";
    if (!you.legend && view.trainer?.bites===2) text="Rowan · 2/3 bites · Losing balance";
    if (you.hidden) text=HIDES;
    if (you.nestEdge) text = "Edge of your nest · Turn back or follow the boundary";
    if (!you.legend && view.trainer?.bites===3) text = "Practice complete · "+hands("Esc to reset Rowan","The menu resets Rowan");
    if (view.signal) text=view.newborns.length ? "Newborn nearby · Look for the heart" : "Follow the scent arrow";
    else if (view.tracks?.[0]?.fresh) text="Scent trail · Heading "+view.tracks[0].direction;
  } else if (entrance) {
    text = entrance.name + " · Enter from the south";
    if (entranceAt(you.x,you.z)) text = you.pick ? "Gear equipped" : "Take your gear before descending";
  } else if (now - runStarted < 6000) {
    text = you.drill ? "Practice · No rewards" : STARTS[$("start-point").selectedIndex]!.name+" · Reach any gate in the east";
  } else if (!first.has("views")) {
    // Signs of snakes mean something to whoever knows their way.
  } else if (view.newborns.length) {
    const here = view.newborns[0];
    text = (leadFor(here.traits?.lineage)?.name || "Newborn") + " nearby · Look for the heart";
  } else {
    const track = view.tracks?.[0];
    if (track) text = track.kind + (track.fresh ? " · Fresh · Heading " + track.direction : " · Fading");
  }
  // Signs lie close together, and one after another could not be read. So each stays for a moment.
  const sign=Boolean(text) && !snake && !mine && !entrance;
  if (sign && statusEl.textContent && now<signUntil) return;
  if (sign && statusEl.textContent!==text) signUntil=now+2500;
  if (statusEl.textContent !== text) statusEl.textContent = text;
}

/** What a snake that hides should know. */
const HIDES="Hidden · Only your rattle and your crown show, and it ticks";

function traitLine(data: View) {
  if (!you) return "";
  if (you.snake) return snakeTraits(you.snake);
  const self = you.id;
  // A claimed snake shows its traits itself. A newborn has them apart.
  const nearby: SnakeSeen & Partial<Pick<NewbornSeen, "traits" | "unclaimed">> | undefined = data.snakes.find((item) => item.id !== self) || data.newborns[0] as Partial<SnakeSeen> as SnakeSeen;
  if (!nearby) return "";
  const line = nearby.traits ? snakeTraits({ ...nearby.traits, stage: nearby.stage }) : snakeTraits(nearby);
  return nearby.unclaimed ? `unclaimed · ${line}` : line;
}

function snakeTraits(traits: Partial<Snake> & {distinction?: string | null}) {
  const parts = [traits.epic ? "epic " + words(traits.epic) : "", traits.palette, traits.pattern, traits.rare, traits.pupil && traits.pupil !== "slit" ? traits.pupil + " eyes" : "", traits.fangs && traits.fangs !== "ivory" ? traits.fangs + " fangs" : "", traits.distinction, traits.stage, traits.ageDays != null ? `${traits.ageDays}d` : ""]
    .filter(Boolean);
  return parts.join(" · ");
}

function claimFind(kind: string) {
  if (!you) return;
  const bond = you.bond;
  const item = kind === "gem" ? (view.gems || []).find((gem) => gem.found)
    : view.newborns.find(n=>n.inReach && (!bond || n.id===bond.id));
  if (kind==="snake" && role==="snake") {
    routeTarget=null;
    if (you.bond) return send({type:"cancelBond"});
    if (item) return send({type:"bond",id:item.id});
  }
  if (item) return send({type:"claim",kind,id:item.id});
  statusEl.textContent = kind === "gem" ? "Find a gem in the mineshaft first." : "Find a newborn first.";
}

function jumpBite() {
  const yaw = world ? world.yaw() : 0;
  send({ type: "jumpBite", dx: -Math.sin(yaw), dz: -Math.cos(yaw) });
}

function send(payload: ToTrail) {
  // What nobody hears now would all happen at once when they do.
  if (!line.quiet()) trail?.send(payload);
}

function setView(mode: ViewMode) {
  routeTarget = null;
  if (world) world.setView(mode);
  for (const name of ["eyes", "follow", "trail"] as const) {
    $(`view-${name}`).setAttribute("aria-pressed", name === mode ? "true" : "false");
  }
  refreshHint();
}

function refreshHint() {
  const mode = world ? world.view() : "eyes";
  const snake = role === "snake", wing = you?.flight?.wing;
  const climbs = Boolean(you) && !you!.there && nearClimb(you!.x,you!.z);
  setText($("hint"), wing === "leaf" ? "A D lean. S slows you down. You land where your shadow is. Drag to look."
    : wing === "ribs" ? "A D lean. You land where your shadow is. Drag to look."
    : wing ? "Down you go. Nobody gets hurt here."
    : you?.climbed != null ? (you.climbed < 1 ? "Up. Drag to look." : "Space steps off. Drag to look.")
    : snake
    ? (mode === "trail"
      ? "WASD or click to crawl. C coil. Space bite. Right-drag to look."
      : mode === "eyes"
        ? "W S crawl. A D or left right arrows turn. C coil. Space bite. Drag to look."
        : "WASD crawl. Shift burst. C coil. Space bite. Drag to look.")
    : mode==="follow" && first.legs()<2 ? (first.legs() ? "WASD walk. Shift runs. Space jumps. Drag to look." : "WASD walk. Drag to look.")
    : mode === "trail" ? footKeys("WASD or click to walk.","Right-drag to look.",you ?? {role:"hiker"},climbs)
    : footKeys(mode === "eyes" ? "W S walk. A D turn." : "WASD walk.","Drag to look.",you ?? {role:"hiker"},climbs));
}

function onCanvasClick(event: MouseEvent) {
  if (!you || !world || event.altKey) return;
  if (!tap) return;
  if (!$("fish").hidden && ["chop","cut","twist","craft"].includes($("fish").dataset.job!)) return $("fish").click();
  if (!$("mine").hidden) return $("mine").click();
  if (!$("pick").hidden) return $("pick").click();
  if (!$("shaft").hidden) return $("shaft").click();
  if (world.view() !== "trail") return;
  const point = world.pick(event.clientX, event.clientY);
  if (!point) return;
  routeTarget = point;
}

/** How often this player has been in the air since the page opened. */
let flights = 0;
/** What was last said to the server about a flight, and when. */
let steered = "", steeredAt = 0;
/** Lean and pull, as long as somebody is in the air. True if they are, or up on a branch: there nobody walks. */
function fly(now: You, finger: ReturnType<typeof pad.way>, time: number) {
  pad.fly(Boolean(now.flight));
  if (now.flight) {
    const ask = steering(keys,finger);
    if (ask.lean || ask.pull) routeTarget = null;
    else if (routeTarget) {
      // A click in the high view is a place to fly to.
      const off = Math.atan2(routeTarget.x-now.x,routeTarget.z-now.z)-now.flight.way;
      ask.lean = Math.max(-1,Math.min(1,-2*Math.atan2(Math.sin(off),Math.cos(off))));
    }
    const text = JSON.stringify(ask);
    if ((text !== steered && time-steeredAt > 45) || time-steeredAt > 400) {
      steered = text;
      steeredAt = time;
      send({type:"fly",...ask});
    }
  } else steered = "";
  return Boolean(now.flight) || now.climbed != null;
}

/** Since when the buttons are unfolded on a phone, or 0. */
let toolsSince = 0;
/** What the screen says now, over the trail. Where nobody could read it, it all waits. */
function say(you: You) {
  const now=performance.now();
  if (keepMessage(you)) { turns.rest(now); legend.rest(now); return; }
  const danger=calm(now,inDanger(you,view)), end=seesAnEnd(you);
  // On a phone the choices at a ring need the room, so everything else comes after them.
  // The buttons that somebody has just unfolded there need it too.
  toolsSince=small.matches && !$("tools").classList.contains("folded") ? toolsSince || now : 0;
  const held=danger || (small.matches && !$("doors").hidden && $("doors").childElementCount>1) || (toolsSince>0 && now-toolsSince<12000), aside=held || end;
  play.classList.toggle("careful",danger);
  play.classList.toggle("finale",end);
  // Somebody new hears one thing at a time, and then has a while to look about.
  const rest=first.rest(), said=legend.free(now), quiet=rest ? Math.max(turns.free(now),said,first.quiet())+rest : undefined;
  if (turns.free(now)===now || said===now) first.spoke(now);
  // A card that is up is read to the end.
  turns.tick(now,aside || watches(you) || skyShows(you),danger && !end,quiet,rest>0 && said===now);
  // A phone has room for a story only at the edge, whatever goes on.
  play.classList.toggle("aside",aside || (small.matches && !$("moment").hidden && $("moment").className==="tale"));
  // There a message has the room of the cards as well, so they wait for it, and a name waits for them all.
  // What a story says is at the side while the rest waits, and that is where the cards are on a wide screen.
  const told=!$("moment").hidden, message=told || !$("tip").hidden || !$("biter").hidden;
  legend.drawCards(now,danger || end || ((rest>0 || small.matches) && (held || message)),aside && told,quiet);
  names.tick(now,you.there?.id ?? "valley",you,world?.yaw() ?? 0,held,message || end || ((rest>0 || small.matches) && $("toasts").childElementCount>0) || (quiet!==undefined && now<quiet),rest>0);
}

const picture=makeSpare(), awake=awaking();
/** Draw the trail, and then the words and the sounds of whoever is on it. None of these can stop another. */
function drawView(world: ReturnType<typeof createWorld>,you: You) {
  picture.spare("The trail",()=>world.render({you,view}),()=>{ statusEl.textContent="The picture has stumbled. It gets up again in a moment."; });
  if (awake(you.there?.id ?? "valley",performance.now())) send({type:"awake"});
  picture.spare("What is said",()=>{
    talk.draw(world);
    tags.draw(world,you,view);
    carried.draw(you.there?.id ?? "valley",world.inPicture);
  },()=>{});
  picture.spare("What is heard",()=>audio.hikers(you,view.hikers,world),()=>{});
  if (you.finished) showResult(you,world);
}

/** How large the window was when the world was drawn behind an open journal, or nothing while there is none. */
let behind = "";
/** Nobody looks at the world behind an open journal, so it stands still there, and the pages have all the time. */
function covered(you: You) {
  const size = book.isOpen && !you.finished ? `${innerWidth} ${innerHeight}` : "", drawn = size === behind;
  behind = size;
  return size !== "" && drawn;
}

/** Since when there has been nothing to see of the world they are in. */
let comingSince = 0;
/** Not a word about a world that is here in a moment. */
const SOON = 400;
/** The trail waits a minute for a page that draws. By now it has said whether it still does. */
const LATE = 5000;
/** Whether there is nothing to draw yet of the world they are in. The last picture stays, and the page says what it is waiting for. The first picture may take a while too, but only drawing brings it on. */
function onItsWay(you: You) {
  const now=performance.now(), coming=Boolean(world) && !world!.seen(you);
  comingSince=coming ? comingSince || now : 0;
  const late=coming && now-comingSince>SOON;
  play.classList.toggle("coming",late);
  $("coming").hidden=!late || line.quiet();
  if (late) setText($("coming-safe"),you.along ? "It is a large one. You go along with your company meanwhile, and breathe as you go." : !you.held && now-comingSince>LATE ? "It is a large one, and it is late. "+(you.there ? "Your air runs again. " : "")+"If nothing comes, load the page again: you stand where you stood." : "It is a large one. Nothing happens to you until it is here.");
  const empty=coming && !world!.built(you);
  if (empty) world!.enter(you);
  return empty;
}

/** The next picture comes only when the first one is on the screen. */
function nowDrawn() {
  if (drawn || !running || welcomed!==turn || you?.x===undefined || !world?.seen(you)) return;
  drawn = true;
  send({type:"here",drawn});
}

/** Whether there is somebody to draw: the first view brings them. */
const about=()=>running && Boolean(you?.look || you?.snake);

/** What the player does, and what the screen says of it. */
function act() {
  if (!about()) return;
  if (you && !you.finished && !document.querySelector("dialog[open]")) {
    if (world) guide(you,world);
    const eyes = !you.cellar && world && world.view() === "eyes";
    const now = performance.now();
    showStamina(you, now);
    const way = pad.way(), flying = fly(you,way,now);
    const turnDt = Math.min(0.1, lastTurnAt ? (now - lastTurnAt) / 1000 : 0.016);
    if (eyes && world && !flying) {
      let turn = 0;
      if (keys.has("arrowleft") || keys.has("a")) turn += 1;
      if (keys.has("arrowright") || keys.has("d")) turn -= 1;
      turn -= way?.x || 0;
      if (turn) world.turn(turn * 1.8 * turnDt);
    }
    lastTurnAt = now;
    let dx = 0;
    let dz = 0;
    if (keys.has("arrowup") || keys.has("w")) dz -= 1;
    if (keys.has("arrowdown") || keys.has("s")) dz += 1;
    if (!eyes && (keys.has("arrowleft") || keys.has("a"))) dx -= 1;
    if (!eyes && (keys.has("arrowright") || keys.has("d"))) dx += 1;
    if (way && !eyes) {
      dx += way.x;
      dz += way.y;
    }
    // Through the eyes the sides turn, so only a press well up or down walks.
    if (way && eyes && Math.abs(way.y) > .35) dz += Math.sign(way.y);
    // A scene may set them walking. Any step of their own ends it, as it ends a walk that they pressed for.
    routeTarget = world?.strolled() ?? routeTarget;
    if (!mayStep(Boolean(you.along),Boolean(dx || dz || routeTarget))) {
      dx = dz = 0;
      routeTarget = null;
    }
    if (flying) dx = dz = 0;
    if (dx || dz) routeTarget = null;
    // Where a world ends, whoever walks straight on is turned round.
    const realm = you.there && dz < 0 ? world?.realm() : null;
    if (realm && !reduced.matches) world!.turn(turnAtEnd(realm, you, world!.yaw(), turnDt, over(you.there!.marks)?.open));
    if (routeTarget && Math.hypot(routeTarget.x - you.x, routeTarget.z - you.z) < 0.4) routeTarget = null;
    const hiker = you.role === "hiker";
    const sprint = keys.has("shift") || pad.running() || Boolean(routeTarget?.fast);
    // Two taps give a snake one burst. It would start another as soon as it could.
    if (!hiker && pad.running() && you.boostUntil! > trailTime()) pad.walk();
    const stepDue = now - lastStepAt >= (hiker ? STEP_MS : 120);
    if (routeTarget && stepDue && !flying) {
      lastStepAt = now;
      send({type:"move", x: routeTarget.x, z: routeTarget.z, sprint});
    }
    if ((dx || dz) && stepDue) {
      lastStepAt = now;
      const yaw = world && !you.cellar ? world.yaw() : 0;
      const forwardX = -Math.sin(yaw);
      const forwardZ = -Math.cos(yaw);
      const rightX = Math.cos(yaw);
      const rightZ = -Math.sin(yaw);
      const step = hiker ? 1.85 : 1.5;
      send({
        type: "move", sprint,
        x: you.x + (forwardX * -dz + rightX * dx) * step,
        z: you.z + (forwardZ * -dz + rightZ * dx) * step,
      });
    }
  }
  // The air runs on behind an open bag, and so do its bar and the breath.
  else if (you && !you.finished && world) far.tick(you,world.yaw());
}

function draw() {
  if (!about()) return;
  if (you?.role) say(you);
  if (world && you?.role && !onItsWay(you) && !covered(you)) drawView(world,you);
  if (!drawn) requestAnimationFrame(nowDrawn);
  // Another world, and it is not here yet.
  else if (you?.there && world && !world.seen(you)) {
    drawn=false;
    send({type:"here",drawn});
  }
}
const loop=createLoop([act,draw]);
