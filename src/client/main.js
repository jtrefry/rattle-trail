// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

import { passkeysWork, setupAccount } from "./account.js";
import { inspect, setupSwaps, showMarks } from "./records.js";
import { distinction } from "../reputation.js";
import { createWorld, createPreview } from "./world.js";
import { STEP_MS, MAX_STEP_MS, SPRINT_MS, RECOVERY_MS, recover } from "../stride.js";
import { createSnakePreview } from "./specimen.js";
import { LEAD_COST } from "../standings.js";
import { AMETHYST, GUIDE, knownForms, leadFor, needsStone, tracking } from "../field-guide.js";
import { createAudio } from "./audio.js";
import { BANKS, CAST_MS, castPoint, gathering, nearFishing } from "../fishing.js";
import { fissureAt } from "../passages.js";
import { tools, cabinName, nearHatch } from "../pack.js";
import { cabinZone, sweepZone, gateRefuge, logMouth, CABINS, atRange, refuge, STARTS, FINISHES } from "../layout.js";
import { VEINS, MINES, MINE_HITS, RAIL_END, mineAt, entranceAt, nearExit, veinAt } from "../mines.js";
import { setupLegend } from "./legend.js";
import { directionArrow, updateCompass, drawMap, recordSurvey } from "./navigation.js";
import { localSnake, normalizeLook, LOOK_COLORS, LOOK_BODIES, LOOK_CLOTH, LOOK_HAIRS, LOOK_SKINS } from "../look.js";

const gate = document.getElementById("gate");
const play = document.getElementById("play");
const canvas = document.getElementById("trail");
const statusEl = document.getElementById("status");
const keys = new Set();

let socket = null;
let you = null;
let view = { hikers: [], snakes: [], newborns: [], gems: [], food: [] };
let world = null;
let running = false;
let lastStepAt = 0;
let staminaAt = 0;
let lastTurnAt = 0;
const audio = createAudio();
const surveyed = new Set();
let preview;
let snakePreview;
let specimens = [];
let foundForms=[];
let records=new Map();
let savedLeads = [];
let myJournal;
let rankings;
let board = "total";
let role = "hiker";
let practice = false;
let saved = false;
let heartbeat;
let lastMine = 0;
let atRock = false;
let runStarted = 0;
let runEnded = 0;
let resultAfter = 0;
let routeTarget;
let messageUntil = 0;
let frameId;
const $ = id => document.getElementById(id);
const config = fetch("/config").then(response => response.json());

config.then(async settings => {
  practice = settings.practice;
  $("practice").hidden = !practice;
  $("speed").hidden = practice;
  if (practice) {
    $("start-point").add(new Option("River · Fishing practice",3));
    MINES.forEach((m,i)=>$("start-point").add(new Option(m.name+" · Upper cave practice",4+i)));
    $("start-point").add(new Option("Cabin · Chase practice",6));
    $("name").value = "Scout";
  }
  else {
    $("account-button").hidden = false;
    $("passkey-sign-in").hidden = !passkeysWork();
    const {signedIn} = await (await fetch("/session")).json();
    if (signedIn) {
      const {username,passkeys} = await account.load();
      $("sign-label").textContent = "Play as "+username;
      if (passkeys.length) $("passkey-sign-in").textContent = "Use another account";
    }
  }
  $("sign").disabled = false;
}).catch(() => showGateError("Could not load the trail. Refresh to retry."));

