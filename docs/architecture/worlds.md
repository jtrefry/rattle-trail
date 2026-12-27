# Worlds

Every place in the game is a world: the valley, its two mines, and the far worlds on the other side of a stone ring. A world is a description. The rules read the description, and never ask where on the map somebody is.

```mermaid
flowchart LR
    describe["worlds/NAME.rt<br/>what is there"]
    rules["Shared rules<br/>air, moments, pack, snakes"]
    view["View, many times a second<br/>clock, creatures, gauge"]
    realm["GET /worlds/NAME, once<br/>ground, trails, things"]
    stage["far.ts<br/>the shared stage"]
    paint["worlds/NAME/index.ts<br/>how it looks"]
    describe --> rules
    rules --> view
    describe --> realm
    view --> stage
    realm --> stage
    paint --> stage
    classDef box fill:none,stroke:#64748b,stroke-width:1.5px
    class describe,rules,view,realm,stage,paint box
```

Far worlds are closed unless the server runs with `WORLDS=on`. With it off, the ring is not drawn, no message about worlds is sent, and `GET /worlds/{id}` answers 404.

**Each world opens when it is ready.** Its file says `open: false` until then, and rules ask `World::is_open`. Nobody hears of a closed world: no ring leads to it, and the journal, the next step, the stove, and the website leave it out, with the tonic that opens it. What that tonic needs can be gathered already, and a stove keeps it. A ring with nothing open behind it is cold (`cold` in `GET /worlds/{id}`, and `rings.ts` on the page). It does not glow or hum, and says to whoever stands there that what is on the other side is not ready. The map leaves it out, with the words about rings that lead on. `nobody_hears_of_a_world_that_is_not_ready` in `server/src/game/path.rt` goes everywhere and reads everything. Vesper is open. Plume, Thaw, Umbra, Hither, Yon, and the hall are not, and each comes with a pull request of its own. To work on one, run a practice server with `WORLDS=all`.

## What a world owns

| File | What it holds |
|---|---|
| `server/src/game/worlds/NAME.rt` | Everything that is true: the ground, trails, air, creatures, snakes, story, and secrets, with its tests |
| `src/client/worlds/NAME/index.ts` | Everything that is seen: the shape and color of the ground, the light, and a model for each kind of thing. Most worlds have a few files beside it, such as `land.ts` for what grows and `life.ts` for what walks |
| `src/client/worlds/NAME/README.md` | A short note: what is here, where to start reading, and that something in it is hidden |
| `docs/plans/NAME.md` | The plan it was made from |

The mines and the valley also have older files of their own: `src/mines.ts`, `src/layout.ts`, and `src/client/forest.ts`.

## Add a world

`gray` is the smallest one there can be. Copy it.

1. Copy `server/src/game/worlds/gray.rt`, and describe the new world in it.
2. In `server/src/game/worlds.rt`: add the `mod` line, the world to `WORLDS`, a `Site`, and one arm to each `match` on `Site`. Nothing else there changes.
3. Add a door to it on the ring that leads there, and a door home on its own ring.
4. Copy `src/client/worlds/gray/`, and draw the world in it. Add it to `PAINTERS` in `src/client/worlds/index.ts`.
5. Run the checks in [server/README.md](../../server/README.md). `every_moment_can_be_reached` and its neighbors read every world, so a new one is tested as soon as it is listed.

If a world needs a rule that does not exist, add the rule for every world, with a name that says nothing about yours.

## The server's half

A `World` says where its ground is, and `worlds::of(at)` finds the world a point is in. All worlds share one set of coordinates, each on its own ground: no two overlap. The centers are 3,000 meters apart along x.

| Part of a `World` | What it is for |
|---|---|
| `ground`, `trails` | Where anybody may stand, and where a hiker walks fastest |
| `rings`, `links` | The ways out. A `Door` names the tonic that opens it. A `shortcut` opens only for somebody who has been there the long way |
| `year` | How long its sky takes to come round. No two are alike, and none divides a day |
| `gravity` | How hard it pulls. Every jump begins at the same speed, so half the pull is twice as high and twice as long |
| `moments` | Its story, secrets, creatures to know, and things to gather |
| `far` | Only for a world with air of its own: camp, places, sources of air, creatures, dens, the look of its snakes, its collection, and where that lies |

The few things that are easier to work out than to list are functions, one for each `match` on `Site`:

| Function | What it answers |
|---|---|
| `things()` | Every tree and stone. `scatter` in `land.rt` plants many at once and keeps them off the trails |
| `air(at, now)` | `Fair`, `Hot`, `Cold`, `Foul`, or `Shut`. **With no time given it must answer with the worst this place ever gets.** The way home is worked out from that, so the mark on the gauge never promises too much |
| `opens(at, now)` | For ground that is `Shut` at some hours and will open and shut again at a time that can be known, such as ice over a river: the worst of its air while it is open, and for how many seconds more it is. The way home then goes over it while there is time, and `gauge.ice` says how much. Leave it out, and the way home goes round such ground at every hour |
| `dials(now)` | Numbers the page needs to draw the hour: how high the sun is, how deep the snow |
| `full(source, used, now)` | Whether a source of air has filled again |
| `creature(which, now)` | Where a creature is |
| `high(which, now)` | How far above the ground it is, for one that flies |

They depend on the clock alone, so nothing has to be saved or sent between players, and a test can ask about any hour.

A few things do not follow from the clock, because players change them: which bells ring, or who holds a string. For those, a world has its own `Kept`, and four more functions. `gray` shows them with a stone that counts.

| Function | What it does |
|---|---|
| `acts(game, key)` | What this player can do here just now. Each is a button on the page, and the first has the key F |
| `play(game, key, what, value)` | They pressed it. Both words come from a page, so check them again |
| `tend(game)` | Go on with it: twice a second, and ten times while this answers true |
| `marks(game, key)` | What has changed, for the page to draw |
| `felt(game)` | The dials again, with what players have done about them. On Umbra an ending calls the sun back early. The page and the rules for moments read this one |

Two words are taken in every world, and never reach a world's `play`: `along`, to go along with a creature, and `air`, to share air by a hose.

These are a `match`, not function pointers, because Rattle proves that the server never panics, and it cannot see through a pointer in a `static`.

### Things from a pack

What is in a pack works on every world, because a world only describes what it has ready. That is the `outdoors` of a `Far`:

| Part | What it is for |
|---|---|
| `wind`, `gusts` | What pulls on a sunshade, in meters a second, and how many times harder in a gust |
| `sun` | Where a low sun stands, so that a tall rock gives shade on one side only |
| `shady` | Creatures large enough to stand under |
| `ledges` | Places that only a rope reaches: where to stand, the shelf, how wide it is, and how high. A hole goes below zero |

The painter draws each ledge in `ledges`, by its id: a shape, the colors of its layers, and its top. `src/client/worlds/ledge.ts` puts it together, and each shape has a file beside it: `ledge-rocks.ts`, `ledge-holes.ts`, `ledge-stump.ts` and `ledge-step.ts`. `ledge-marks.ts` puts the stake, the ring and the scratches on all of them. Nothing grows on a ledge or over a hole, and the ground is left out there.

- **`Game::shade_over(key)` is the only place that decides whether a hiker is in shade,** and it says what gives it: their own sunshade, a friend's, or something that stands there. Heat and flares both ask it.
- `Game::light_near(at, reach)` says whether a lamp shines on something that would rather be left alone.
- A moment with the name of a ledge, such as `vesper/high-shelf`, is about what lies on its shelf.
- A test wants every ledge to be in sight of a trail. A player who has seen one knows `vesper/at-high-shelf`, and it is on their map.
- The first thing at hand has the F key, and the second has Z. The page gives them out in `keys.ts`, so two buttons never share one.

`src/client/gear/` draws it all. Everything on a body is one skinned shape, whatever is in the pack, so a crowd stays cheap. `things.ts` has the items, `wear.ts` puts them on, `rests.ts` has the place of each on the pack, and `coat.ts` cuts a coat from the body it is for. A test tries on every version of everything, so nothing goes through anything else.

