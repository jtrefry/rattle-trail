// SPDX-License-Identifier: MIT

// The journal as a thing to hold: tabs, a contents page for each section, and
// leaves that turn by hand, by key, or by a swipe. What is written on a leaf
// is somebody else's work: see `leaf.ts`.
import { $, make, setText } from "../dom.ts";
import { wobbly } from "../handwriting.ts";
import { SECTIONS, sections } from "./leaf.ts";
import { oneNote } from "./notes.ts";
import type { Book, Cover, Leaf, SectionId } from "./leaf.ts";
import { sign, unknown } from "./marks.ts";

/** The leaves this browser has turned away from. A note is there when you come back. */
const READ="journal-read";
const still=matchMedia("(prefers-reduced-motion:reduce)");
/** One page at a time, as in `book.css`. */
const single=matchMedia("(max-width:900px)");

interface Place { section: SectionId; leaf: string }
/** How much of a page each key reads on. */
const READS: Record<string, number>={ArrowDown:.15,ArrowUp:-.15,PageDown:.85,PageUp:-.85};
/** Who asked for a page decides where the focus goes. */
type Asked="key" | "button";

function readBefore(): Set<string> {
  try { return new Set(JSON.parse(localStorage.getItem(READ) ?? "[]") as string[]); } catch { return new Set(); }
}

