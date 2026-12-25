// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The pages about worlds: the star map, a page for each planet, one for each of
// those who live there, and the stories. Every word comes from the server, which
// sends only what this player has found out. The drawings come from the models.
import { api } from "../api.ts";
import type { Being, Book as Known, Need, Piece, Planet, PlanetPage } from "../api.ts";
import { button, make } from "../dom.ts";
import { wobbly } from "../handwriting.ts";
import { sketch } from "./ink.ts";
import type { Hand } from "./ink.ts";
import type { Book, Leaf, SectionId } from "./leaf.ts";
import { sign, SIGNS, strokes, unknown } from "./marks.ts";
import { isSnake, sitter } from "./models.ts";
import { hourOf } from "./sky.ts";
import { chart, globe, starMap } from "./stars.ts";
import type { StarMap } from "./stars.ts";

interface Tools {
  book: Book;
  /** The way through to a world, for somebody who stands at a ring that is open to it. */
  way(world: string): { words: string; go(): void } | null;
  /** What somebody has written in the margins of a page. */
  notes(page: string): Map<string, string>;
  /** Who was the first to understand a creature. */
  first(world: string,name: string): Node[];
  /** The kinds of rattlesnake that this player has seen up close, which have a page of their own. */
  kinds(): string[];
}

const KIND={creature:"Somebody",plant:"Something that grows",snake:"A rattlesnake"}, STEPS=["Seen","Watched","Understood"];
/** A world in the middle of a sentence. Home is in the valley, and everywhere else is on a planet. */
const called=({home,name}: Planet)=>home ? "the valley" : name, inOrOn=(at: Planet)=>(at.home ? "in " : "on ")+called(at);
const plural=(n: number,one: string)=>n+" "+one+(n===1 ? "" : "s");

