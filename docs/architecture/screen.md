# What the screen says

The trail fills the screen, and words are guests on it. Everything a player has to know comes down the middle from the top, one thing below the other: the air, the great event, and one message at a time. What was just gained is beside it. Nothing covers anything else.

```mermaid
flowchart LR
    news["Ranks, banks, stories,<br/>tips, who bit you"]
    turns["calm.ts<br/>one at a time"]
    middle["The one place<br/>for messages"]
    danger["Little air,<br/>or a snake near"]
    news -->|"turns.say(message)"| turns
    turns --> middle
    danger -.->|"wait"| turns
    classDef box fill:none,stroke:#64748b,stroke-width:1.5px
    class news,turns,middle,danger box
```

| File | What it holds |
|---|---|
| `src/client/calm.ts` | When there is danger, whose turn it is, and the cards at the side |
| `src/client/tips.ts` | When each tip is true |
| `src/client/far-panel.ts` | The panel on a far world |
| `src/client/first-walk.ts` | What somebody new sees, and when the rest of the screen comes |
| `server/src/game/newcomer.rt` | Who is new, and what waits until they have brought something home |
| `server/src/game/tips.rt` | Every tip, when it matters, and who has read it |
| `src/client/shadow.ts` | How close a shadow comes to whoever throws it, for a high sun and a low one, and the soft dark under a snake, so that it lies on the ground in the shade as well |
| `src/client/unheard.ts` | When the trail cannot be heard, and the way back to it |
| `src/client/waiting.ts` | The note at camp about a run that waits, and for how long |
| `src/client/patience.ts` | How long the page waits for an answer. Only the time in which it is awake counts. Every question has a limit, or six of them on a dead line would block all others |
| `src/client/sights.ts` | What somebody looks at: under the mouse, under a finger, or in front of them |
| `server/src/game/looks.rt` | Its name, and one line about it |
| `src/client/told.ts` | The words of a story, one part after another |
| `public/calm.css` | Where everything goes, on a wide screen and on a phone |
| `server/src/page/play.rt` | The parts themselves. `news` has the column |
| `server/tests/screen.mjs` | Measures all of it in headless Chrome |

## Rules

