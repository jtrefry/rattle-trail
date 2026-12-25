# The journal

One book holds everything a player has found out, and everything they have built up. The page draws it as a real book: two sheets and a spine on a wide screen, one page at a time on a phone, tabs along the edge, and leaves that turn by hand, by key, or by a swipe.

```mermaid
flowchart LR
    words["Your module<br/>describes leaves"]
    frame["book/book.ts<br/>tabs, contents, turning"]
    paper["public/book.css<br/>paper and ink"]
    words -->|"book.add(section, leaves)"| frame
    paper --> frame
    classDef box fill:none,stroke:#64748b,stroke-width:1.5px
    class words,frame,paper box
```

| File | What it holds |
|---|---|
| `server/src/page/book.rt` | The dialog: its tabs, its page, and the corners that turn it |
| `src/client/book/leaf.ts` | The sections, and how a leaf is described |
| `src/client/book/book.ts` | The frame. It never knows what is written on a leaf |
| `src/client/book/marks.ts` | Small marks drawn with one pen, such as the signs on the tabs |
| `public/book.css` | How paper, ink, buttons, and lists look in it |

## Add a leaf

A **leaf** is one opening of the book: a plate on the left, mostly one large drawing, and words on the right. On a phone they are one page, with the plate on top. Describe it, and give it to a section:

```ts
import { make } from "./dom.ts";

book.add("snakes",()=>owned.map(snake=>({
  id:"snake-"+snake.id,
  title:snakeName(snake),
  about:"Seen on three worlds",
  stamp:()=>smallPicture(snake),
  plate:()=>[turningCanvas(snake)],
  words:()=>[make("p","",snake.story)],
  note:snake.note,
  opened:()=>{ start(); return stop; },
})));
```

`book` comes from `createBook()` in `main.ts`. The function is asked again each time the book is drawn, so a leaf is never stale and nothing has to be taken out.

| Field | What it does |
|---|---|
| `id` | Links, the bookmark, and the notes use it, so it stays the same forever |
| `title` | The heading. Focus goes to it when the leaf opens, so a screen reader starts there |
| `about` | A few words under its name in the contents |
| `blank` | Somebody not met yet: an empty outline in the contents. Give away nothing else |
| `stamp` | The small picture in the contents. Without one, it has its section's sign |
| `plate` | The left sheet. Without one, the words have both, in two columns |
| `words` | The right sheet |
| `note` | A wobbly note in the margin. It is not there the first time: it appears when somebody comes back |
| `opened` | Called when the leaf lies open. Start a moving drawing here, and return how to stop it |

What the frame does for every leaf:

- **The contents of the section,** as soon as it has more than one leaf.
- **Turning.** The corners, the left and right arrows, a swipe, and 1 to 9 for the sections. J or Escape closes it. A drawing that wants the arrows for itself has `data-keys` on it, and keeps swipes too.
- **Focus.** With a key or a link it goes to the heading. With the corner buttons it stays, and the new page is read aloud.
- **`book.refresh()`** draws the open leaf again after news, with the same button in hand and the same line at the top.
- **`book.open("snakes","patterns")`** opens at one leaf, from anywhere in the game.
- **`book.say(text)`** writes one line above the page, such as why something could not be bought.

Use `make`, `button`, and `setText` from `dom.ts`. Sub-headings are `h4`. Lists, rows (`.row`), and buttons already look right on paper.
