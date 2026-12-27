# The journal

One book holds everything a player has found out, and everything they have built up. The page draws it as a real book: two sheets and a spine on a wide screen, one page at a time on a phone, tabs along the edge, and leaves that turn by hand, by key, or by a swipe.

```mermaid
flowchart LR
    world["worlds/NAME/pages.rt<br/>the words of a world"]
    server["GET /book<br/>only what a player has found"]
    words["Your module<br/>describes leaves"]
    frame["book/book.ts<br/>tabs, contents, turning"]
    paper["public/book.css<br/>paper and ink"]
    world --> server --> words
    words -->|"book.add(section, leaves)"| frame
    paper --> frame
    classDef box fill:none,stroke:#64748b,stroke-width:1.5px
    class world,server,words,frame,paper box
```

| File | What it holds |
|---|---|
| `server/src/game/worlds/NAME/pages.rt` | Every word that the journal says of a world: its page, who lives there, and its star system |
| `server/src/game/book.rt` | What a world's pages are made of, how somebody gets to know a creature, and `GET /book` |
| `server/src/game/telling.rt` | What a page may say of something that nobody has shown a player yet |
| `server/src/game/next.rt`, `directions.rt`, `goal.rt` | The one next step on the first page, the way there, and where that is on the map |
| `server/src/page/book.rt` | The dialog: its tabs, its page, and the corners that turn it |
| `src/client/book/leaf.ts` | The sections, and how a leaf is described |
| `src/client/book/book.ts` | The frame. It never knows what is written on a leaf |
| `src/client/book/marks.ts` | Small marks drawn with one pen, such as the signs on the tabs |
| `src/client/book/atlas.ts` | The star map and the worlds |
| `src/client/book/lives.ts` | Those who live there, met and not met |
| `src/client/book/stories.ts`, `story-pictures.ts` | The stories, with gaps for the missing pieces, and the picture of each, which grows with it |
| `src/client/book/sky.ts` | Where every sun, planet, and moon is at a moment, and what hour it is there |
| `src/client/book/orrery.ts`, `stars.ts` | The star map: how it is drawn, and how it is held |
| `src/client/book/planets.ts` | What every sun, planet, and moon looks like: its seas, its ice, its clouds |
| `src/client/book/brush.ts`, `paint.ts` | The shader that paints them, and the worker that holds the brush |
| `tools/drawings/`, `public/drawings/` | The drawings, and the script that makes them from the game's own models |
| `src/client/book/drawings.ts` | Shows them, one by one, as somebody turns to them |
| `src/client/book/plate.ts`, `easel.ts` | A player's own snakes, drawn in a worker while somebody turns them |
| `src/client/book/ink.ts`, `sit.ts` | The pen that draws all of them, and how a snake sits for it |
| `src/client/book/treasures.ts` | Vials, medicines, collections, and companions |
| `src/client/book/snakes.ts` | The rattlesnakes |
| `public/book.css` | How paper, ink, buttons, and lists look in it |

## Add a leaf

A **leaf** is one opening of the book: a title and a plate on the left, mostly one large drawing, and words on the right. On a phone they are one page, in that order. Describe it, and give it to a section:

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
| `instead` | Ids of leaves that are not here yet. Whoever asks for one of them gets this leaf |
| `title` | The heading. Focus goes to it when the leaf opens, so a screen reader starts there |
| `about` | A few words under its name in the contents |
| `group` | A heading in the contents, for all leaves that have the same one |
| `blank` | Somebody not met yet: an empty outline in the contents. Give away nothing else |
| `stamp` | The small picture in the contents. Without one, it has its section's sign |
| `plate` | The left sheet, under the title. Without one, the words have both, in two columns |
| `words` | The right sheet |
| `note` | Wobbly notes in the margin, one or more. They are not there the first time: they appear when somebody comes back |
| `opened` | Called when the leaf lies open. Start a moving drawing here, and return how to stop it |

What the frame does for every leaf:

- **The contents of the section,** as soon as it has more than one leaf. A third argument to `add` says what is beside them: a `picture` of something that this player has or knows, or a whole `plate`, such as the chart of every sun.
- **Turning.** The corners, the left and right arrows, a swipe, and 1 to 9 for the sections. Up, down, Page Up, and Page Down read on, first the left sheet and then the right. J or Escape closes it. A drawing that wants the arrows for itself has `data-keys` on it, and keeps swipes too.
- **Focus.** With a key or a link it goes to the heading. With the corner buttons it stays, and the new page is read aloud.
- **`book.refresh()`** draws the open leaf again after news, with the same button in hand and the same line at the top.
- **`book.open("snakes","patterns")`** opens at one leaf, from anywhere in the game.
- **`book.say(text)`** writes one line above the page, such as why something could not be bought.