export function createBook(): Book {
  const book=$("journal-book"), paper=$("journal-page"), tabs=$("journal-tabs");
  const given=new Map<SectionId, (() => Leaf[])[]>(SECTIONS.map(({id})=>[id,[]]));
  const covers=new Map<SectionId, () => Cover>(), read=readBefore(), margin=oneNote();
  let at: Place={section:"today",leaf:""}, noted=false, close=()=>{}, finish=()=>{};

  // ---- What is in it ----

  /** The leaves of a section, after a contents page if there is more than one. */
  function leavesOf(section: SectionId) {
    const leaves=given.get(section)!.flatMap(ask=>ask());
    return leaves.length===1 ? leaves : [contents(section,leaves),...leaves];
  }

  function contents(section: SectionId,leaves: Leaf[]): Leaf {
    const {name,line}=SECTIONS.find(({id})=>id===section)!, {picture,plate=[],note,tally="",opened}: Cover=covers.get(section)?.() ?? {};
    const row=(leaf: Leaf)=>{
      const link=make("button",leaf.blank ? "blank" : "","",make("span","stamp","",leaf.blank ? unknown() : leaf.stamp?.() ?? sign(section)),
        make("span","","",make("strong","",leaf.title),make("span","",leaf.about ?? "")));
      link.type="button";
      link.onclick=()=>go({section,leaf:leaf.id},"key");
      return make("li","","",link);
    };
    const groups=[...new Set(leaves.map(leaf=>leaf.group))];
    return {id:"",title:name,note,...(opened ? {opened} : {}),
      plate:()=>plate.length ? [...plate,make("p","line",line)] : [make("div","frontispiece","",picture?.() ?? sign(section),make("p","",line),...(tally ? [make("p","tally",tally)] : []))],
      words:()=>leaves.length ? groups.flatMap(group=>[...(group ? [make("h4","",group)] : []),
        make("ol","contents","",...leaves.filter(leaf=>leaf.group===group).map(row))]) : [make("p","","Nothing here yet. It fills up as you walk.")],
    };
  }

  /** Every opening of the book, from the first to the last. */
  const all=()=>sections().flatMap(({id})=>leavesOf(id).map(leaf=>({section:id,leaf})));

  // ---- One opening ----

  function lay(section: SectionId,leaf: Leaf) {
    const title=make("h3","",leaf.title), plate=leaf.plate?.(), words=make("div","sheet","",...(plate ? [] : [title]),...leaf.words(noted));
    title.tabIndex=-1;
    if (noted) words.append(...[leaf.note ?? []].flat().map(wobbly));
    const spread=make("div",leaf.blank ? "spread blank" : "spread","",
      ...(plate ? [make("div","side left","",make("div","sheet","",title,...plate)),make("div","side right","",words)] : [make("div","side whole","",words)]));
    spread.dataset.section=section;
    spread.dataset.leaf=leaf.id;
    margin.thin(section+"/"+leaf.id,spread,noted);
    return spread;
  }

  function drawTabs() {
    if (!tabs.children.length) tabs.append(...sections().map(({id,name,short})=>{
      const tab=make("button","","",sign(id),make("span","",name),make("span","short",short));
      tab.type="button";
      tab.dataset.tab=id;
      tab.setAttribute("aria-label",name);
      tab.onclick=()=>go({section:id,leaf:""},"button");
      return tab;
    }));
    for (const tab of tabs.children as HTMLCollectionOf<HTMLElement>) {
      if (tab.dataset.tab===at.section) tab.setAttribute("aria-current","page"); else tab.removeAttribute("aria-current");
    }
  }

  const seek=(pages: ReturnType<typeof all>,{section,leaf}: Place)=>pages.findIndex(page=>page.section===section && (page.leaf.id===leaf || page.leaf.instead?.includes(leaf)));

  /** Show the leaf at `at`, and where it is in the book. */
  function draw() {
    const pages=all(), here=seek(pages,at);
    // A leaf can go away, such as a snake that was traded. Its section stays.
    const index=here>=0 ? here : pages.findIndex(page=>page.section===at.section), page=pages[index]!;
    at={section:page.section,leaf:page.leaf.id};
    close();
    close=()=>{};
    const spread=lay(page.section,page.leaf);
    drawTabs();
    const mine=pages.filter(one=>one.section===page.section), name=SECTIONS.find(({id})=>id===page.section)!.name;
    setText($("journal-place"),mine.length>1 ? `${name} · ${mine.indexOf(page)+1} of ${mine.length}` : name);
    $("journal-back").disabled=index===0;
    $("journal-on").disabled=index===pages.length-1;
    return {spread,opened:()=>{ close=page.leaf.opened?.() ?? (()=>{}); },title:page.leaf.title};
  }

  /** Remember that somebody has turned away from a leaf. */
  function leave() {
    const id=at.section+"/"+at.leaf;
    if (read.has(id)) return;
    read.add(id);
    try { localStorage.setItem(READ,JSON.stringify([...read])); } catch { /* The notes come next time. */ }
  }

  // ---- Turning ----

  /** Which way a place lies from here: 1 is on, -1 is back. */
  function way(to: Place) {
    const pages=all();
    return Math.sign(seek(pages,to)-seek(pages,at)) || 1;
  }

  function go(to: Place,asked: Asked) {
    const forward=way(to)>0, was=paper.querySelector<HTMLElement>(".spread:not(.going)");
    if (to.section!==at.section || to.leaf!==at.leaf) {
      leave();
      margin.turn();
      noted=read.has(to.section+"/"+to.leaf);
    }
    at=to;
    finish();
    const {spread,opened,title}=draw();
    if (was && !still.matches) turn(was,spread,forward); else paper.replaceChildren(spread);
    setText($("journal-message"),"");
    opened();
    // With a key, somebody goes to the page. With a button, they stay to press it again, and hear where they are.
    // Some browsers give no focus to a button that is clicked. The keys must still find the book.
    if (asked==="key" || !book.contains(document.activeElement)) spread.querySelector("h3")!.focus({preventScroll:true});
    else setText($("journal-aloud"),`${title}. ${$("journal-place").textContent}`);
  }

  /** The old leaf lifts, and falls on the other side of the spine. On a phone it turns away like a notepad's. */
  function turn(was: HTMLElement,next: HTMLElement,forward: boolean) {
    paper.replaceChildren(next,was);
    was.classList.add("going");
    was.inert=true;
    const mover=single.matches && !forward ? next : was;
    if (mover===next) paper.append(next);
    mover.classList.add(forward ? "on" : "back");
    finish=()=>{
      clearTimeout(late);
      mover.classList.remove("on","back");
      was.remove();
      finish=()=>{};
    };
    // A little after the end of the movement in `book.css`.
    const late=setTimeout(()=>finish(),620);
  }

  function step(by: 1 | -1,asked: Asked) {
    const pages=all(), next=pages[pages.findIndex(page=>page.section===at.section && page.leaf.id===at.leaf)+by];
    if (next) go({section:next.section,leaf:next.leaf.id},asked);
  }

  $("journal-alarm-close").onclick=()=>book.close();
  $("journal-back").onclick=()=>step(-1,"button");
  $("journal-on").onclick=()=>step(1,"button");

  // A drawing that moves by itself, such as the star map, keeps the arrows.
  const keeps=(target: EventTarget | null)=>(target as Element | null)?.closest("input,select,textarea,[data-keys]");
  /** Read on, or back: the sheet in hand while there is more of it that way, and then the other. */
  function readOn(by: number) {
    const spread=paper.querySelector<HTMLElement>(".spread")!, held=document.activeElement?.closest<HTMLElement>(".sheet");
    const more=(sheet: HTMLElement)=>by>0 ? sheet.scrollHeight-sheet.clientHeight-sheet.scrollTop>1 : sheet.scrollTop>0;
    const sheet=[...(held ? [held] : []),...spread.querySelectorAll<HTMLElement>(".sheet"),spread].find(more);
    sheet?.scrollBy({top:by,behavior:still.matches ? "auto" : "smooth"});
    return Boolean(sheet);
  }

  // A click on bare paper leaves the keys with the book.
  book.tabIndex=-1;
  book.addEventListener("keydown",event=>{
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key.toLowerCase()==="j") { event.stopPropagation(); return book.close(); }
    // As on the trail, F does what is at hand. The book may close then, and the trail must not hear the same key.
    if (event.key.toLowerCase()==="f" && !event.repeat) { event.stopPropagation(); return paper.querySelector<HTMLElement>(".through")?.click(); }
    if (keeps(event.target)) return;
    if (event.key==="ArrowRight" || event.key==="ArrowLeft") {
      event.preventDefault();
      step(event.key==="ArrowRight" ? 1 : -1,"key");
    }
    const lines=READS[event.key];
    if (lines && readOn(lines*paper.clientHeight)) event.preventDefault();
    const section=sections()[Number(event.key)-1];
    if (section) go({section:section.id,leaf:""},"key");
  });

  let from: {x: number, y: number} | null=null;
  paper.addEventListener("touchstart",event=>{
    const [touch]=event.touches;
    from=event.touches.length===1 && !(event.target as Element).closest("[data-keys],input,select") ? {x:touch!.clientX,y:touch!.clientY} : null;
  },{passive:true});
  paper.addEventListener("touchend",event=>{
    if (!from) return;
    const touch=event.changedTouches[0]!, across=touch.clientX-from.x, down=touch.clientY-from.y;
    from=null;
    if (Math.abs(across)>48 && Math.abs(across)>2*Math.abs(down)) step(across<0 ? 1 : -1,"button");
  },{passive:true});

  // ---- For everybody else ----

  /** The same leaf again, with the same button in hand and the same line at the top. */
  function refresh() {
    if (!book.open) return;
    finish();
    const was=paper.querySelector<HTMLElement>(".spread")!, held=was.contains(document.activeElement) ? document.activeElement as HTMLElement : null;
    const buttons=(spread: HTMLElement)=>[...spread.querySelectorAll<HTMLElement>("button,a,h3,[tabindex]")];
    // On a phone the whole spread scrolls, and on a wide screen each sheet does.
    const scrolls=(spread: HTMLElement)=>[spread,...spread.querySelectorAll(".sheet")];
    const place=held ? buttons(was).indexOf(held) : -1, tops=scrolls(was).map(one=>one.scrollTop);
    const {spread,opened}=draw();
    paper.replaceChildren(spread);
    opened();
    if (spread.dataset.leaf===was.dataset.leaf) scrolls(spread).forEach((one,i)=>{ one.scrollTop=tops[i] ?? 0; });
    if (!held) return;
    const list=buttons(spread), same=list[place];
    (same && same.textContent===held.textContent ? same : list.find(one=>one.textContent===held.textContent) ?? same ?? spread.querySelector("h3")!).focus({preventScroll:true});
  }

  book.addEventListener("close",()=>{
    // The browser says so a moment later. Somebody quick has opened it again by then, and wants to read it.
    if (book.open) return;
    finish();
    close();
    close=()=>{};
    leave();
    margin.turn();
    paper.replaceChildren();
  });

  return {
    add(section,leaves,cover) {
      given.get(section)!.push(leaves);
      if (cover) covers.set(section,cover);
    },
    open(section,leaf="") {
      const to=section ? {section,leaf} : at;
      if (!book.open) book.showModal();
      noted=read.has(to.section+"/"+to.leaf);
      go(to,"key");
    },
    close:()=>book.close(),
    get isOpen() { return book.open; },
    refresh,
    say:text=>setText($("journal-message"),text),
    alarm(text) {
      setText($("journal-alarm-words"),text);
      $("journal-alarm").hidden=!text;
    },
  };
}
