// SPDX-License-Identifier: MIT

// The pages about worlds: the star map, and a page for each planet. Those about
// who lives there are in `lives.ts`, and the stories in `stories.ts`. Every word
// comes from the server, which sends only what this player has found out.
import { api } from "../api.ts";
import type { Book as Known, Piece, Planet, PlanetPage } from "../api.ts";
import { button, make } from "../dom.ts";
import { wobbly } from "../handwriting.ts";
import { within } from "../names.ts";
import type { Leaf, SectionId } from "./leaf.ts";
import { drawing } from "./drawings.ts";
import { folk, lifeCover, lifeLeaves, portrait } from "./lives.ts";
import type { Shown } from "./lives.ts";
import { sign } from "./marks.ts";
import { callPainter } from "./paint.ts";
import { hourOf } from "./sky.ts";
import { chart, globe, starMap } from "./stars.ts";
import type { StarMap } from "./stars.ts";
import { soFar, storyLeaves } from "./stories.ts";
import { soon } from "../patience.ts";
import { names, plural } from "./words.ts";

interface Tools extends Shown {
  /** The way through to a world, for somebody who stands at a ring that is open to it. */
  way(world: string): { words: string; go(): void } | null;
  /** What somebody has written in the margins of a page. */
  notes(page: string): Map<string, string>;
}

