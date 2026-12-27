# The finish line

Status: agreed. This page says what "finished" means for the new worlds, and it wins over any other page that says to build less.

The first build stopped at about half of the design, because the plan told it to. That limit is gone. **Everything the plan describes gets built.** The [checklists](checklists/README.md) turn the plan into rows, and the work is finished when every row says `pass`:

```sh
node tools/checklists/count.mjs            # every list
node tools/checklists/count.mjs vesper     # one
```

It fails while any row is not `pass`. That is the only measure of done. A passing test suite is not.

## Rules

1. **Nothing is cut quietly.** No row may be deleted, made smaller, or reworded to fit what was built. If something is hard, it takes longer. It is not replaced by a simpler thing.
2. **`blocked` is rare.** Only for something that cannot be done from the build machine, or that would break a rule of the project. Write why, and what was tried three different ways. Blocked rows go at the top of the report.
3. **Whoever builds a row cannot pass it.** The builder sets `built`. A reviewer who did not build it, and starts with no knowledge of how it was made, plays it and sets `pass`, or sets it back to `todo` with the reason.
4. **Nothing built before counts.** Rows for things that already exist start at `todo` too. They need the same check.
5. **If the text says it happens, the player sees it happen.** Words may add a joke. They never stand in for the event.
6. **A new fault becomes a new row,** in the list it belongs to. Fixing it is part of the work.
7. **The design may be corrected, not reduced.** If a number or a rule proves wrong in play, change it, and write the reason on the world's page.

## What a row needs to pass

| Kind | It passes when |
|---|---|
| **Place** | It can be told from every other place in one picture. It has its own shape on the horizon, seen from the trail before you arrive. It matches its line in the plan. There is something to do there |
| **Creature** | It moves in a way of its own, reacts to a player, and its "what a hiker can do with it" works as a rule on the server, not as a paragraph. Three steps in the journal |
| **Secret** | Doing the "do this" on [the secrets page](secrets.md) makes the whole "what happens" visible on screen, at that place, for everybody who should see it |
| **Story piece** | The thing itself is there to look at, and the joke works without reading |
| **Ending** | Everything in its on-screen list happens, in order, while the player can still move and look |
| **Rule** | A server test, and a picture or a strip of pictures of it in use |
| **Fault** | It is gone, and a test or a check would catch it if it came back |

## The art standard

**The valley is the standard.** Put any picture of a new world beside the valley at the same size. If a stranger can say which one was made first, it has not passed.

The valley looks finished because it uses real surface pictures: `bark.webp`, `moss.webp`, `rock.webp`, `dirt.webp`, `trees.webp`, and `understory.webp`. The first build of the new worlds used plain colors with a little grain. That is why they look like sketches.

- **Every world gets surface pictures of its own** for its ground, rock, bark or stalk, leaves, and skin or shell, with matching bumps. Leaves, grass, and flowers are cut out of pictures, and not flat polygons.
- **Where they come from:** made by a script kept in `tools/`, or public domain (CC0), with the source written in a `CREDITS.md`. Nothing else. No paid service.
- **Size:** at most 3 MB for each world, loaded only on the way there.
- **Light:** soft contact shadows, haze that belongs to that world, and light that shines through thin leaves, ice, and wings.
- **Creatures:** no part looks like a plain ball, box, or cylinder. Joints bend. Feet stay where they are put down. Something small always moves: breath, ears, eyes.
- **Something moves in every view:** wind, water, dust, or life.
- **All of it, not the best corner.** Pictures are taken at every place, in four directions, and at one random spot in every 100 meters of trail.
- **Phones:** under 200,000 triangles and 150 draw calls in view, in the worst spot.

## Checking without a graphics card

The build machine had no graphics card when this was written. It has one now, so the page is played there at full speed, as a player would. The heading stays, because the checklists link to it.

| To check | Do this |
|---|---|
| How it looks | Stand there and look, at 1440 by 900 and at 390 by 844 |
| How it moves | Play it with the keys, and watch it as it happens. Save a strip of 8 to 12 frames of real play. Stop the page's clock and step it only where a slower look is clearer |
| Whether it is fast | Measure frames per second in the worst spots, with one Chrome open and nothing heavy running. Then count triangles, draw calls, and texture memory too: the card is much faster than a phone, so the limits for phones still hold |
| Sound | Record it to a file. Check that it plays when it should, its loudness against the valley's sounds, that it never clips, and its notes. Look at its picture (a spectrogram) |
| Waiting for a clock | Move the practice clock: `TRAIL_AT="vesper 0.25"`, or the message `clock`. The rules run at their true speed |

