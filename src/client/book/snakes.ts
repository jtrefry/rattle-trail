// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The section on rattlesnakes: what every hiker should know, each snake that a
// player owns, those that bit them, and the kinds that live on other worlds.
// Those that
// somebody has met are drawn as they look, and turn slowly.
import { api } from "../api.ts";
import type { Legend, Snake, SnakeStory } from "../api.ts";
import { button, make } from "../dom.ts";
import { wobbly } from "../handwriting.ts";
import { inOrOn } from "../names.ts";
import { drawing, ofTheDay } from "./drawings.ts";
import { outline } from "./marks.ts";
import { pictureOf, snakeFacts, snakeName, words } from "../profile.ts";
import { plural } from "./words.ts";
import { KINDS } from "./kinds.ts";
import type { Kind } from "./kinds.ts";
import type { Book, Leaf } from "./leaf.ts";
import { createPlate } from "./plate.ts";
import { soon } from "../patience.ts";

interface Known {
  /** The player's own snakes. */
  owned(): Snake[];
  /** What the server last said, once it has. */
  data(): Legend | null;
  /** The worlds that they have been to. */
  worlds(): { id: string; name: string }[];
  /** The notes that somebody has written on one page, by what each answers. */
  notes(page: string): Map<string, string>;
  /** The leaf of the six patterns of the valley. */
  patterns(): Leaf;
}

/** What is printed about them, and the notes that belong beside each piece. */
const FACTS: [title: string, text: string, notes: string[]][] = [
  ["Where they lie","Beside a log, under a ledge, in the grass at the edge of a trail. They choose a place that something small walks past, and then they wait there. For days, if they have to. Look before you put a foot down.",["trod","unseen"]],
  ["What the rattle means","That you have been noticed, and that somebody would rather not. Stop. Find out where it is. Then step back the way you came. It is much more frightened than you are, and it has no boots.",["still","close"]],
  ["How far one can reach","About half its own length, and faster than you can see. On the trail, the red ring shows you. Outside it nothing happens. It has missed, too, more often than it says.",["bit","missed"]],
  ["Moving one","A long staff with a fork, a steady hand, and nobody's shoes in the way. Do not carry it far. It knows this place, and it does not know that one.",["lifted"]],
  ["Being one","Whoever has claimed a newborn can become a snake. You will find that hikers are loud, that the ground tells you things, and that nobody ever says good morning.",["became","claimed"]],
];

/** Whose drawing is of one in particular, since there is only one. */
const GROWN: Partial<Record<string, string>> = {"plume-old":"giant"};
const drawnAs = ({world,finish}: Kind) => `${world}-${GROWN[finish] ?? finish}`;

const date = (at: number) => new Date(at).toLocaleDateString("en-US",{day:"numeric",month:"long",year:"numeric"});
const times = (count: number) => count===1 ? "once" : count===2 ? "twice" : count+" times";
const capital = (text: string) => text[0]!.toUpperCase()+text.slice(1);

/** The drawing of a whole kind of them, which was made before anybody opened the book. */
const portrait = (name: string,caption: string) => [make("div","sitting","",drawing(name,560,480)),make("p","tally",caption)];

