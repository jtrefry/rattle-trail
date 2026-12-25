# Faults and shared rules

Do these first. Every world uses them.

## Faults found by playing

| | What | It passes when | State | Proof |
|---|---|---|---|---|
| F-1 | **Vesper is never dark.** In `src/client/worlds/vesper/index.ts`, `light` takes the larger of the sun's height and `dawn`, which is 0 when no ending plays. So the light never falls below dusk | The Long Dark is black with stars, 540 meters east, at every hour. A browser test checks the light at five distances and three hours | todo | |
| F-2 | **Great events of the valley are announced on other worlds**, such as the Ghost Stag | Nobody on a far world is told of an event they cannot reach. Each world may have events of its own | todo | |
| F-3 | **Valley requests count and cheer on other worlds.** "Nobody has checked the paths since the rain" was answered by walking on Vesper | A request belongs to a world. On a far world, only its own are shown and counted | todo | |
| F-4 | **A banner covered the screen while air was running out** | While air is below the mark, or a snake is near, nothing covers the middle of the screen. Messages wait | todo | |
| F-5 | **The panel is crowded on far worlds.** Points, total, rank, nerve, four requests, and a tip leave little to see | On a far world it shows the place, bites, and the pack. The rest is in the journal. At 1000 by 625, panels cover less than a sixth of the screen | todo | |
| F-6 | **The tip "Look for glints" stays up on every world until it is closed** | A tip goes by itself, is shown once in a player's life, and is about the world they are in | todo | |
| F-7 | **"Satchel" is still said** in the panel, tips, How to play, and banners | No player reads the word. A test reads every string | todo | |
| F-8 | **The Sunstair looks like a dirt mound** | See VE-13 | todo | |
| F-9 | **Endings and secrets are told and not shown.** Of 131 moments, 23 have a scene. Plume's ending says you rise, and you stand still | A test lists every moment whose words describe something happening and that has no scene. The list is empty | todo | |
| F-10 | **A tonic's side effect is only a sentence** | Each is drawn on the hiker for ten seconds, and others see it, as its world's page says | todo | |
| F-11 | **The valley's day divides evenly into 24 hours**, so somebody who plays at seven each evening always finds the same light | The day has a length that does not divide a day, and recorded sessions are made again on purpose, with the reason written down | todo | |
| F-12 | **The automatic rollback in `deploy/update.sh` would lose new records** | An old server keeps what it does not know, or the rollback refuses and says why. A test goes forward, back, and forward, and loses nothing. Do not run it on the live server | todo | |
| F-13 | **Umbra's Concert Ground, Thaw's Blue Stair, and Umbra's shards are plain**: black holes, white lines on blue, and flat blades | See UM-17, TH-13, and UM-15 | todo | |
| F-14 | **All six finds of the twins lie on Hither** | Three lie on each | todo | |
| F-15 | **Tonics' side effects differ from the plan** | They are the ones on each world's page | todo | |

## Rules that did not exist

