# Faults and shared rules

Do these first. Every world uses them.

## Faults found by playing

| | What | It passes when | State | Proof |
|---|---|---|---|---|
| F-1 | **Vesper is never dark.** In `src/client/worlds/vesper/index.ts`, `light` takes the larger of the sun's height and `dawn`, which is 0 when no ending plays. So the light never falls below dusk | The Long Dark is black with stars, 540 meters east, at every hour. A browser test checks the light at five distances and three hours | pass | Walked from camp to 6536,59 and took a picture about every 15 m to 390 m: the light falls with no step. At 540 m the sky is black with stars at 0, 0.25, 0.5 and 0.75 (mean 0.1 of 255). F-1-r-walk.png, F-1-r-dark.png; test/vesper-light.test.mjs 4 of 4  |
| F-2 | **Great events of the valley are announced on other worlds**, such as the Ghost Stag | Nobody on a far world is told of an event they cannot reach. Each world may have events of its own | built | test nobody_is_told_of_an_event_they_cannot_reach (wonders.rt), eight worlds and every event  |
| F-3 | **Valley requests count and cheer on other worlds.** "Nobody has checked the paths since the rain" was answered by walking on Vesper | A request belongs to a world. On a far world, only its own are shown and counted | todo | |
| F-4 | **A banner covered the screen while air was running out** | While air is below the mark, or a snake is near, nothing covers the middle of the screen. Messages wait | built | proof/F-4-390x844-snake.png, F-4-1000x625-air.png, server/tests/screen.mjs, src/client/calm.ts  |
| F-5 | **The panel is crowded on far worlds.** Points, total, rank, nerve, four requests, and a tip leave little to see | On a far world it shows the place, bites, and the pack. The rest is in the journal. At 1000 by 625, panels cover less than a sixth of the screen | built | proof/F-5-1000x625.png, server/tests/screen.mjs measures 16.5%, src/client/far-panel.ts  |
| F-6 | **The tip "Look for glints" stays up on every world until it is closed** | A tip goes by itself, is shown once in a player's life, and is about the world they are in | todo | |
| F-7 | **"Satchel" is still said** in the panel, tips, How to play, and banners | No player reads the word. A test reads every string | built | test/words.test.mjs reads every string of server and page; pack or finds is said everywhere  |
| F-8 | **The Sunstair looks like a dirt mound** | See VE-13 | todo | |
| F-9 | **Endings and secrets are told and not shown.** Of 131 moments, 23 have a scene. Plume's ending says you rise, and you stand still | A test lists every moment whose words describe something happening and that has no scene. The list is empty | todo | |
| F-10 | **A tonic's side effect is only a sentence** | Each is drawn on the hiker for ten seconds, and others see it, as its world's page says | todo | |
| F-11 | **The valley's day divides evenly into 24 hours**, so somebody who plays at seven each evening always finds the same light | The day has a length that does not divide a day, and recorded sessions are made again on purpose, with the reason written down | pass | Measured on the server: half a valley day is 870,650 ms, so a day is 29 min 1.3 s, and 24 hours is 49.62 of them. Test no_year_divides_a_day_and_no_two_are_alike ok; the four recorded sessions replay the same; the reason is in 53e221b  |
| F-12 | **The automatic rollback in `deploy/update.sh` would lose new records** | An old server keeps what it does not know, or the rollback refuses and says why. A test goes forward, back, and forward, and loses nothing. Do not run it on the live server | built | server/tests/rollback.mjs runs the real deploy/update.sh forward, back, and forward (it fails on the build before the fix), legend.rt going_back_a_release_and_forward_again_loses_nothing, store.rt what_a_newer_server_wrote_is_kept, and the last release's page with a new profile: lasting-old1.png  |
| F-13 | **Umbra's Concert Ground, Thaw's Blue Stair, and Umbra's shards are plain**: black holes, white lines on blue, and flat blades | See UM-17, TH-13, and UM-15 | todo | |
| F-14 | **All six finds of the twins lie on Hither** | Three lie on each | built | F-14-yon.png, F-14-yon-salt.png, test three_finds_lie_on_each_world_and_they_are_one_collection, test a_find_that_moved_to_another_world_is_still_found; the sundial was picked up at 21500, 18  |
| F-15 | **Tonics' side effects differ from the plan** | They are the ones on each world's page | todo | |
| F-16 | **Giant snakes never finish their coil.** From a size of 2.2 the body runs out of the coil, which keeps the width of a usual snake, so the head and rattle are hard to see. This touches VE-43, UM-43, and TW-42 | Every size up to 4.6 lies in a whole coil, with its head and rattle plain, and a test checks it at each size | todo | |
| F-17 | **The small sail that a player can find still uses the old flat leaf** (`sailscrap` in `src/client/events/finds.ts`) | It looks like the sails of Sail Wood, at home too | todo | |
| F-18 | **The valley's mouse is a very rough model close up** | It passes the art standard for creatures from two meters | todo | |
| F-19 | **Each trip to a far world and back leaves about 12 small pictures in memory,** probably those of the hikers' skeletons | Ten trips there and back end with the pictures that one trip ends with, and a test with hikers in it checks this | todo | |
| F-20 | **The Cedar Run sign reads backwards from behind** | No sign in any world can be seen with its words backwards | todo | |
| F-21 | **You can walk off the west edge of Vesper into an empty green plain,** with no ring, no air gauge, and no way out but leaving the game | A test walks over every edge of every world, and nobody leaves it. In play, each end of a world stops you and looks like an end | todo | |
| F-22 | **On Vesper with a find, the journal says to carry it to a cabin, and the panel says to carry it home** | Both say the same, and it is true for the world you are on | todo | |
| F-23 | **Behind the Outfitter's stall there is a flat green void** | From behind the stall, in every direction, there is ground, forest, or sky | todo | |
| F-24 | **"Nobody has ever understood the The robot before"** | A test puts every name into every sentence that uses names, and none says "the The" | todo | |

