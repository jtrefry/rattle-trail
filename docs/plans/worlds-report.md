# The far worlds: a report

> **This describes the first draft, and is kept as a record.** Playing it afterward on a real graphics card showed that it has about half of the design, that most of its events are told and not shown, and faults that its tests did not see. [The finish line](finish-line.md) replaces it as the word on what is done.

Every world in [the big picture](big-picture.md) has a first version that can be played, from a new player in the valley to the end of the last hallway. All of it is on the branch `new-worlds`. Nothing is deployed, and the live server was not touched.

**Before you deploy, know three things:**

1. **The other worlds stay shut** until the server runs with `WORLDS=on`.
2. **The valley changes for everybody, even with that setting off.** Finds are fewer and worth three times as much, the satchel is a pack of eight slots, contracts are requests, and the journal opens on notes and one next step.
3. **Back up the trail's data first**, as before any release. Old records are carried forward. Going back is safe too: what the last release does not know, such as tonics, packs, and journals, is kept where it never writes, and is there again after the next release. `server/tests/rollback.mjs` proves it with the real `deploy/update.sh`, in a folder on your own machine. Nothing runs it by itself: run it by hand, with the server of the last release and the new one.

## What works

| World | Its one difference | Its air | The view near its ring |
|---|---|---|---|
| **The valley** | Home. It has its own story, secrets, a dead ring, and brewing at the stove | Free | As it was |
| **Vesper** | The sun never sets. Walk toward it or away | Bells that breathe as the light line crosses | A red sun over a dark lake, through sail-trees |
| **Plume** | The forest breathes, and its fog climbs and falls | Pods that fill as it breathes in | A well of light where a giant tree fell, with Drifters in it |
| **Thaw** | A year takes 47 minutes, and half of it is winter | Bubbles in old ice | A glacier over a tarn, under a halo of ice |
| **Umbra** | The sun goes out, and then sound draws the world | Vents, on a beat | An eclipse and a galaxy, both again in a still pond |
| **Hither** | The other world hangs in its sky | Gardens, by the other world's clock | Yon behind old reef towers, over a lagoon |
| **Yon** | The same, the other way up | The same | Hither inside a stone arch, over a salt pool |
| **The hallway** | It is straight, and has no end | Free | A window over a hall with no end, and a very long snake in it |

Every world has its rattlesnakes, its story with an ending, secrets, and creatures to know. All but Yon and the hallway have six finds of their own, and those bring a companion.

The air gauge test is a page of its own: run `npm run air`.

## The art pass

![Pairs of pictures from the same spot, before on the left and after on the right. Before, each world is flat ground with a few plain shapes. After, there are grass, stones, flowers, water, mountains, and light.](../images/worlds-before-after.webp)

From the top: Yon, Vesper, Plume, Thaw, Umbra, Hither, and the hallway. Each pair is one spot at eye level, before and after.

- **Ground:** every open world now has grass, moss, stones, and flowers of its own, and a floor with grain. The hallway got a polished floor that mirrors it.
- **Shapes:** trees, rocks, and creatures were rebuilt, and most plants and rocks now come in several shapes, so that neighbors differ.
- **The valley was left as it was.** It is already dense, and the recorded sessions hold its map still.
- **Snakes stay in plain sight.** The new grass could hide a coiled snake completely. Now it lies flat round every snake and find, and Plume's fog thins in front of them. I looked at a wild snake on six worlds to check. The hallway has only one, asleep.

**What it costs a phone,** in thousands of triangles, from the same spots on a screen of 390 by 780:

| World | Before | After |
|---|---|---|
| Yon | 127 to 330 | 66 to 130 |
| Vesper | 101 to 193 | 51 to 96 |
| Plume | 213 to 278 | 152 to 195 |
| Thaw | 409 to 680 | 136 to 214 |
| Umbra | 150 to 557 | 97 to 341 |
| Hither | 210 to 264 | 129 to 202 |
| The hallway | 40 to 66 | 77 to 101 |

Phones draw less because only what is in view is drawn, and small plants stop sooner. Umbra's moss forest is still the most expensive place. **This is not a frame rate.** With no graphics chip here, everything was drawn in software. There, a frame took about as long as before, and in some places longer: about a third longer in Umbra's moss forest.

## What was checked, and how

| What | How | Result |
|---|---|---|
| The server cannot panic | The full proof of `trail_server` and `trail_replay` | Passes |
| The rules | The server's unit tests. Several read every world, so a new one is tested as soon as it is listed | Pass |
| **The whole path** | One test takes a new player through every ingredient, tonic, and ring, and every story to its end, with the page's own messages. It skips the walking, and so the air | Passes |
| The mark on the gauge never promises too much | Tests compare it with the walk home from a few places, and check that no world is ever worse than it says. The gauge page, which has rules of its own, sends 1,000 walkers home with just that much air | Everybody gets home |
| Old rules in the valley | Four recorded sessions, and 234,460 points of the map | The same |
| The page | Types, 68 browser tests, and a hiker and a snake played in Chrome | Pass, with no script errors |
| The real API | The connected test, with the proved server | Passes |
| 50 players at once | `load.mjs`, beside a build of `main` | See below |
| Phones | Every far world at 390 by 780, with reduced motion | Nothing sticks out or overlaps the edge |
| Hikers against snakes | A test: a player who is a snake bites on a far world as at home, and never in camp | Passes |
| Fair pay | Added up from the code | See below |
| Screen readers | Read in the code: the gauge, the news, and the handwritten notes are all plain words. **Not tried with a real one** | Looks right |
| The robot's traces | Read in order, from Vesper to the hallway | They make sense |

