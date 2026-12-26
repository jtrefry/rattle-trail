// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The pages about whoever lives on a world: one for each that this player has
// met, and for all the others of that world one spread of empty outlines.
import type { Being, Need, Planet, PlanetPage } from "../api.ts";
import { button, make } from "../dom.ts";
import { inOrOn, within } from "../names.ts";
import { drawing, ofTheDay } from "./drawings.ts";
import type { Book, Cover, Leaf } from "./leaf.ts";
import { outline } from "./marks.ts";
import { plural, share } from "./words.ts";

export interface Shown {
  book: Book;
  /** Who was the first to understand a creature. */
  first(world: string,name: string): Node[];
  /** The kinds of rattlesnake that this player has seen up close, which have a page of their own. */
  kinds(): string[];
}

const KIND={creature:"Somebody",plant:"Something that grows",snake:"A rattlesnake"}, STEPS=["Seen","Watched","Understood"];
/** What it takes to get to know anybody. */
const HOW=["Come near enough to look at somebody, and they are in the book.","Stay, and see what they do when they have forgotten you.","Use what you have learned. It mostly means getting down on the ground."];
/** Three small circles, and how many of them are earned. */
const dots=(step: number)=>"●".repeat(step)+"○".repeat(3-step);
/** It has been on every world, always in the same chair, and has one page for all of them. */
const REGULAR="regular";

/** The drawing of somebody, as well as this player knows them. */
export function portrait(world: string,{model,step,kind}: Pick<Being, "model" | "step" | "kind">,wide: number,high: number,index=0): Node {
  if (!step || !model) return outline(kind,index);
  // A sketch in pencil, then ink, then color.
  return drawing(`${world}-${model}-${Math.min(3,step)}${wide<200 ? "-small" : ""}`,wide,high);
}

/** The page of somebody, as a name in its section. Whoever is not met is on the page of the others. */
const leafOf=(world: string,{id}: Being)=>id===REGULAR ? REGULAR : world+"-"+(id ?? "unmet");

/** Everybody who lives there: a drawing of whoever is met, and an outline of whoever is not. */
export function folk(book: Book,at: Planet,{lives}: PlanetPage) {
  const met=lives.filter(being=>being.step), left=lives.length-met.length;
  const cards=met.map(being=>{
    const card=button("",()=>book.open("life",leafOf(at.id,being)));
    card.append(portrait(at.id,being,132,108),make("strong","",being.name!),make("span","",dots(being.step)));
    card.setAttribute("aria-label",`${being.name}. ${STEPS[being.step-1]}.`);
    return make("li","","",card);
  });
  return [make("h4","","Who lives here"),make("p","tally",left ? `You have met ${share(met.length,lives.length)}.` : "You have met everybody."),
    make("ul","folk","",...cards),...(left ? [button(met.length ? "Who is left" : "Who might they be?",()=>book.open("life",at.id+"-unmet"))] : [])];
}

/** Who this one needs, and who needs it. */
function needed({book}: Shown,at: Planet,{lives}: PlanetPage,being: Being) {
  /** A sentence with somebody's name in it. It leads to their page, if there is one. */
  const row=(before: string,id: string | null | undefined,name: string,after: string)=>{
    const other=lives.find(one=>one.id && one.id===id), words=()=>[new Text(before),make("strong","",name),new Text(after)];
    if (!other) return make("li","","",make("span","","",...words()));
    const go=button("",()=>book.open("life",leafOf(at.id,other)));
    go.append(portrait(at.id,other,96,80),make("span","","",...words()));
    return make("li","","",go);
  };
  const needs=being.needs ?? [], own=needs.map(({how,id,name}: Need)=>row(how+" ",id,name ?? "somebody you have not met",""));
  // Whoever is not met is not told of, not even here. Two who lean on each other are told of once.
  const back=lives.filter(other=>other.id!==being.id && !needs.some(({id})=>id && id===other.id)).flatMap(other=>
    (other.needs ?? []).filter(need=>need.back && need.id===being.id).map(need=>row("",other.id,other.name!," "+need.back)));
  return own.length+back.length ? [make("h4","","Who depends on whom"),make("ul","web","",...own,...back)] : [];
}