Use `make`, `button`, and `setText` from `dom.ts`. Sub-headings are `h4`. Lists, rows (`.row`), and buttons already look right on paper.

## Write about a world

Everything the journal says of a world is in its `pages.rt`, as one `Pages`. The compiler asks for each part, so a new world cannot forget one. `worlds/vesper/pages.rt` is a good one to read first.

**Who lives there** is a list of `Life`. There are three steps in knowing somebody, and each is an ordinary [moment](worlds.md#moments) called `ID-1`, `ID-2`, and `ID-3`:

| Step | Earned by | Drawn |
|---|---|---|
| Seen | Being near, or looking at it | In pencil |
| Watched | Being there while it does what it does | In ink |
| Understood | Using what you learned | In watercolor |

- **Write the steps beside the words,** with `At::Any(model)` for somebody who is in many places. A moment with the same id in the world's own list takes its place, so a step can be moved there when it needs more than this.
- **`model`** is what the page draws, and what a player has to be near. It is the name of a creature or a model in the world's painter, or the finish of a snake. A test draws up everybody that the pages name.
- **`needs`** says who depends on whom. The page draws both ends of it, once both are met.
- **Words can wait for a model.** `NOT_THERE_YET` in the tests of `book.rt` lists lives that have words, and cannot be met yet. The server leaves them out of every page. When your world has the model, the test fails until you take the name off that list.

**Its star system** is a list of `Body`. `turns` is how often each goes round in one year of that world's clock, and `spin` is how the light falls where the ring stands. The game's sky and the star map read the same clock. One table of places is checked twice, by `a_body_is_where_the_page_draws_it` on the server and by `test/sky.test.mjs` on the page, so the two cannot drift apart. If you change a sky, change its `Body` too.

**What a player is sent.** `GET /book` holds only what they have found. `a_new_player_is_sent_nothing_that_they_have_not_found` reads the whole answer, and looks in it for every word that should not be there yet. Of the rest it says that something is there, with its `hint`, if `telling.rt` lets it:

| A moment of the kind | Shows its hint |
|---|---|
| `Story` | At once. One that follows from another piece waits until every piece before it is found |
| `Ending` | When every other piece of the story is found, on both worlds if two of them share it |
| `Secret` | When the player has stood in the place that it is about. A hint of a secret is a tease and never a recipe, and a test turns away one that says what to do. A secret without a hint does not even show that it exists |
| `Trace`, `Life` | At once |

**The Regular** has been everywhere. A `Life` with the id `regular` has one step on each world, and one page for all of them.

**Two worlds with one story** give it the same name in `Pages::story`. The journal then tells it once.

**A vial's page** is there as soon as a player has been to every world that something in it comes from: see `can_brew` in `pack.rt`.

## Add a note in the margin

Somebody writes in this book when nobody is looking. What they write answers something that the player did.

1. Add a line to `ANSWERS` in `margins.rt`: an id that is never used again for anything else, the page it goes to, the cause, how often that has to happen, and the words. They are short, polite, in small letters, and right about snakes.
2. Say the cause where the thing happens: `self.margin(key, "swept")`. Every deed, such as `bite` or `leave`, is a cause already.

A note shows only to somebody who comes back to a page that they have read before, so nobody ever sees it being written. `test/margins.test.mjs` fails for a cause that no rule ever says. A leaf that wants notes gets them with `notes(page)` in `legend.ts`.

## Draw somebody

```sh
node tools/drawings/draw.mjs             # whoever is new, or has changed
node tools/drawings/draw.mjs vesper-     # everybody on Vesper
```

Everybody in the book is drawn before anybody opens it, from the model that walks about in the world. The script opens the models in a browser, and draws each three times: in pencil, in ink, and in watercolor. The files go to `public/drawings/`, about 20 KB for a large one. Look at them, and commit them with your model.

The names come from the server's own pages, so a new `Life` or a new tonic needs nothing but the command. `names.mjs` has all of them, `sitters.ts` says who sits, and a still life such as `cover-camp` opens a section that is not about anybody. Then the page says:

```ts
drawing("vesper-pacer-3",560,480);
```

It returns an image at once, and a pencil line looks for the drawing until it is there. Nothing is made while somebody plays, so no page holds up a frame.

- **Drawings do not go stale.** `drawn.json` holds what each model was like when it was drawn: how large, how many faces, and what color. `test/drawings.test.mjs` builds everybody again without a browser. When somebody has changed, it fails, and names the command.
- **Whoever sits badly** gets a pose in `sitters.ts`. `ASIDE` turns them. `POSED` moves them closer together, or shortens a thread that would leave the page.
- **Every snake shows its head, its eyes, and its rattle.** `sit.ts` sees to that.
- **On white.** The page prints a drawing on its own paper, with `mix-blend-mode`.

**A find** is made in `finds.ts`, from the shapes in `find-shapes.ts`. Its drawing comes with a second one, `tray-SET-NUMBER`: the empty place that waits for it in its collection. That one has only its outline, and is named after its place in the tray, so the page can show what shape is missing without saying what it is. A find on a far world says where it lies in a few words of its own, with `.lies("...")` beside its name on the server. If it can only be had on a world that is not open yet, the tray does not show a place for it.

**A story** has one picture, and every piece that a player finds is drawn into it. To give one to a new story:

1. Make a small drawing for each piece in `tools/drawings/pieces.ts`, under `WORLD-MOMENT`, from what the player finds there.
2. Add the world to `PIECES` in `names.mjs`, and run the command.
3. Say in `PICTURES`, in `story-pictures.ts`, where on the page each one goes, and what is on it before anybody has found anything.

Until then the page shows a trail with a stone for each piece. A piece that is not known yet is a ring in pencil. The server sends the id of a piece only once the player knows it.

A player's own snake has a face of its own, so nobody can draw it in advance. `easel.ts` does it in a worker, which takes a few seconds, and then draws it again as often as somebody turns it. The first one takes the longest, since the graphics card has to read how a snake is painted. So it sits down as soon as somebody opens the list that it is on. The worker runs the same `game.js` as the page: `start.ts` says which part of it.

## Paint a planet

A planet on the star map is not a picture. A shader paints it, so it is as sharp from close by as from far away, its light side is where its sun is, and it turns with its own clock. What it looks like is one line in `LANDS`, in `planets.ts`:

```ts
mars:{kind:"rock",low:"#9a4a32",high:"#dc8b5c",ice:"#f6efe6",cold:.13,craters:.4,cracks:.25},
```

`kind` is `rock`, `cloud`, `giant`, `alive`, or `sun`, and the comments in `Land` say what the rest does. A body without a line is plain rock, or bands, in the two colors that its world gives it. `own` is for what only one of them has: the real coasts of Earth, the burned and the frozen side of Vesper, the one great summer of Thaw, and what glows on Umbra when its sun is gone.

A line must be true to the page of its world. If the page says that it is always raining there, there are clouds.

The brush is in a worker (`brush-worker.ts`), which is called as soon as somebody opens the book. So a slow phone may wait for a planet, but the map never does. Until the picture comes, there is a plain ball with a light side and a dark side. `orrery.ts` asks for a new one when a body has turned by half a dot, one at a time, and the one that somebody looks at first.

On the map itself, three rules keep it readable. A path runs behind everybody except the body that it goes round. A name keeps off every body and every other name, and a thin line leads to it if it had to go far. Whoever large stands in front of what somebody looks at is only a dashed line.

## At a stone ring

Every open stone shows the star map first, with the way through in hand: on the first visit and on the tenth, and at any ring. The server adds the worlds whose stones stand open beside a player to their `GET /book`, so a friend's tonic is enough. Two stones have no map to show, and lead straight on: the one that goes home, since somebody in trouble has no time for a map, and the last one of all, since nobody will say where it goes. A cold stone says what it wants. Whoever is tied to a guide goes where the guide goes, and chooses nothing.

## Say what to do next

`next.rt` goes through what a player could do, from the first find to the last ending, and stops at the first that is left. It asks who is reading, and where they stand. A snake has steps of its own, and is told when one needs hands. A place comes with the way to it, from one that they know.

On a far world `around()` comes first: something to do there, with the air that the reader has. `Reader::reaches` counts the walk to it and the whole way home. When everything that is left is too far, the step is to go back to the camp for air. Only when nothing is left there does it say to go home first. What waits at home is said in one smaller line below, by `then()`.

`Next::page()` is the leaf that says more about it, as `section/leaf`, or `map`, and becomes the button *Show me*. If the step leads to one place on this world, `goal.rt` says where that is, and the button opens the map, with a cross there. A phone scrolls to it. On the maps, `place-names.ts` keeps every name off the marks and off every other name, and a thin line leads to one that had to go far.

Short of air, or with a snake close by, nothing else matters. The first page then says only that, and a red slip across the top of the book says it on every other page, with a button that closes the book.

Tests play from a new player to a finished one, as a hiker and as a snake, and there is a next step at each point on the way.

## Names, outside the book

The words for a creature, a plant, or a place are in one table each, for everybody who needs them:

- `Life::name`, and `says` of the moment `ID-1`, for a name that appears when somebody looks at it. `Game::look_at(key, life)` puts it in their journal, after checking that they are near enough to see it.
- `Pages::places` has a line for each place, by the place's id.
- A public page for a world or a creature reads the same `Pages`. Leave out secrets, and the last piece of a story.