export function addSnakes(book: Book,{owned,data,worlds,notes,patterns}: Known) {
  const plate=createPlate();
  const stories=new Map<string, {page: SnakeStory | null, at: number, trouble: string}>();
  let shade: {snake: string, world: string, to: number}={snake:"",world:"",to:0};

  const traits=(look: Parameters<typeof snakeFacts>[0])=>make("dl","traits","",...snakeFacts(look).map(([label,value])=>
    make("div","","",make("dt","",label),make("dd","",value))));

  // ---- What every hiker should know ----

  book.add("snakes",()=>[{
    id:"rattlesnakes", title:"Rattlesnakes", about:"What every hiker should know",
    stamp:()=>drawing("valley-diamondback-3-small",132,108),
    plate:()=>portrait("valley-diamondback-3","Western diamondback. Drawn from life. It asked to see the ears, and there are none."),
    words(noted) {
      const answers=noted ? notes("snakes") : new Map<string, string>();
      const take=(id: string)=>{ const text=answers.get(id); answers.delete(id); return text ? [wobbly(text)] : []; };
      const facts=FACTS.flatMap(([title,text,ids])=>[make("h4","",title),make("p","",text),...ids.flatMap(take)]);
      // A note that answers none of this still has its say.
      return [...facts,...[...answers.keys()].flatMap(take)];
    },
  },patterns()],()=>{
    const met=ofTheDay(KINDS.filter(({finish})=>data()?.kinds.includes(finish)));
    // Everybody has heard of the one in the valley, and somebody has made a sketch of it.
    return {picture:()=>drawing(met ? drawnAs(met)+"-3" : "valley-diamondback-2",560,490),opened() {
      // While somebody reads the list, the first snake of their own on it sits down already.
      const first=owned()[0] ?? data()?.met?.[0]?.snake;
      if (first) plate.ahead(first);
      return ()=>{};
    }};
  });

  // ---- One for each that a player owns ----

  /** Ask for a snake's story, unless it was only just asked for. */
  async function read(id: string) {
    const was=stories.get(id);
    if (was && performance.now()-was.at<15000) return;
    stories.set(id,{page:was?.page ?? null,at:performance.now(),trouble:""});
    try {
      stories.get(id)!.page=await api("GET /snakes/{id}",undefined,{path:{id},...soon()});
    } catch (error) {
      stories.get(id)!.trouble=(error as Error).message;
    }
    book.refresh();
  }

  function visited(snake: Snake,page: SnakeStory) {
    const wear=(world: string,to: number,label: string)=>{
      const on=shade.snake===snake.id && shade.world===world && shade.to===to;
      return button(label,()=>{
        shade=on ? {snake:"",world:"",to:0} : {snake:snake.id,world,to};
        plate.shade(shade.to);
        book.refresh();
      },false,on);
    };
    return make("ul","visited","",...page.worlds.map(world=>make("li","","",
      make("strong","",world.name),
      make("span","",capital(times(world.visits))+(world.changed ? ". "+world.changed : ". It kept its own colors.")),
      ...(world.pale>.1 ? [wear(world.id,world.pale,"Show it there, in the heat")] : []),
      ...(world.dark>.1 ? [wear(world.id,-world.dark,"Show it there, in the cold")] : []))));
  }

  function mine(snake: Snake): Leaf {
    const name=snakeName(snake), story=stories.get(snake.id), page=story?.page;
    return {
      id:"own-"+snake.id, title:name, group:"Your own", note:page?.wobble,
      about:snake.epic ? "Epic "+words(snake.epic) : snake.rare ? "Rare "+words(snake.rare) : capital(words([snake.palette,snake.pattern].filter(Boolean).join(" "))),
      ...(pictureOf(snake) ? {stamp:()=>{ const small=make("img"); small.src=pictureOf(snake)!; small.alt=""; small.loading="lazy"; return small; }} : {}),
      plate:()=>[...plate.lay(shade.snake===snake.id && shade.to ? `As it was ${inOrOn(page?.worlds.find(({id})=>id===shade.world)?.name ?? "")}, in the ${shade.to>0 ? "heat" : "cold"}.` : "In its own colors."),traits(snake)],
      opened() {
        plate.show(snake,name,shade.snake===snake.id ? shade.to : 0);
        void read(snake.id);
        return ()=>{};
      },
      words:()=>page ? [
        make("h4","","Its life so far"),
        make("ol","life","",...page.lines.map(line=>make("li","","",...(line.at ? [make("time","",date(line.at))] : []),make("span","",line.text)))),
        make("h4","","Where it has been"),
        ...(page.worlds.length ? [visited(snake,page)] : [make("p","","Nowhere yet. Take it for a walk.")]),
      ] : [make("p","",story?.trouble || "One moment. It is being looked up.")],
    };
  }
  book.add("snakes",()=>owned().map(mine));

  // ---- Those that bit them ----

  book.add("snakes",()=>(data()?.met ?? []).map(({id,bites,at,place,owner,snake}): Leaf=>{
    const look=capital(words([snake.palette,snake.pattern].filter(Boolean).join(" ") || "western diamondback"));
    const answers=[...notes("snake:"+id).values()];
    return {
      id:"met-"+id, title:look, group:"Those that bit you", about:"Bit you "+times(bites), note:answers,
      plate:()=>[...plate.lay(owner ? `Played by ${owner}.` : "Wild. It has no idea who you are."),traits(snake)],
      opened:()=>{ plate.show(snake,look); return ()=>{}; },
      words:()=>[
        make("p","",`It has bitten you ${times(bites)}. ${bites>1 ? "The last time was" : "It was"} near ${place}, on ${date(at)}.`),
        make("p","",owner ? "That one is somebody's own snake. You could say hello. From over there." : bites>2 ? "Perhaps try another way round." : "You were standing where it was lying. It happens."),
      ],
    };
  }));

  // ---- The kinds of other worlds ----

  book.add("snakes",()=>{
    const reached=new Set(worlds().map(({id})=>id));
    const near=KINDS.filter(kind=>reached.has(kind.world)), met=(kind: Kind)=>data()!.kinds.includes(kind.finish), left=near.filter(kind=>!met(kind));
    return [...near.filter(met).map(native),...(left.length ? [strangers(left)] : [])];
  });
  const homeOf=(kind: Kind)=>worlds().find(({id})=>id===kind.world)!.name;
  /** Everybody who is not met yet, on one leaf. */
  function strangers(left: Kind[]): Leaf {
    return {
      id:"strangers", instead:left.map(({finish})=>"kind-"+finish), title:"Not met yet", group:"On other worlds", blank:true, about:plural(left.length,"more kind"),
      plate:()=>[make("ul","outlines","",...left.map(kind=>make("li","","",outline("snake"),make("span","",homeOf(kind)))))],
      words:()=>[make("p","lead","There are tracks. Go and see whose."),
        make("p","","They do not look like the ones at home. They all have a rattle, and that is how you will know.")],
    };
  }
  function native(kind: Kind): Leaf {
    const {finish,name,began,became,rattle,cost,note}=kind;
    return {
      id:"kind-"+finish, title:name, group:"On other worlds", about:"Lives on "+homeOf(kind), note,
      stamp:()=>drawing(drawnAs(kind)+"-3-small",132,108),
      plate:()=>portrait(drawnAs(kind)+"-3","Each has its own pattern under this, as everywhere."),
      words:()=>([["It began as",began],["What it became",became],["What the rattle is for",rattle],["What it cannot do",cost]] as const)
        .flatMap(([title,text])=>[make("h4","",title),make("p","",text)]),
    };
  }
}