const legend = setupLegend({audio,playing:()=>!play.hidden});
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
    const {signedIn} = await (await fetch("/session")).json();
    if (!signedIn || (await account.load()).passkeys.length) return false;
    const status = await fetch("/account");
    if (!status.ok) throw Error("Your snakes could not be checked. Try again.");
    return (await status.json()).collection.length>0;
  },
});
/** A guest with snakes has something to lose. */
function showUnsaved() {
  $("unsaved").hidden = practice || saved || !specimens.length;
}
for (const [id,anywhere] of [["passkey-sign-in",false],["passkey-elsewhere",true]]) $(id).onclick = async () => {
  const buttons = [$("passkey-sign-in"),$("passkey-elsewhere")];
  $("gate-error").hidden = true;
  for (const button of buttons) button.disabled = true;
  try {
    const result = await account.signIn(anywhere);
    $("no-passkey").hidden = result!=="none here";
  } catch (error) {
    showGateError(error.message);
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
    const response = await fetch("/look");
    if (!response.ok) throw new Error("Your saved hiker is unavailable. Try again.");
    writeLookForm(normalizeLook(await response.json()));
    await loadCollection();
    if (!practice) legend.refresh();
    if (practice) $("player-name").textContent = $("name").value.trim() || "Scout";
    $("signin").hidden = true;
    $("outfit").hidden = false;
    $("hiker").click();
    preview ||= await createPreview($("preview"));
    preview(readLookForm());
  } catch (error) {
    showGateError(error.message);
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
  const field = event.target.id.slice(5);
  colorSelect(event.target);
  if (field === "height") updateHeight();
  preview?.(readLookForm(), field);
};
function updateHeight() {
  $("height-value").textContent = $("look-height").value + "%";
}
function showSnake() {
  if (role !== "snake") return;
  const chosen = specimens.find(item => item.id === $("snake-choice").value);
  const snake = chosen || localSnake();
  const life=records.get(chosen?.id);
  $("life-button").hidden=!life;
  showMarks(life);
  $("swap-button").hidden=!practice || !specimens.length;
  if (life) $("life-button").textContent=distinction(life)+" · History";
  $("portrait-button").hidden=!snake.pictures;
  $("snake-stage").textContent = chosen ? snake.stage : "Standard · Free to play";
  for (const card of $("characters").children) card.setAttribute("aria-pressed",String(card.value===$("snake-choice").value));
  $("snake-description").textContent = snake.stage === "newborn"
    ? "Stay within eight meters of your nest. Your range grows as you age."
    : "Follow newborn scent and press F to coil beside a snake. Stay still to bond and add it to your collection. You can also ambush hikers and hunt prey.";
  snakePreview ||= createSnakePreview($("diamondback"),$("snake-loading"));
  snakePreview.show(snake);
}
$("snake-choice").onchange = showSnake;
const picture = snake => `/pictures/${snake.pictures[["newborn","juvenile","adult"].indexOf(snake.stage)]}.webp`;
/** One card for the standard snake and one for each the player has claimed. */
function fillCharacters(preferred) {
  const kept = [preferred,$("snake-choice").value].find(id=>specimens.some(snake=>snake.id===id));
  const card = (id,name,detail,source) => {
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
    button.onclick = () => { $("snake-choice").value = id; showSnake(); };
    return button;
  };
  $("snake-choice").replaceChildren(new Option("Standard diamondback",""),...specimens.map(snake=>new Option(snakeName(snake),snake.id)));
  $("characters").replaceChildren(card("","Standard diamondback","Free to play","/diamondback.webp"),
    ...specimens.map(snake=>card(snake.id,snakeName(snake),
      (snake.epic ? "Epic " + words(snake.epic) : snake.rare ? "Rare " + words(snake.rare) : words(snake.palette+" "+snake.pattern))+" · "+snake.stage,
      snake.pictures && picture(snake))));
  $("snake-choice").value = kept ?? (practice ? "" : specimens[0]?.id ?? "");
}
// Each snake has a picture for each age, in the scene of its birthplace.
$("portrait-button").onclick=()=>{
  const snake=specimens.find(item=>item.id===$("snake-choice").value);
  $("portrait-name").textContent=snakeName(snake);
  $("portrait-picture").src=picture(snake);
  $("portrait-picture").alt=snakeTraits(snake);
  $("portrait-traits").textContent=snakeTraits(snake)+(snake.birthplace ? " · Birthplace: "+words(snake.birthplace) : "");
  $("portrait").showModal();
};
$("life-button").onclick=()=>inspect(records.get($("snake-choice").value));
setupSwaps({selection:()=>$("snake-choice").value,record:id=>records.get(id),refresh:loadCollection});
for (const option of ["hiker", "snake"]) {
  $(option).onclick = () => {
    role = option;
    $("hike").hidden = role === "snake";
    $("snake-info").hidden = role !== "snake";
    if (role === "snake") showSnake();
    for (const name of ["hiker","snake"]) $(name).setAttribute("aria-pressed", name === role);
  };
}
$("start").onclick = start;
$("pick").onclick = () => send({ type:"pick" });
$("shaft").onclick = () => send({type:"shaft"});
$("torch").onclick = () => send({type:"torch"});
function aimAtVein() {
  const target = veinAt(you.x,you.z);
  if (target) world.faceMine({x:you.x-target.x,z:you.z-target.z});
}
$("mine").onclick = () => {
  if (!you || Date.now() < you.miningUntil) return;
  aimAtVein();
  send({ type:"mine" });
};
$("claim-gem").onclick = () => claimFind("gem");
$("map-btn").onclick = () => {
  if (!you) return;
  $("chart").hidden = false;
  drawMap($("chart"), you, world.yaw(), surveyed, you.legend ? legend.landmarks() : [], view.omen);
  const mine = mineAt(you.x);
  if (mine) $("field-notes").hidden=true;
  else showNotes(you);
  $("map-title").textContent = mine ? mine.name + " · Survey" : "Trail map";
  $("map-note").textContent = mine ? "Surveyed only · Gold rails · Teal caves · Violet upper routes" : role === "hiker"
    ? "You’re the white arrow. Cross to any gold gate on the right. Both mine entrances face south."
    : "Follow scent and fresh vibrations. Press F near a newborn to coil and bond. Moving or striking breaks the bond.";
  if (!mine && role==="hiker" && tracking(you).length) $("map-note").textContent = "Read the field notes below. Follow fresh signs in the brush. Reach an eastern gate to keep new clues.";
  $("map").showModal();
};
$("snake-journal").onclick = $("journal").onclick = () => {
  $("map-title").textContent = "Snake field guide";
  $("chart").hidden = true;
  $("map-note").textContent = "Collect six patterns. Hikers claim newborns and snakes bond with them. Both roles can follow clues from points or previously mined stones.";
  showNotes({guide:{owned:foundForms,clues:savedLeads,earned:myJournal?.leads},collected:[]});
  $("map").showModal();
};
function showNotes(player) {
  const notes = $("field-notes");
  notes.hidden = !player.guide;
  if (notes.hidden) return;
  const title = document.createElement("h3");
  title.textContent = practice ? "Diamondbacks · " + player.guide.owned.length + " of " + GUIDE.length + " found on the trail" : "Gem clues";
  if (player.guide.pressure) title.textContent += " · Tracks fade faster";
  const list = document.createElement("ol");
  for (const entry of GUIDE) {
    const row = document.createElement("li");
    const label = document.createElement("strong");
    const owned = player.guide.owned.includes(entry.id);
    const active = player.collected.includes(entry.id);
    const saved = player.guide.clues.includes(entry.id);
    const earned = player.guide.earned?.includes(entry.id);
    row.className = owned ? "owned" : active || saved || earned ? "lead" : "";
    const report = player.guide.hints?.[entry.id];
    label.textContent = (owned ? "✓ " : "") + (practice ? entry.name : entry.stone);
    const detail = owned ? "Found on the trail"
      : active || saved || earned ? (report ? report.habitat + " · " + report.hint +
        (!practice && report.pattern ? " Look for a " + report.pattern + " pattern." : "")
        : $("chart").hidden ? "Clue saved · Check on your next hike" : "No recent signs") + (earned ? " · Points clue" : "") + (active && !saved ? " · Finish to save stone" : "")
      : entry.stone + " · " + entry.mine;
    if ($("chart").hidden && specimens.some(s=>s.lineage===entry.id)) {
      const specimen = specimens.find(snake=>snake.lineage===entry.id);
      const viewSnake = document.createElement("button");
      viewSnake.className = "plain inspect";
      viewSnake.textContent = "View →";
      viewSnake.setAttribute("aria-label","View " + entry.name);
      viewSnake.onclick = () => {
        $("map").close();
        $("snake-choice").value = specimen.id;
        $("snake").click();
      };
      row.append(viewSnake);
    }
    row.append(label,detail);
    if (entry.id===AMETHYST && role==="hiker") {
      const perk=document.createElement("div");
      perk.textContent=active || saved
        ? "Amethyst · Distant hearing active" + (active && !saved && owned ? " · Finish to save" : "")
        : "Hear distant rattles" + (owned ? " · Mine amethyst in the Old mine" : "");
      row.append(perk);
    }
    list.append(row);
  }
  notes.replaceChildren(title,list);
}
$("reset-hiker").onclick = () => {
  send({type:"trainer",yaw:world.yaw(),mode:$("behavior").value,pace:Number($("pace").value)});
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
  keys.clear();
  routeTarget=null;
  fillBag();
  $("bag").showModal();
};

const glyphs={
  staff:"M4 29 22 10 24 3M22 10l7-3M9 23l2 2m0-5 3 2",
  pick:"M5 29 23 7M10 4Q22 2 29 18L18 9Z",
  axe:"M7 28 23 5M14 5l12 10 4-9-12-3Z",
  rod:"M3 28Q16 6 27 4v19q0 5-4 1M5 23l4 3",
  knife:"M4 26l4 3 8-11-4-3ZM12 15 28 3q-1 9-12 15",
};
function fillBag() {
  const kit=you.kit, slots=$("gear-slots");
  const locked=Boolean(you.carrying || you.line || kit.busy>Date.now() || you.miningUntil>Date.now());
  const items=tools(you);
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
  const stash=[];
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

$("menu-btn").onclick = () => $("menu").showModal();
for (const button of document.querySelectorAll(".close")) button.onclick = () => button.closest("dialog").close();
$("resume").onclick = () => $("menu").close();
$("leave").onclick = () => {
  keys.clear();
  routeTarget=null;
  $("depart-detail").textContent=role==="hiker" && !you.drill
    ? "Reach an eastern gate to save your crossing points and clues. Leaving now ends this run."
    : "Your saved collection and banked points stay at camp.";
  $("depart").showModal();
};
$("stay").onclick=()=>$("depart").close();
$("depart-confirm").onclick=()=>returnToCamp();
for (const type of ["staff","sweep","kin"]) $(type).onclick=()=>send({type});
$("again").onclick = () => returnToCamp();
$("rerun").onclick = () => { returnToCamp(); start(); };
$("result").oncancel = event => event.preventDefault();
for (const button of document.querySelectorAll("#pad button")) {
  button.onpointerdown = event => {
    button.setPointerCapture(event.pointerId);
    keys.add(button.dataset.key);
  };
  button.onlostpointercapture = () => keys.delete(button.dataset.key);
}
function progressText(journal) {
  const covered = new Set([...foundForms,...savedLeads,...journal.leads]);
  if (covered.size>=GUIDE.length) return "All patterns covered";
  const left = journal.next-journal.total;
  return left>0 ? left+" pts to next habitat clue" : "Awaiting a new pattern";
}

function displayOffer({offer,help,journal}) {
  const tip=$("search-help");
  tip.hidden=!help.hiker && !help.snake;
  tip.textContent=help.snake ? "Snakes can sense newborns farther away and bond faster this run." :
    "Hikers can see tracks farther away and claim from a little farther back this run.";
  myJournal=journal;
  $("career").hidden=$("menu-ranks").hidden=false;
  $("lead-status").textContent=journal.total+" pts · "+progressText(journal);
  for (const id of ["hiker","snake"]) {
    const label=id==="snake" ? "Rattlesnake" : "Hiker";
    $(id).textContent=label+(offer[id] ? " +"+offer[id]+"%" : "");
  }
}

const rankingGuide="Cross the trail as a hiker or score bites and hunts as a snake. Every "+LEAD_COST+" banked points unlock a private habitat clue when a new pattern is available. Find it on foot or bond with it as a snake. A first bond banks 250 points before bonuses. The less played role can earn up to 25% extra.";
function drawStandings() {
  for (const tab of $("rank-tabs").children) tab.setAttribute("aria-pressed",String(tab.dataset.board===board));
  const rows=rankings?.[board];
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
      name.onclick=()=>inspect(row.life);
    }
    points.textContent=row.points.toLocaleString("en-US")+(row.life ? " total" : " pts");
    if (row.self) item.className="self";
    item.append(name,points);
    $("rank-list").append(item);
  }
}