export function setupAtlas({book,way,notes,first,kinds}: Tools) {
  let known: Known | null=null, fetched=0, asking: Promise<void> | null=null;
  const maps=new Map<string, {from: string, map: StarMap, told: {id: string, hear(id: string): void}}>();

  /** Ask again what this player knows. One answer does for everybody who asks at once. */
  const ask=()=>asking??=api("GET /book").then(answer=>{
    fetched=performance.now()-answer.now;
    known=answer;
    book.refresh();
  }).finally(()=>{ asking=null; });
  /** How many of a world's years have passed. */
  const clock=({year}: Planet)=>(performance.now()-fetched)/year;

  const planet=(id: string)=>known?.worlds.find(one=>one.id===id);
  const once=(leaves: (worlds: Planet[]) => Leaf[])=>()=>known ? leaves(known.worlds) : [];
  const link=(text: string,section: SectionId,leaf: string)=>button(text,()=>book.open(section,leaf));

  // ---- Drawings ----

  /** The drawing of somebody, as well as this player knows them. */
  function portrait(world: string,{model,step}: {model?: string | null, step: number},wide: number,high: number): Node {
    if (!step || !model) return unknown();
    return sketch(world+"/"+model,wide,high,Math.min(3,step) as Hand,()=>sitter(world,model),{slow:isSnake(model),until:SIGNS[isSnake(model) ? "snakes" : "life"]});
  }

  /** Three small circles, and how many of them are earned. */
  const dots=(step: number)=>"●".repeat(step)+"○".repeat(3-step);
  /** The page of somebody, as a name in its section. */
  const leafOf=(world: string,being: Being,index: number)=>world+"-"+(being.id ?? "unmet-"+index);

  // ---- The star map ----

  const lines=(at: Planet)=>[["The sky",at.sky],["The air",at.air],["The danger",at.danger]].filter(([,text])=>text).map(([name,text])=>
    make("p","","",make("strong","",name+". "),new Text(text)));
  const bring=(at: Planet)=>at.bring.length ? [make("h4","","What to bring"),make("ul","bring","",...at.bring.map(({what,why})=>make("li","","",make("strong","",what),new Text(", "+why))))] : [];

  /** The way through, for somebody who stands at a ring. F is the key for whatever is at hand. */
  function through(at: Planet) {
    const door=way(at.id);
    if (!door) return [];
    const go=button(door.words+" ",()=>{ book.close(); door.go(); });
    go.className="through";
    go.append(make("kbd","","F"));
    return [go];
  }

  /** One map for each system, which stays as it was left while its page is drawn again. */
  function mapOf(at: Planet) {
    const from=JSON.stringify(at.system)+at.id, had=maps.get(at.id);
    if (had?.from===from) return had;
    const told={id:"",hear(_id: string) {}}, map=starMap(at,()=>clock(planet(at.id) ?? at),id=>{ told.id=id; told.hear(id); });
    const made={from,map,told};
    maps.set(at.id,made);
    return made;
  }

  function starLeaf(at: Planet): Leaf {
    const middle=at.system.find(body=>body.shape==="sun")!;
    return {id:at.id,title:at.name,about:(at.home ? "Home. " : at.visited ? "You have been. " : "Not yet. ")+"Its sun is "+middle.name+".",
      stamp:()=>globe(at,()=>clock(at),64),
      plate:()=>mapOf(at).map.nodes,
      words() {
        const {map,told}=mapOf(at);
        const bodies=at.system.filter(body=>body.size).map(body=>{
          const row=button("",()=>map.look(told.id===body.id ? "" : body.id));
          row.dataset.body=body.id;
          row.append(make("strong","",body.name),make("span","",body.id===at.id ? at.line : body.line ?? ""));
          return make("li","","",row);
        });
        told.hear=id=>{
          for (const row of bodies) {
            const one=row.firstElementChild as HTMLElement;
            one.setAttribute("aria-pressed",String(one.dataset.body===id));
          }
        };
        told.hear(told.id);
        return [...through(at),make("p","lead","",new Text(at.line)),...lines(at),...bring(at),
          make("h4","","Look closer"),make("ul","bodies","",...bodies),
          link("Read about "+called(at),"worlds",at.id)];
      },
      opened:()=>mapOf(at).map.opened(),
    };
  }
  book.add("stars",once(worlds=>worlds.filter(at=>at.system.length).map(starLeaf)),()=>({plate:known ? [chart(known,id=>book.open("stars",id))] : []}));

  // ---- A page for each planet ----

  function compared(at: Planet,{beside}: PlanetPage) {
    if (!beside.length) return [];
    const row=(cell: "td" | "th",...cells: string[])=>make("tr","","",...cells.map((text,i)=>{
      const one=make(i ? cell : "th","",text);
      one.scope=cell==="th" ? "col" : "row";
      return one;
    }));
    return [make("h4","",at.home ? "Next to nowhere else" : "Next to home"),make("table","beside","",make("thead","","",row("th","",at.home ? "Here" : at.name,at.home ? "Anywhere else" : "Home")),
      make("tbody","","",...beside.map(({what,here,home})=>row("td",what,here,home))))];
  }

  /** Everybody who lives there: a drawing of whoever is met, and an outline of whoever is not. */
  function folk(at: Planet,{lives}: PlanetPage) {
    const met=lives.filter(being=>being.step).length;
    return [make("h4","","Who lives here"),make("p","tally",met===lives.length ? "You have met everybody." : `You have met ${met} of ${lives.length}.`),
      make("ul","folk","",...lives.map((being,i)=>{
        const card=button("",()=>book.open("life",leafOf(at.id,being,i)));
        card.classList.toggle("blank",!being.step);
        card.append(portrait(at.id,being,132,108),make("strong","",being.name ?? KIND[being.kind]),make("span","",being.step ? dots(being.step) : "Not met yet"));
        if (being.step) card.setAttribute("aria-label",`${being.name}. ${STEPS[being.step-1]}.`);
        return make("li","","",card);
      }))];
  }

  /** What is known, and the hints. Those with no hint have one line for all of them. */
  function list(title: string,pieces: Piece[],missing: (many: string) => string) {
    const silent=pieces.filter(piece=>!piece.text).length;
    return pieces.length ? [make("h4","",title),make("ul","notes","",...pieces.flatMap(({known,text,wobble})=>{
      if (!text) return [];
      const row=make("li",known ? "" : "missing",text);
      if (known && wobble) row.append(wobbly(wobble));
      return [row];
    }),...(silent ? [make("li","missing",missing((silent<pieces.length ? "And " : "")+plural(silent,silent<pieces.length ? "more thing" : "thing")))] : []))] : [];
  }

  function worldLeaf(at: Planet): Leaf {
    const {full}=at, middle=at.system.find(body=>body.shape==="sun"), others=at.system.filter(body=>body.id!==at.id && body.size && body.shape!=="sun");
    const hour=at.system.length ? hourOf(at,clock(at)) : null;
    return {id:at.id,title:at.name,about:at.home ? "Home" : full ? plural(full.places.length,"place")+" found, "+(full.unseen ? full.unseen+" to go" : "and that is all of them") : "You have not been",
      stamp:()=>at.system.length ? globe(at,()=>clock(at),64) : sign("worlds"),
      note:[...(full?.wobble ? [full.wobble] : []),...notes(at.id).values()],
      plate:()=>[...(at.system.length ? [globe(at,()=>clock(at),340)] : [portrait(at.id,{model:"snake-rack",step:full ? 3 : 0},380,300)]),
        make("p","lead","",new Text(at.line)),...(hour ? [make("p","hour","Now: "+hour.says[0]!.toLowerCase()+hour.says.slice(1))] : []),
        ...(full ? compared(at,full) : [])],
      words:()=>full ? [
        ...through(at),...lines(at),
        ...(middle ? [make("h4","","Its sun, and who else is there")] : []),make("p","",full.star),
        ...(others.length ? [make("p","",(others.length===1 ? "The only neighbor is " : "The neighbors are ")+names(others.map(body=>body.name.replace(/^The /,"the ")))+".")] : []),
        ...(at.system.length ? [link("See it on the star map","stars",at.id)] : []),
        ...(full.real || full.bent ? [make("h4","","What is true, and what we stretched")] : []),
        ...(full.real ? [make("p","","",make("strong","","True. "),new Text(full.real))] : []),...(full.bent ? [make("p","","",make("strong","","Stretched. "),new Text(full.bent))] : []),
        ...bring(at),...folk(at,full),...soFar(at,full),
        ...(full.places.length || full.unseen ? [make("h4","","Where you have been"),make("dl","places","",...full.places.flatMap(({name,line})=>[make("dt","",name),make("dd","",line)])),
          ...(full.unseen ? [make("p","missing",full.places.length ? plural(full.unseen,"place")+" you have not found." : "Nowhere yet. There "+(full.unseen===1 ? "is 1 place" : "are "+full.unseen+" places")+" to find.")] : [])] : []),
        ...list("What there is to gather",full.growing,many=>`${many} that you have not gathered.`),
        ...list("Somebody was here",full.traces,many=>`${many} left here, and you have not found ${many.includes("things") ? "them" : "it"}.`),
        ...list("Not in any guide",full.secrets,many=>`${many} that nobody has told you about.`),
      ] : [...through(at),...lines(at),...bring(at),...(at.system.length ? [link("See it on the star map","stars",at.id)] : []),
        make("p","missing","The rest of this page is empty. Somebody has to go.")],
    };
  }
  const names=(all: string[])=>all.length<2 ? all.join("") : all.slice(0,-1).join(", ")+" and "+all.at(-1);

  book.add("worlds",()=>known ? [...known.worlds.map(worldLeaf),
    ...(known.more ? [{id:"beyond",title:"Somewhere else",about:"There is another way through",blank:true,words:()=>[make("p","missing","There is more than this. A vial opens the way. The pages about vials say what goes in.")]}] : [])] : []);

  // ---- The stories ----

  const told=(full: PlanetPage)=>full.pieces.filter(piece=>piece.known);
  function soFar(at: Planet,full: PlanetPage) {
    const pieces=told(full), last=pieces.at(-1);
    if (!full.pieces.length) return [];
    return [make("h4","","Its story so far"),make("p","question",full.question),
      make("p","",pieces.length===full.pieces.length ? "You know all of it." : pieces.length ? `You have ${pieces.length} of ${full.pieces.length} pieces. The last one:` : "You have none of it yet."),
      ...(last?.text && pieces.length<full.pieces.length ? [make("blockquote","",last.text)] : []),link("Read the story","stories",at.id)];
  }

  /** A trail with a stone for each piece, and a gap for each that is missing. */
  function trail(pieces: Piece[]) {
    const many=pieces.length, at=(i: number): [number, number]=>[14+92*(many>1 ? i/(many-1) : .5),62+22*Math.sin(i*1.9+.6)];
    const svg=strokes(120,...pieces.map(({known},i)=>{
      const [x,y]=at(i), r=known ? 4.6 : 3.4;
      return `M${x-r} ${y+.4}c.2-3 2-${r+.4} ${r}-${r}s${r} 2 ${r-.1} ${r}-2 ${r-.6}-${r} ${r-.3}-${r}-1.600-${r-.1}-${r-.1}Z`;
    }),...pieces.slice(1).map((_,i)=>{
      const [x,y]=at(i), [to,down]=at(i+1);
      return `M${x+7} ${y}C${x+12} ${y-4} ${to-12} ${down+4} ${to-7} ${down}`;
    }));
    svg.setAttribute("viewBox","0 28 120 68");
    svg.classList.add("trail");
    [...svg.children].forEach((path,i)=>path.classList.toggle("got",i<many ? pieces[i]!.known : pieces[i-many]!.known && pieces[i-many+1]!.known));
    return svg;
  }

  book.add("stories",once(worlds=>worlds.filter(at=>at.full?.pieces.length).map(at=>{
    const {pieces,story,question}=at.full!, have=told(at.full!).length;
    return {id:at.id,title:story,about:`${at.name}. ${have===pieces.length ? "All of it" : have+" of "+plural(pieces.length,"piece")}`,
      plate:()=>[make("div","frontispiece","",trail(pieces),make("p","",question),make("p","tally",have===pieces.length ? "You know." : `${have} of ${plural(pieces.length,"piece")}`))],
      words:()=>[make("ol","story","",...pieces.map(({known,text,wobble,ending})=>{
        const row=make("li",(known ? "" : "missing")+(ending ? " ending" : ""),"",make("p","",known ? text ?? "" : text ?? "A piece is missing here."));
        if (known && wobble) row.append(wobbly(wobble));
        return row;
      }))]};
  })));

  // ---- A page for each of those who live there ----

  function needed(at: Planet,{lives}: PlanetPage,being: Being) {
    const page=(id: string)=>lives.findIndex(one=>one.id===id);
    const row=(words: string,id: string | null | undefined,name: string | null | undefined)=>{
      const index=id ? page(id) : -1, other=lives[index];
      if (!other) return make("li","","",make("span","",words+" "),make("strong","",name ?? "somebody you have not met"));
      const go=button("",()=>book.open("life",leafOf(at.id,other,index)));
      go.append(portrait(at.id,other,96,80),make("span","","",new Text(words+" "),make("strong","",name ?? other.name!)));
      return make("li","","",go);
    };
    const lower=(name: string)=>name[0]!.toLowerCase()+name.slice(1);
    const own=(being.needs ?? []).map(({how,id,name}: Need)=>row("They "+how,id,name && lower(name)));
    // Whoever is not met is not told of, not even here.
    const back=lives.flatMap(other=>other.id && other.id!==being.id ? (other.needs ?? []).filter(need=>need.id===being.id).map(need=>row(`${other.name} ${need.how}`,other.id,"them")) : []);
    return own.length+back.length ? [make("h4","","Who depends on whom"),make("ul","web","",...own,...back)] : [];
  }

  function lifeLeaf(at: Planet,full: PlanetPage,being: Being,index: number): Leaf {
    const {step}=being, id=leafOf(at.id,being,index);
    if (!step) return {id,title:KIND[being.kind],about:"Not met yet",group:at.name,blank:true,
      plate:()=>[make("div","sitting","",unknown())],
      words:()=>[make("p","missing",being.hint ?? `${being.kind==="plant" ? "Something grows" : "Somebody lives"} ${inOrOn(at)}, and you have not met. This page is for them.`)]};
    return {id,title:being.name!,about:dots(step)+" "+STEPS[step-1],group:at.name,
      stamp:()=>portrait(at.id,being,132,108),note:step===3 ? being.wobble ?? undefined : undefined,
      plate:()=>[make("div","sitting","",portrait(at.id,being,560,480)),make("p","tally",step===1 ? "Drawn in a hurry, from what you saw." : step===2 ? "Drawn from life. It wants color." : "Drawn from life.")],
      words:()=>[make("p","where",{creature:"Lives "+inOrOn(at),plant:"Grows "+inOrOn(at),snake:"A rattlesnake of "+called(at)}[being.kind]),
        make("ol","learned","",...STEPS.map((name,i)=>make("li",i<step ? "" : "missing","",make("strong","",name),
          make("p","",i<step ? being.says?.[i] ?? "" : i===step ? being.hint ?? "There is more to know." : "Later.")))),
        ...needed(at,full,being),...first(at.id,being.name!),
        ...(being.model && kinds().includes(being.model) ? [link("How they came to be like this","snakes","kind-"+being.model)] : []),link("Back to "+called(at),"worlds",at.id)]};
  }
  book.add("life",once(worlds=>worlds.flatMap(at=>at.full?.lives.map((being,i)=>lifeLeaf(at,at.full!,being,i)) ?? [])));

  return {
    /** The worlds that somebody has reached. */
    reached:()=>known?.worlds.filter(at=>at.visited) ?? [],
    ask:()=>ask().catch(()=>{}),
    /** Open the star map at a world, with the way there in hand. Returns whether there is such a page. */
    look(world: string) {
      if (!planet(world)?.system.length) return false;
      book.open("stars",world);
      document.querySelector<HTMLElement>("#journal-page .through")?.focus();
      return true;
    },
    /** What the clocks say on each world that somebody has been to. */
    hours:()=>known?.worlds.filter(at=>at.visited && !at.home).flatMap(at=>{ const hour=hourOf(at,clock(at)); return hour ? [{id:at.id,name:at.name,says:hour.says}] : []; }) ?? [],
  };
}
