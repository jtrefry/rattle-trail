# Vesper

The plan is [Vesper](../vesper.md). This world sets the standard for the others.

## The one difference

| | What | It passes when | State | Proof |
|---|---|---|---|---|
| VE-1 | **The light line** | From one spot at the camp, a strip over 25 minutes shows it sweep east and back. Shadows, colors, and animals change as it passes | built | proof/VE-1-north.png: 26 pictures in 25 real minutes from one spot at the camp, looking north: dusk, day, flash, colors, dusk, night with the play on the tent, dusk. VE-1-strip.png: the same toward the east. Code: vesper/light.ts, dusk.ts  |
| VE-2 | **Noon in the west, midnight in the east** | A strip of eight pictures from the Furnace Gate to the Long Dark goes from white heat to black sky, with no step | built | Landed eeeaf8d7. Eight pictures from the Furnace Gate to the Long Dark, white heat to black sky and no step: proof/VE-2-gate-to-long-dark.png. The same as a unit test: sky, ground and stars are asked every few meters all the way round the world, and no number may jump (test/vesper-light.test.mjs).  |
| VE-3 | **What light does** | Ice melts, streams run, frost flowers open, and night animals run for the dark | built | proof/VE-3-river.png: frost flowers open one after another, mist runs with the edge, the ice of the river goes. VE-3-skitters.png: who runs ahead of the light into the dark. VE-5-thaw.png: the river breaks up under somebody. Code: flowers.ts, dusk.ts, water.ts  |
| VE-4 | **What dark does** | Pools freeze into bridges, desert flowers open, and glowing things wake | built | proof/VE-4-tarn.png: the tarn freezes, a night flower opens, small caps and Embers wake. VE-4-bridge.png and VE-4-bell.png: by keys over the new ice to the bell on its stone, and a breath from it. VE-88-end.png: night flowers in the west  |
| VE-5 | **The river that freezes and thaws** | A stream, then a road, then a stream. There is always another way round, by test | built | proof/VE-5-road.png (phone, by touch), VE-5-ice.png, VE-5-thaw.png. The gauge says how long the ice holds. Tests in server/src/game/worlds/vesper/river.rt and homeward.rt: there is always another way round, and nobody is cut off  |
| VE-6 | **The flare** | As [the finish line](../finish-line.md#the-flare-on-vesper) says: signs, white, burns, and two minutes of color over the whole sky | todo | |
| VE-7 | **The wind** | Always from cold to hot. Dust, leaves, and kites show it everywhere, and it can be heard | built | proof/VE-7-wind.png: sand and leaves run from cold to hot, kites hang the same way. VE-7-wind.wav: it can be heard. By day warm, in the dark faint (VE-1-north.png is from before that last change). Code: windblown.ts, wind.ts  |
| VE-8 | **Air in the bells** | They swell, glow, and chime as the line passes. Cupping one is an act you see. An empty one looks empty | built | proof/VE-17-cross.png: they swell and glow as the light passes. VE-8-touch.png, VE-8-cup.png, VE-8-cup-seen.png: somebody bends down to one, its light goes, and it sinks, also as a second player sees it. VE-8-cup.wav. Code: bells.ts, cups.ts, cupped.rt  |
| VE-9 | **Heat and cold** | Shimmer and glare in the west. Breath and frost on the mask in the east. A canteen or a coat answers it | built | Hot half landed 3b12a35b, cold half eeeaf8d7 (east). Each played at one spot and hour, without and with the thing that answers it. West (5690,30): glare round the sun, trembling air, air twice as fast and a burn after about 15 s without a canteen: proof/VE-9-west-bare.png, -bare-one; with one none of it after 32 s: VE-9-west-canteen.png, -canteen-one. East (6240,20): frost from the corners of the mask, breath that fogs it, and a chill without a coat: VE-9-west-cold-bare-early.png, -cold-bare-eyes-one; with one a clear mask and no chill after 50 s: VE-9-west-cold-coat.png, -cold-coat-eyes-one  |

## Places

| | What | It passes when | State | Proof |
|---|---|---|---|---|
| VE-11 | **Base Camp** | Ring, free air, kettle, tent, the Regular's deckchair, and a board where hikers leave marks | built | proof/VE-11-camp.png, VE-11-phone.png, VE-11-tea.png, VE-11-tea-seen.png: ring, free air, kettle that boils for everybody, tent with a play on it, deckchair, board. Walked by keys straight at the ring, the kettle and the board; the corner at 6003.9,-3.4 is open, and a test in camps.rt walks to all of them from every side  |
| VE-12 | **Sail Wood** | A black wall from one side, and bare silver poles from the other | built | VE-12-hills-before-after.png, VE-12-far-west-before-after.png, tests haze.test and vesper-light.test  |
| VE-13 | **The Sunstair** | A tower of rock at least 20 meters high, seen from the camp, with steps too even to be natural. You climb it step by step, and see more of the sun with each | built | Landed 2e088f82, 3b12a35b. A tower with ninety steps of 30 cm in nine great steps, its top 27 m up, climbed on foot in play. Beside each great step a sun is cut that shows how much of it is seen from there. From the camp by day, at the line and in the dark, from the foot, on the way, and from the top: proof/VE-13-west*.png  |
| VE-14 | **Glass Flats** | Green glass that light passes through. It rings underfoot, and bright spots of focused light creep across it | built | Landed 3b12a35b. Green glass 43 m from middle to edge, with three waves about to break and splinters round the rim, all lit from behind. Each step rings and sends a ring over the floor, bright pools creep over it, and a kettle there boils in one of them. proof/VE-14-west.png, -in, -low, -kettle, -walk, -phone (60 calls, 58,000 triangles), sound in west-glass.wav  |
| VE-15 | **Furnace Gate** | Two red pillars, and beyond them only light | todo | |
| VE-16 | **Where the River Ends** | The river gets thinner and stops, and everything thirsty stands round the last pool | built | proof/VE-16-queue.png, VE-16-turn.png, VE-16-drink.png: wait in line, be let by, drink. VE-16-rude-phone.png: not waiting. Code: queue.rt with 6 tests, pool.ts  |
| VE-17 | **Bell Hollow** | Hundreds of bells in a bowl of rock. As the line crosses they open and chime from one end to the other | built | proof/VE-17-cross.png and VE-17-cross-phone.png: they open from one end to the other. VE-17-chimes.wav. VE-17-inside.png: in the middle of them. 460 places for bells. Code: hollow.rt, hollow.ts, chimes.ts  |
| VE-18 | **Frost Orchard** | Ice trees grown by the wind, clear enough to see through, a little different each time | built | Landed eeeaf8d7, 766da86c. Ice trees that lean away from the wind, clear enough to see through, gone when the light has run them down and grown again a little otherwise: proof/VE-18-three-swings.png, VE-18-orchard.png, four directions in VE-20-four-directions-of-three-places.png. On a phone with two hikers there: 117 calls, 146,000 triangles.  |
| VE-19 | **Listening Ice** | A lake as clear as a window, with something moving below | built | Landed eeeaf8d7, 766da86c. A black, clear lake with cracks and columns of bubbles, lights that swim below, and the stars and a flare on it: proof/VE-19-on-the-ice.png, VE-19-ear-to-the-ice.png, VE-19-under-the-colors-of-a-flare.png (a phone). On a phone with two hikers: 64 calls, 70,000 triangles.  |
| VE-20 | **The Long Dark** | No sun. More stars than anywhere, and everything alive makes its own light | built | Landed eeeaf8d7, 766da86c. No sun, all of the Milky Way, lanterns that turn to whoever walks by, moss that lights up under each step and runs on from cushion to cushion, crumbs of light that fall, and the second ring with twelve stones that ring and light up: proof/VE-20-moss-and-stone.png, VE-20-second-ring.png, VE-20-four-directions-of-three-places.png. On a phone in the ring: 83 calls, 91,000 triangles.  |

## Living things

| | What | It passes when | State | Proof |
|---|---|---|---|---|
| VE-31 | **Pacers** | Six legs that walk properly, as big as a barn. Walk under one: shade, warmth, and out of the wind. They graze on bells | built | played: walked under one alone and with a friend, on keys and by touch with reduced motion; air does not run faster, Shade and warmth named, grazing watched. proof/VE-31-under-a-pacer.png VE-31-two-under-one-pacer.png VE-31-grazes-on-a-bell.png; tests vesper::pacers, vesper::friends  |
| VE-32 | **Mooring kites** | Hang in the wind on a thread. All fold at once, half a minute before a flare | built | played on keys and on a phone with reduced motion, a friend beside: they hang in the wind on a thread, a hand on it tells how long until the flare, all fold at once about 30 s before it. proof/VE-32-kites-fold-half-a-minute-before-a-flare.png VE-32-hand-on-the-thread-on-a-phone.png VE-32-a-friend-at-the-thread.png; tests vesper::kites  |
| VE-33 | **Shadelings** | Race from shadow to shadow. One moves into your shadow, comes with you, and points at things | built | played: moves in after 4 s of keeping still in the light, points, runs ahead and sits down beside what it means, leaves before a flare; also on a phone and in the shadow of a friend. proof/VE-33-moves-into-your-shadow.png VE-33-runs-ahead-to-what-it-means.png; tests vesper::friends  |
| VE-34 | **Embers** | Settle on you like a coat if you stand still, and warm you. Run, and they leave | built | played: a coat after keeping still, warm in the cold, gone after running; a friend has one too and both see both. proof/VE-34-embers-settle-like-a-coat.png VE-31-two-under-one-pacer.png; tests vesper::friends  |
| VE-35 | **Mirror beetles** | Flash in the sun. Following the flashes leads to water | built | played: flashes seen from 25 to 100 m and followed to the tarn, drinking with them on keys, by touch and beside a friend, who sees it. proof/VE-35-drink-with-the-beetles.png VE-35-on-a-phone-with-reduced-motion.png VE-35-a-friend-sees-it-too.png; tests vesper::beetles, test/beetles.test.mjs  |
| VE-36 | **Under-ice singers** | Heard, and never quite seen. They go quiet when something heavy walks above | built | Landed eeeaf8d7. Three voices that answer each other, and only a row of lights under the ice, never a body. Recorded in the game: -19 dB while somebody stands still, -31 dB after a few steps, -16 dB for somebody who crouches, and then they come nearer. proof/VE-36-singers-loud.wav, -hushed.wav, -near.wav. A server rule and its test in worlds/vesper/ice.rt. The same for a heavy snake.  |
| VE-37 | **How they fit** | The web on the plan's page can be watched happening: bells, Pacers, Shadelings, and Embers | built | watched: the Pacer bites a bell, seeds hang there, small bells come up in its prints, Shadelings live in its shade, Embers follow its prints. proof/VE-37-embers-follow-the-prints.png VE-37-all-of-them-on-a-phone.png VE-31-grazes-on-a-bell.png  |

## Snakes

| | What | It passes when | State | Proof |
|---|---|---|---|---|
| VE-41 | **Sun-side snakes** | Slim and pale. They sidewind, with slanted tracks that stay in the sand. They wait in shade | todo | |
| VE-42 | **Dark-side snakes** | Thick. They hum before they are seen, and the frost round them is melted | todo | |
| VE-43 | **The giant** | 15 meters, by the warm rocks. It chases. In the cold it slows over minutes, front first, and once overtakes itself, stops, and pretends it meant to | todo | |
| VE-44 | **The Regular** | In a deckchair, facing the stars, with a whistle | todo | |

## Story: The Bet

| | What | It passes when | State | Proof |
|---|---|---|---|---|
| VE-51 | **The seats** | Rows of worn hollows, all facing west, with one saved by a pebble | todo | |
| VE-52 | **The leaf and the mitten** | Tied in a knot nobody can undo | todo | |
| VE-53 | **The scoreboard** | Cut into the Sunstair, with thousands of marks | built | Landed 2e088f82, 3b12a35b. Cut into the wall beside the seventh great step, SET 0, NOT YET 0, over tallies that go on along the whole stair: proof/VE-53-west.png, VE-53-west-says.png, VE-53-west-phone.png  |
| VE-54 | **The two asleep, back to back** | They breathe, their rattles touch, and they wake and pretend if you are loud | todo | |
| VE-55 | **The Regular's chair** | The whistle and the rule book can be seen under it | todo | |
| VE-56 | **The ending** | All five steps in [the finish line](../finish-line.md#the-endings-on-screen). It works for one player. With a player on every step, the second ring's rim shows its serial number, as E12 says | todo | |

## Secrets, by their names on the secrets page

| | What | It passes when | State | Proof |
|---|---|---|---|---|
| VE-61 | **E1** | A second chair is there, and later is not | todo | |
| VE-62 | **E2** | The shadow waves by itself, late, with the wrong hand | built | played on keys and on a phone with reduced motion: the shadow waves by itself, late, with the wrong hand; can be done again. proof/VE-62-the-shadow-waves-late-with-the-wrong-hand.png VE-62-on-a-phone-with-reduced-motion.png  |
| VE-63 | **E3** | The door is drawn in the shadow. You go down, and there is a lit room with a lamp and a note | built | VE-63-door.png, VE-63-door-open.png, VE-63-room.png, VE-63-two-below.png, VE-63-friend-on-a-phone.png  |
| VE-64 | **E4** | You tap a beat of up to eight. The eye comes up under the ice, looks, and adds a ninth | built | Landed eeeaf8d7. Played four times by the real button, on a computer, with less motion, and on a phone by touch: the beat grows from 4 to 8, something enormous goes by below, the eye comes up, looks, and adds a ninth. Who stands beside sees it too. proof/VE-64-the-ninth-beat.png, VE-64-beside-on-a-phone.png, VE-64-tapping.png.  |
| VE-65 | **E5** | All the ice trees chime and pour. The coat can be seen in the ice before | built | Landed eeeaf8d7, and the coat and the sky mended with 766da86c. The coat hangs in the ice before, the light comes, all the trees chime and pour, and the coat falls out. Played with two at once, on a computer with less motion and on a phone: proof/VE-65-played-less-motion.png, VE-65-played-beside-on-a-phone.png, close by VE-65-stage-coat-close.png.  |
| VE-66 | **E6** | Rows of kite shadows slide and drop a step. Touch one, and it begins again. At the end a kite comes down | built | played on keys and on a phone with reduced motion, alone and with a friend in the dance and beside it: rows drop a step every 5 s, a touch begins it again for all, at the end a thread and the landing; the whole walk to the Flats and the dance on the air of a canteen. proof/VE-66-rows-of-kite-shadows-on-the-glass-flats.png VE-66-the-first-landing-of-a-kite.png VE-66-on-a-phone-with-reduced-motion.png VE-66-a-friend-looks-on.png; tests vesper::kites, test/dance.test.mjs  |
| VE-67 | **E7** | You walk off the east edge and come over a rise to the Furnace Gate. The way home is shown before you commit | built | Landed eeeaf8d7, and an honest gauge with 766da86c. Walked in the game both ways round: the gauge says Straight on: 2:25 to full tanks from 45 m before the end, a rise, and a huge red sun comes up behind the Gate, and the walk home from there ended with air to spare. Whoever has too little air reads that it is too far, and the rise turns them along the edge. proof/VE-67-over-the-end.png, VE-67-the-sun-comes-up.png, VE-67-the-way-back.png, VE-67-too-little-air.png.  |
| VE-68 | **E8** | A puzzle of bells that swell and shrink their neighbors. When solved, the Hollow plays its tune | built | VE-68-bells.png, VE-68-friend-on-a-phone.png  |
| VE-69 | **E9** | A snake curls up by a fallen hiker, and both can see it help | todo | |
| VE-70 | **E10** | A trail of single mittens in the dark, and the nest at its end | built | VE-70-nest.png, VE-70-knock.png, VE-70-knock-with-a-friend.png  |
| VE-71 | **E11** | Notes in caches, one camp on each time, and the last in your own hand | built | VE-71-one-camp-on.png, VE-71-first-answer.png, VE-71-one-more-camp.png, VE-71-last-note.png, VE-71-friend-on-a-phone.png  |
| VE-72 | **E12** | As VE-56 | todo | |
| VE-73 | **E13** | You stay with one Pacer for a whole crossing, and it takes you to the carvings | built | played in real time: a whole crossing beside the sleepy Pacer, phase .04 to .99, air never ran out, scene at the carvings, and on back over the ice. proof/VE-73-one-pacer-for-a-whole-crossing-to-the-carvings.png; test a_whole_crossing_can_be_ridden  |
| VE-74 | **E14** | The Regular wears sunglasses, only in the beetle's back | built | played: sunglasses only in the back of the beetle, not on the Regular beside it. proof/VE-74-sunglasses-only-in-the-beetle.png  |

## To carry home, and what it sends home

| | What | It passes when | State | Proof |
|---|---|---|---|---|
| VE-81 | **The four ingredients**: bell dust, kite thread, black sap, an Ember's glow, and both kinds of venom | Each is the adventure on the plan's page, with nothing done for you by a sentence | built | VE-81-bell-dust.png, VE-81-kite-thread.png, VE-81-holed-rock.png, VE-81-black-sap.png, VE-81-dark-pot.png, VE-81-an-ember-chooses.png, VE-81-dark-cup.png, VE-81-sun-cup.png  |
| VE-82 | **Six finds**, from both sides and the Band, and Dot the Shadeling | Each lies where it belongs. The Shadeling lives in your shadow, and is shy | built | VE-82-six-finds.png, VE-82-where-they-lie.png, VE-82-flare-glass-on-the-flats.png, VE-82-dot-in-the-shadow.png, VE-82-dot-is-shy.png, VE-82-dot-in-the-dark.png  |
| VE-83 | **The Dusk Tonic** | The vial's line of light never keeps still. Side effect: you rattle when you walk | built | VE-83-vials.png, VE-83-rattle-on-the-hip.png, VE-83-steps.png  |
| VE-84 | **The valley sees the flares** | A green ripple at night, for everybody | todo | |
| VE-85 | **A sail tree by the ring** | Grows from the first seed brought home, and turns to face the ring | todo | |
| VE-86 | **The robot's tracks** | Two straight lines that stop in the middle of a dune, seen from above on the way | built | Landed 3b12a35b. Two straight tracks pressed into the sand, 62 m long, that end on a low dune. Played from beside them: proof/VE-86-west.png, VE-86-west-phone.png. From above, drawn on the stage: from the High Shelf (which takes a friend and a rope) and from the top of the Sunstair, as two thin lines: proof/VE-86-west-stage-from-*.png  |

## Only here

| | What | It passes when | State | Proof |
|---|---|---|---|---|
| VE-87 | **Carry one side to the other** | Ice taken west melts as you go, and is water for everybody. A baked stone taken east is a fire until it cools | todo | |
| VE-88 | **Walk with the light** | A reviewer who knows the bells stays 20 minutes on two tanks | built | Walked in the real game on a phone: 20 minutes and 20 seconds away from the camp on two tanks, at the least 2 minutes of air in the tanks, 3:20 in the last picture (proof/VE-88-start.png, VE-88-mid.png, VE-88-end.png). Test in homeward.rt: whoever_walks_with_the_light_stays_out_for_twenty_minutes_on_two_tanks, from six hours  |
| VE-89 | **Build a roof of sunshades** | Four in a flare, and everybody under it is safe | todo | |
| VE-90 | **As a snake: bask, then hunt** | Heat gained in the west is spent in the east, where hikers glow to heat pits | todo | |

## Every world needs these

| | What | It passes when | State | Proof |
|---|---|---|---|---|
| VE-901 | **Sky** | It cannot be mistaken for any other world's, in one picture, at three hours of its clock | todo | |
| VE-902 | **Surface pictures** | Ground, rock, stalk or bark, leaves, and skins have pictures of their own, by [the art standard](../finish-line.md#the-art-standard), with credits. At most 3 MB | todo | |
| VE-903 | **Beside the valley** | A sheet of eight pairs, this world beside the valley at the same size. A reviewer cannot say which was made first | todo | |
| VE-904 | **No empty ground** | Four directions at every place, and one random spot in every 100 meters of trail: each picture has something near, something in the middle, and something far | todo | |
| VE-905 | **Movement** | In a strip of frames from any spot, something moves | todo | |
| VE-906 | **Journal pages** | The planet, its star system, each creature, its snakes, and its story, by the rules in [stories](../stories.md#a-planets-page) | todo | |
| VE-907 | **Sounds** | The place, each creature, its snakes, and each scene have sounds of their own, checked as [the finish line](../finish-line.md#checking-without-a-graphics-card) says | todo | |
| VE-908 | **The first trip** | Played with no knowledge and the packed kit. The reviewer could always say what they wanted to do next | todo | |
| VE-909 | **The way home** | A test walks home from 1,000 places at 20 hours of the clock, on exactly the air the mark asks for. Everybody gets home | built | Tests in server/src/game/worlds/vesper/homeward.rt: 1,000 places at 20 hours, on exactly the air that the mark asks for, also over the ice. Everybody gets home  |
| VE-910 | **As a snake** | Ten minutes as a player's snake: there is something to do, warm places to use, and hikers to surprise. Its own traits all show | todo | |
| VE-911 | **On a phone** | Played by touch at 390 by 844. Under 200,000 triangles and 150 draw calls at the worst spot, which is named | todo | |
| VE-912 | **Less motion, and no color** | With reduced motion, and in gray, everything can still be played and understood | todo | |
| VE-913 | **Six snakes side by side** | In the darkest and the brightest light, at the usual distance, each can be picked out from its picture, and every rattle can be seen | todo | |
| VE-914 | **The big moment** | The one on [Vesper's page](../vesper.md#the-big-moment), played as it is written there, and seen in a strip of frames | todo | |
| VE-915 | **A picture worth sharing** | A stranger shown one picture asks where it is | todo | |