First make sure that the page is drawn by the card: the renderer's name says NVIDIA, and not SwiftShader.

**Only three things need a person,** and they are never a reason to leave a row unbuilt: feel on a real phone, how sounds seem to an ear, and whether it is fun. They go in the report as a short list to try.

## Playing it for real

Pictures of a place are not play. For each world, a reviewer plays these from start to end through the page, with keys and buttons, and no shortcuts, no gray test world, and no made-up scenes:

1. **First trip.** Arrive with the packed kit and no knowledge. Go toward whatever looks interesting. Get home. Write down every moment of confusion.
2. **The ingredients** this world gives, and brewing the next tonic at a cabin.
3. **The whole story,** to its ending.
4. **Out of air,** on purpose. Wake in the valley, come back, and fetch what fell.
5. **As a snake,** for ten minutes, against a hiker.
6. **Two players together,** for everything that needs two.
7. **On a phone-sized screen,** by touch.

Then once, a new player goes from nothing to the end of the hallway.

After each, the reviewer answers in the report: What did I want to do next? Where was I bored? What did I only read about, and not see? **Any answer to the last question is a fault.**

## The order

| Stage | What | It ends when |
|---|---|---|
| **1** | [Faults and shared rules](checklists/shared.md) | Every row passes |
| **2** | [Vesper](checklists/vesper.md), complete | Every row passes. **Stop here, and let the user play it** |
| **3** | [The valley](checklists/valley.md), [Plume](checklists/plume.md), [Thaw](checklists/thaw.md), [Umbra](checklists/umbra.md), [Hither and Yon](checklists/twins.md) | Every row passes |
| **4** | [The hallway](checklists/hall.md), and the whole journey | Every list passes |

Vesper comes first because it sets the standard. Whatever the user says about it changes this page before the others begin.

## Rules that did not exist

The first build left these out because the plan described the fun and not the rule. Numbers are where to start, and may be tuned in play. The server decides all of it, and the page only draws.

### Height and gravity

- A hiker has a **height above the ground**, in meters, kept by the server. It is zero almost everywhere.
- Each world has a **gravity**. A jump leaves the ground at the same speed everywhere, so its height and its time both divide by gravity. In the valley a jump lasts 0.7 seconds. On Plume, at 0.51, it lasts 1.4 and goes twice as high.
- A hiker more than 1.5 meters up cannot be bitten from the ground.

### Gliding, on Plume

- **A leaf** is picked up where great leaves fall, held with both hands, and dropped at will. Nothing else is needed.
- **Launch** from an edge: a marked branch, a shelf, or a cliff of root. The height comes from that place.
- **Fly:** forward at 8 meters a second and down at 2.5. Pulling back slows both to 5 and 2. Leaning turns at 60 degrees a second.
- **Columns** of rising air lift at 4 meters a second for whoever circles in them. They rise by day and sink by night, by the forest's breath. Spores and whistle vines show which.
- **Land** anywhere that is not a trunk or water. A trunk ends the glide, and you slide down it. Nobody is hurt by a fall on Plume: without a leaf you come down at 24 meters a second at most, roll, and lose three seconds.
- **A gliding snake** starts from a branch, comes down at 7 meters a second forward and 3 down, turns half as fast as a hiker, and cannot climb. Its rattle is heard from two seconds before.
- **Air:** above the fog it can be breathed, so the gauge stands still and the mask comes off. Only fog uses the tank. The mark shows how far up clean air is.

### Riding and walking with

Some creatures carry a player: under a Pacer, behind a Drifter, in a Hauler's footprints, among Tappers. Within reach, one button starts it, and any step ends it. The player moves with the creature, and gets what it gives: shade, warmth, speed, a safe path, or light.