for (const tab of $("rank-tabs").children) tab.onclick=()=>{
  board=tab.dataset.board;
  drawStandings();
};
$("camp-ranks").onclick=$("menu-ranks").onclick=async ()=>{
  rankings=null;
  board=play.hidden ? "total" : "run";
  drawStandings();
  $("ranks").showModal();
  try {
    const response=await fetch("/account");
    if (!response.ok) throw Error();
    rankings=(await response.json()).rankings;
    drawStandings();
  } catch {
    $("rank-scope").textContent="Scores unavailable. Reopen to retry.";
  }
};

async function loadCollection(preferred="") {
  const status = await fetch("/account",{headers:{"X-Role-Offer":"yes"}});
  if (!status.ok) throw Error("Your snakes could not be loaded. Try again.");
  const account=await status.json();
  const {collection=[],clues=[]} = account;
  specimens = collection;
  if (!practice) {
    fillCharacters(preferred);
    showUnsaved();
    if (role==="snake" && !$("outfit").hidden) showSnake();
    return;
  }
  foundForms=account.found ?? knownForms(collection);
  records=new Map(account.records.map(row=>[row.id,row]));
  savedLeads = clues;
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
    const status=await fetch("/account",{headers:{"X-Role-Offer":"yes"}});
    if (status.ok && !gate.hidden) displayOffer(await status.json());
  } catch { /* Keep the last offer while reconnecting. */ }
},45000);

function returnToCamp(message) {
  if (!practice) legend.refresh();
  loadCollection().catch(() => showGateError("Your snakes could not be loaded. Go back and continue again."));
  audio.quiet();
  clearInterval(heartbeat);
  cancelAnimationFrame(frameId);
  running = false;
  socket?.close();
  socket = null;
  you = null;
  routeTarget = null;
  keys.clear();
  for (const dialog of document.querySelectorAll("dialog[open]")) dialog.close();
  play.hidden = true;
  gate.hidden = false;
  $("start").disabled = false;
  $("start").textContent = "Enter the trail →";
  if (message) showGateError(message);
}
document.getElementById("claim").addEventListener("click", () => claimFind("snake"));
document.getElementById("hide").addEventListener("click", () => send({ type: "hide" }));
document.getElementById("rattle").addEventListener("click", () => send({ type: "rattle" }));
document.getElementById("strike").addEventListener("click", () => jumpBite());
document.getElementById("coil").addEventListener("click", () => send({ type: "coil" }));
document.getElementById("hunt").addEventListener("click", () => send({ type: "hunt" }));
document.getElementById("view-eyes").addEventListener("click", () => setView("eyes"));
document.getElementById("view-follow").addEventListener("click", () => setView("follow"));
document.getElementById("view-trail").addEventListener("click", () => setView("trail"));
document.getElementById("zoom-in").addEventListener("click", () => {
  if (world) world.zoomIn();
});
document.getElementById("zoom-out").addEventListener("click", () => {
  if (world) world.zoomOut();
});
document.getElementById("zoom-reset").addEventListener("click", () => {
  if (world) world.resetZoom();
});
document.getElementById("mute").addEventListener("click", () => {
  const button = document.getElementById("mute");
  const muted = button.textContent === "Mute sounds";
  audio.setMuted(muted);
  button.textContent = muted ? "Play sounds" : "Mute sounds";
});
let tap;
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
  if (key === "escape") {
    event.preventDefault();
    return $("menu-btn").click();
  }
  if (you.cellar) {
    if (!event.repeat && /^[1-9]$/.test(key)) $("ladders").children[Number(key)-1]?.click();
    if (!["w","a","s","d","arrowup","arrowdown","arrowleft","arrowright"].includes(key)) return;
  }
  if (key==="i" && !event.repeat && !$("bag-btn").hidden) return $("bag-btn").click();
  if (key==="h" && !event.repeat && !$("hatch").hidden) return $("hatch").click();
  if (key === "t" && !event.repeat) return $("torch").click();
  if (key === "m") return $("map-btn").click();
  if (key === "j" && you.legend) return $("journal-btn").click();
  if (key === "f" && !event.repeat) return document.querySelector("#actions button:not([hidden])")?.click();
  if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright", " ", "c", "e", "+", "=", "-", "0"].includes(key)) {
    event.preventDefault();
  }
  if (world && you && !event.repeat) {
    if (key === "+" || key === "=") world.zoomIn();
    if (key === "-") world.zoomOut();
    if (key === "0") world.resetZoom();
  }
  if (!event.repeat && you && you.role === "hiker") {
    if (key==="q" && !$("staff").hidden) $("staff").click();
    if (key==="r" && !$("sweep").hidden) $("sweep").click();
    if (key === "c") send({ type: "crouch" });
    if (key === " ") send({ type: "jump" });
    if (key === "e") send({ type: "climb" });
  }
  if (!event.repeat && you && you.role === "snake") {
    if (key==="b") $("kin").click();
    if (key === "c") send({ type: "coil" });
    if (key === " ") jumpBite();
  }
  keys.add(key);
});
window.addEventListener("keyup", (event) => keys.delete(event.key.toLowerCase()));
window.addEventListener("blur", () => keys.clear());
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    audio.quiet();
    running = false;
    keys.clear();
    cancelAnimationFrame(frameId);
  }
  else if (!play.hidden) {
    running = true;
    frameId = requestAnimationFrame(frame);
  }
});