## Rules that did not exist

| | What | It passes when | State | Proof |
|---|---|---|---|---|
| S-1 | **Height and gravity** | As [the finish line](../finish-line.md#height-and-gravity) says. A test for each world. A jump on Plume is plainly higher and slower than at home | built | S-1-valley.png S-1-plume.png: a second player films the same jump at home and on Plume (0.7 s, 1.4 s); tests in height.rt  |
| S-2 | **Gliding**, with leaves, columns, launches, and landings | As written there. A reviewer crosses Plume from Topmost to camp without touching the ground, by keys and by touch | todo | |
| S-3 | **Walking with a creature** | One button starts it, a step ends it. Works for Pacers, Drifters, Haulers, and Tappers | built | tests game-rides-tests; proof/S-3-pacer*.png, S-3-drifter*.png, S-3-hauler*.png, S-3-tapper*.png (keys, touch, friend lost, step out, dark, gray and still), S-3-out-of-air.png  |
| S-4 | **Things that last** | Planted, built, and left things are kept through a restart of the server, grow by age, and are limited | todo | |
| S-5 | **Sharing air by hose** | Two players, one button, a hose both can see, and the daily limit on pay | built | tests game-hose-tests (daily limit, fall, ring, snake); proof/S-5-hose.png, S-5-hose-close.png, S-5-phone.png, S-5-hose-dark.png, S-5-hose-dark-phone-gray.png, S-5-step-away.png  |
| S-6 | **Leaving a tank, and finding one** | A stranger can take it, and its owner is told, kindly | built | tests game-thanks-tests; proof/S-6-left.png, S-6-left-dark.png, S-6-stranger-phone.png, S-6-medicine.png, S-6-bag-phone.png, S-6-thanks.png (owner back after a server restart)  |
| S-7 | **Echoes, whispers, and lamps** | From the set of phrases only. A test shows nothing typed can get through | todo | |
| S-8 | **A practice clock** | A practice server can start at any moment of any world's year. It cannot be set on the live one | pass | Own servers started with TRAIL_AT at plume 0.6, umbra 0.31 and valley 0.5, and the phase on Plume and Umbra fits the seconds since; clock moved vesper, umbra and valley. Refused by a local live server and by RATTLE_ENV=production. A bad world or share is refused with a clear line. Both clock.rt tests ok  |
| S-9 | **Scenes with steps** | A scene can have several steps, move many snakes, lift a hiker, and light the land, and every ending uses it | todo | |
| S-10 | **Surface pictures by world** | Loaded on the way there, let go afterward, and never more than one far world's in memory on a phone | pass | Phone, real play: 186 MB in the valley, 251 on Vesper, 186 home and away from the ring, and the same the second time. Vesper, home, straight on to Umbra: 179 MB, so only one is held. Held while standing at the ring, let go on leaving it. test/surfaces.test.mjs 4 of 4  |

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
| J-1 | **One book.** The snake field guide is part of the journal | All seven sections in [stories](../stories.md#the-journal) are there | built | One book, nine tabs: Today, the seven sections of the plan, and Camp; the snake field guide is in it. Pictures: proof/J-1-sections.png (1440x900), proof/J-1-new-player.png (390x844). How it works: docs/architecture/journal.md  |
| J-2 | **The star map** | Turn it, move in on a planet, and see its suns, moons, and year moving. Works by touch and by keys. Shown when choosing a world at the ring | built | Turned, moved in on, and wound through a year by keys (proof/J-2-keys.png) and by touch, with the stones at the ring, the map, and the Outfitter after it (proof/J-2-touch.png). True to the clocks: test/sky.test.mjs, and a_body_is_where_the_page_draws_it and the_sky_agrees_with_every_world in book.rt  |
| J-3 | **A page for each planet** | The seven parts in [stories](../stories.md#a-planets-page) | built | All seven parts, for eight worlds: proof/J-3-planets.png. Words in worlds/NAME/pages.rt; tests the_words_keep_to_the_rules and a_new_player_is_sent_nothing_that_they_have_not_found  |
| J-4 | **A page for each creature** | Three steps, each earned by playing. Not met yet is an empty outline | built | A new player learned the pines on foot, through all three steps: proof/J-4-pine.png. Pencil, ink, color and empty outlines: proof/J-4-lives.png. Tests: somebody_who_stands_still_learns_too, every_life_has_three_steps_and_leans_on_somebody_real. 15 lives have words and wait for their world's model (NOT_THERE_YET in book.rt)  |
| J-5 | **A page for each snake you own** | It turns slowly. Its worlds, its true life story, and its one wobbly note | built | J-5-own-snake.png (its life from what it had really just done: bit its first hiker, ended a crossing, rattled once), J-5-turns.png, J-5-as-it-was-in-the-heat.png, J-5-as-it-was-in-the-cold.png, J-5-keys-finger-reduced.png (arrow keys, a finger on a phone, still with reduced motion). Tests in story.rt  |
| J-6 | **The wobbly notes answer what you do** | At least twelve different ones, each caused by something real, such as three bites from one snake | built | 24 notes in one table (ANSWERS in margins.rt). Twelve different ones earned by playing: he started it (three bites from one snake: J-6-he-started-it.png), stood still, bit, missed five times, became a snake (J-6-four-notes.png), pale, dark, two at once, out of air, spilled, five close calls, a find at night. test/margins.test.mjs: each cause is said by a rule. Tests in margins.rt  |
| J-7 | **First to find it** | The first player's username on a creature's page, if they agree | built | Played by two: a phone player understood the pines first, was asked once on Today (J-7-asked.png), said yes with two quick taps, the other player read the name (J-7-name-for-everybody.png), both again after a restart of the server; then taken off (J-7-taken-off.png) and the other reads: would rather not say who. Tests in firsts.rt  |
| J-8 | **The reader's page**: "You looked behind the curtain" | Opens with the first secret that begins in the code | todo | |
| J-9 | **Pages on the website** for each world and creature that players have found | Made on the server. No secrets, no endings. Works without a script | built | J-9-front.png, J-9-world.png, J-9-life.png, J-9-phone.png, J-9-missing.png. Played with fresh data: walked up to a pine, and /journal/valley/pine went from 404 to a page. All links in the sitemap and all 36 pictures answer 200; not found, the hall and WORLDS off answer 404. No script on the pages. Tests: website-tests, test/website.test.mjs. docs/architecture/website.md  |
| J-10 | **Look at something, and its name appears** with one line | On every world, for every creature, plant, and place | todo | |
| J-11 | **Always one next step** | For a player at every stage, from new to finished. A test walks through all of them | built | there_is_always_one_next_step_from_new_to_finished, without_the_far_worlds_there_is_an_end_too and any_order_leads_somewhere in next.rt. On the page: proof/J-11-new.png and proof/J-11-finished.png  |

## Players together

| | What | It passes when | State | Proof |
|---|---|---|---|---|
| P-1 | **Guides and guests** | A player who has finished can bring a new hiker. A guest earns no way back, and cannot go through the last ring. Both are paid, with a daily limit | built | guests.rt, 6 tests: two people at the ring, F and then the stone's number; no way back for a guest, the last ring refuses, both paid with a limit for each day; played by keys and by touch. P-1-rope.png P-1-guide.png P-1-there.png P-1-home.png  |
| P-2 | **How many are on each world** | Shown at the ring, by world and never by name | built | each stone says how many people are on its world; guests.rt test a_ring_says_how_many_are_on_each_world_and_never_who. P-2-ring.png  |
| P-3 | **Great events on far worlds** | At least one of its own for each world, one at a time in the whole game, where people are | built | P-3-vesper.png P-3-plume.png P-3-thaw.png P-3-umbra.png P-3-hither.png P-3-yon.png P-3-hall.png, tests in wonders.rt and test/omens.test.mjs  |
| P-4 | **A board for each world** | The longest time out on two tanks, and home again | built | longest.rt, 5 tests, one of them through a restart; played with two hikers, and the time was still there after I restarted the server. P-4-out.png P-4-board.png  |
| P-5 | **Visiting snakes change shade** | Paler in heat and darker in cold, slowly, with every trait still showing | built | In play, darkest place, no lamp: P-5-dark-in-play.png (5 m), P-5-dark-in-play-near.png, P-5-rattles-in-the-dark.wav (bursts above 3 kHz 15 dB over the wind) and A rattle nearby in words. Slowly: P-5-arriving.png, P-5-a-minute-later.png. Side by side: P-5-six-in-the-heat.png, P-5-six-in-the-cold.png, P-5-six-in-an-eclipse.png, P-5-six-outside-the-lamp.png (tools/stage/snakes.mjs). Tests: shade.rt, test/shade.test.mjs  |
| P-6 | **Wild snakes make room** | As snake players arrive, fewer stir. None in sight ever vanishes | built | P-6-one-in-sight-stays.png: a hiker watched one native of Vesper while six snake players came (0 to 6 playing), and it stayed; all six were told that a local moved over. Tests in room.rt: fewer stir as guests come and they return after, none in sight goes or appears, an empty den shows and bites nobody  |
| P-7 | **50 players over all worlds** | As quick as `main`, measured side by side | todo | |