export function setupAtlas(tools: Tools) {
  const {book,way,notes}=tools;
  let known: Known | null=null, fetched=0, asking: Promise<void> | null=null;
  const maps=new Map<string, {from: string, map: StarMap, told: {id: string, hear(id: string): void}}>();

  /** Ask again what this player knows. One answer does for everybody who asks at once. */
  const ask=()=>asking??=api("GET /book",undefined,soon()).then(answer=>{
    fetched=performance.now()-answer.now;
    known=answer;
    book.refresh();
  }).finally(()=>{ asking=null; });
  /** How many of a world's years have passed. */
  const clock=({year}: Planet)=>(performance.now()-fetched)/year;

  const planet=(id: string)=>known?.worlds.find(one=>one.id===id);
  const once=(leaves: (worlds: Planet[]) => Leaf[])=>()=>known ? leaves(known.worlds) : [];
  const link=(text: string,section: SectionId,leaf: string)=>button(text,()=>book.open(section,leaf));

  /** A world as it looks just now, beside its name. */
  const small=(at: Planet)=>at.system.length ? globe(at,()=>clock(at),64) : sign("worlds");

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
    return {id:at.id,title:at.name,about:(at.home ? "Home. " : at.visited ? "You have been. " : "Not yet. ")+"Its sun is "+within(middle.name)+".",
      stamp:()=>small(at),
      plate:()=>mapOf(at).map.nodes,
      words() {
        const {map,told}=mapOf(at);
        const bodies=at.system.filter(body=>body.size).map(body=>{
          const row=button("",()=>{
            map.look(told.id===body.id ? "" : body.id);
            // On a phone the map is further up the page.
            (map.nodes[0] as HTMLElement).scrollIntoView({block:"nearest"});
          });
          row.dataset.body=body.id;
          row.append(make("strong","",body.name),make("span","",body.id===at.id ? at.line : body.line ?? planet(body.id)?.line ?? ""));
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
          link("Read about "+within(at.name),"worlds",at.id)];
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
    return [make("h4","",at.home ? "What you are used to" : "Next to home"),make("table","beside","",make("thead","","",row("th","",at.home ? "Here" : at.name,at.home ? "Remarks" : "Home")),
      make("tbody","","",...beside.map(({what,here,home})=>row("td",what,here,home))))];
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

  /** How many of its places somebody has stood in. One of the worlds is all one place. */
  const foundOf=({places,unseen}: PlanetPage)=>!places.length && !unseen ? "It goes on for a while" : plural(places.length,"place")+" found, "+(unseen ? unseen+" to go" : "and that is all of them");

  function worldLeaf(at: Planet): Leaf {
    const {full}=at, middle=at.system.find(body=>body.shape==="sun"), others=at.system.filter(body=>body.id!==at.id && body.size && body.shape!=="sun");
    const hour=at.system.length ? hourOf(at,clock(at)) : null;
    return {id:at.id,title:at.name,about:at.home ? "Home" : full ? foundOf(full) : "You have not been",
      stamp:()=>small(at),
      note:[...(full?.wobble ? [full.wobble] : []),...notes(at.id).values()],
      plate:()=>[...(at.system.length ? [globe(at,()=>clock(at),340)] : [portrait(at.id,{model:"snake-rack",step:full ? 3 : 0,kind:"creature"},380,300)]),
        make("p","lead","",new Text(at.line)),...(hour ? [make("p","hour","Now: "+hour.says[0]!.toLowerCase()+hour.says.slice(1))] : []),
        ...(full ? compared(at,full) : [])],
      words:()=>full ? [
        ...through(at),...lines(at),
        ...(middle ? [make("h4","","Its sun, and who else is there")] : []),make("p","",full.star),
        ...(others.length ? [make("p","",(others.length===1 ? "The only neighbor is " : "The neighbors are ")+names(others.map(body=>body.name.replace(/^The /,"the ")))+".")] : []),
        ...(at.system.length ? [link("See it on the star map","stars",at.id)] : []),
        ...(full.real || full.bent ? [make("h4","","What is true, and what we stretched")] : []),
        ...(full.real ? [make("p","","",make("strong","","True. "),new Text(full.real))] : []),...(full.bent ? [make("p","","",make("strong","","Stretched. "),new Text(full.bent))] : []),
        ...bring(at),...folk(book,at,full),...soFar(book,known!.worlds,at),
        ...(full.places.length || full.unseen ? [make("h4","","Where you have been"),make("dl","places","",...full.places.flatMap(({name,line})=>[make("dt","",name),make("dd","",line)])),
          ...(full.unseen ? [make("p","missing",full.places.length ? plural(full.unseen,"place")+" you have not found." : (at.id==="valley" ? "Nowhere yet" : "Only as far as the camp")+". There "+(full.unseen===1 ? "is 1 place" : "are "+full.unseen+" places")+" to find.")] : [])] : []),
        ...list("What there is to gather",full.growing,many=>`${many} that you have not gathered.`),
        ...list("Somebody was here",full.traces,many=>`${many} left here, and you have not found ${many.includes("things") ? "them" : "it"}.`),
        ...list("Not in any guide",full.secrets,many=>`${many} that nobody has told you about.`),
      ] : [...through(at),...lines(at),...bring(at),...(at.system.length ? [link("See it on the star map","stars",at.id)] : []),
        make("p","missing","The rest of this page is empty. Somebody has to go.")],
    };
  }
  book.add("worlds",()=>known ? [...known.worlds.map(worldLeaf),
    ...(known.more ? [{id:"beyond",title:"Somewhere else",about:"There is another way through",blank:true,
      plate:()=>[make("div","frontispiece","",drawing("cover-beyond",560,490),make("p","","The stones beside the Outfitter. Somebody has cut a rattle into the floor."))],
      words:()=>[make("p","lead","There is more than this."),make("p","",known!.worlds.some(at=>at.visited && at.id!=="valley") ? "The same stones, and another way through them. Each new vial wakes up one more. The pages about vials say what goes in."
        : "These stones are a door. It has been shut for a long time, and it opens for whoever brings a vial. The pages about vials say what goes in."),
        button("See the vials",()=>book.open("vials"))]}] : [])] : [],
  ()=>{
    const last=known?.worlds.findLast(at=>at.visited && at.system.length);
    return last ? {picture:()=>globe(last,()=>clock(last),340)} : {};
  });

  book.add("stories",once(worlds=>storyLeaves(worlds,small)),()=>({picture:()=>drawing("cover-stories",560,490)}));
  book.add("life",once(worlds=>lifeLeaves(tools,worlds,known!.more)),()=>lifeCover(known?.worlds ?? []));

  return {
    /** The worlds that somebody has reached. */
    reached:()=>known?.worlds.filter(at=>at.visited) ?? [],
    ask() {
      if (book.isOpen) callPainter();
      return ask().catch(()=>{});
    },
    /**
     * Open the star map at a world, with the way there in hand. Returns whether
     * there is a map of it. The stones know first who may go where, so the
     * server is asked again about a world that this book has not heard of.
     */
    async look(world: string) {
      if (!planet(world)) await ask().catch(()=>{});
      const at=planet(world);
      if (!at?.system.length) return false;
      // Whoever looked at a moon last time wants to see where they are going now.
      mapOf(at).map.look("");
      book.open("stars",world);
      document.querySelector<HTMLElement>("#journal-page .through")?.focus();
      return true;
    },
    /** What the clocks say on each world that somebody has been to, except where they are. */
    hours:(here: string)=>known?.worlds.filter(at=>at.visited && at.id!==here).flatMap(at=>{ const hour=hourOf(at,clock(at)); return hour ? [{id:at.id,name:at.name,says:hour.says}] : []; }) ?? [],
  };
}