/** The server knows this browser by a signed cookie, and makes a new account without one. */
async function openSession() {
  const response = await fetch("/session", { method: "POST" });
  if (!response.ok) throw new Error("The trail could not sign you in. Try again.");
}

async function start() {
  const error = document.getElementById("gate-error");
  error.hidden = true;
  audio.unlock();
  try {
    $("start").disabled = true;
    $("start").textContent = "Opening trail…";
    if (role === "hiker") await saveLook(true);
  } catch (err) {
    showGateError(err.message || "The trail could not open. Try again.");
    return;
  }
  const protocol = location.protocol === "https:" ? "wss" : "ws";
  try {
    socket = new WebSocket(`${protocol}://${location.host}/ws`);
  } catch {
    showGateError("This network cannot play Rattle Trail.");
    return;
  }
  socket.addEventListener("open", async () => {

    document.getElementById("snake-controls").hidden = role !== "snake";
    const join = {
      type: "join",
      name: document.getElementById("name").value,
      role,
      start: Number(document.getElementById("start-point").value),
      snakeId: $("snake-choice").value,
    };
    send(join);
    if (!practice) loadSpeed();
    let ping=0;
    heartbeat=setInterval(()=>{
      const now=performance.now();
      // The trainer can send views faster than the ordinary heartbeat.
      // Keep checking the coil until the server confirms completion.
      const bonding=Boolean(you?.bond);
      const refresh=you && (you.carrying || you.carriedBy || cabinZone(you) && !you.cellar || nearFishing(you) || mineAt(you.x) || you.kit?.cooking) && now-staminaAt>120;
      if (now>=ping || (you && !you.finished && !document.hidden && (bonding || refresh))) {
        send({type:"heartbeat"});
        ping=now+15000;
      }
    },150);
  });
  socket.addEventListener("message", (event) => {
    const data = JSON.parse(event.data);
    if (data.type === "error") {
      showGateError(data.message);
      socket.close();
      return;
    }
    if (data.type === "welcome") {
      surveyed.clear();
      legend.begin();
      messageUntil=0;
      $("training").hidden = !practice || role!=="snake";
      $("behavior").value="search";
      $("pace").value="2.8";
      you = { id: data.id };
      gate.hidden = true;
      play.hidden = false;
      if (!world) world = createWorld(canvas);
      you.role = role;
      setView("follow");
      if(data.cabinDrill) world.faceMine();
      else world.faceEast();
      world.resetZoom();
      runStarted = Date.now();
      runEnded = resultAfter = 0;
      $("stamina").hidden = role !== "hiker";
      $("sprint-pad").hidden=false;
      $("sprint-pad").textContent=role==="snake" ? "Burst" : "Run";
      $("controls").textContent = role === "hiker"
        ? "Use WASD or the arrows to move. Hold Shift to sprint on dry ground for up to 12 seconds. Release early to recharge as you walk. Empty the bar and you must recover for 8 seconds. Drag to look. Space jumps, C crouches, E climbs and F interacts. West of each river crossing, take the tools with F. Click or press F to chop the marked willow, cut flax, twist line and bind a rod. Face water and cast. After a tug, F or movement releases the line before it reels itself in. Cook your catch on the iron range inside either cabin. Cooked trout heals one bite once per run. Salmon doubles sprint time for 45 seconds. I opens your bag. Equip the walking stick and use Q to lift a coiled snake or catch a waiting guard from inside a refuge. Press Q at the cabin cup to prepare one dose. Watch for escape bites every ten seconds. Press R behind the brass porch line to fling a pursuer or waiting guard. At a protected gate you can fling recent pursuers. Use H at the floor hatch opposite the stove, then choose a cabin with the numbered exit buttons. Cross east or explore off trail. Look for shed skins, slither marks and disturbed leaves. Fresh signs show which way the snake went. Approach one and press F to claim it. Approach either mine from the south. Take the pickaxe and torch, then descend. T toggles the torch. Strike a seam four times, collect the gem and look beside the northern seams for stairs to the upper passages. " + (practice ? "Open the map to see the new search area. Finish a crossing to keep the clue." : "")
        : "Use WASD to crawl. Follow the scent arrow and check M for habitat clues. Fresh vibrations and a soft rattle mean the newborn just moved. Press F close to it to coil and bond. Moving or attacking breaks the bond. Press F near an open log end or a narrow rock fissure for cover. Crawl to an end of a log and aim outward to strike. Hold Shift to burst for 3 seconds, followed by 8 seconds of slower movement. Press Space to bite in front of you. C coils for 360° reach. Uncoiling takes 0.36 seconds. If lifted, press Space when the fangs open. A missed strike needs ten seconds to recover. Swim to a float and press F to latch on. Stay attached through the reel to ambush the hiker." + (practice ? " B calls a missing pattern after three credited bites. Each opposing player counts once in ten minutes. Rowan is for practice only." : "");
      running = true;
      frameId = requestAnimationFrame(frame);
    }
    if (legend.hear(data)) return;
    if (data.type==="strike" && role==="snake") {
      if (data.outcome==="bite") notice("You landed a bite! · " + data.bites + "/3 bites");
      if (data.outcome==="miss") notice("Missed · " + data.seconds + " s cooldown");
      if (data.outcome==="prey") notice("Prey caught");
    }
    if (data.type === "warning" && world) {
      if (audio.rattle(data.sector,world.yaw(),data.distant) && role==="hiker") {
        notice(data.distant ? "Amethyst · A distant rattle" : "A rattle nearby");
      }
    }
    if (data.type === "notice") notice(data.message);
    if (data.type === "view") applyView(data);
  });
  socket.addEventListener("error", () => {
    showGateError("This network cannot play Rattle Trail.");
  });
  socket.addEventListener("close", event => {
    if (event.target !== socket) return;
    clearInterval(heartbeat);
    if (!play.hidden && !you?.finished) returnToCamp("Connection lost. Start a new run when ready.");
    $("start").disabled = false;
    $("start").textContent = "Enter the trail →";
  });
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
  for (const id of ["look-shirt", "look-pants", "look-boots", "look-pack"]) fillSelect(id, LOOK_CLOTH);
}

function fillSelect(id, values) {
  const select = document.getElementById(id);
  select.replaceChildren(...values.map((value) => {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = id === "look-body" ? value.split("_")[0] : value[0].toUpperCase() + value.slice(1);
    return option;
  }));
}

function readLookForm() {
  return {
    body: document.getElementById("look-body").value,
    height: Number(document.getElementById("look-height").value),
    skin: document.getElementById("look-skin").value,
    hair: document.getElementById("look-hair").value,
    shirt: document.getElementById("look-shirt").value,
    pants: document.getElementById("look-pants").value,
    boots: document.getElementById("look-boots").value,
    pack: document.getElementById("look-pack").value,
  };
}