- **It never takes anybody too far.** A creature lets go while there is still air to walk home, and does not take somebody whose air is too short for its way.
- **Whoever is already short of air** is taken only if the creature brings them nearer to some, and it lets go where the way home is shortest. Otherwise it goes its own way, and the page says what helps instead. At first it took everybody who was stranded, and people fainted on its back. A test now rides every creature, at every hour, with little air: nobody's way home ever ends longer than their air, unless it was longer before.
- **It never goes through anything.** Nothing solid grows where a creature walks. The server knows only what stops a hiker, and a page draws more than that: leaves, blocks of ice, vines. So `server/tests/ways.mjs` walks every creature through the worlds that the page draws, and looks inside its body.
- **It never stands still.** The Haulers used to stop and turn at each end, and so did the Pacers. Now both go round in a curve.
- **Its feet stay where it puts them,** and in snow and dust they leave prints. Whoever walks behind a Hauler walks in them.
- **A jump is a step too:** it ends the ride, and it is a real jump.
- **In a herd, a friend joins the one that already has company.** A Drifter takes only hikers with free hands.
- **Its path stays near home,** so the paths are a little shorter than they were: a Drifter goes round once for each breath of the forest, and Haulers graze in a ring 44 meters wide in summer.

### The flare, on Vesper

- It comes by the clock, twice in each swing of the light, at uneven moments, so that anybody can work it out and nobody has to be told.
- **30 seconds before:** kites fold, Pacers stop, Shadelings run. No words.
- **6 seconds of white.** A hiker in no shade gets burned eyes. Shade is rock, a sail tree, a Pacer, a sunshade, or another hiker's sunshade. Nobody is burned in the first trip: they are shown shade instead.
- **Two minutes of color:** aurora across the whole sky, every bell in the Band opens and fills, desert flowers open.
- The valley sees a faint green ripple at night.

### Water that freezes and thaws

Ground can be shut by the clock, as Thaw's lake already is. Vesper's river uses the same rule. **It never closes the last way home:** there is always another way round, and a server test walks it for every minute of the clock.

### Things that last

What a player plants, builds, carves, or leaves is kept with the world, by the same means as the names in the hallway. It has a kind, a place, who left it, and when. It is chosen from a set, never typed, so nobody can write anything unkind. Each world keeps a limited number, and the oldest goes first. Growth is worked out from its age.

### Sharing air

Two hikers within 2 meters, one button. Air flows from the fuller tank to the emptier until they are equal, or one steps away. Both see the hose. It pays the giver, with the daily limit for each pair. The button is there when one has at least 12 seconds more air than the other, and five seconds that go across earn the thanks. **It never takes what the giver needs to walk home, and 15 seconds more.** Then it stops by itself, and says why.

**Whoever needs air comes first.** Several buttons can answer to F at once. If somebody beside you is about to run out, F gives them air, and does not take a tank or fill a jar. Only the button that F presses shows the letter.

**The thanks have a limit:** three times a day from the same person. After that the page thanks without a number, and says why.

### Leaving a tank

A tank costs 150 seconds of the air of whoever leaves it, and the button says so. It is put down on the ground in front of them, where everybody can see it, and it waits for seven days. Each player may have eight things out there.

- **Not at a camp.** Everybody's air is full there, so nobody could ever take it, and eight of them would use up everything a player may leave. Whoever left one there before this rule can take it back.

### Echoes, whispers, and lamps

All use the phrases players can already say, so nothing new can be typed. An echo repeats the last phrase after the time sound would take. A whisper waits in its seat until somebody sits in the other. A lamp sends one flash, seen in the sky of the twin world.

### What belongs to a world stays there

Great events, requests, tips, and banners belong to one world, and only players in it see them. While a hiker's air is low, nothing covers the middle of the screen.

## The endings, on screen

The words of each story are in [the secrets page](secrets.md). This is what a player must see. In each, everybody in the world can watch, and nobody loses control of their hiker.

**Vesper, *The Bet*.** From the top of the Sunstair:
1. The light races east across the whole land below, and shadows shorten as you watch.
2. The sun climbs until it stands clear of the horizon, for the first time ever. The far side is lit, down to the second ring.
3. From both sides, long lines of rattlesnakes come out, hundreds, pale ones and dark ones, and stop facing each other.
4. The Regular blows its whistle. Every rattle goes at once.
5. Two of them touch noses. The lines mix, and go home together, in pairs, as the sun sets for the first time ever.