### Moments

A `Moment` is one thing that can happen to a player in a place. `moment(id, kind, at)` gives the plainest one, and a world changes what it needs:

```rust
Moment {
    act: "Read the stone",
    when: &[When::Hiker],
    says: "Somebody has written: nothing to see here.",
    ..moment("stone", Kind::Secret, Pt { x: X + 100.0, z: 4.0 })
}
```

- `act` is the word on the button. With none, being there is enough, and nobody is told that anything is happening.
- `hold` is how many seconds to stay. `when` lists what must be so. `When::Beside(&PLACES, 9.0)` is for something that a creature only does at certain places.
- `says` goes in the journal. `wobble` is a note in the margin, in another hand.
- `hint` shows in the journal before it happens. A secret with no hint does not show that it exists.
- `gives` is an ingredient, a find, something for the pack, air, or a way to somewhere else. A full pack loses none of it: see [going there and back](#going-there-and-back).
- `scene` is how long everybody in the world can watch it, and `steps` is what happens in that time. `tells("home", 21.0)` says and gives what the moment has at that second, when the player has seen it, and never before. `Does::Lifts` takes hikers up or down.
- A step can do more than tell. `Does::Slides(to, seconds)` takes whoever's scene it is along the ground, `Does::Takes` takes the snake from their staff, and `Does::Greets` is told only to those who got there first.
- `when` can ask how high somebody is with `When::High(20.0)`. `When::Whistled` never comes true by itself: a world's own rule calls `game.befall(key, world, id, at)` when it has happened.
- An ending begins with full tanks for everybody whose ending it is, so nobody faints in the middle of it. Whoever presses the button of a scene that is happening already joins it. It never begins twice.
- A scene that begins by itself waits while the player is in another one that is still going on close by (`WATCHED` in `moments.rt`), so nobody has to look at two things at once.
- **Nothing that somebody takes just vanishes.** They walk up to it, kneel, put a hand on it, have a look at it, and put it in their pack, and everybody near sees that. `taking` in `src/client/worlds/taking.ts` does it for a thing and its scene. What lies on a ledge has this already: its moment only needs `scene: TAKING`.
- `shown` names the thing or creature that the player is looking at, if there is no scene. A test finds words that say something happens when nothing does.

A moment that `gives` an ingredient needs no words for whoever is still looking. `seek.rt` says that it is close, and, once they stand there, what it waits for: it reads the `when` of the moment, and looks ahead on the world's own clock for how many minutes. So a new ingredient gets this for free.

An `id` is saved with every player who had that moment. Never change one.

### Up in the air

`Body::up(now)` is how many meters somebody is above the ground. It is zero nearly everywhere. Whoever is more than 1.5 meters up is out of reach of bites, and a rule that needs the ground asks `player.airborne()`.

`glide.rt` has flying with a great leaf, falling without one, and the snakes that glide. A world gives it a `Loft`:

| Part of a `Loft` | What it is for |
|---|---|
| `columns` | Where warm air climbs by day and sinks by night, how wide, and how high |
| `launches` | Where to climb to, how high the edge is, and the words on the button |
| `leaves` | Where a great leaf can be picked up |
| `perches` | Where wild snakes wait to come down at whoever is below. `swoop.rt` has what they do, with two seconds of rattle first |

- A flight keeps its height over the world, not over the ground, so nobody goes up and down with the hills below.
- Nobody is hurt by a fall. Without a leaf they roll, and lose three seconds.
- Only fog uses a tank, so the air above it is free. The gauge says how far up that is.
- A scene that lifts people uses `lifted.rt`, not a flight: they can walk about up there, and come down when they like.

`src/client/glide.ts` draws the leaf, the body under it, the wind, and the shadow far below. It knows nothing about Plume.

### Going along with a creature

`rides.rt` moves whoever goes along, ends it, and keeps them safe. A world says the rest, in `rides`:

```rust
Ride {
    which: 0,
    act: "Walk under the Pacer",
    says: "Under the Pacer",
    reach: 6.0,
    places: &[(0.0, 0.9), (0.45, -0.8), (-0.45, -0.8), (0.0, 2.4)],
    hangs: None,
    wide: 2.1,
    follows: None,
    gives: &[Gift::Shade, Gift::Warmth],
}
```

- `places` are meters to the creature's left, and ahead of its middle. There is room for one hiker in each.
- `hangs` is for a creature that flies: how many meters below it they hang.
- `wide` is how far its body and feet reach to each side. Nothing is planted nearer than that.
- `follows` is for company that walks behind it on the same line, at this many meters a second. They are where it was a moment ago, and turn where it turned.
- `gives` is what it does for them. A rule that must know asks `player.given(Gift::Shade)`.
- Whoever is short of air is in `nearer.rt`: it looks ahead along the way, and says whether that brings them nearer to air.
- **Its path must be safe for a whole year of the world,** on ground that holds, and near enough to walk home from. The tests in `rides.rt` go along with every creature at every hour. Plant nothing where it walks: `scatter`, then leave out whatever is `in_the_way(&roads(site, &WORLD), thing)`.

On the page, `src/client/company.ts` puts the hiker beside the creature as it is drawn, with the camera and the feet in step. A painter that draws a creature with something to hold on to returns it as `tail`.

Everybody steps into their place and out of it, and that takes two seconds at most. Whoever is suddenly more than 60 meters from where they were drawn has fainted, or went home, and is drawn there at once. This matters for more than the hiker: the camera, the ground, the plants, and the creatures all follow the place where the player is **drawn**. Somebody who once fainted beside a Hauler was drawn walking home from Thaw for an hour, and everything around them stayed away with them.

**Feet.** The server sends a creature's whole way for one year with the world, as `way`. So the place of every step is known, before and after. `tread.ts` says where each foot stands, `prints.ts` draws what it leaves, and `legs.ts` bends a long leg from the hip to that place in one skin. A painter gives a `Gait`, asks its `step` for the feet in every frame, and says in `marks` what a foot leaves in snow, ice, or grass. With `worn`, nothing grows on the line.

**What a player would see in its way** is found by `server/tests/ways.mjs`, which `test/ways.test.mjs` runs for every world. It builds the page's own worlds without a page, walks every creature along its whole way, and lists whatever is inside its body or its company. A creature that is new to `rides` needs its boxes in `BODIES` there.

### Things that last

What players plant, build, carve, or leave stays for everybody, through a restart, for as long as there is room. A world lists its sorts in `lasting`:

```
static LASTING: [Sort; 1] = [Sort {
    choices: &[("larch", "A larch"), ("birch", "A birch")],
    when: &[When::Hiker, When::Phase(0.6, 0.9)],
    grows: DAY_MS,
    told: "{}, planted by",
    says: "You press it into the wet ground.",
    waits: "A bed for a tree. Seeds go in when summer ends.",
    ..sort("snow-tree", "Plant a seed", Spots::At(&MEADOW))
}];
```

- **Nobody types.** The page sends the number of a choice, and `lasting.rt` saves the choice's id. A name for a choice, a sort, or a spot is forever: add new ones at the end.
- **Each spot holds one.** When all are taken, the oldest makes room. `each` is how many one player may have, and `again` lets their next one take the place of their oldest. Leave it off for something that grows, or a second seed would dig up a tree.
- **An empty spot can speak.** `waits` is what it says at the wrong time, and `enough` is for somebody who has as many as they may. Draw something there, such as a bed or a board, so that people come close enough to read it.
- **Growth is age.** `Left::grown` goes from 0 to 1 in the time that `grows` says, whether or not anybody is there. The page works it out by itself from `trailTime()`.
- **The button, the name beside it, and the save come with it.** A rule that needs more can read `game.lasting.of(sort)` and call `put_lasting`.
- **It can be of use to a stranger.** With `air`, a full grown one gives air as the sources of its world do. The first breath of each trip counts in `helped`, and `thanks.rt` tells whoever planted it, also days later. The mark for the way home never counts on one.
- **It can need seeds from somewhere else.** `seeds` names a world. `gardens.rt` has a crate of them by each ring of the twins, and counts packets taken and sown in the player's tally. The packet rides on the outside of the pack, and away from its own soil a shoot comes out of it, for everybody to see. It leans to the nearest ring, and on the other world to the nearest bed that is empty. `sprout.rt` says where it leans, and has a line for each part of the way. `src/client/sprout.ts` draws it, and two of them that meet nod to each other.
- **Whoever puts something down looks at it.** They turn to it, and the view turns too if it was behind them (`justLeft` in `src/client/lasting.ts`).

The page is told once when somebody arrives, and with each change. A world's painter gives a `Keeper` for each sort in `lasting`, by its id: a model, and how it follows its age. `src/client/worlds/valley/grove.ts` has the smallest one. Something that can be seen from another world says so with `seen`, and that world's painter finds it in `lasting.all`, from `src/client/lasting.ts`.

To see something old, stop the practice server, make its `since` smaller in `lasting.json`, and start it again.

### Great events

`omens.rt` says when, and `wonders.rt` has the rules of the ones away from the valley. One runs at a time in the whole game, but each world waits for its own: the first comes 100 seconds after somebody arrives, and the next one 4.5 to 6.5 minutes after the last. Whoever goes out and in again brings none sooner.

- **It is something one does.** Count only what somebody did: a catch is for whoever has moved since it came, and a walk counts only while they walk. `nobody_wins_an_event_by_standing_still` plays every event with somebody who never moves, and `nobody_wins_an_event_by_standing_in_the_best_place` goes once to everything that there is to get, and stands there. A new event has to pass both.
- **It can be seen at every time of the year, and heard.** Look at it at four times of the year, `clock:vesper,0.05` with the pilot, and by lamplight. Color is never the only sign.
- **Its name fits.** `server/tests/screen.mjs` tries every name on every width.

### When the server stops

Everybody who is playing is written down once a second, in `paused.rt`, and goes on from there after a stop or a crash. So whatever a rule puts on a player that they would miss belongs in `Paused`: a find, a thing from the pack, how much air is left, a bite. A new field has to be an `Option`, or the next deploy ends every trip: a test reads a row of the first release.

- **Not where they were in the middle of something.** Whoever was on a creature, on a rope, in the air, or held up by a scene stands on the ground close by. Whoever stood on a ledge is there again, with their own rope, or beside it if there is no way off. `go_on` in `trip.rt` finds the spot, and a test tries it for every creature, ledge, and moment of every world. Whoever was carried there never chose to walk home from it, so they get the air to do it, or stand at the camp.
- **Not what belongs to the hour.** Great events, scenes, glints, and wild snakes start again.

### Voices that carry

An echo, a whisper, and a lamp each take a phrase to somewhere else. `voices.rt` lists the ways that one can go, and `src/client/voices.ts` puts the words where it arrives.

- **Only phrases.** A page sends a phrase's id, and what is carried and kept is the server's own copy of it. `nothing_typed_gets_through` in `voices.rt` tries everything else.
- **A way** is a `Line`: from where to where, how near one must stand to use it and to hear it, and how long it takes. With nobody there to hear it, it waits, also through a restart, as a `Sort` without an `act`. No page is told that it is waiting.
- **Nobody is told who it was.** Whoever only sees it go by gets no words either.
- **It can be seen as well as heard.** A painter reads `voices`, draws each on its way, and sets `at`, where the words come out. `worlds/umbra/carry.ts` and `worlds/hither/lamps.ts` do this. With less motion, it is only shown at its two ends.

To add one, such as a lamp in the valley that Hither answers, add a `Line` and the `Sort` it waits in, and draw it in both worlds.

## The browser's half

The server decides everything. The page only draws, so a world may look like anything without a rule changing.

`src/client/far.ts` builds the ground, the things, and the creatures near the player, and lets go of what is far. A world's own folder gives it a `Painter`, described in `src/client/worlds/painter.ts`:

- `height`, `ground` and `soil` for the ground, and `trail` for the color of a path that has no picture. A world without `soil`, such as the hallway, lays a floor of its own
- `light(now)` for the sun, sky, and haze
- `models` with one entry for each kind of thing the server lists, standing at y = 0. An entry may be a list, and then each place takes one of them, so that no two trees side by side need be alike
- `cover` for the grass, moss, flowers, and pebbles that fill the ground between those things. The server does not know of it
- `creatures`, `source`, and `camp`, if the plain ones will not do. How its rattlesnakes look is in `finishes.ts`, beside those of the other worlds
- `pictures` for the files in `public/surfaces/` that it is covered in. The world waits for them, and lets go of them when nobody is there
- `gaze` for where whoever has just come through the ring is turned to look
- `fire` for where the fire of the camp burns, if one of the ring's stones stands where all others have it. `camps.rt` has the same place
- `over` for how high the ice is that carries whoever walks there now. Everybody stands on the higher of the two
- `under` for how far below `height` the loose ground lies, where `build` has laid something else to walk on, such as steps
- `build(stage)` for anything else. What it returns runs for every frame

These files hold what worlds share, so a new one starts with it:

| File in `src/client/worlds/` | What it is for |
|---|---|
| `painter.ts` | What a world gives, and noise to shape its ground with |
| `camp.ts` | What stands at a camp, for every world without one of its own: a tent, a lantern on a crooked pole, and the crate with the jars. `camps.rt` on the server has the same places, and nobody walks through them. On Thaw the tent stands in a meadow all summer, and a house of snow comes up round it each winter: whoever stands there is pushed softly out of its way |
| `props.ts` | Rocks, crystals, limbs, leaves, layered stone, a tent, a stone ring. `weld` makes one mesh of a model with many parts, and `grain` gives any surface a texture without a picture to load |
| `cover.ts` | Grass, leaves, and fronds, and the squares of ground they grow on. Only the squares near the player are drawn |
| `../events/` | The great events of the far worlds: how each looks and sounds. `../omens.ts` says them in words, and `wonders.rt` has the rules |
| `tread.ts`, `prints.ts`, `legs.ts` | Feet that stay where they are put, what they leave in the ground, and long legs that bend |
| `herd.ts` | Many copies of one shape, of which only those in view are drawn |
| `surfaces.ts` | Pictures of ground, rock, bark, leaves and skins, one world at a time |
| `ground.ts`, `clad.ts`, `thin.ts` | What the pictures lie on: the ground, bark and stone, and leaves that light comes through. See [below](#how-a-world-gets-its-look) |
| `haze.ts`, `behind.ts`, `wind.ts` | The air of a world, what is seen through it, and the wind that moves all of it |
| `scene.ts` | Where a scene has got to. `playing(now,"home")` gives its age, and `through("doors",3)` goes from 0 to 1 in the three seconds after a step begins |
| `still.ts` | For a moment about something that stands still, such as notes on a stone. As the words arrive, the view steps to one side once, so that nobody looks at their own back |
| `balloon.ts` | What somebody says in a scene, over their head |
| `squares.ts` | Squares of ground that know how to be drawn from near and from far |
| `loft.ts` | A skin drawn over a row of rings: a coat, a mitten, an arm |
| `leaf.ts` | Leaves cut from pictures, from one small one to the great leaf that carries a hiker |
| `dots.ts` | Many small round things in the air. A point without a picture is a square |
| `parade.ts` | Many rattlesnakes for a scene. A few hundred cost about as much as one that plays. See [below](#many-snakes-at-once) |
| `star.ts` | One rattlesnake with a part to play, with every scale. It takes the same orders as those in `parade.ts`, and it can `wear` something small on its head |
| `cup.ts` | One snake, one cup, one drop: the snake goes down from the staff by itself, bites, and goes home. A world says what falls into the cup |
| `writing.ts` | Words on a card, a sign, or a stone, to be read where one stands. Whoever wrote them had no hands |
| `posed.ts` | One of the game's own snakes, laid along any line. See [below](#a-few-that-everybody-looks-at) |
| `vista.ts` | What is far off: mountain ranges, clouds, and still water that mirrors a sky |

### When the graphics card starts again

A laptop that wakes up, a new driver, or a phone short of memory can take the graphics card away for a moment. Three.js sends it everything again by itself, but only what it still has in memory:

- **Draw on a canvas with `drawOn`** from `src/client/draw-on.ts`, never with `getContext("2d")`. A browser keeps an ordinary canvas on the card, so every sign and label came back empty.
- **Anything drawn on the card itself is made again in `src/client/lost.ts`:** the light of the valley's sky, and all shadows, even those that rest. If you add another picture that is drawn once and kept there, add it to `again`.
- Until the picture is back, `#dark` says so. After eight seconds it offers to load the page again.

`test/sitting.test.mjs` goes round every world, walks with a creature, takes the card away, and compares every place with its first picture. `ROUNDS=4 node --test test/sitting.test.mjs` does it all evening: four rounds beside a second page that is new, a walk in every world, and a loss in each.

### When the card has too little room

A weak phone has too little, and so has a strong card with thirty other pages open. Nothing in three.js looks for it, so `src/client/thrift.ts` does, before each picture:

- **The canvas got fewer pixels than it asked for.** Chrome halves them and says so only in `drawingBufferWidth`. Drawn as before, the lower left quarter would fill the screen. So the trail asks for no more than it got, and tries the whole picture again after a minute.
- **A photograph found no room.** The card is asked once after new things have gone to it. Nobody can tell which one is missing, so everything goes to the card again, and smaller: first no photograph wider than 1024 pixels, then 512 and no shadows.
- **The card gave up twice within five minutes,** with somebody looking. Then it is asked for less too.
- **No picture at all.** Whoever wants to enter stays at the gate, and is told what may help.

### At home

The valley and its two mines have no `Painter`. They were drawn before there were worlds, and a rock in them never moves for a story. What their moments need is laid over them:

- Their `.rt` files list `THINGS`, as a far world does. `GET /home` sends all of them once, with the steps of every scene, and only while the rings are open. A page that gets no answer draws the valley as it always was.
- `src/client/worlds/valley/index.ts` has one entry for each kind of thing: a function that gives an `object`, and a `move` that runs while the player is near. It is built when somebody first comes near, so the valley opens as fast as before.
- `you.home` has the scenes that can be seen now and which moments of this place the player has had. `playing(now,"gift")` works on it as it does in a far world.

The map stays the same for the rules. Where a story needs a hole in the ground, as in `pit.ts`, the ground is only not drawn there.

A player may also carry something heavy. `load` in the world's `.rt` file says what, `trail.rt` slows them down, and `src/client/burden.ts` puts it in their arms.

A `Finish` is how native snakes look. It lies over a snake's own colors and never hides its pattern. Every snake keeps its rattle, and it can always be seen and heard.

A scene has sounds, too. `stage.sound` has `tone` and `rustle` for small ones. `play` takes samples that were worked out before, with a place from left to right and a moment to begin, which is what an instrument needs. `hush` makes the music step back for some seconds. `umbra/band.ts` builds a whole band on these.

Five things to keep in mind:

- `now.time` stands still for anyone who asked for less motion, so anything that sways should use it. `now.phase` and the dials go on, because they say what is true.
- A page opens on a phone too. Share materials through `matte`, and let `weld`, `cover`, and `herd` do their work. Aim for less than 200,000 triangles in view on a phone. And draw no more than 150 things on it. What only throws a shadow counts twice, unless it goes through `onlyShadow` (`unseen.ts`). `stage.phone` says when it is one.
- Nothing may hide a snake. Cover lies flat round every snake and find near the player, and Plume's fog thins in front of them. Both read `plain` in `cover.ts`, and so should anything new that could get in the way.
- Words are never seen the wrong way round. A sheet of paper gets its look from `oneSided` in `worlds/ink.ts`, and is blank behind. A painted board comes from `signFace` in `waymarks.ts`, and has a bare wooden back.
- Color is never the only sign. The gauge says it in words, and in how the hiker breathes.

## How a world gets its look

The valley is covered in pictures of real moss, bark and leaves. So is every far world, each in its own. **Vesper's Sail Wood is the one to copy.** Read `vesper/index.ts` from the top, then `vesper/sails.ts`.

**1. Make the pictures.** `tools/surfaces/NAME.mjs` has a recipe for each: a few lines that turn a public scan into something that grew here. See [its README](../../tools/surfaces/README.md). They go to `public/surfaces/NAME-*.webp`, at most 3 MB for a world. The end of a name says what it is: `-bump` for heights, `-cut` for plants with nothing round them, `-share` for how much light comes through. Then list them:

```ts
pictures:["sand","sand-bump","bark","bark-bump","plants-cut"].map(name=>"vesper-"+name),
```

The way there waits for them. One that is lost is gray, and keeps nobody out. When somebody leaves, all of them go.

**2. Lay the ground.** Up to four pictures and a trail. You say how much of each lies at a point. `ground.ts` does the rest: stones stick out of sand, trails have worn edges, nothing is seen to repeat, and it is dark under whatever stands there.

```ts
ground:{
  layers:[{picture:"vesper-sand",size:3.6},{picture:"vesper-litter",size:2.3,deep:1.2}],   // meters wide, and how deep the bumps are
  trail:{picture:"vesper-trail",size:2.7},
  shares(x,z,steep,share) { share[0]=1-steep; share[1]=wood(x,z); },
},
soil(x,z,color) { color.setScalar(1).lerp(WARM,west(x)); },                              // only a tint now
```

A hollow, a nest or a footprint belongs in `height`, so that feet go down into it too. The ground is cut into cells more than a meter wide, so say where they must be smaller: `fine:[{west,east,north,south,apart:.1}]`, in meters. Keep such a place small. The seats beside Sail Wood are one, in `vesper/seats.ts`.

**3. Dress what stands on it.**

| For | Use |
|---|---|
| Trunks, roots, limbs | `limb` with `bark("vesper-bark")`. Give a tree roots, or it stands on the ground like a chair |
| Stones | `rock` with `stony("vesper-rock",{size:2.2})`. No two look alike, because the picture stays where the world is |
| Leaves, wings, sails | A material in `clad(..)`, with `cutOut`, `EDGES`, and `letThrough(leaf,{color,much})` for the sun behind it. `partLeaves` keeps them off the player |
| Small plants | `cover` with `picture`, and `cut({at,tall,wide})` for where each is in it. `through` lets light in, `shade` darkens the ground, `sway` gives it to the wind |

**Let what grows change with the place.** The `where(x,z,trail)` of a cover says how likely it is at each point, from 0 to 1, so one list is enough for a whole world. Write a share for each region, and multiply by a patch, so that it comes in families and leaves clearings. A long walk needs something new every 30 meters or so:

```ts
const cold=(x: number,z: number)=>rise(110,210,x-middle+20*noise(x/30,z/30));             // 0 to 1, with a ragged edge
const far=(x: number,z: number)=>rise(200,230,x-middle+20*noise(x/30,z/30));
{models:[feather(1)],apart:.72,where:(x,z,trail)=>cold(x,z)*(1-far(x,z))*rise(.9,2.3,trail)*patch(x,z,8,1)},
{models:[needle(1),needle(2)],apart:.9,where:(x,z,trail)=>far(x,z)*rise(.9,2.3,trail)*patch(x,z,11,2)},
```

The same shares belong in `ground.shares`, so that the ground changes with what stands on it. A layer costs nothing where its share is 0.

**Something thin has two sides.** `letThrough` lights a leaf from behind. `share` names a picture of where it is thin, as the square root of how much light comes through, because a packed picture loses its faintest shades first: Sail Wood's leaves are black in the middle and burn at the edge. `narrow` keeps the light to those who look toward the sun, and `round` says how much of it is left where something else is in the way.

**Day on one side, and night on the other.** On Vesper the edge of the light lies on the ground, and one sees from one side into the other. `edge` in the `Light` says where it is, which way it runs, and what each side is lit by. `daylight.ts` then gives every point its own share of the sun and of the sky, whatever it is made of. A world without an `edge` pays nothing for that. `lantern` in the `Light` is one lamp for the one place that has any, such as a camp at night: there is never more than one, and its share fades to 0 where nobody is near.

**What the haze takes goes over into what stands behind it.** The haze once had the color of the empty sky, so a far tree in front of a dark hill was a pale hole in that hill, and a far tower cut a piece out of a planet. Now the sky, the sun, the planets and the far hills are drawn first, and then copied (`behind.ts`). A thing never has more haze on it than the hill behind it, and once it is lost it is that hill, dot for dot. This asks two things of whoever paints:

- Whatever belongs behind the haze has a `renderOrder` below -10 and is not `transparent`: use `SHEER` from `vista.ts` for what one can see through. Everything else has a larger one.
- Nothing is seen from farther off than the haze goes. A landmark must be, so let it loom (`vesper/looming.ts`), or draw it into the sky like the far hills. What looms has no ground under it, because the ground that is drawn ends at 142 meters. So say to `truly` at what height the haze begins to take its foot, and how far down it has all of it. If the haze should also take less of the rest than of other things, say that there too, as the Sunstair does.

`test/haze.test.mjs` stands a black wall in every world, near and far, and looks for one dot that is paler than what is behind it.

**How dark a thing may get.** What is black by day must not be a hole at night. In the darkest hour, near the player or far off, almost nothing may be drawn below 4 of 255 by its light, which is `.2126*r+.7152*g+.0722*b`. In the darkest view of the valley that is 7% of the picture, and in Sail Wood it is 1 to 7%. Do not go by the brightest color: blue gives little light, so a sky of 4, 2, 11 passes that way, and is still a hole. In Sail Wood at night a black leaf on a tree lies at 5 to 25, with its edge and its veins above the rest of it. The sky lies at about 10, a fallen leaf at about 40, and a trail at about 80. `starlit(material,much,share)` in `thin.ts` does that: it lifts the darkest shades by as much as the world's `gloom` says, most of them toward the blue of the stars, and lets a little light lie along the edge. By day it does nothing. Small plants take it as `black` in `cover`, the ground as `black` in `ground`, and stones as `black` in `stony`. The sky is no lighter than many of the leaves, so it is the edge that gives a black thing its outline. Where only the stars give light, set `shadows` to 0 in `light(now)`: nobody can see them there, and they are a third of what a phone draws. Only one sky is darker on purpose: that of the Long Dark in the far east of Vesper, which has to be black with stars, and a test asks for it. What stands on the ground there keeps to the rule.

Measure it with the signs off, in all three views, and at every dark hour. A picture that is dark enough on your screen may be black on somebody else's.

**4. Give it air.** In `light(now)`, `horizon` is the color of the distance toward the sun, `lee` the color away from it, `glow` the air round the sun, and `mist` how low the haze lies. `fillFrom` and `fillColor` say where the soft light comes from. Hills, clouds and water in `vista.ts` fade into the same sky. `wind` moves everything at once, and `push(at)` from `wind.ts` gives a shader the same gusts.

**The ends of a world.** Nobody can walk out of a world. The server leads their steps along the edge (`brink.rt`), and the page turns their view the same way (`brink.ts`). A painter says in `ends` why nobody would want to go on, and it must be seen from 40 meters away:

- `rise(side,out,along)` is how much higher the ground is, `out` meters beyond a side. It is 0 at the edge, so inside nothing changes.
- `rows` are things that stand side by side along it, by their names in `models`. They are drawn together with those inside.
- `faces` are walls of rock or ice, each in one piece (`front.ts`). The ground may only climb behind them.
- `grows` is how much of what covers the ground still grows out there.

Whatever hangs in the air out there, such as mist or light, is a flat sheet, and three things give it away. Let it go over into what is behind it with distance (`airBehind`, as `fog` in `plume/air.ts` does), or whatever the haze has taken cuts its shape out of it. Let it be gone before the camera stops drawing, which is at 1.4 times the haze, or at 180 meters if that is more. And let it be thin for whoever looks along it, or it ends at one straight line. Walk along the edge to see all three: from in front everything looks right.

A world that comes round to itself, as the Hall does, has no ends of this kind. Vesper is round too, but only for whoever has air enough to walk on (`round` in `worlds.rt`). They see the other side of the world there, and everybody else sees an end. Its ground rises at both edges, so nobody sees the one give way to the other. Look at each end from 40 meters and from the edge itself, on foot and as a snake, whose eyes are near the ground.

**5. Keep it quick.** Hang a simple model on `userData.far`, and a phone draws that one from 16 meters away, or nearer for something smaller than usual. A tree in Sail Wood has 563 triangles near, 230 from 22 meters and 171 from 40 meters on a phone. The simple one needs every part of the other that sticks out, such as roots and limbs, or people see them appear. These can be set beside it: `plainFrom` is another distance than 16 (or 44) meters, `farther` is a third one that is drawn from `faintFrom` on, `casts` is a still simpler one that only throws the shadow, and `shadeTo` lets everything that near throw one, also what is drawn simply. Without `shadeTo`, only what is drawn in full throws a shadow. Whatever is very small for its distance is left out. `phone` in `painter.ts` says whether this is one, so a model can be simpler there from the start. **A phone may draw 200,000 triangles in any view, and the player alone is about 40,000 of them.** High sees the most, so measure there. A creature is built of many pieces that move, and each is a picture of its own for the card, twice with its shadow. `oneBody(object)` in `one-body.ts` makes them one skin over bones, and nothing else about the creature changes. The body and head of a Pacer took 50 pictures, and as many again for their shadow. Now they take one of each. A creature that the haze has taken is not drawn at all. A material belongs to `clad`, `bark` or `stony`, so that all who wear it draw together and it goes when its picture goes.

**6. Look at it.** The stage stands you anywhere, at any hour, without playing:

```sh
node tools/stage/stage.mjs http://localhost:8787 vesper /tmp/look wall:5925,40,275,3,.09 --phone --costs
```

That is a name, x, z, which way to look, how far up, and the moment. Two more numbers are how high the camera is and how far behind: `high:5922,30,200,-35,.1,2,16` is what somebody sees in High. The stage works out the hour of a world as the server does. For Umbra, `--dials=1,.4,1` makes an eclipse. The stage has no player in it, so the game itself draws more. Then put it beside the valley. If somebody can tell which was made first, it is not done.

### When something is missing for one picture

A snake, the leaves of all trees, or the whole ground is gone, and in the next picture it is back. Ask first whether the graphics card did it:

```sh
node tools/stage/plain.mjs
```

This draws a page of plain three.js, with nothing of the game in it: red knots on a green ground. On the shared card on which these worlds were painted (an NVIDIA L4, asked through OpenGL while many other browsers used it too), knots were missing in every one of 100 pictures, at the size of a phone and at the size of a computer. With rough edges, not one was missing. A missing knot still hides what is behind it: the card remembers how far away it is, and loses its color. The same page never lost anything when Chrome used Vulkan on the same card.

In the game it was the same. Three snakes lay on the trail, and a page of the size of a phone kept 300 pictures from each of four places, 11 to 25 meters away. With smooth edges something was missing in 34, 68, 122 and 130 of them: a snake, a bush, the color of a ring, and once the whole ground. With rough edges nothing was missing in any. Sail Wood on Vesper, where all leaves or the ground went, told the same: 201 of 900 pictures lost more than 3% of the screen with smooth edges, one of them 46%, and none of 900 did with rough ones. The page had asked for exactly the same things in the pictures with a snake and in those without: the same draws, numbers, textures and settings, one by one. So nothing in the game can cause it or mend it, and players keep their smooth edges. It has nothing to do with how much is drawn, either: 55 things are enough.

A page that was just opened, with a hiker who stands still in the valley, loses things as well: all needles, the larches, a fern or the standing stones, for one picture. In 7,631 pictures with smooth edges that happened 8 times, and the busier the card was, the more often. In 7,359 with rough edges it never did. `programs.draw()` leaves things out on purpose until the card can draw them (see below), so the page wrote each of those down: there was none near any of the lost pictures.

So whoever compares pictures asks for rough edges. `openPage` and `openStage` take `smooth:false`, and any other Chrome takes `--webgl-antialiasing-mode=none`. What is still missing then is a fault of the game, or no fault at all: look at the pictures, because a snake that raises its head, or a second player who walks past, looks like a loss to a script.

One fault of the game did look the same. A slow page moves everybody in several small steps for each picture. A snake that was not drawn since its last step was taken for one that nobody sees, and began again with its coarsest version, so it was full of holes over and over. So ask how long somebody was not drawn, and never how many steps ago. `test/steady.test.mjs` lets a snake lie still, near and far, with one step and with three, and it must be in every picture.

### Nothing waits for the graphics card

Before a graphics card draws something, it reads the program for it. That takes from a moment to many seconds, and if a picture needs it sooner, the whole page stands still. Even a program that is read can cost as much: the first time, three.js asks for the list of its settings, and the card answers when it is through with everything it was asked before. On a busy computer one such question took 33 seconds. So `src/client/programs.ts` draws every picture, and sees to this:

- **The page asks in rounds.** When all of a round is read, the page fetches the settings, for a few milliseconds in each picture. Only then may the next round begin, so no question ever waits behind another.
- **A few at a time.** Even the question whether a program is read waits until the card has taken note of all that it was asked for. For the 160 programs of Vesper that once took 106 seconds on a very busy computer. So the page asks for a few, sets a flag behind them, and neither asks nor says anything more before the card has passed it. Reading a dot of a picture back is such a question too: the hiker beside the list was looked at for a whole minute, long after they had gone out, and the page stood still for up to 3.7 seconds each time something new was read. So nobody reads a picture back while the valley or a world is drawn.
- **Nothing is drawn before the card can.** `programs.draw()` leaves out whatever is new until its round is over, and then lets it in, a few things to a picture. Whatever was there stays there, and whoever changes their look is seen in the old one a little longer. Whoever opens the page or comes to another world sees that it is on its way, until all of it can be drawn. The valley is kept, and nobody waits for it a second time.
- **Asked early.** `far.ts` gives a whole world to `programs.land(group, id)` while everybody still walks to the ring. The cellar comes right after the valley, long before anybody climbs down. A snake lies there as a simple body until `programs.ready(object)` says that the card can draw it. The sky is asked for like everything else.
- **Read once.** three.js forgets a program with the last thing that is drawn with it. So there is a keeper for every far world and one for all the rest, a small material that holds every program that was asked for there. A program takes most of a megabyte. A computer keeps them all, and a phone those of the last two far worlds. A snake has by far the longest programs of the game, and one spare of everything that draws it is there from the start.
- **As many lights as ever.** Each program is for one number of lights, and if that changes, everything has to be read again. So there is one sun and one sky everywhere, also in a mine, where the sun is only dark. Hither has two suns, and `programs.land()` asks for what will be in the light of both. And every picture has 20 lamps. That is what Umbra needs, and elsewhere most of them are dark and at the end of the list, where the card stops at the first. If a place ever has more, some stay dark.
- **The same text is read once.** Materials share a program if their changes have the same name (`rework.ts`). A creature that changes its shader without a name gets one from the text that it makes.
- **Short.** `snake-model/only-snakes.ts` takes out of the package's skin whatever no snake has: fur, feathers, fins, the shell of a beetle. All pupils share one program, and a number says which it is. And everything that is lit goes through the lamps in a loop (`lamps.ts`), where three.js writes the whole lighting out once for each.

To shape something large can hold up the page just as long. So a mine is built in small steps while somebody walks up to it (`digMine` in `underground.ts`), and one worker shapes a whole animal (`hatch.ts`).

`test/programs.test.mjs` lets 20 snakes with every kind of eye come and go, in the valley, on Umbra and in the valley again. It fails if the card has to read anything for the first of them, if it reads any program twice on the whole way, or if one has an error. `test/unread.test.mjs` does the rest with a card that reads only when it is told to, and that fails as soon as the page would have to wait for it.

## Many snakes at once

An ending may need a hundred snakes. `parade.ts` draws them as one crowd, each with its own colors and its rattle. Every part of a snake goes where its head went before it, so there is only one thing to say: which line it follows, and how far along it the head is.

```ts
const looks=Array.from({length:40},(_,i)=>stranger(i,"thaw"));   // or the traits of real ones
const crowd=parade(stage,looks,{middle:{x,z}});                   // about where they will be
const ways=looks.map((_,i)=>overland(height,[[x,z+i],[x+9,z+i,"coil"],[x+20,z]]));

// For each frame. `play` comes from `scene.ts`, so somebody who arrives late sees the same.
ways.forEach((way,i)=>{
  const at=Math.min(way.rests[0],.8*play.since("march"));
  crowd.put(i,{way,at,neck:.5*play.through("listen",1),looks:rock,rattles:play.through("rattle",.5),tail:.3});
});
crowd.draw(now);
```

- **Lines:** `overland` lies on the ground, and winds up at a stop marked `coil`. `way.rests` says how far along the head is then. `climb` goes round a trunk, and `through` goes through the air. `join` puts them one after another.
- **Bearing:** `neck` and `tail` are how high it holds its head and its rattle. `looks` is a point it looks at. `rattles`, `glow`, `gape`, `flat` and `winds` do what they say.
- **Light in a rattle:** `shine` gives it a color of its own, in rings, so that the segments can be counted, and `glow` says how much there is. `also` adds a few lines to the shader. `bent` is for a rattle that grew crooked, and `rattle(i,out)` says where one is.
- Whoever is not `put` in a frame is not there. The closest few are drawn in full, and `head(i,out)` says where a head is, for a sound or a light.

For the one that everybody looks at, `star(stage,look,meters)` builds the same snake as those on the trail, and `play(doing,now)` gives it the same orders as `crowd.put`. A snake that somebody can hold is built with `createTrailSnake` in `snake.ts`.

### How one snake is made

1. **`snake-build.ts` asks for it.** Two workers build snakes, and stay a while for the next one. A player's own snake goes first, and whoever was here a moment ago is remembered.
2. **`snake-model/worker.ts` builds it,** and does all the slow work: `light.ts` makes the lighter versions, and `map.ts` paints the skin.
3. **`programs.ts` waits until the graphics card can draw it,** and the page goes on meanwhile.
4. **`snake-levels.ts` draws it,** each time with the version that fits how wide it is on the screen.

Leave out `quality` and a phone gets a light snake, and a computer a whole one. All versions are ranges in one list of faces, so whatever moves the corners of a snake, such as ribs that spread, moves them in every version. To light up a rattle, set `uGlow` on its skin, as Umbra does. That costs nothing more to draw.

### How one hiker is made

A hiker has a face, a pack and whatever is in it, and a phone has room for several. So there are three versions of each, just as with snakes: from near, from some meters away, and from far. On a phone that is at most 12,000 triangles in four calls, 4,000, and 1,000, each with a full pack and the shadow. `test/hiker-weight.test.mjs` counts them in a browser. A lamp that burns has one call more, for its light.

1. **`hiker-light.ts` makes the body.** It joins the three parts of an avatar into one shape, once for each avatar, and thins it. From far, a corner has a color and no picture.
2. **`gear/wear.ts` makes what is on it.** Each row of a pack is thinned once, by `gear/thin.ts`, and kept. Then all rows become one shape, with the pack itself. What is in a hand is in it too: the staff or the lamp is moved about as an object of its own, and is the bone for its part of the shape.
3. **`hiker-levels.ts` chooses,** by how tall somebody is on the screen, and blends one version into the next over a third of a second. Each is drawn on some of the dots (`dither.ts`). A material leaves out the others as the last thing it does, because bumps are worked out from the dots beside each one.

All versions have the same bones, so a pose, a trouble or a tonic needs nothing special to be seen from far. Frost, a burn and glowing veins are painted by `marks.ts` on every version. One light shape throws the shadow of the body and the pack. An open sunshade throws its own, because people stand in it. A coat lies close to the body, and both lose corners, so `marks.ts` draws what is under a coat a little smaller.

To give hikers something new to carry, add a row to `hung` in `gear/wear.ts`, and nothing else. A computer draws whoever is near in full, with the pack from `gear/pack.ts`.

## A few that everybody looks at

`star.ts` is for a snake that crawls and coils as they do. Where it has to lie along a staff, or round another one, `posed.ts` lays the game's own snake along any line: `await posed(traits,{x,z})`, then for each frame `snake.pose({line,looks,rattles,gape},now.time,now.dt)`. A line says where the body is so many meters behind the head, and which way its back is there. `threaded` makes one through points, and `between` goes from one line to another, head first.

## Somebody in a scene

A scene may ask something of a hiker, or bring somebody who is not a player. A world writes `stage.cast` again for each frame:

- `{id,staff}` is a player who holds a staff out with both hands, and `staff` is given the place of it. `steady` is how far they are from only carrying it.
- `{id,hand}` puts their free hand somewhere, from their feet up, for whoever faces south: enough to wave with. `head` is given the place of their head, for a hat.
- `{id,extra:{look,x,z}}` is somebody who is on no list. `dress(object)` runs once, for a cap or a toolbox. `height` and `turn` let them stand where nobody can.
- `faces` turns either of them toward a point.

And it may ask something of the view. The player can always look away, and with their own eyes nothing moves it.

- `stage.glance(turn,up)` turns the view toward something, once.
- `stage.close(at,from,share)` brings it from where it is to something small. Say so for each frame, with a `share` that goes up from 0 and down again. Only do this in a scene that is `mine`, or in one that the whole world sees. The sky comes along. Whatever is drawn for one pair of eyes, as `looming.ts` does, asks `stage.eyes(camera)` for them. `clearest(now,at,from)` in `inview.ts` picks the first of several places from which nobody stands in the way.
- `stage.roll(turn)` turns it over.
- `cues()` does something once as a step begins, such as a sound. Whoever comes later has missed it.

`stage.glance(turn,up,aside)` turns the player's view slowly toward something, once, or a little past it, so that they do not stand in front of it. It stops for whoever looks elsewhere, so nobody loses the view. `stage.roll(turn)` turns the whole view over for this one frame. Give it back at once to anybody who moves, and never turn it slowly for `now.still`. `sound.shake(loud,side,speed)` is one shake of a rattle, from the left or the right.

A scene can be seen from another world too: `overhead` in `worlds.rt` names the one that hangs over this one. Its scenes come as `hither/introduced`, with the same steps. In the rules, `takes("hands",1.5)` is the second when a scene takes the snake that a hiker holds. With `takes_anybody("hands",1.5,at)` that snake may be a player, who is set down at `at` to watch. `calls("lights",46.0,"Look up")` tells everybody on the world overhead. `shows("settle",84.0,"pair")` is something that all who are near have seen, whoever began it.

A moment at `At::Any("looker")` happens beside whichever animal of that kind is nearest. A world can say what it wants of a snake that is held somewhere (`Site::wants`), so that somebody who tries too early is told what is missing. While they carry it there, it is calm. A snake that is let go of far from its den crawls home (`homing.rt`). No great event begins while the end of a story goes on, on that world or in its sky, or when somebody there could soon begin it.

A step made with `says("hush",0.0,"Look west")` tells everybody in the world who is too far away to know what it is, and whoever comes later. Such a scene is `wide`: it is for all of them to see, so nothing on the screen covers it, wherever they are.

`Painter.beasts(now)` is for animals that stop to look at something. It returns what they think is going on: a clock that is behind, and the places where they were by then. See `vesper/awe.ts`. The server goes on, and they catch up. Whoever carries somebody is never late.

## Any moment of any year

`trailTime()` in `src/client/clock.ts` is the trail's own time. Compare it, and never `Date.now()`, with anything that the server gave a time to.

A practice server can start at any moment of any world's year, with `TRAIL_AT="vesper 0.25"`, and the message `{type:"clock",world,phase}` moves it on later. The live server refuses both. The clock only goes forward, and nobody uses air for the time that was left out. In the same way `{type:"omen",kind}` begins a great event beside whoever sends it.

## Going there and back

`land.rt` works the way home out once, when the server starts: from the middle of each square of 4 meters to the next, or from one point on a trail to the next, with the pace of a hiker on each. A way never leads through a wall or a rock. A tree is walked round. `homeward.rt` walks home from everywhere on Vesper on exactly the air that the mark asks for, and also proves that it does not ask for much too much.

`trip.rt` has the rules of a visit. A hiker carries two tanks, and can pack more. Running takes twice the air, and so does ground that is hot, cold, or foul, unless the pack has the answer. Within 10 meters of a camp or a ring the air is free, nothing bites, and a player can change form. The gauge goes by whichever is nearer, the camp or a ring from which the camp is in reach, and says which (`Gauge.to`).

- **Out of air:** you wake in the valley, in the glade beside the ring (`WAKES` in `worlds/valley.rt` and `src/layout.ts`), where nothing grows, with somebody's tea on the bench. The best of your finds is safe. The rest lies where you fell, and can be fetched. If something still lay where you fell before, it lies there too from then on. The words say how many finds are where, and nothing about finds to somebody who had none (`what_became` in `trip.rt`).
- **Dropped connection:** the trip waits ten minutes, and nobody breathes meanwhile. The bites, the troubles, and what a medicine is doing wait with it, for a hiker and for a snake. The rules are below, under *Whoever drops out*.
- **Coming back in another form:** that one has a run of its own, and the first one waits where it was. The rules are below.
- **Home through the ring:** everything carried is banked.

`pack.rt` has what fits in a pack, medicines, tonics, and what players leave for each other.

**Nobody loses what they are given, and nothing goes without a word.** `given.rt` has the one rule for a full pack:

- A find goes home by itself. It is in the collection at once, and is paid for, but without the nerve of somebody who carries it out. So it is with the prize of a great event, a find that a story gives, and what comes out of a seam.
- Anything else waits at camp: a coat that somebody gave them, a medicine from the stove, a sunshade that a friend brought back. With room for it, it is in the pack at once.
- A glint on the trail, what lies where somebody fell, and a medicine that a friend left there are not given yet. They stay where they are, and the page says why. A medicine waits for seven days, and a glint says it once for each visit.

Players give each other air from the hose, a tank or a medicine left on the trail, a medicine put on by hand, shade, light, and a sunshade that the wind took. Nobody can hand over a find.

A pack is full with everything in it: what somebody packed, the mask and the first two tanks on a far world, and what they found. `Player::stows` counts all of it.

So give a find with `pick_up`, and a thing for the pack with `give_item`. Both tell the player where it went.

## Whoever drops out

A phone goes from one network to another, and the server hears nothing of it for a minute. `absent.rt` has the rules for that, in the valley as on a far world.

- **One account plays in one place at a time.** The newest connection takes over the player who is out there, with everything they have, at once. So nothing can ever be in two hands: no find, no medicine, no tank. Each page has an id (`page` in `Join`), and counts its connections (`turn`). An older page is closed with code 4001, and says that they went on in another window. An older connection of the same page is closed with 4002, even if it arrives last, so a page never takes itself for another one.
- **The last press of a button counts.** A phone loses the net, and its player goes on at a computer. When the phone finds the trail again by itself, it must not take the game out of their hands. So each page says how long ago somebody pressed its button (`asked` in `Join`), and one that was pressed earlier than another is closed with 4001 (`newest.rt`). It says so at camp, stops looking, and only a press brings them back there. `paused` keeps the page, so that a stop of the server changes nothing about it.
- **Every run waits ten minutes,** at the same spot, with the bites, the finds, the nerve, and what is in the hand. After that the best of the finds is kept, as at any other end. One that the server itself broke off waits for as long as a guest's cookie lasts. A run in which nobody has taken a step yet does not wait, so that they can choose another trailhead. The camp page says who waits, where, with how many finds, and for how long (`waits` in `Legend`, `src/client/waiting.ts`).
- **Each form has a run of its own,** in the valley as on a far world. Whoever drops out as a hiker and comes back as a snake begins a new run in the valley as a snake, and the hiker still waits. Whoever is the hiker again, by joining or with the button, goes on where the hiker is, as they were (`change_runs`). A snake is no way out of a hiker's trouble, and no way home.
- **Off the ground as well.** Whoever was on a ledge, on a rope, up a branch, or under a leaf is there again. Whoever was held up by something that is not there any more comes down softly. They are told which of it happened, and "You are where you were" only if that is so.
- **A creature takes them along meanwhile.** The clock moves it, and the way that it covers was theirs. So after a cut, a reload, or a stop of the server they are beside it where it has got to, and have breathed on the way, or a closed page would be a free ride (`ride_on.rt`). After a minute it goes on without them, and time stands still for them where it left them. It never takes anybody beyond where they can walk home from.
- **A great event** knows its players by account (`back_to_event` in `omens.rt`), so nobody wins it twice or begins it again. It goes on after a stop of the server as well, and its time stands still until the first of them is back, for a minute at most (`omen_kept.rt`). Whoever comes back too late hears that it is over, and that what they got is theirs.
- **Leaving is not dropping out.** `Leave game` sends `depart`. It ends a run in the valley. A trip far away waits all the same.
- **Coming back is no gift.** The seconds in which nothing bites are for somebody who has loaded a world, and they come once in five minutes at most. The breath to run with, and how soon a snake can bite again, wait too. What somebody had rested until then counts.
- **Silence.** The page sends `here` every second, and the trail answers `heard`. When a page that did so has said nothing for three seconds, nobody holds the controls: its player does not breathe, and nothing bites them. Others see that over their head (`gone` in `Hiker`), and a strike at them is no miss. It is the same from the moment they join until their page has drawn its first picture, and while another world is on its way to it. Only then do the safe seconds begin. All the pages of five minutes have one minute for that together.
- **The page does the same.** After three seconds without a word it says that the trail cannot be heard, and what is safe. It opens a new connection, and goes on in place, without the gate (`src/client/unheard.ts`). After 20 seconds it waits at camp, looks again and again, at most ten seconds after the last look ended, and goes on by itself. It counts down to the next look, and looks at once when the device says that its network is back. A plain request is no way to find out whether the server is there, as it can go down the same dead wire.

### Nothing is won by going

`shortcuts.rt` lists every way in which one player can change their place, form, air, bites, or finds without walking, and its tests try each of them on every far world, as a hiker and as a snake, and 64 random mixtures. Whoever adds a way adds it there.

| Way | What becomes of the run |
| --- | --- |
| Reload, lost connection, second window | The same place, air, bites, nerve, and finds |
| A page that comes back by itself, after a press on another one | Nothing. The other one plays on |
| Silent connection, or a page without a picture | The same, and the second one for a minute at most |
| Reload as another form, then as the first one, or the button | The first one is where it was. The other one began in the valley |
| `Leave game` | In the valley it ends the run, with the best of the finds. A far trip waits |
| Server stop or crash | The same place, bites, nerve, and finds. Only whoever was being carried gets the air for the way home |
| Away for more than ten minutes | Home, with the best of the finds. The others lie where they fell |
| No air left | The same |
| A ring, the Outfitter, a rope to a guide, the finish | Nothing, unless they stand there |
| Another form by a camp | In place, and each form keeps what is its own |
| A drill in between | The run waits, as for another form |
| A tank left and taken back | No more air than there was |
| A medicine and a reload | One is used up for one bite, or none for none |
| A creature that carries them | They breathe on the way, there or not, and after a minute it goes on without whoever is away |
| A scene that carries them, or gives something | It goes on once, and only while they are there. What it gives comes once, however often they drop out of it (`moments.rt`) |
| A great event | What they caught is theirs on the next connection, also after a stop, and it is won once (`wonders.rt`, `omen_kept.rt`) |

`server/tests/restart.mjs` tries it with real sockets. To see it, put a small proxy between the page and a practice server, and let it drop everything without closing anything.

## Players together

**Guides and guests** are in `guests.rt`. Somebody who has been to the end can take one new hiker through any ring but the last.

- The guest ties on (F, or the button), because nobody goes anywhere that they did not ask to go. The guide picks the stone. Everybody at the ring sees each guide there, and which of them has a guest already.
- The rope reaches 8 meters from the ring. When it comes off, both are told. A guide who would then leave alone is asked first: by the counter if it is open (`alone` in `setOut`), and by the ring if not.
- A rope waits two minutes for whoever reloads the page or loses the connection, and for both through a stop of the server (`ropes` in the store, by account). When both are back at the ring, they are on it again. Whoever pressed the button to leave is not waited for. After the two minutes it comes off, and both hear so: whoever is there at once, and whoever is not when they come back (`let_ropes_go`).
- When a guide goes home, goes on, runs out of air, or drops out, their guest hears of it, and how to get home alone (`part_ways`).
- The Outfitter packs for a guest, who cannot know where the guide will go: what the advice for that world says, and never a third tank.
- A guest gets home as everybody does, but no way back. Their visit counts under `guested` and not under `visits`, so no shortcut opens, and there is no pay for first steps. They cannot take a tonic's ingredient from there.
- The last ring refuses a guest, even one with the vial in hand, and a guide with somebody on the rope. In place of its stone, their list says so.
- Both are paid when the guest is home and the guide is still playing, if it was a walk together, with the guide within 25 meters for at least half of it. A walk is a minute or more on the watch, in any air, and 40 meters away (see the longest time out), or three things that the guide has shown. A guest has been shown whatever they meet or come to for the first time while the guide is beside them. The most for one day is five times each, and twice for the same two people. If there is no pay, both are told why.
- Until they have guided somebody, the journal's next step tells a hiker who has been to the end that they can.

To try it, make somebody who has been to the end: `node server/tests/finished.mjs FOLDER` plays the whole journey by the game's own rules, and saves it for a practice server. Everybody else's records in that folder stay as they are. The file says how.

**Sharing air** is in `hose.rt`, and drawn by `src/client/hose.ts`. It comes off by itself as soon as one of the two is too far away, bitten three times, a snake, or on no trip. `leave` takes it off before a player is gone, so that the giver is thanked all the same.

**What players leave** for each other is in `pack.rt`. Where it may stand is in `setdown.rt`: on the ground in front of them, never at a camp. `src/client/left.ts` draws it, and `settle.ts` shows somebody putting it down. The thanks for it are in `thanks.rt`. They wait in the store until whoever left it comes back.

**Where people come out:** `room_for` in `trip.rt` gives everybody who comes through a ring, or who is brought to a camp or home to the valley, a place of their own on the free side of the ring. What stands on the other side is solid: `camps.rt` has the tent, the crate, the lamp and the fire of every camp, and its tests walk from there to the ring. The snow house on Thaw stands only as long as the snow. Whoever moves a tent in a painter moves it in that file too.

**Two hikers never stand on one spot.** Whoever walks goes round the other, and whoever walks right up to somebody stops in front of them: `crowd.rt`. Where there is no room for that, as in a mine or between the stones of a ring, they squeeze past after a moment.

**How many are there:** each stone shows how many people are on its world. Nothing says who.

**The longest time out** is in `longest.rt`: seconds on two tanks between one breath of free air and the next, and then home through a ring. Clear air is free as well, but it is no camp, so on Plume the watch waits above the fog, and goes on when the hiker is back in it. A source on the world is fair. An extra tank, a tank from somebody else, and a snake for company are not, so anything new that gives a hiker air from another player calls `lend_air` and not `fill`. The watch runs while a hiker gets somewhere, over new ground or old. A point trails behind them as if on a leash of 14 meters, and to pull it along is getting somewhere: `pull` in `longest.rt`. So any walk counts, and pacing, circling a tent, or sitting in a chair does not. After two minutes without a pull it stops, and each meter gives six of those seconds back, so a good look costs nothing. Whoever never got 40 meters from where they left the free air was on the doorstep. That time counts neither for the board nor as a walk with a guide, and if it was a minute or more, they are told. Whoever comes back to free air begins anew. The gauge carries the time as `out`, and in `waits` why it stands still or does not count. The panel shows the time while it goes on, and the journal says why it does not. The boards are in the journal under Camp, with the names that players have chosen, like the other boards.