function writeLookForm(look) {
  if (!look) return;
  document.getElementById("look-body").value = look.body;
  document.getElementById("look-height").value = String(look.height || 100);
  document.getElementById("look-skin").value = look.skin;
  document.getElementById("look-hair").value = look.hair;
  document.getElementById("look-shirt").value = look.shirt;
  document.getElementById("look-pants").value = look.pants;
  document.getElementById("look-boots").value = look.boots;
  document.getElementById("look-pack").value = look.pack;
  document.querySelectorAll("#colors select").forEach(colorSelect);
  updateHeight();
}

function colorSelect(select) {
  const color = LOOK_COLORS[select.value];
  if (color) select.parentElement.style.setProperty("--swatch","#" + color.toString(16).padStart(6, "0"));
}

async function saveLook(fromGate) {
  const response = await fetch("/look", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(readLookForm()),
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.error || "The hiker look could not be saved.");
  }
  const look = await response.json();
  writeLookForm(look);
  if (!fromGate) statusEl.textContent = "Hiker look saved.";
  return look;
}

function showGateError(message) {
  $("start").disabled = false;
  $("start").textContent = "Enter the trail →";
  const error = document.getElementById("gate-error");
  error.hidden = false;
  error.textContent = message;
}

function applyView(data) {
  const oldMine = mineAt(you?.x);
  const bitten = you?.bites < data.you.bites;
  const claimed = data.you.claimedId && you?.claimedId !== data.you.claimedId;
  const previous=you;
  if (role==="snake" && data.signal?.fresh && !view.signal?.fresh && world)
    audio.rattle(null,world.yaw(),true);
  you = data.you;
  if (Boolean(previous?.cellar)!==Boolean(you.cellar)) {
    keys.clear();
    routeTarget=null;
    world.faceMine();
    setView("follow");
    if (!you.cellar) notice("Safe arrival · "+cabinName(CABINS.indexOf(refuge(you))));
  }
  if ($("bag").open) fillBag();
  if (you.kit?.fedUntil>0 && you.kit.fedUntil!==previous?.kit?.fedUntil) notice("Salmon · Double sprint time for 45 s");
  if (you.kit?.meal==="raw" && !previous?.kit?.meal) notice(you.kit.species==="trout" ? "Trout landed · Cook for healing" : "Salmon landed · Cook for endurance");
  if (you.healed>(previous?.healed || 0)) notice("One bite healed · "+you.bites+"/3 bites");
  if (you.kit?.cooking && !previous?.kit?.cooking) audio.gear("cook");
  if (you.kit?.busy && you.kit.busy!==previous?.kit?.busy) audio.gear(you.kit.job);
  if (you.line?.age>=CAST_MS && previous?.line?.age<CAST_MS) audio.gear("splash");
  if (you.line?.tug && !previous?.line?.tug) audio.gear("tug");
  recordSurvey(surveyed,you);
  staminaAt = performance.now();
  view = data;
  const hiker = role === "hiker";
  const mine = mineAt(you.x);
  const entrance = entranceAt(you.x,you.z);
  const vein = hiker && veinAt(you.x,you.z);
  if (oldMine !== mine) {
    keys.clear();
    if(!mine || !previous) setView(mine ? "eyes" : "follow");
    world.resetZoom();
    if (mine) world.faceMine();
    else world.faceEast();
  }
  $("shaft").hidden = !entrance && !nearExit(mine,you.x,you.z);
  $("shaft").textContent = mine ? "Return to daylight · F" : "Enter " + (entrance?.name || "mine") + " · F";
  $("torch").hidden = !you.torch;
  $("torch").textContent = you.lit ? "Torch on · T" : "Torch off · T";
  $("bag-btn").hidden=!hiker || Boolean(you.cellar);
  $("journal-btn").hidden=!you.legend;
  $("ladders").hidden=!you.cellar;
  $("stamina").hidden=!hiker || Boolean(you.cellar);
  $("progress").parentElement.hidden=Boolean(you.cellar);
  for(const id of ["guide","views","map-btn","hint"]) $(id).hidden=Boolean(you.cellar);
  $("objective").textContent = you.cellar ? "Basement · Choose an exit" : mine ? mine.name+(you.drill ? " · Practice" : "") : you.drill ? "Practice" : hiker ? "East crossing" : "Western diamondback";
  if (hiker) $("stats-row").textContent = `${you.bites}/3 bites　 ${you.score} pts　 ${you.total} total`;
  $("honors").hidden=!you.honors?.length;
  if (you.honors?.length) {
    $("honors").textContent="◇ "+you.honors.at(-1);
    if (previous?.id===you.id && previous.honors && previous.honors.length<you.honors.length)
      notice("New distinction · "+you.honors.at(-1));
  }
  $("banked").hidden=!practice || you.drill;
  if (practice && !you.drill) {
    const current=you.journal || myJournal;
    $("banked").textContent=(you.bonus ? "+"+you.bonus+"% · " : "")+
      (hiker ? "" : current.total+" total · ")+progressText(current);
  }
  const length = FINISHES[0].x - STARTS[0].x;
  $("progress").style.width = Math.max(0, Math.min(100, (you.x - STARTS[0].x) * 100 / length)) + "%";
  $("traits").textContent = traitLine(data);
  $("pick").hidden = !hiker || you.pick || !entrance;
  $("mine").hidden = you.drill || !vein || !you.pick || you.collected.includes(vein.id) || data.gems.length > 0 ||
    !(you.legend || needsStone(you.guide,vein.id));
  $("claim-gem").hidden = you.drill || !vein || !data.gems.length;
  $("claim").hidden = !you.bond && !data.newborns.some(n=>n.inReach);
  $("claim").firstChild.textContent=hiker ? "Claim newborn" : !you.bond ? "Coil and bond" : "Cancel bond";
  $("bond-meter").hidden=!you.bond;
  if (vein && you.pick && !atRock) {
    setView("eyes");
    aimAtVein();
  }
  atRock = vein && you.pick;
  if (you.miningUntil && you.miningUntil !== lastMine) {
    lastMine = you.miningUntil;
    setTimeout(() => audio.chip(), 580);
  }
  if (!hiker && !claimed && you.journal?.leads.length>(previous?.journal || myJournal)?.leads.length)
    notice("Habitat clue unlocked · Open M to track it");
  if (claimed) {
    const gain=you.claimPoints ? " · +"+you.claimPoints+" pts" : "";
    notice((leadFor(you.claimedForm)?.name || "Newborn")+(hiker ? " claimed" : " bonded")+gain+
      (you.journal?.leads.length>(previous?.journal || myJournal)?.leads.length ? " · New clue on M" : ""));
  }
  if (hiker) {
    $("balance").hidden=!you.bites || you.bites>=3;
    $("balance").textContent=you.bites===1 ? "Unsteady footing" : "Losing balance";
    $("balance").classList.toggle("severe",you.bites===2);
  } else $("balance").hidden=true;
  if (bitten) notice("Snakebite · " + you.bites + " of 3");
  if (you.finished && !runEnded) {
    runEnded=Date.now();
    $("fish").hidden=true;
    keys.clear();
    if (you.bites>=3) {
      for (const dialog of document.querySelectorAll("dialog[open]")) dialog.close();
      if (world.view()!=="follow") setView("follow");
      world.resetZoom();
    }
  }
}