- **In danger the middle is clear.** Danger is air of less than 20 seconds more than the way home takes, a snake within 8 meters, or one that rattles or is about to lunge within 12. A snake player is busy while a hiker is within 8 meters. It lasts a second and a half longer than its cause. The middle is the middle half of the width and the middle third of the height.
- **In danger nothing comes by itself.** Messages, stories, and cards wait until the snake is gone or there is air again. Only what helps right now comes, at the side: the tip about a rattle, the answer to something they just did (`asked` in a `tale`), and what another player says. The end of a story goes on.
- **A tip is true while it is on the screen.** `src/client/tips.ts` says of each when that is. One that is over before it was up for two and a half seconds goes, and the server sends it again when it is true again. In the middle of a great event tips wait, but for the one about events.
- **A tip about a world is only shown there.** Somebody who leaves before they have read it is told again when they come back.
- **A phone names no key.** The key of a button is in a `kbd`, which the style leaves out there, and a line that needs one has other words for a finger (`src/client/keys.ts`). Whatever a key does has a button: Jump and Crouch are beside Say, for the thumb that does not walk.
- **Only what can be done is offered.** `src/client/legs.ts` knows what the legs of a hiker can do at this moment, for the buttons and for the line of keys. The server says when they have nothing to do up there (`aloft`).
- **Nobody is told of what is not there.** A snake hears of the practice hiker only while they are near, with the way to them (`src/client/ambush.ts`).
- **Who has no name is called by where they are.** "Give the hiker beside you some air" says who, and "Give hiker some air" does not (`called` in `server/src/game/names.rt`).
- **Nothing hides the hiker.** Leaves and trunks between the camera and them open, no wider than they are, and with an edge like that of a bush (`partLeaves` in `src/client/part.ts`). Only a wall or a rock brings the camera closer. A cave is too small for a camera, so its rock opens as well (`src/client/rocks.ts`).
- **Whoever arrives can see.** The camera turns to where there is room behind them, and no trunk before either shoulder (`roomy` in `src/client/world.ts`).
- **At a ring on a phone, messages wait too.** The choices need the room. With one choice there is room for both.
- **How to make a find safe is said in one place.** `how_to_bank` in `server/src/game/legend.rt` says it, for a hiker or a snake, at home or away. The panel, the journal, and a full pack all repeat its words.
- **The words of a story wait only for danger.** They are about what somebody is looking at, so they come there and then: before all other messages, and also at the end of a story, and at a ring on a phone. There they are at the side. On a phone they always are: a story is about what somebody sees, so on an upright one it is a strip under the gauge, in place of the event. A long story comes in parts of at most 120 letters, and the journal has all of it (`src/client/told.ts`). The next thing somebody reads takes their place, and they come back after it only to whoever is still there. A small note about a creature waits eight seconds at most.
- **Nothing covers the end of a story.** The server says which scene is one (`ending`). For whoever is part of it, or within 40 meters, or on the world under it, the cards, the tips, and the event wait until it is over, and the gauge is there only when it matters.
- **What somebody began goes first.** While a scene of their own goes on, for 40 seconds at most, news of anything else waits (`watches` in `src/client/calm.ts`).
- **A dead connection says so.** After three seconds the page says that the trail cannot be heard, above everything but the panel. The picture goes dark, as it only shows what was last heard, and all other messages wait. It also says what is safe. Over an open book, map, or bag it goes on top (`raiseUnheard` in `src/client/main.ts`).
- **A world on its way says so.** Until there is a picture of the world that a player is in, the last picture stays, dark, and a card says that nothing happens to them meanwhile (`onItsWay` in `src/client/main.ts`). The server holds everything for a minute (`held`). If a world takes longer, the card says that the air runs again. Each try to load a world gets twice the time of the last, so it comes over a slow line as well.
- **A run that waits is on the camp page,** before and after signing in: who, where, with how many finds, and for how many more minutes. The button then says **Go on where you were**.
- **The camera keeps out of other hikers.** When somebody stands where it would be, or between it and the player, it swings to one side, and just far enough to see past them (`src/client/aside.ts`).
- **Nobody strikes at an empty seat unwarned.** A hiker whose connection is gone has **Not here just now** over their head, and a snake sees it also while everything else is quiet.
- **Messages wait.** What was cut off comes back and goes on where it was, unless it was nearly read. News of an event that is over is dropped.
- **What is about one world stays there.** The server says in which world something was gained, told, or begun. Give a message or a card its `world`, and it goes when the player leaves there, also from the middle of the screen. What is true anywhere, such as a rank, a find, or a place that they have discovered, has none, so somebody whose air ran out hears of it after they wake.
- **When there is no picture, that is said in the middle,** as there is nothing to cover. See [when the graphics card starts again](worlds.md#when-the-graphics-card-starts-again).
- **A tip goes last,** after everything that has just happened. It goes by itself, and is read once in a player's life: their record remembers it, whatever screen they play on. It is about the world they are in, and a test looks for the valley's words in the tips of the others. It counts as shown once it was up for two and a half seconds (`SHOWN` in `guide.ts`), and the server hears of it then, so neither a reload nor another run brings it back. Whoever was interrupted before they could read it once sees the rest of it a little later, unless they have done what it is about meanwhile. A card does not cut it off. **Show the tips again**, in How to play, begins over.
- **One that cannot be drawn never stops the picture.** Whatever goes wrong with one hiker or one snake stays with them: they lose their things, or stand still, the console says why once, and three seconds later they get another chance (`src/client/spare.ts`).
- **The same news twice is one card** with a number on it. Everybody who speaks has one card.
- **If too many cards come at once,** a note about a creature goes first, then a few points or old words. The card of a find stays, and so does what somebody has earned: at most four are up at once, and the rest wait for their turn. One that a small screen has no room for does not grow old.
- **News that waits is told, or dropped on purpose.** The end of a great event is news for a minute (`ENDS` in `calm.ts`), whatever is on the screen meanwhile, and after that nobody hears of it. A note about a creature is news for eight seconds. The rest waits for as long as it takes, also while the connection is gone.
- **The sprint bar is there only while it fills,** in the valley and away.
- **The name of an event is over what to do in it,** and beside it only where there is room for the longest of them. `screen.mjs` tries the name of every event on every width.
- **What somebody carries has names.** The panel shows how rare each find is, and the bag and the page about the pack say what it is (`src/client/found.ts`).
- **On a far world the panel has three things:** the place, the bites, and the pack, slot by slot. The first page of the journal has the rest: what the finds are worth, points, rank, amber, and the time out. The way to a friend takes the place of the watch.
- **On a far world all of it together covers less than a sixth of a screen of 1000 by 625.**

## A first walk

Whoever has never found anything, nor been to another world, is new. Their screen begins with where to go, how to walk, and the menu. Everything else comes when it first means something, one part at a time, and glows for a moment. That takes about an hour, over as many trips as they like: the profile keeps what they have met (`met` in `legend.rt`), so a second trip, on any screen, shows that and nothing more. The server sends the list in a message `met` as a run begins, the page answers with each part that it shows, and after `all` there is nothing left to wait for. A profile with finds and no such list is an old one, and has met everything.

| What comes | When |
|---|---|
| The bites | At the first one |
| The pack, and then the map | With the first find |
| How to run and jump | After 14 meters |
| The way to say something | When somebody is near |
| Nerve | When it is worth something |
| The bag | With the first tool, or in a cabin |
| The journal, rank and amber, the first request, a craft point, who is playing, points, the views, the way to the gate, a second request, the way to become a snake, the next habitat clue, and the way out | In this order, after something is safe in a cabin, with fifty seconds between two |

`PARTS` in `first-walk.ts` is that table. A new line or button that a stranger cannot use yet gets a row there, with its id and when it is due, and its id goes into `PARTS` in `newcomer.rt` too: a test compares them. Until then it has the attribute `data-later`, and `calm.css` hides it. The same goes for the rest:

- **Nothing is lost, only its moment changes.** A key works before its button is there. "Show every button", in the menu, brings all of it at once. Ranks, requests, and feats from before the first bank are counted as always, and told in one message after it. Later feats are told together, every few minutes. Whoever walks for seven minutes without bringing anything home gets the rest in the same order.
- **One thing, and then a pause,** on the widest screen too: nine seconds before the first bank, and eighteen after it. `turns.tick` and `drawCards` take `quiet`, the time before which nothing new begins. A new part keeps away from words, and words from a new part. Only what cannot wait does not ask: a story that somebody walked up to, a find, a close call, and a tip about what to do now (`soon`). Of the cards that only pass by, one waits, and the others are dropped, so no queue follows somebody who has just been bitten.
- **Words come with what they explain.** A glint is named when it is in the picture, with nothing in front of it. The first rattle has its tip at once, and that snake sits still and rattles for fourteen seconds: nobody is bitten before they were told what a rattle is (`is_unwarned` in `newcomer.rt`). The first bite has its tip at once, also in danger.
- **The first great event comes after the first bank,** and then after seven minutes more (`SETTLE_MS`), never right after a bite. Old Thunder does not wake within 110 meters of somebody new, and takes no notice of them if it is about already (`starts_gently` in `newcomer.rt`). They are new to it until they have heard a rattle, and until five of their finds are safe at home or they have been out for twenty minutes. How much of their screen has grown does not count: whoever plays alone never meets all of it.
- **The journal's pages wait** through the first forty seconds, and after a bite, a bank, and each page. The first craft point is spent on one of two crafts, with a button for the other ten. Nobody is asked to bite hikers before they know that one can be a snake (`may_be_asked`).
- **The page before the valley is as small:** a name, a hiker, and one button. "Change clothes, or play as a snake" opens the rest of it.

After any bite, nothing bites the same hiker again for six seconds, whoever they are.

## The name of a thing

Look at something, and its name appears over what there is to do, with one line about it: `sights.ts` finds it, and asks the server once. The words of whoever lives in a world come from its journal, and looking is one way to meet them. All the rest has its words in `looks.rt`, a table for each world. The server is silent about whatever is still to be found: a place that nobody has shown this player, or a creature whose time has not come. A test there fails if anything that stands in a world has no name, or if a name gives one of the journal's away. A test of the page does the same for what the page grows by itself: give each `Cover` an `is`.

A name is small, stays for six seconds, and is never there in danger. Facing the same kind of thing again says nothing for two minutes. The mouse and a finger always get an answer, and a name that comes by itself waits until a message is gone.

Somebody new who is too far away to meet is "Something new", and the line says to go closer. If there are plain words in `looks.rt` for a life in the journal, such as "A tall pine", a player gets those until they have met it.

**Every name and every line is true at the hour at which somebody looks.** A world has a year, and half of it may be out of season. There are three ways to keep to that, in this order:

1. Write a line that is always true. "Not long ago this was all snow" is, and "It was not here when you came" is not.
2. If the thing itself changes, give it another name for that time. `called` in a painter says what a thing is called now and how much of it there is, and what cannot be seen has no name. On Thaw a `sleeper` is an `empty-bed` in summer (`thaw/called.ts`), and there are no flowers in winter. A part of a camp may have a `name` of its own.
3. If the journal's words about somebody who lives there are about a season, give that step a `Phase` or a `Dial` in `when`. In any other season a look gets the plain words from `looks.rt`, also from a player who has met them. The name stays, unless it is a snake that has gone: then the bath is only a bath.

To see whether that is so, look: `node tools/stage/names.mjs http://localhost:8787 thaw /tmp/names` makes sheets with a picture of everything that has a name on Thaw, at four times of its year, over what is said of it. `test/called.test.mjs` walks through the same things at one hour of each world: all of them have a name, there is something to see, and what is called blue is blue.

Words that may change are asked for again: at the next look, and every four seconds while the pointer rests there.

## Say something new

```ts
turns.say({
  draw() { $("moment").textContent="It is raining upward"; $("moment").hidden=false; },
  erase() { $("moment").hidden=true; },
  ms:4000,
  // Left out if it has stopped by the time there is room to say so.
  still:()=>raining,
  // Only if it is about one world.
  world:"vesper",
});
```

`legend.ts` has `moment` for this, with a small line, a title, and a text. Do not place anything over the trail by hand: put it in `#above`, and run `tests/screen.mjs`.
