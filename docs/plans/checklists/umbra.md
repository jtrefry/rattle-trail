# Umbra

The plan is [Umbra](../umbra.md).

## The one difference

| | What | It passes when | State | Proof |
|---|---|---|---|---|
| UM-1 | **The sun goes out** | In seconds, by the clock, with an edge of light round the giant | todo | |
| UM-2 | **Sound draws the world** | Each sound sends a ring that shows what it touches: a step a few meters, a clap a room, a shout a canyon. Shapes stay for half a second | todo | |
| UM-3 | **Everybody hears it too** | A loud sound tells snakes and hikers where you are | todo | |
| UM-4 | **The three moons** | Four turns, two, and one. Each hums its note as it passes, and the chord always lacks one | todo | |
| UM-5 | **The galaxy** | Only in the dark, from one horizon toward the other, and it takes a while for your eyes to open | todo | |
| UM-6 | **Vents on a beat** | A hiker with the beat goes from breath to breath like stepping stones. A test does it | todo | |
| UM-7 | **The tin cup** | The best torch on Umbra | todo | |

## Places

| | What | It passes when | State | Proof |
|---|---|---|---|---|
| UM-11 | **Base Camp** | The only lamp for miles | todo | |
| UM-12 | **The Organ** | A cliff of stone pipes that the vents play, each with its note | todo | |
| UM-13 | **Whisper Bowl** | Two seats a hundred meters apart. What is said in one is heard in the other | todo | |
| UM-14 | **The Quiet** | Soft moss that swallows sound. No ring leaves your feet | built | UM-14-steps-on-open-ground.png, UM-14-steps-on-moss.png, UM-14-jump-on-moss.png (in the game, in the dark), UM-14-moss-and-lamplighter.png, UM-14-from-below.png; test/umbra.test.mjs: in the Quiet no ring leaves anybody's feet  |
| UM-15 | **Shard Field** | Clear crystals, with light in them, that keep a sound and give it back later | built | UM-15-day.png, UM-15-dark.png: clear crystals with a sound running in them as light; test/umbra.test.mjs  |
| UM-16 | **The Long Echo** | A canyon with walls, deep enough that a shout takes seconds | todo | |
| UM-17 | **The Concert Ground** | Worn hollows with the shine of a thousand years, facing one bare rock | built | UM-17-day-phone.png, UM-17-dark.png: four rows of polished hollows round the bare rock, with a shell of stone behind them  |
| UM-18 | **Steam Steps** | Vents in order, up a slope, for whoever has the beat | todo | |
| UM-19 | **The Deaf Pool** | Water so still that a sound draws the whole ceiling in it | todo | |
| UM-20 | **The Overlook** | The highest point, with a view over the whole world, and Hither's ring | todo | |

## Living things

| | What | It passes when | State | Proof |
|---|---|---|---|---|
| UM-31 | **Tappers** | Walk with a herd, and their taps light the way | built | UM-31-dark.png: rides (S-3) made the walk; each tap lights the way  |
| UM-32 | **Hushes** | A hole in the picture that moves. Soft, slow, and a true danger | todo | |
| UM-33 | **Mocks** | Teach one a sound. Far away and later, it makes it, a little wrong | todo | |
| UM-34 | **Lamplighters** | Glow only when it is loud. Singing lights a whole tree of them | built | UM-34-song-phone.png (played by touch), UM-34-song-stage.png, UM-34-clap.png, UM-34-song.wav (the tune is in key); UM-14-moss-and-lamplighter.png from two meters  |
| UM-35 | **Chorus stones** | Open on the beat, just before a vent blows | todo | |
| UM-36 | **How they fit** | The web on the plan's page can be watched happening | todo | |

## Snakes

| | What | It passes when | State | Proof |
|---|---|---|---|---|
| UM-41 | **Listeners** | Feel footsteps. Standing still, moss, or a thrown stone saves you, by rule and not by luck | todo | |
| UM-42 | **The constellation** | Many glowing rattles in the dark, on one beat, with every segment countable | todo | |
| UM-43 | **The giant** | The lowest rattle on Umbra: the picture shakes before anything is heard | todo | |
| UM-44 | **The Regular** | With a program, following along | built | UM-44-regular.png: it sits there in the evening with a program and follows along  |

## Story: The Critics