function showResult() {
  if (you.bites>=3) {
    // Wait for the last rendered pose, even on a slow device.
    if (world.falling(you.id)) return;
    resultAfter ||= performance.now()+800;
    if (performance.now()<resultAfter) return;
  }
  if (!$("result").open && you.scoreSaved !== undefined) {
    $("outcome").textContent = you.bites >= 3 ? "Three bites" : you.clean ? "Clean crossing" : "Crossing complete";
    $("tally").textContent = `+${you.score} points${you.bites<3 && you.scoreSaved ? " banked" : ""} · ${you.total} total`;
    const unlocked=you.journal ? you.journal.leads.length-myJournal.leads.length : 0;
    if (unlocked>0) $("tally").textContent+=" · "+unlocked+" new habitat clue"+(unlocked===1 ? "" : "s");
    $("record").textContent = you.scoreSaved
      ? `${Math.floor((runEnded - runStarted)/1000)} seconds · ${you.bites+(you.healed || 0)} ${you.bites+(you.healed || 0)===1 ? "bite" : "bites"}${you.collected.length ? " · Gems " + you.collected.length : ""}`
      : "The trail recorded your score. The private API could not confirm the save.";
    for (const dialog of document.querySelectorAll("dialog[open]")) dialog.close();
    audio.quiet();
    if (you.bites<3 && you.scoreSaved) audio.crossing();
    $("rerun").hidden=!you.legend;
    if (you.legend) legend.result();
    else $("spoils").hidden=true;
    $("result").showModal();
  }
}

function notice(text) {
  statusEl.textContent = text;
  messageUntil = Date.now() + 2400;
}

function showStamina(now) {
  if (!you.stamina) return;
  const {ms,running,locked} = you.stamina;
  const elapsed = now-staminaAt;
  const active = running && !locked && elapsed < MAX_STEP_MS && keys.has("shift")
    && (routeTarget || ["w","a","s","d","arrowup","arrowleft","arrowright","arrowdown"].some(k=>keys.has(k)));
  const charge = active ? Math.max(0,ms-elapsed*(you.kit?.fedUntil>Date.now() ? .5 : 1)) : recover(ms,elapsed);
  const waiting = locked && charge < SPRINT_MS;
  const remaining = waiting ? (1-charge/SPRINT_MS)*RECOVERY_MS : charge+Math.min(charge,Math.max(0,(you.kit?.fedUntil || 0)-Date.now())/2);
  const text = waiting ? "Recover" : "Sprint";
  if ($("stamina-label").textContent !== text) $("stamina-label").textContent = text;
  $("stamina").classList.toggle("spent",waiting);
  $("energy").style.transform = "scaleX(" + charge/SPRINT_MS + ")";
  const seconds = Math.ceil(remaining/1000) + " s";
  if ($("energy-time").textContent !== seconds) $("energy-time").textContent = seconds;
}

let bellAt=0;
$("fish").onclick=()=>{
  const job=$("fish").dataset.job;
  if (!job || you?.finished) return;
  const yaw=world.yaw();
  routeTarget=null;
  if (job==="bell") {
    if(Date.now()-bellAt>3500) {
      bellAt=Date.now();
      audio.bell();
      notice("The bell echoes across the chasm");
    }
    return;
  }
  if (job==="cover") {
    if (world.view()==="eyes" && logMouth(you)) setView("follow");
    send({type:"cover"});
    return;
  }
  if (job==="cast") setView("follow");
  send({type:"fish",job,dx:-Math.sin(yaw),dz:-Math.cos(yaw)});
};

