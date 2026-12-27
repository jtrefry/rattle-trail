// SPDX-License-Identifier: MIT
//
// Every snake the player owns, at camp and on the trail. On the trail, a
// player can become any of them where they stand.
import type { Snake as Owned, ToTrail, You } from "./api.ts";
import { $ } from "./dom.ts";
import { openSnakes, pictureOf, snakeName, words } from "./profile.ts";

type Snake = Owned & { loaner?: boolean };

interface Den {
  /** The player's snakes, newest first. */
  snakes(): Snake[];
  /** Whether the wild snake that they were waits for them out there. */
  waits(): boolean;
  /** Ask the server for them again. */
  refresh(): Promise<void>;
  /** The player, while on the trail. */
  you(): You | null;
  send(message: ToTrail): void;
  /** Open the page of one of them in the journal. */
  story(snake: string): void;
}

const STANDARD = { loaner:true, id:"", stage:"adult" } as Partial<Snake> as Snake;

const special = (snake: Snake) => snake.epic ? "Epic "+words(snake.epic) : snake.rare ? "Rare "+words(snake.rare)
  : words([snake.palette,snake.pattern].filter(Boolean).join(" "));

/** What to call a number of snakes. */
export const countOf = (count: number) => `${count} snake${count===1 ? "" : "s"}`;

/** What the list says over the snakes. A camp on another world lends the wild one, and anywhere else there it is too far to change. `wild` is for whoever was one a while ago. */
export function denSays(owned: number,now: Pick<You, "there"> | null,wild=false): [count: string, hint: string] {
  const far=now?.there;
  if (owned) return [`You own ${countOf(owned)}.`,!now ? "Choose one to see it up close." : far && !far.haven ? "Choose one to see it up close. You can become it at camp, or by a ring." : "Choose one to see it up close, or to become it where you stand."];
  if (far) return ["None of your own yet, but you can borrow a wild one.",(far.haven ? "" : "You can become it at camp, or by a ring. ")+"Claim a newborn in the valley, and you have one that is yours."];
  if (wild) return ["None of your own yet, but you can be the wild snake again.","Claim a newborn on the trail, and you have one that is yours."];
  return ["You have no snakes yet. Find a newborn on the trail and claim it.","Then you can become it, in the middle of a hike."];
}

export function setupDen({ snakes, waits, refresh, you, send, story }: Den) {
  /** Whether they were the wild snake a while ago, and can be it again. */
  const again = () => you()?.role==="hiker" && (Boolean(you()!.wild) || waits());
  /** On the trail, an owner can become the standard snake, too, and so can whoever has just been one. On another world anybody can. */
  const shown = (): Snake[] => you() && (you()!.there || snakes().length || again()) ? [...snakes(),{ ...STANDARD }] : snakes();

  function become(role: "hiker" | "snake", snakeId="") {
    for (const id of ["portrait","den","menu"] as const) $(id).close();
    send({ type:"morph", role, snakeId });
  }

  function inspect(at: number) {
    const now = you(), list = shown();
    openSnakes(list,at,snake => {
      for (const id of ["portrait","den","menu"] as const) $(id).close();
      story(snake.id);
    },now ? snake => {
      const id = snake.id || "";
      const already = now.role==="snake" && (now.snake?.id || "local")===(id || "local");
      return already ? null : () => become("snake",id);
    } : undefined);
  }

  function draw() {
    const now = you(), [count,hint] = denSays(snakes().length,now,again());
    $("den-count").textContent = count;
    $("den-hint").textContent = hint;
    $("den-hiker").hidden = now?.role!=="snake";
    $("den-list").replaceChildren(...shown().map((snake,index)=>{
      const card = document.createElement("button"), image = document.createElement("img");
      const title = document.createElement("strong"), note = document.createElement("span");
      card.type = "button";
      // Pictures are large, so only the cards in sight load theirs.
      image.loading = "lazy";
      image.alt = "";
      const source = pictureOf(snake);
      image.hidden = !source;
      image.onerror = () => { image.hidden = true; };
      if (source) image.src = source;
      title.textContent = snakeName(snake);
      note.textContent = snake.loaner ? "Free to play" : `${special(snake)} · ${snake.stage}`;
      if (snake.rare || snake.epic) card.className = "special";
      card.append(image,title,note);
      card.onclick = () => inspect(index);
      return card;
    }));
  }

  async function open() {
    draw();
    if (!$("den").open) $("den").showModal();
    await refresh().catch(()=>{ $("den-hint").textContent = "Your newest snakes could not be loaded. Reopen to retry."; });
    if ($("den").open) draw();
  }

  for (const id of ["camp-snakes","menu-snakes"] as const) $(id).onclick = open;
  $("den-hiker").onclick = () => become("hiker");
  $("morph-btn").onclick = () => you()?.role==="snake" ? become("hiker") : open();

  return {
    /** Say what the button on the trail does now. */
    watch(player: You) {
      const text = player.role==="snake" ? "Become a hiker " : "Become a snake ";
      const label = $("morph-btn").firstChild!;
      if (label.textContent!==text) label.textContent = text;
      $("morph-btn").hidden = player.drill || player.finished || Boolean(player.cellar);
    },
    count() { $("camp-snakes").textContent = `My snakes · ${snakes().length}`; },
  };
}