function metLeaf(tools: Shown,at: Planet,full: PlanetPage,being: Being): Leaf {
  const {book,first,kinds}=tools, {step}=being;
  return {id:leafOf(at.id,being),title:being.name!,about:dots(step)+" "+STEPS[step-1],group:at.name,
    stamp:()=>portrait(at.id,being,132,108),note:step===3 ? being.wobble ?? undefined : undefined,
    plate:()=>[make("div","sitting","",portrait(at.id,being,560,480)),make("p","tally",step===1 ? "Drawn in a hurry, from what you saw." : step===2 ? "Drawn from life. It wants color." : "Drawn from life.")],
    words:()=>[make("p","where",{creature:"Lives "+inOrOn(at.name),plant:"Found "+inOrOn(at.name),snake:"A rattlesnake of "+within(at.name)}[being.kind]),
      make("ol","learned","",...STEPS.map((name,i)=>make("li",i<step ? "" : "missing","",make("strong","",name),
        make("p","",i<step ? being.says?.[i] ?? "" : i===step ? being.hint ?? "" : "Later.")))),
      ...needed(tools,at,full,being),...first(at.id,being.name!),
      ...(being.model && kinds().includes(being.model) ? [button("How they came to be like this",()=>book.open("snakes","kind-"+being.model))] : []),
      button("Back to "+within(at.name),()=>book.open("worlds",at.id))]};
}

/** All whom this player has not met on one world: outlines, and what the others say of them. */
function unmetLeaf(at: Planet,{lives,look}: PlanetPage,first: boolean): Leaf[] {
  const left=lives.filter(being=>!being.step);
  if (!left.length) return [];
  const said=lives.flatMap(({name,needs})=>(needs ?? []).filter(need=>!need.id).map(({how})=>make("li","",`${name} ${how.replace(/^(They|It) /,"")} one of them.`)));
  return [{id:at.id+"-unmet",title:"Not met yet",about:`${left.length} more ${inOrOn(at.name)}`,group:at.name,blank:true,
    plate:()=>[make("ul","outlines","",...left.map((being,i)=>make("li","","",outline(being.kind,i),make("span","",KIND[being.kind]))))],
    words:()=>[make("p","lead",`${plural(left.length,"page")} of this book ${left.length===1 ? "is" : "are"} for them, once you have met.`),
      make("p","",look),
      ...(first ? [make("h4","","How somebody gets a page"),make("ol","learned","",...STEPS.map((name,i)=>make("li","missing","",make("strong","",name),make("p","",HOW[i]))))] : []),
      ...(said.length ? [make("h4","","What you know already"),make("ul","notes","",...said)] : [])]}];
}

/** One leaf for the one that everybody has met somewhere: a line for each world where it was. */
function regularLeaf(worlds: Planet[],more: boolean): Leaf[] {
  const there=worlds.flatMap(at=>(at.full?.lives ?? []).filter(being=>being.id===REGULAR && being.step).map(being=>({at,being})));
  // There is only one place where it has ever stayed for its picture.
  const bath=there.find(({being})=>being.model==="spring"), last=bath ?? there.at(-1);
  if (!last) return [];
  return [{id:REGULAR,title:last.being.name!,about:"Seen on "+plural(there.length,"world"),group:"Everywhere",
    stamp:()=>portrait(last.at.id,last.being,132,108),
    plate:()=>[make("div","sitting","",portrait(last.at.id,{...last.being,step:3},560,480)),make("p","tally",bath ? "Drawn from a polite distance." : "What it left. It had only just gone.")],
    words:()=>[make("p","where","Lives wherever there is a good seat"),
      make("ol","learned","",...there.map(({at,being})=>make("li","","",make("strong","",at.name),make("p","",(being.says?.[0] ?? "").replace(/^On \w+: ./,start=>start.slice(-1).toUpperCase())))),
        ...(more ? [make("li","missing","",make("strong","","Elsewhere"),make("p","","It gets about. Wherever you go next, look for the best view, and then for who is already sitting in front of it."))] : []))]}];
}

/** The leaves of the section on living things. */
export function lifeLeaves(tools: Shown,worlds: Planet[],more: boolean): Leaf[] {
  // Only the first world with somebody left says how all of this works.
  const first=worlds.find(({full})=>full?.lives.some(being=>!being.step));
  return [...worlds.flatMap(at=>at.full ? [...at.full.lives.filter(being=>being.step && being.id!==REGULAR).map(being=>metLeaf(tools,at,at.full!,being)),...unmetLeaf(at,at.full,at===first)] : []),
    ...regularLeaf(worlds,more)];
}

/** What the section opens with: somebody that this player knows well, and how many they have met of all whom there are to meet so far. */
export function lifeCover(worlds: Planet[]): Cover {
  const all=worlds.flatMap(at=>(at.full?.lives ?? []).map(being=>({at,being}))), met=all.filter(({being})=>being.step), best=Math.max(...met.map(({being})=>being.step));
  const today=ofTheDay(met.filter(({being})=>being.step===best && being.kind!=="snake" && being.id!==REGULAR));
  return {picture:()=>today && portrait(today.at.id,today.being,560,480),tally:all.length ? `You have met ${share(met.length,all.length)}.` : ""};
}