function fieldAction(now) {
  const button=$("fish"), kit=you.kit;
  button.hidden=true;
  button.dataset.job="";
  button.classList.toggle("tug",Boolean(you.line?.tug));
  $("kit").hidden=true;
  function offer(job,label) {
    button.hidden=false;
    button.dataset.job=job;
    if (button.firstChild.textContent!==label) button.firstChild.textContent=label;
  }
  if (role==="snake") {
    $("kit").hidden=false;
    $("kit").textContent=(now<you.boostUntil ? "Burst · "+Math.ceil((you.boostUntil-now)/1000)+" s" :
      now<you.recoverUntil ? "Slowed · "+Math.ceil((you.recoverUntil-now)/1000)+" s" : "Shift · Burst ready")+
      (you.biteCredits==null ? "" : "　 Kin "+you.biteCredits+"/3");
    if (you.carriedBy) return "On the fork · One attempt every 10 s";
    if (now<you.stunUntil) return "Stunned · "+Math.ceil((you.stunUntil-now)/1000)+" s";
    if (you.bond) {
      const remaining=Math.max(0,you.bond.ms-performance.now()+staminaAt);
      $("bond-meter").firstChild.style.transform="scaleX("+(1-remaining/you.bond.duration)+")";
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
      if (fissureAt(you) && !(now<you.nextPassage)) {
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
  if (!kit) return;
  const fed=Math.ceil((kit.fedUntil-now)/1000);
  if (kit.tools) {
    $("kit").hidden=false;
    $("kit").textContent=kit.meal ? "Pack · "+kit.meal+" "+kit.species : fed>0 ? "Salmon · Double sprint · "+fed+" s" : kit.rod ? "Willow rod · Flax line" :
      "Axe & knife · Willow "+kit.cuts+"/3 · "+(kit.twine ? "Flax line" : "Flax "+Number(kit.flax)+"/1");
  }
  if (you.carrying) {
    if (atRange(you)) return kit.doseUsed ? "Dose already used · Q to release" : kit.doseReady ? "Dose ready · Q to release" : "Cabin cup · Collect venom with Q";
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
    if(view.canFork) return "Q to lift the guard · Carry it to the cup by the stove";
    return "Stay on the porch near the brass line";
  }
  // Keep the interaction key available for a nearby claim or mine entrance.
  if (!you.line && ["claim","shaft","mine","claim-gem"].some(id=>!$(id).hidden)) return;
  if(you.z<0) {
    const place=mineAt(you.x)?.cells.find(c=>c.high && c.name && Math.hypot(you.x-c.x,you.z-c.z)<3.8);
    if(place?.name==="Bell tower" && now-bellAt>3500) {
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
      const d=c=>Math.hypot(you.x-c.x,you.z-c.z-3);
      const c=CABINS.reduce((a,b)=>d(a)<d(b) ? a : b);
      const dir=["E","SE","S","SW","W","NW","N","NE"][(Math.round(Math.atan2(c.z+3-you.z,c.x-you.x)*4/Math.PI)+8)%8];
      return "Cabin · "+Math.ceil(d(c))+" m "+dir+" · Enter from the south";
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
  if (you.safeUntil>now) return "Safe departure · "+Math.ceil((you.safeUntil-now)/1000)+" s";
  if (you.line) {
    const line=you.line;
    if (line.reel!=null) return "Reeling in…";
    offer("release",line.tug ? "Drop line" : "Pull in line");
    if (line.tug) return "A tug! · Auto-reel in "+(Math.max(0,line.tug-performance.now()+staminaAt)/1000).toFixed(1)+" s";
    return line.age<CAST_MS ? "Casting…" : "Watch the float · A snake can take the hook";
  }
  if (kit.busy>now) return {tools:"Taking tools…",cut:"Cutting flax…",chop:"Chopping willow…",twist:"Twisting fibers…",craft:"Binding the rod…"}[kit.job];
  const task=gathering(you);
  if (task) {
    offer(task.action,task.label);
    return {tools:"Fishing tools · West bank",chop:"Click or press F to swing",cut:"Cut blue flax · Click or press F",twist:"Roll the fibers · Click or press F",craft:"Bind the line · Click or press F"}[task.action];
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
    return !kit.tools ? "Look for the axe on a stump" : kit.cuts<3 ? "Find the willow with two gold bands" : "Look for blue flax near the river";
}

function guide() {
  const now = Date.now();
  $("mine").disabled = now < you.miningUntil;
  $("claim-gem").disabled = now < you.miningUntil;
  const mine = mineAt(you.x);
  const entrance = MINES.find(m => Math.hypot(you.x-m.x,you.z-m.z)<9);
  const vein = veinAt(you.x,you.z);
  const snake = role === "snake";
  if (snake) {
    const wait=Math.ceil((you.cooldownMs-(performance.now()-staminaAt))/1000);
    const status=now<you.uncoilUntil ? "Uncoiling" : you.carriedBy ? "Held" : wait>0 ? wait+" s cooldown" : now<you.jumpUntil ? "Striking" : you.stance==="coil" ? "360° bite" : "Forward bite";
    const stats=you.score+" pts　 "+you.stance+"　 "+status;
    if ($("stats-row").textContent!==stats) $("stats-row").textContent=stats;
  }
  let meters = snake ? (you.water || "On land") : updateCompass(you, world.yaw());
  if (snake && view.signal && !you.bond) {
    const arrow=directionArrow(view.signal.sector*Math.PI/4-world.yaw());
    meters=arrow+(view.signal.fresh ? " Fresh vibrations" : " Newborn scent");
  }
  if (you.cellar) meters="From "+cabinName(you.cellar.home)+" · 1 west, 2 east";
  legend.hud(you,view,world.yaw());
  audio.ambience(you,mine || you.cellar ? 0 : 20);
  if (mine) {
    const landmark = mine.cells.find(c => surveyed.has(c) && c.name && Math.hypot(you.x-c.point.x,you.z-c.point.z)<7);
    meters = (landmark?.name || (you.z<-52.5 ? "High gallery" : you.z<0 ? "Upper passage" : you.z<RAIL_END ? "Natural cavern" : "Gallery")) + " · " + Math.round(Math.hypot(you.x-mine.exit.x,you.z-mine.exit.z)) + " m to exit";
  }
  if ($("meters").textContent !== meters) $("meters").textContent = meters;
  const carried=Boolean(you.carriedBy);
  $("fangs").hidden=!carried;
  if (carried) {
    const flash=!you.attempted && now>=you.flashAt && now<you.flashAt+850;
    $("fangs").classList.toggle("open",flash);
    $("fangs").lastElementChild.textContent=flash ? "Bite now · Space" : you.attempted ? "Attempt used" : "Wait for the flash";
  }
  $("kin").hidden=!snake || carried || you.biteCredits!==3;
  const ready=!snake && atRange(you) && you.bites && you.kit.doseReady;
  $("staff").hidden=snake || Boolean(you.line) || !(you.carrying || view.canFork || ready);
  $("staff").textContent=you.carrying ? (atRange(you) && !you.kit.doseUsed && !you.kit.doseReady
    ? "Collect venom · Q" : "Release · Q") : ready ? "Use cabin dose · Q" : "Lift snake · Q";
  $("sweep").hidden=snake || !sweepZone(you) || !view.canFling;
  $("hatch").hidden=snake || Boolean(you.cellar || you.carrying || you.line || you.kit.cooking) || !nearHatch(you);
  const safe=you.cellar ? "Safe underground" : !snake && cabinZone(you) ? (refuge(you) ? "Safe inside cabin" : "Safe · Porch") : now<you.spawnUntil ? "Invisible · Protected "+Math.ceil((you.spawnUntil-now)/1000)+" s" :
    !snake && gateRefuge(you.x,you.z) ? (you.x>0 ? "Safe · Cross the gate to bank points" : "Safe trailhead") : "";
  $("protection").hidden=!safe;
  $("protection").textContent=safe;
  const contextual=fieldAction(now);
  if (contextual && (you.line || you.latched || you.bond || now>=messageUntil)) {
    if (statusEl.textContent!==contextual) statusEl.textContent=contextual;
    return;
  }
  if (now < messageUntil) return;
  let text = "";
  if (mine) {
    if (nearExit(mine,you.x,you.z)) text = "Follow the rails · M for survey map";
    if (you.z<4 && you.z>=-10) text = "Side passages beside the seams lead to the upper stairs";
    if (you.z<-10) text = you.z<-52.5 ? "High gallery · Descend the stairs to return" :
      you.z<-24 ? "Cross the span or climb higher · M for your route" : "Walk up the timber steps";
    if (vein && !snake && !you.drill) {
      text = view.gems.length ? "Gem exposed" : vein.name + " · " + (you.strikes[vein.id] || 0) + " / " + MINE_HITS + " strikes";
      if (!you.pick) text = "Pickaxe at the entrance";
      if (now < you.miningUntil) text = "Striking…";
      if (you.guide) {
        const lead = leadFor(vein.id);
        const report = you.guide.hints?.[vein.id];
        if (vein.id===AMETHYST) {
          if (you.collected.includes(vein.id)) text="Amethyst · Distant hearing active · Finish to save";
          else if (you.guide.clues.includes(vein.id)) text="Amethyst · Distant hearing active";
          else if (now>=you.miningUntil) text+=" · Hear distant rattles";
        } else if (you.collected.includes(vein.id)) text = (report?.habitat || "No recent signs") + " · M for field notes";
        else if (you.guide?.owned.includes(vein.id)) text = lead.name + " · Already collected";
        else if (you.guide?.clues.includes(vein.id) || you.guide?.earned?.includes(vein.id)) text = (report?.habitat || lead.stone) + " · Clue saved";
        else if (!view.gems.length && now >= you.miningUntil) text += practice ? " · Tracks " + lead.name : " · Habitat clue";
      } else if (you.collected.includes(vein.id)) text = "Gem collected · +50 pts";
    }
  } else if (snake) {
    text = you.legend ? (view.trainer ? (view.trainer.bites<3 ? "A hiker is near · Ambush with Space · "+view.trainer.bites+"/3 bites" : "Hiker driven off") : traitLine(view)) : view.trainer ? "Rowan · " + view.trainer.mode + " · " + view.trainer.bites + "/3 bites · Esc to reset" : traitLine(view);
    if (!you.legend && view.trainer?.bites===1) text="Rowan · 1/3 bites · Unsteady footing";
    if (!you.legend && view.trainer?.bites===2) text="Rowan · 2/3 bites · Losing balance";
    if (you.nestEdge) text = "Edge of your nest · Turn back or follow the boundary";
    if (!you.legend && view.trainer?.bites===3) text = "Practice complete · Esc to reset Rowan";
    if (view.signal) text=view.newborns.length ? "Newborn nearby · Approach the coil" : "Follow the scent arrow";
    else if (view.tracks?.[0]?.fresh) text="Scent trail · Heading "+view.tracks[0].direction;
  } else if (entrance) {
    text = entrance.name + " · Enter from the south";
    if (entranceAt(you.x,you.z)) text = you.pick ? "Gear equipped" : "Take your gear before descending";
  } else if (now - runStarted < 6000) {
    text = you.drill ? "Practice · No rewards" : STARTS[$("start-point").selectedIndex].name+" · Reach any gate in the east";
  } else if (view.newborns.length) {
    const here = view.newborns[0];
    text = (leadFor(here.traits?.lineage)?.name || "Newborn") + " nearby · Look for a small coil";
  } else {
    const track = view.tracks?.[0];
    if (track) text = track.kind + (track.fresh ? " · Fresh · Heading " + track.direction : " · Fading");
  }
  if (statusEl.textContent !== text) statusEl.textContent = text;
}

function traitLine(data) {
  if (you.snake) return snakeTraits(you.snake);
  const nearby = data.snakes.find((item) => item.id !== you.id) || data.newborns[0];
  if (!nearby) return "";
  const line = nearby.traits ? snakeTraits({ ...nearby.traits, stage: nearby.stage || nearby.traits.stage }) : snakeTraits(nearby);
  return nearby.unclaimed ? `unclaimed · ${line}` : line;
}

/** A trait's name as words: "goldenHour" is "golden hour". */
function words(name) {
  return name.replace(/[A-Z]/g, letter => " " + letter.toLowerCase());
}

function snakeName(snake) {
  return (leadFor(snake.lineage)?.name || "Diamondback") + " #" + snake.markSeed;
}

function snakeTraits(traits) {
  const parts = [traits.epic ? "epic " + words(traits.epic) : "", traits.palette, traits.pattern, traits.rare, traits.pupil && traits.pupil !== "slit" ? traits.pupil + " eyes" : "", traits.fangs && traits.fangs !== "ivory" ? traits.fangs + " fangs" : "", traits.distinction, traits.stage, traits.ageDays != null ? `${traits.ageDays}d` : ""]
    .filter(Boolean);
  return parts.join(" · ");
}

function claimFind(kind) {
  const item = kind === "gem" ? (view.gems || []).find((gem) => gem.found)
    : view.newborns.find(n=>n.inReach && (!you.bond || n.id===you.bond.id));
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

function send(payload) {
  if (socket && socket.readyState === WebSocket.OPEN) {
    socket.send(JSON.stringify(payload));
  }
}

function setView(mode) {
  routeTarget = null;
  if (world) world.setView(mode);
  for (const name of ["eyes", "follow", "trail"]) {
    document.getElementById(`view-${name}`).setAttribute("aria-pressed", name === mode ? "true" : "false");
  }
  refreshHint();
}

function refreshHint() {
  const mode = world ? world.view() : "eyes";
  const snake = role === "snake";
  document.getElementById("hint").textContent = snake
    ? (mode === "trail"
      ? "WASD or click to crawl. C coil. Space bite. Right-drag to look."
      : mode === "eyes"
        ? "W S crawl. A D or left right arrows turn. C coil. Space bite. Drag to look."
        : "WASD crawl. Shift burst. C coil. Space bite. Drag to look.")
    : (mode === "trail"
      ? "WASD or click to walk. Shift sprint. C crouch. Space jump. E climb. Right-drag to look."
      : mode === "eyes"
        ? "W S walk. A D turn. Shift sprint. C crouch. Space jump. E climb. Drag to look."
        : "WASD walk. Shift sprint. C crouch. Space jump. E climb. Drag to look.");
}

function onCanvasClick(event) {
  if (!you || !world || event.altKey) return;
  if (!tap) return;
  if (!$("fish").hidden && ["chop","cut","twist","craft"].includes($("fish").dataset.job)) return $("fish").click();
  if (!$("mine").hidden) return $("mine").click();
  if (!$("pick").hidden) return $("pick").click();
  if (!$("shaft").hidden) return $("shaft").click();
  if (world.view() !== "trail") return;
  const point = world.pick(event.clientX, event.clientY);
  if (!point) return;
  routeTarget = point;
}

function frame() {
  if (!running) return;
  if (!you?.look && !you?.snake) {
    frameId = requestAnimationFrame(frame);
    return;
  }
  if (you && !you.finished && !document.querySelector("dialog[open]")) {
    guide();
    const eyes = !you.cellar && world && world.view() === "eyes";
    const now = performance.now();
    showStamina(now);
    if (eyes && world) {
      const turnDt = Math.min(0.1, lastTurnAt ? (now - lastTurnAt) / 1000 : 0.016);
      let turn = 0;
      if (keys.has("arrowleft") || keys.has("a")) turn += 1;
      if (keys.has("arrowright") || keys.has("d")) turn -= 1;
      if (turn) world.turn(turn * 1.8 * turnDt);
    }
    lastTurnAt = now;
    let dx = 0;
    let dz = 0;
    if (keys.has("arrowup") || keys.has("w")) dz -= 1;
    if (keys.has("arrowdown") || keys.has("s")) dz += 1;
    if (!eyes && (keys.has("arrowleft") || keys.has("a"))) dx -= 1;
    if (!eyes && (keys.has("arrowright") || keys.has("d"))) dx += 1;
    if (dx || dz) routeTarget = null;
    if (routeTarget && Math.hypot(routeTarget.x - you.x, routeTarget.z - you.z) < 0.4) routeTarget = null;
    const hiker = you.role === "hiker";
    const sprint = keys.has("shift");
    const stepDue = now - lastStepAt >= (hiker ? STEP_MS : 120);
    if (routeTarget && stepDue) {
      lastStepAt = now;
      send({type:"move", ...routeTarget, sprint});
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
  if (world && you?.role) {
    try {
      world.render({
        you,
        view,
      });
      audio.hikers(you,view.hikers,world);
      if (you.finished) showResult();
    } catch (error) {
      statusEl.textContent = "The trail view failed to draw.";
      running = false;
      console.error(error);
    }
  }
  frameId = requestAnimationFrame(frame);
}

async function loadSpeed() {
  await timeCall("/api/health", "speed-health");
  await timeCall("/api/totals", "speed-totals");
  await timeCall("/api/season", "speed-season");
}

async function timeCall(path, id) {
  const started = Date.now();
  try {
    const response = await fetch(path);
    const apiMs = response.headers.get("X-Api-Ms") || "0";
    document.getElementById(id).textContent = `${apiMs} ms api, ${Date.now() - started} ms total`;
  } catch {
    document.getElementById(id).textContent = "offline";
  }
}