**Plume, *On Purpose*.** Beside the tallest tree, holding a snake:
1. You step into warm wind and leave the ground, truly: height rises from 0 to 40 meters over 25 seconds, and the camera looks down and then out.
2. Leaves pass, then branches, then sunlight. The snake on your staff goes stiff.
3. You come out above the trees. The planting in rows is plain to see.
4. Every snake below looks up. Dozens step into columns of their own and rise.
5. Drifters come up around you. You float down when you like.

**Thaw, *The Night Shift*.** At the bell, in the last minute of winter:
1. You ring it. Rings spread over the snow, and snow slides from the Long Mound.
2. One eye opens, as big as a door. Fifteen meters of rattlesnake uncoil and stand up over the camp.
3. It rattles once. A crack runs the length of the lake, and the ice goes.
4. Every Sleeper wakes in a wave that runs out from the mound. Green follows it up the valley.
5. It looks at what it has missed, and tries to tuck itself behind a tree.

**Umbra, *The Critics*.** On the empty rock, in the dark:
1. The snakes take their seats around you, by the light of their rattles.
2. They reach the bar where they stop. Every head turns to you. You keep still.
3. They play on. Each note sends a ring of light over the ground, and the rings make patterns together.
4. The three moons brighten in turn, and the missing note is played for the first time.
5. The last ring of light runs out to the horizon and shows the whole world at once. Then the sun comes back.

**Hither and Yon, *Pen Pals*.** At the Post Office ring, holding a snake:
1. You hold it out over the ring. In the ring you see the other world, and hands holding another snake.
2. They touch noses. They argue, with rattles, from both sides.
3. They wrap round each other and will not let go. Both come out on your staff.
4. Overhead, lights come on across the other world, one by one, in the shape of two snakes.
5. They settle by the ring, and are there on every visit after.

**The hallway.**
1. The robot looks up, and says its line. It turns to the rack when it is done with you.
2. You carry the server. It has weight: you walk more slowly, and it blinks.
3. It slides into the slot. Lights run from it, rack by rack, down the whole hall and out of sight.
4. Your name comes on. The robot reads it twice.
5. It nods at the ring. The snake on the warm server opens one eye.

**The valley, *The Mitten Problem*.** At Bear cave, at the top of the climb:
1. After dark you lay two mittens at the edge of the nest. Something in the cave goes still.
2. A small rattlesnake comes out, looks at both, looks at you, takes one in its mouth, and goes back in.
3. In the morning the other mitten is still there. You tip it up, and a shed rattle slides out, seven rings long.
4. The nest stays as it is for you: one mitten more, and the rattle beside the other.

Decided while the hallway and the valley were built:
- **The stories of the valley are open only while the rings are.** With the rings shut the valley is what it always was, and the page asks for nothing. `server/src/game/home.rt` says what stands there.
- **The dead bush stands on the side of the northern trail** where the stair can face whoever burns it. For anybody who only watched, the ground closes again.
- **The nest is on the doorstep of Bear cave.** That is a short climb, so nobody finds it by passing. The other caves stay a dark hole.
- **The chest is beside the hatch** of the West Bank cabin, never on it, because the hatch has to open.
- **The arrows are on a loop of the Juniper mine that is really there**, and each arm of it looks like the others. They glow a few seconds after the torch is out, when eyes have got used to the dark.
- **The honey is in a log that was always there**, and the stone with a hole is on a bar of shingle at the river's edge, where it can be seen from the bank.
- **The server you are handed in the hallway is the one that would never stay lit.** The robot takes it out itself first, and that is why the scene is twelve seconds long.
- **Whoever stands still has what they waited for.** A story that asks for a quiet minute goes on by itself, and not at the next step.

## Questions that were open, now settled

| Question | Answer |
|---|---|
| Is five minutes of air right? | Yes, until the user has played Vesper |
| What is kept when a tank runs out? | As built: the best few, and the rest can be fetched |
| Can strangers take air from a cached tank? | Yes |
| Which snake gives venom? | Any of that world's snakes that you hold yourself |
| Is the wobbly handwriting the voice of the whole game? | Yes, about one page in four |
| Do discoveries carry the first player's name? | Yes, if that player agrees |
| How long is the journey? | 25 to 35 evenings, and the first tonic in 2 to 3 |
| May friends bring everything but the venom? | Yes |