**Waiting to see your own step,** in milliseconds, with 50 players:

| | Middle case | 95 of 100 | Lost |
|---|---|---|---|
| `main`, the valley | 1.0 to 1.2 | 4.8 to 4.9 | 0 |
| This branch, the valley | 1.1 | 5.1 | 0 |
| This branch, spread over seven far worlds | 0.8 | 3.1 | 0 |

**Pay.** Everything there is to see or do once pays 1,005 to 1,130 experience in the valley, Vesper, Plume, Thaw, and Umbra, and 1,105 in Hither and Yon together. The hallway pays 595. Each far collection holds the same mix of common and rare finds.

**The five checks for phase 1.** The first four hold: no rule asks for a mine by position, the empty gray world works by its description alone, a test reads an old profile and keeps what it had, and the recordings and the map are the same. The fifth, that players say the valley is better, needs players.

## What does not work, or is not there

Each world's own page says what was left out. The larger gaps:

- **Nobody has listened to any of it.** Every sound was made by numbers alone.
- **Never run on a real phone,** or on any graphics chip.
- **The valley:** the snake field guide is still separate from the journal. Dusty and wet finishes on valley snakes are not built.
- **Everywhere:** no star map, no pages for planets and creatures, no sharing air by a hose, and no board for each world.
- **Plume:** no gliding from branch to branch, and no higher jump.
- **Thaw:** skating is a button. "Five years" for one secret means five visits.
- **Hither and Yon:** nothing that needs a player on each side, and all six finds lie on Hither.
- **The hallway:** the floor mirrors the room, but not people or the robot.
- **Thaw's ending** passes its test, but I did not play it live.

## What needs you to judge

1. **Is the air gauge fun?** Try `npm run air` first, then Vesper. A careful first trip is about four minutes. Somebody who knows the bells stays out for about eight.
2. **Is the valley better** with a third as many finds?
3. **How it feels on your phone,** above all Umbra's moss forest and Hither's gardens.
4. **How it sounds:** the ring's hum, the lake's boom in Thaw, the five notes in Plume, and the sleeping snake in the hallway.
5. **Umbra's dark.** Is it too dark? Are the rings of light comfortable to look at? It lasts six minutes of every 26.
6. **Thaw's ending** can happen in one minute of every 47. Is that a good wait?
7. **Plume's fog** and the size of its days: four breaths in each.
8. **The writing.** Every line was written here, and you may hear the snakes differently.

To play it, follow [the server's notes](../../server/README.md#build-and-test) to build `//:trail_server_unproved`, then run `RATTLE_ENV=local TRAIL_FAST=1 WORLDS=on ./bazel-bin/trail_server_unproved` there, and open <http://127.0.0.1:8787>.

## Decisions

Each was the smaller, simpler choice, and each can be changed.

**Worlds**

- All worlds share one set of coordinates, each on ground of its own, 3,000 meters apart. `worlds::of(at)` is the only way to ask where somebody is.
- A world is plain data, and a `match` for what must be worked out. Function pointers would be shorter, but Rattle cannot prove through them.
- A world has two switches: `WORLDS=on` for the server, and `open` for itself. Both are needed.
- Heights are only for show. The server's ground is flat.

**Trips**

- Only hikers go through a ring. Become a snake at the camp on the other side.
- A ring always comes out at a camp. Finds count once they are home.
- Three bites on a far world end the run, and what was gathered for a tonic is lost. Finds that fell can be fetched, and any that do not fit in the pack stay there.
- The way home on the gauge is worked out for the worst hour, in four-meter squares, and for what the hiker packed. It says too much rather than too little: a careful first trip turns back a little before halfway.
- Twenty seconds of bad air leaves a mark for two minutes.

**The valley**

- The old leaderboards stay, as "Old records". Experience is the one score that counts.
- Pay for a find is three times what it was, because about a third as many lie about.
- Charms from before are packed, not lost.

**Vesper**

- The sunrise can be seen by one player alone. The plan wanted one on every step, which a quiet server might never have.
- Left out: the flare, the river that freezes and thaws, Glass Flats, Furnace Gate, Where the River Ends, and four creatures. The heat follows the light more slowly than the light moves, so the bells near the edge can be reached.

**Plume, Thaw, and Umbra**

- Plume's clear air uses a tank at the plain rate, and its fog at twice that, as on every other world. The plan had air that can be breathed.
- Thaw's deep water is never more than 8 meters across, so whoever is on the ice when it goes can walk off.
- Umbra teaches the clap with a label on the camp's lamp: jump, and you will see. It has six secrets, not five.

**Hither and Yon**

- The other world looks 28 degrees wide. The true number is 12, and it looked like a moon.
- It hangs low in the east, so everybody sees it without looking up.

**The hallway**

- It is 3,264 meters round, about ten minutes at a walk.

**The art**

- "Near its ring" means the ring by the camp, where everybody arrives. So everybody sees the best view first.
- What fills the ground is for show, and only the browser knows of it. The server has nothing new to send or check.