| | What | It passes when | State | Proof |
|---|---|---|---|---|
| S-1 | **Height and gravity** | As [the finish line](../finish-line.md#height-and-gravity) says. A test for each world. A jump on Plume is plainly higher and slower than at home | todo | |
| S-2 | **Gliding**, with leaves, columns, launches, and landings | As written there. A reviewer crosses Plume from Topmost to camp without touching the ground, by keys and by touch | todo | |
| S-3 | **Walking with a creature** | One button starts it, a step ends it. Works for Pacers, Drifters, Haulers, and Tappers | todo | |
| S-4 | **Things that last** | Planted, built, and left things are kept through a restart of the server, grow by age, and are limited | todo | |
| S-5 | **Sharing air by hose** | Two players, one button, a hose both can see, and the daily limit on pay | todo | |
| S-6 | **Leaving a tank, and finding one** | A stranger can take it, and its owner is told, kindly | todo | |
| S-7 | **Echoes, whispers, and lamps** | From the set of phrases only. A test shows nothing typed can get through | todo | |
| S-8 | **A practice clock** | A practice server can start at any moment of any world's year. It cannot be set on the live one | todo | |
| S-9 | **Scenes with steps** | A scene can have several steps, move many snakes, lift a hiker, and light the land, and every ending uses it | todo | |
| S-10 | **Surface pictures by world** | Loaded on the way there, let go afterward, and never more than one far world's in memory on a phone | todo | |

## The kit

| | What | It passes when | State | Proof |
|---|---|---|---|---|
| K-1 | **All ten items** in [the universe](../universe.md#the-kit), each with its slots and a real use | Mask, tank, canteen, coat, sunshade, lamp, rope, medicine case, sample jar, and three finds to a slot. Each is drawn on the hiker | todo | |
| K-2 | **The sunshade** | Gives shade in the west and in a flare, covers a friend, and can blow away | todo | |
| K-3 | **The rope** | Goes up or down a ledge that nobody can climb, and pulls up another hiker | todo | |
| K-4 | **The lamp** | Lights the dark, warms a little, and puts out what is shy of light | todo | |
| K-5 | **The sample jar** | Ingredients that live or glow need it | todo | |
| K-6 | **Pack in one tap** | The last kit for each world comes back. The first trip comes packed | todo | |
| K-7 | **What others packed** | The Outfitter by the ring shows the last hikers' kits for that world, and how they got on | todo | |
| K-8 | **Nicer versions for amber** | At least one for each item. None adds air | todo | |
| K-9 | **Four medicines** | Each trouble happens, can be seen on the hiker, and is cured by its medicine and by its free way. Treating a friend is faster | todo | |

## The journal and the website

| | What | It passes when | State | Proof |
|---|---|---|---|---|
| J-1 | **One book.** The snake field guide is part of the journal | All seven sections in [stories](../stories.md#the-journal) are there | todo | |
| J-2 | **The star map** | Turn it, move in on a planet, and see its suns, moons, and year moving. Works by touch and by keys. Shown when choosing a world at the ring | todo | |
| J-3 | **A page for each planet** | The seven parts in [stories](../stories.md#a-planets-page) | todo | |
| J-4 | **A page for each creature** | Three steps, each earned by playing. Not met yet is an empty outline | todo | |
| J-5 | **A page for each snake you own** | It turns slowly. Its worlds, its true life story, and its one wobbly note | todo | |
| J-6 | **The wobbly notes answer what you do** | At least twelve different ones, each caused by something real, such as three bites from one snake | todo | |
| J-7 | **First to find it** | The first player's username on a creature's page, if they agree | todo | |
| J-8 | **The reader's page**: "You looked behind the curtain" | Opens with the first secret that begins in the code | todo | |
| J-9 | **Pages on the website** for each world and creature that players have found | Made on the server. No secrets, no endings. Works without a script | todo | |
| J-10 | **Look at something, and its name appears** with one line | On every world, for every creature, plant, and place | todo | |
| J-11 | **Always one next step** | For a player at every stage, from new to finished. A test walks through all of them | todo | |

## Players together

| | What | It passes when | State | Proof |
|---|---|---|---|---|
| P-1 | **Guides and guests** | A player who has finished can bring a new hiker. A guest earns no way back, and cannot go through the last ring. Both are paid, with a daily limit | todo | |
| P-2 | **How many are on each world** | Shown at the ring, by world and never by name | todo | |
| P-3 | **Great events on far worlds** | At least one of its own for each world, one at a time in the whole game, where people are | todo | |
| P-4 | **A board for each world** | The longest time out on two tanks, and home again | todo | |
| P-5 | **Visiting snakes change shade** | Paler in heat and darker in cold, slowly, with every trait still showing | todo | |
| P-6 | **Wild snakes make room** | As snake players arrive, fewer stir. None in sight ever vanishes | todo | |
| P-7 | **50 players over all worlds** | As quick as `main`, measured side by side | todo | |