| | What | It passes when | State | Proof |
|---|---|---|---|---|
| UM-51 | **The five pieces** | Hollows, notices, program, practice, and the stop, each there to see and hear | built | UM-51-label.png, UM-51-notices-phone.png, UM-51-practice.png, UM-51-piece.wav, UM-52-still-gray.png; concert.rt: everybody_in_the_bowl_hears_where_they_stop, a_few_steps_are_heard_whenever_they_come  |
| UM-52 | **The ending** | All five steps in [the finish line](../finish-line.md#the-endings-on-screen) | built | UM-52-sit.png, UM-52-encore.png, UM-52-encore.wav, UM-52-end-phone.png, UM-52-still-gray.png; concert.rt: the_sun_waits_for_the_last_note_and_then_comes_back; test/umbra.test.mjs  |

## Secrets, by their names on the secrets page

| | What | It passes when | State | Proof |
|---|---|---|---|---|
| UM-61 | **U1** | Players sing the third note together. Everything turns to look, and the galaxy seems to come closer | built | UM-61-chord.png and UM-61-chord-phone.png: two players at once  |
| UM-62 | **U2** | Faces on every trunk for half a second. Then knots | built | UM-62-faces.png: every trunk near the face tree, for half a second, and then knots  |
| UM-63 | **U3** | The echo comes back late, with a question mark | todo | |
| UM-64 | **U4** | The oldest shard holds rain, and rain is drawn round you | built | UM-64-rain.png, by day, in the game  |
| UM-65 | **U5** | You sit by a hush, and it takes its fur off your side | built | UM-65-hush.png, on the stage: it lays its fur aside on the side of whoever sits there  |
| UM-66 | **U6** | A mock says something in your voice that you say later | todo | |
| UM-67 | **U7** | You play the Organ in the order of the moons, and the last pipe opens | built | UM-67-first-moon.png, UM-67-organ-plays.png, UM-67-friend-phone.png, UM-67-opens.png, UM-67-room.png, UM-67-organ.wav; organ.rt: both tests, on the beat of the server  |
| UM-68 | **U8** | The journal says only that it believes you | todo | |
| UM-69 | **U9** | A kind phrase waits in the seat for the next person | todo | |
| UM-70 | **U10** | A full minute of silence by everybody there, and then a hum and a fan | todo | |

## To carry home, and what it sends home

| | What | It passes when | State | Proof |
|---|---|---|---|---|
| UM-81 | **A spark, and Umbra venom** | Two shards struck on the beat, and one second to catch it in a jar | built | UM-81-spark-cup.png, on the stage: the shards, the spark, the jar, and the cup that is tuned before the drop  |
| UM-82 | **Six finds** and Nearly the Mock | Some can be found only by sound | todo | |
| UM-83 | **The Eclipse Tonic** | Black until shaken. Side effect: you hear your own knees, and see the rings from them | todo | |
| UM-84 | **Somebody with a wrench** | Drawn by your clap for half a second. Clap again, and nobody | built | UM-84-wrench.png: drawn by the first clap, and not there at the second  |
| UM-85 | **Echo cave in the valley** | For anybody who has been here, a clap draws it, and it is much bigger than it was | todo | |
| UM-86 | **As a snake: keep time** | Rattling on the beat hides you, and off the beat does not | todo | |

## Every world needs these

| | What | It passes when | State | Proof |
|---|---|---|---|---|
| UM-901 | **Sky** | It cannot be mistaken for any other world's, in one picture, at three hours of its clock | todo | |
| UM-902 | **Surface pictures** | Ground, rock, stalk or bark, leaves, and skins have pictures of their own, by [the art standard](../finish-line.md#the-art-standard), with credits. At most 3 MB | todo | |
| UM-903 | **Beside the valley** | A sheet of eight pairs, this world beside the valley at the same size. A reviewer cannot say which was made first | todo | |
| UM-904 | **No empty ground** | Four directions at every place, and one random spot in every 100 meters of trail: each picture has something near, something in the middle, and something far | todo | |
| UM-905 | **Movement** | In a strip of frames from any spot, something moves | todo | |
| UM-906 | **Journal pages** | The planet, its star system, each creature, its snakes, and its story, by the rules in [stories](../stories.md#a-planets-page) | todo | |
| UM-907 | **Sounds** | The place, each creature, its snakes, and each scene have sounds of their own, checked as [the finish line](../finish-line.md#checking-without-a-graphics-card) says | todo | |
| UM-908 | **The first trip** | Played with no knowledge and the packed kit. The reviewer could always say what they wanted to do next | todo | |
| UM-909 | **The way home** | A test walks home from 1,000 places at 20 hours of the clock, on exactly the air the mark asks for. Everybody gets home | todo | |
| UM-910 | **As a snake** | Ten minutes as a player's snake: there is something to do, warm places to use, and hikers to surprise. Its own traits all show | todo | |
| UM-911 | **On a phone** | Played by touch at 390 by 844. Under 200,000 triangles and 150 draw calls at the worst spot, which is named | todo | |
| UM-912 | **Less motion, and no color** | With reduced motion, and in gray, everything can still be played and understood | todo | |
| UM-913 | **Six snakes side by side** | In the darkest and the brightest light, at the usual distance, each can be picked out from its picture, and every rattle can be seen | todo | |
| UM-914 | **The big moment** | The one on [Umbra's page](../umbra.md#the-big-moment), played as it is written there, and seen in a strip of frames | todo | |
| UM-915 | **A picture worth sharing** | A stranger shown one picture asks where it is | todo | |
| UM-921 | **The vents close up** | Dark blobs with brown discs. They meet the art standard from 2 meters | todo | |
