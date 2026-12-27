# Rattle Trail

## Why this game

The last ranch sketch hid the fun in care clicks. This game uses real rattlesnake behavior: ambush, hiding, a short strike, a warning rattle, and newborns appearing in birth cover. The Rattle API still stores the lasting records. The live trail runs in the Rattle trail server.

## Scene

**Rattle Trail** at `https://rattletrail.com`.

The game lives in its own repo, `rattle-trail`, on the Linux VM. `rattle-trail` holds the 3D game, the trail server in `server/`, and the Rattle API for lasting records in `api/`. That API is built on the `rattle-framework-api` framework and its sibling libraries. Game records never go into `rattle-framework-api`, which stays a generic API framework.

The game is a playable 3D trail in the browser. The earlier board paintings are layout and look references. The live scene is a high-quality forest with modeled terrain, height, shadow, and volume: trees, rocks, cabins, caves, ponds, the river, cliffs, grass, and the mineshaft. The target look is photoreal enough that a player can read bark, cloth, scales, water, and ground cover.

Each player has one hiker. That hiker stays unique on the live trail. Two live players never share the same body, face, and outfit. The player can customize face, body, hair, and clothes. That look stays with the player's account and returns on the next visit. Microsoft Rocketbox models may be a rig starting point. If they stay in the build, keep the Microsoft MIT notice. A finished hiker is a rigged figure whose joints bend. Idle, walk, wade, crouch, jump, and climb all play as body motion. The figure does not slide from place to place in a locked pose.

Snakes and newborns use the MIT three.js Procedural Animals rattlesnake. Prey and ambiance animals stay original models. A snake reads as a rattlesnake: scaled body, diamond head, slit eyes, coil, and a segmented rattle. The snake concept paintings are the look reference. Each live snake is built at runtime from its stored traits. A snake crawls, coils, jumps, rattles, and bites. Newborns stay small and stay in birth cover.

The default view is the hiker's own eyes. A UI control switches to a following camera or a higher trail view. Snake play uses a low snake view, with the same kind of switch. Sight range still decides who and what a player can see. The board stays large: many narrow trails, dense trees, rock squeezes, stumps, three differently shaped ponds, a river, brush, burrows, at least three caves, two or more abandoned cabins, a mineshaft, and rocky cliffs with thin trails. Trails continue on both banks of the river. The river is a crossing, not a wall. Each trail is tight and broken. There is no wide safe path around snakes. Players may step off a trail, but brush, rock, and water slow that detour. The painted trails are landmarks, not a forced single path. A hiker can choose a route, leave the trail to explore a cabin, pond, cave, or mineshaft, and snakes can hide or swim in those places.

The board has multiple start points and multiple finish points. A hiker picks a start, then must reach any finish. Trails on both river banks connect those starts and finishes.

The terrain is shared. Live players, snakes, newborns, and gems appear only when they are inside the current player's sight range. In the open that is 14 meters for gems, and 40 for hikers and snakes, so that no snake ever appears beside a hiker, and somebody who needs help can be seen from the other side of a clearing. What a hiker says is still heard from 14 meters only. Of the hikers beyond that, twelve at most are shown: whoever is bitten or unwell first, and then the nearest. Caves and mines are as dark as they ever were. A hiker or snake learns who else is nearby by walking or crawling there. Newborns and claims stay global: one spawn, one claim, gone for everyone who later reaches that cover. Gems stay in the mine for every hiker.

The live map means nearby players, snakes, bites, newborns, and gems change while you are on the trail. Rocks, stumps, and trees stay put. Hikers cannot roll rocks or reshape the board. Mining a found gem is a mineshaft action, and the rock stays in place.

Background animals add ambiance: frogs by the ponds and river, birds in the trees, and a few other small forest animals. They move and call on their own. They are scenery. They do not bite, hide, score, or count as snakes. Season changes which animals appear and how often they call. Winter is quieter. Spring and summer are busier around water.

Food sources sit near rocks, brush, cabins, and pond edges: small prey such as mice and lizards. A snake can hunt that prey as a side action. Ambiance frogs and birds stay separate from hunt prey.

The Rattle API provides the current season from the time of year. The forest changes with spring, summer, autumn, and winter: leaf color, water, cover, grass, and light. Grass moves in the breeze. Open trail edges move more. Winter grass is quieter and thinner. Season also nudges play. Spring can shorten the wait before the next newborn batch. Summer is full activity. Autumn snakes drift toward dens. Winter snakes move less and spend more time in cover. A player who asks for reduced motion still sees the season, with little or no breeze.

The map is large enough that the crossing feels long, with many trails through treacherous ground and room to wander toward cabins, ponds, caves, and the mineshaft. Trails split and rejoin on both sides of the river on the way to a finish. Cliff trails stay thin. Cover sits on those trails and around the cabins: rock gaps, log steps, river stones, porch shade, cave mouths, and brush that pinches the path. A hiker cannot stroll a wide shoulder past a coiled snake.

Three ponds sit as clear water bodies with different shapes and banks, separate from the river. Abandoned cabins stand as 3D buildings with walls, roofs, and porches. Caves and the mineshaft open in rock faces. A player can walk into a cave or the mineshaft. Inside, sight range is shorter for everything but snakes, which are always there to see. A mine is almost black without a lit torch, so the dark hides them, and none appears from nowhere. The mineshaft holds a pick a hiker can pick up, and gems a hiker can mine.

Water rules:

- Hikers can walk through the river and wade through the ponds. Water is slower than a trail.
- In water, the hiker's body and camera follow the water. The legs wade. Deep river water can become a swim.
- Collision still holds in water. A hiker does not walk through river rocks, logs, or banks.
- Snakes can swim in ponds and in the river.
- In water, a snake moves faster than a hiker.
- Pond water is still. A swimming snake moves under its own control there.
- River water has a current. A swimming snake drifts downstream unless it grabs a rock or a log in the river.
- A snake can bite in water or on land.
- A snake on higher ground can jump in the direction the snake player chooses, bite, and fall to the next lower layer.

A snake can crawl under or behind many objects on the board to hide. Cover makes a still snake harder to notice. It never makes one invisible.

Hiding places:

- Under or behind rocks and ledges
- Under or behind stumps and fallen logs
- Brush and grass clumps
- River banks, river rocks, and river logs
- Pond edges and pond water, where a snake can swim
- Burrow mouths
- Abandoned cabins: porches, gaps under floors, and dark doorways
- Caves: the mouth and the dark interior
- Mineshaft: the entrance and the dark passage inside
- Cliff ledges and thin cliff trails
- Birth cover: sunny rock shelves, stump hollows, and quiet burrows

Newborns appear in those birth places. The game never shows a mother giving birth.

## Roles

A player can switch roles between runs.

- **Hiker.** Start at one of the trailheads and reach any finish. Avoid bites. On that same hike, the hiker can search for newborn rattlesnakes, enter the mineshaft, pick up a pick, and mine a gem if one is found.
- **Snake.** A player who owns a claimed snake crawls, hides, jumps, and bites hikers.

A player has no claim limit. The rate that newborns appear keeps claims fairly spread. A snake player controls one owned snake at a time. On the trail, a player can change between a hiker and any snake they own, in place and in sight of everybody near. `server/src/game/morph.rt` holds the rules that keep a change from saving anybody from a bite.

A player stays on the live trail only while connected and active. If the WebSocket closes or the player goes idle, the live trail removes that hiker or snake from the live trail. The claimed snake record stays in the API. The snake returns to the trail only when that owner is active again.

## Free entry

Both roles play free. A player without a snake borrows an adult for the run: at the start in the valley, and at the camp of any other world. The borrowed snake is never owned, stored, or sold.

The only snakes on the live trail are claimed snakes whose owners are signed in and playing them. An offline owner's snake leaves the live trail. The claim record stays.

## Hiker rules

- Start at one of the trailheads with 0 bites.
- Choose among the narrow trails on either river bank, or push through slower brush, rock, and water to leave them.
- Walk, crouch, jump, and climb. Crouch to search low cover. Jump a log, ditch, or low rock. Climb a porch step, ledge, or marked cliff path.
- Collision stops a hiker at trees, rocks, cabin walls, cliff faces, and other solid objects. A doorway, cave mouth, and mineshaft entrance stay open.
- Walk through the river or wade through a pond. Water slows the crossing.
- Enter abandoned cabins, caves, and the mineshaft. Inside a cave or mineshaft, sight range is shorter.
- Search for newborn rattlesnakes on that same hike. Finding is not claiming.
- In the mineshaft, pick up a pick and mine a gem if one is found. Finding is not owning.
- 1 or 2 bites: keep going, with a short stumble pause.
- 3 bites: the run ends, including while searching or mining. Start again from a trailhead.
- Reach any finish to complete the crossing.
- A finish with 0 bites is a clean crossing. The finish score scales with the average number of live snakes during that hike.
- Play as many runs as you want.

Hikers see the terrain and only the hikers and snakes inside sight range. A snake can crawl around the board, and a hiker may see that snake moving when it is inside sight range. A still snake under or behind cover is drawn like any other. Only the ring that shows its reach waits until the hiker is close. Nearby hikers can hear a rattle, which gives them a chance to stop or change line. A snake outside sight range stays unseen. A rattle from outside sight range stays unheard.

## Snake rules

- The snake player moves the snake. The snake crawls in that direction. A hiker inside sight range may see the crawl.
- A snake may coil to wait or hide. Coil is a stance. It is not the only snake action.
- Hide by crawling under or behind many objects, including rocks, logs, stumps, cabins, and brush.
- Swim in ponds under its own control.
- Swim in the river. The current carries a swimming snake downstream unless it grabs a rock or a log.
- In water, move faster than a hiker.
- The snake player can jump the snake in a chosen direction and bite. Jump range is short, about one snake-length.
- Bite in water or on land.
- If the snake is on higher ground than the hiker, the jump goes in the direction the player chooses. The snake falls to the next lower layer.
- A hit bites the hiker.
- A miss starts a 10 second cooldown. The snake cannot jump-bite again until it ends.
- Each live snake rattles on its own at a random time every 1 to 3 minutes. Nearby hikers hear that rattle, so they get a chance to notice the snake.
- A snake may also rattle as a warning. The rattle reveals the snake to hikers inside sight range and can scare a hiker off a line.
- After a rattle, the next random rattle waits another 1 to 3 minutes.
- Hunt small prey at food sources near rocks, brush, cabins, and pond edges.
- A hunt uses the same short jump-bite. A hit eats the prey. The food source disappears, then later returns in another place.
- A hunt can reveal the snake to nearby hikers, the same way a crawl across open ground does.
- Hunting stays a side action. Crawling, hiding, rattling, jumping, and biting hikers remain the main snake play.

## Aging

Snakes age in real time from `bornAt`. Claim still records `claimedAt`.

- **Newborn:** first day. Small, short strike, stays near the birth area.
- **Juvenile:** day 2 through day 7. Can leave the birth area. Strike range and speed are still growing.
- **Adult:** after day 7. Full size, full strike range, full roam.

A young snake can move past the birth place, and it still needs time to grow into an adult. The trail HUD shows age and stage.

## Baby snakes and claims

- At most 10,000 snakes can ever be claimed.
- Newborns appear as a small batch, in one or two birth locations.
- The live trail keeps a spawn clock. It creates the next batch after a random wait of 1 to 24 hours, even if older unclaimed snakes are still on the trail.
- The next batch never exceeds the snakes still left under the 10,000 cap, counting claimed snakes and unclaimed snakes together.
- The live trail decides when and where a newborn appears. The Rattle API creates the newborn record and unique traits. The trail server only makes that call.
- A snake's traits are fixed when the API lists it for drawing. Its three pictures are drawn and stored before it can be born.
- A hiker who wants a newborn must walk to the birth cover and find it there. The newborn stays off the board until it is inside sight range. Birth cover is outdoors or in a mine, away from places where a snake waits to bite.
- Finding is not claiming. A hiker claims from close by. A snake player claims by finishing a bond. Claiming is free.
- A player has no claim limit.
- Trees and rocks never make a wall longer than 5 meters, so a hiker who leaves the trail can always walk around. No wild snake waits within 30 meters of a trailhead.
- A hiker can be bitten while looking. 3 bites ends the run and sends the hiker back to the trailhead. An unclaimed snake stays on the trail until it is claimed.
- An unclaimed snake stays in its birth area for up to one day. After that it can wander and grow, and it stays unclaimed and claimable.
- An unclaimed snake cannot bite. A claimed snake played by its owner can bite.
- A hiker can tell the two apart by shape, without reading or color. An unclaimed snake has a heart above it and a smooth ring at claiming distance. A snake that can bite has a jagged ring at the exact distance it can bite from. The server sends that distance and never lands a bite from outside it.
- A bite that lands is shown as a leap by the snake that bit. For the bitten hiker its face and open fangs fill the view for about half a second, in every camera view, and then it drops away. Everyone else sees it strike the hiker's body. A miss stays low and falls short, with no close-up. With reduced motion the leap is slower and farther away, with no jolt. This never changes who is bitten or when.
- A bitten hiker is told which snake it was. If a player owns it, the hiker is offered its profile for a short while after the bite, and again when the run ends. The last snake that bit a player, wild ones too, can be opened anytime from the menu, the list of players, or camp. The server keeps it with the player's account, so it follows them to another device and nobody else sees it.
- Each wild snake has its own look, picked by its id from common traits. Rare traits, epic sets, special eyes and special fangs belong to snakes a player can own.
- The trail draws snakes larger than life so they can be seen. The collection and pictures keep the true size.
- When a hiker comes within biting distance of an unclaimed snake, that snake shows a glow so the hiker can see it is unclaimed.
- Unclaimed snakes age from `bornAt`: newborn on the first day, juvenile through day 7, then adult.
- Scarcity is the point. Players come back to find and claim snakes before others do. The wait between batches and the 10,000 cap keep claims fairly spread.
- Newborns spawn once on the shared trail, in the same birth places. A player sees an unclaimed snake only after walking into sight range.
- One newborn can be claimed by only one player. The API decides, and the first claim wins.
- After a claim, the newborn disappears from every player's view. A second claim of the same newborn fails.
- Early claims keep badges: `first-100`, `first-1000`, `first-10000`.

Each claimed snake stores unique public traits: claim number, palette, hue, pattern, contrast, belly, head mark, eye, build, tail band, mark seed, homage, rare, rattle count, temperament, badge, owner account, `bornAt`, `claimedAt`, age, and stage.

## Mine gems

Hikers can mine in the mineshaft on the same hike.

- Inside the mineshaft, a hiker can pick up a pick.
- With the pick, the hiker can mine a gem if they find one.
- A gem is a clue to a nearby snake. It is kept for later hikes once the hiker reaches a finish.
- Snakes can still hide in the mineshaft. They do not pick up tools or mine.
- Sight range in the mineshaft stays shorter. A hiker can still be bitten while mining. 3 bites ends the run and sends the hiker back to a trailhead.
- Every hiker can mine every seam, so a gem one player takes is still there for the next.
- A hiker sees a gem only after walking into sight range of that mine rock.

## Hiker look

Each account stores one hiker look on the Rattle API. The live trail draws that saved look for the owner and for every nearby player.

Customizable fields:

- Body and height
- Face, skin, and hair
- Shirt, pants, boots, and pack
- A small set of trail colors

The first visit assigns a default look for that account. The player can change the look before or after a run. A saved look returns on the next visit.

Two live hikers stay visually distinct. If a chosen outfit would copy another live hiker, that player keeps their own face and body. Nearby players see the saved look, trail name, stance, and movement.

The browser never invents another player's look. The trail server reads the API record after the session is open, then sends that look with the nearby view.

## Appearance and uniqueness

A hash or claim number can make a snake unique in the database and still look like every other snake on the map. All 10,000 snakes must differ in traits a player can see, including at map scale. A snake on the trail matches the concept paintings: a real rattlesnake body, not a chain of spheres.

Glance traits, readable on the full trail map:

- `palette`: sand, rust, olive, slate, cream, charcoal, copper, moss, clay, ash, gold, pine, dusk, bone, brick, kelp, smoke, honey, iron, sage
- `hue`: a small shift inside that palette, so two sand snakes still read as different colors
- `pattern`: diamond, banded, blotched, speckled, striped, hex, chevron, chain
- `contrast`: low, medium, high, sharp
- `build`: slender, medium, heavy, stout
- `headMark`: plain, mask, stripe, blotch, band

Named glance labels alone are 20 × 8 × 4 × 4 × 5 = 12,800 combinations. `hue` and a unique `markSeed` push the look space far past 10,000.

Close traits, readable when a snake is selected:

- `belly`: cream, yellow, gray, rose
- `eye`: gold, copper, green, red, silver
- `pupil`: slit (80%), wide (12%), round (5%), star (1.5%), ember (1%), galaxy (0.5%). A slit is the natural one. A galaxy takes the snake's eye color.
- `fangs`: ivory (77%), long (9%), chipped (6%), double (4.5%), venom (1.5%), obsidian (1%), golden (0.5%), crystal (0.5%). Ivory is the natural one. They show when the mouth is open.
- `tailBand`: none, single, double
- `markSeed`: unique blotch, band, and speckle placement

Birth trait, shown only in the pictures:

- `birthplace`: the scene behind the snake, the same at every age. It does not say where on the trail the snake was found.
  - Common: fernForest (28%), riverFord (24%), pineRidge (22%)
  - Uncommon: campfire (7%), goldenAspens (7%), mistyDawn (6%)
  - Rare: gemMine (1.7%), thunderstorm (1.7%), firstSnow (1.6%)
  - Very rare: northernLights (0.5%), meteorShower (0.5%)

`pupil`, `fangs` and `birthplace` are drawn apart from the rare traits below, so one snake can have all four. The shares are chances, not caps. The epic sets below decide them together.

Behavior and age traits stay separate:

- `temperament`: calm, curious, shy, bold. This changes how the snake moves and rattles.
- `stage` and size change as the snake ages.
- `rattleCount` grows with sheds. Newborns show a button. Adults show more segments.
- `badge` marks early claims.

Birth assignment:

1. Draw glance traits, close traits, `hue`, and `markSeed` at random.
2. Build a glance key from palette, hue, pattern, contrast, build, and head mark.
3. Build a full look key from every stable visible field.
4. If either key is already used by any unclaimed snake or claimed snake, draw again.
5. Store both keys in the newborn registry before the newborn appears.
6. Draw the snake from those traits and the mark seed, so two snakes never share the same map look or the same close-up look.

When few glance keys remain, pick at random from the unused glance keys, then fill the close traits and mark seed. An unclaimed snake keeps its look keys, so a look never returns.

## Anthropic homage traits

Anthropic created Rattle. Each snake also carries one homage trait. These marks are original drawings inspired by Anthropic, Claude, and Rattle. They do not copy official logos.

Each homage trait is a map-visible mark:

- `claySpark`: a clay `#D97757` spark blotch on the crown, after the Claude spark
- `ivoryInk`: ivory body with slate markings, after Anthropic paper and ink
- `backslash`: one diagonal neck slash, after the `ANTHROP\C` wordmark
- `antSpeck`: ant-like speckles, after AnTT, pronounced “ant”
- `contractPair`: matching head and tail rings, after `requires` and `ensures`
- `x86Angle`: sharp machine-cut diamonds, after proofs down to x86 bytes
- `hhhBands`: three pale bands, after helpful, harmless, and honest
- `proofLine`: one spine line, after a closed proof
- `skyPit`: sky `#6A9BCC` heat pits, after Anthropic’s sky accent
- `oliveScale`: olive `#788C5D` accent scales, after Anthropic’s olive accent
- `skillStar`: a small star by one eye, after Agent Skills
- `openGoal`: a pale unfinished ring on the rattle, after open goals in a research preview

Birth assignment draws one homage trait at random, then draws the natural look. The full look key includes the homage trait. Many snakes may share the same homage mark. Natural traits still keep every snake unique. The homage mark stays large enough to see on the trail map.

## Rare traits

A few traits appear on only 10 snakes, so those snakes stand out. Rare marks stay natural to the snake: blotches, color, eyes, and rattle shape.

Each rare trait appears on at most 10 claimed snakes. A snake has at most one rare trait. Most snakes have none.

Rare traits, each capped at 10:

- `crown`: a crown-shaped blotch on the head
- `albino`: white scales and pink eyes
- `melanistic`: an ink-black body
- `goldenRattle`: gold-colored rattle scales
- `splitRattle`: two rattles, a rare real rattlesnake trait
- `heterochromia`: two different eye colors
- `clayCrown`: a clay-colored crown blotch, after the Claude spark
- `slashMark`: a large backslash blotch across the back, after `ANTHROP\C`
- `ivoryGhost`: a full ivory body
- `proofSeal`: a round seal-shaped blotch on the head, after a closed proof
- `skyEyes`: both eyes in Anthropic sky blue
- `oliveCrest`: an olive crest along the spine

That is 12 rare traits and at most 120 rare snakes.

Rare assignment:

1. Keep a remaining count of 10 for each rare trait.
2. When a newborn appears, it usually draws no rare trait.
3. A small random chance assigns one rare trait that still has remaining slots.
4. If that newborn is claimed, the rare slot is spent.
5. An unclaimed snake keeps its rare slot reserved, because it stays on the trail until claimed.
6. A claimed rare stays with that snake, including after a transfer.

The rare mark is large enough to see on the trail map. Crown leaves the common `headMark` list, so a crown blotch always means a rare snake.

## Epic sets

Most traits are drawn one at a time, so a perfect match is rare. An epic set is a whole look chosen by eye. There is one for each birthplace, and at most 10 snakes get each, so at most 110 are epic.

| Epic | Birthplace | Skin | Eye and pupil | Fangs |
|---|---|---|---|---|
| `emberheart` | campfire | charcoal chain | copper, ember | obsidian |
| `stardust` | meteorShower | dusk speckled | silver, galaxy | crystal |
| `auroraborn` | northernLights | kelp hex | green, galaxy | crystal |
| `gemheart` | gemMine | slate chevron | silver, star | crystal |
| `stormcaller` | thunderstorm | iron banded | silver, ember | long |
| `goldenHour` | goldenAspens | brick diamond | gold, star | golden |
| `frostbite` | firstSnow | ash blotched | silver, star | crystal |
| `dreamveil` | mistyDawn | dusk striped | copper, galaxy | long |
| `jungleVenom` | fernForest | moss diamond | green, wide | venom |
| `riverGhost` | riverFord | bone hex | green, round | double |
| `ridgeKing` | pineRidge | gold diamond | copper, ember | golden |

One drawn snake in 30 is offered an epic set, until that set has 10. The set also decides the belly, head mark, tail band and homage. Hue, build, temperament and mark seed still vary, so no two are the same. An epic snake never has a rare trait, which would change its colors. `EPICS` in `api/src/traits.rt` holds the sets.

## Scoring

Each finished or failed run stores one game score. All-time totals add those scores.

Hiker finish scores scale with how many live snakes were on the board during that hike. Early in the game, few owners will have claimed snakes, so a quiet trail pays less than a busy trail.

- During the hike, record a time-weighted average of live owner-played snakes.
- Finish multiplier: `0.1 + 0.9 * min(1, avgSnakes / 10)`.
- 0 snakes pays 10 percent of the finish score. 10 or more average snakes pays the full finish score.
- Clean crossing: 1000 times the multiplier
- Crossing with 1 bite: 400 times the multiplier
- Crossing with 2 bites: 150 times the multiplier
- 3 bites: 0 for that run
- Find a newborn: 100
- Claim a newborn: 250

Find and claim points stay flat. Those depend on newborns, and newborns already stay scarce.

Snake:

- Successful bite: 50
- Clean crossing blocked, meaning a hiker you bit later fails the run: 25 extra
- Successful hunt: 10
- Miss: 0

Leaderboards:

- This run
- All-time hiker total
- All-time snake total
- All-time overall total

## Goals and strategy

Short goals:

- Finish one clean crossing
- Land one bite
- Find one newborn

Long goals:

- Raise all-time totals
- Claim snakes as newborns appear
- Learn the hiding places

Hiker strategy:

- Watch cover near rocks, stumps, and stream banks
- Listen and look for a rattle. Every snake rattles on its own every 1 to 3 minutes.
- Treat the narrow trail as dangerous, because snakes sit on the only easy line
- Detour through slower brush or rock when a known ambush blocks the path
- Search for newborns on the way, knowing the extra risk
- Walk the birth cover after newborns appear. A newborn stays hidden until you reach sight range.
- Search on a clean-crossing line when possible
- Claim a found newborn before somebody else does
- In the mineshaft, pick up a pick and mine a gem if you find one

Snake strategy:

- Hide where hikers cut corners
- Crawl under or behind rocks, logs, and other cover
- Swim to cut off a hiker, because water is faster for a snake than for a hiker
- Hunt prey for a small score, knowing the jump-bite can reveal the snake
- Crawl into range, then jump in the chosen direction to bite
- From higher ground, jump toward the hiker and drop to the next lower layer
- Do not waste a jump-bite, because a miss costs 10 seconds
- Rattle to move a hiker onto a worse line
- Change cover after a reveal, knowing a hiker may see the crawl

## Finds, nerve and ranks

This is the reason to come back. The rules are in `server/src/game/legend.rt`, the catalogue in `goods.rt`, and the events in `omens.rt`. The server decides all of it, and the browser only shows it. It is on for every running server, local practice included, and off in the recorded sessions (`Game.legends`).

**The question each step asks: bank now, or go on.** Exploring new ground turns up finds, which each player sees for themselves. Finds go into the pack, which holds 24 when nothing else is in it. They count only once banked: at a cabin or gate for a hiker, in cover for a snake. Nerve multiplies what they are worth, from 1 up to 3. It grows with finds, close calls and gems, faster at night, and drops by half a step with each bite. Three bites or leaving the trail lose most of them, and the best finds are kept first. Standing still earns nothing.

| Part | How it works |
|---|---|
| Collections | 60 finds in 10 sets, in five rarities. Where and when to look differs. A full set brings a companion that other players can see |
| Ranks | Experience from everything. Each rank gives one craft point and some amber. There is no last rank |
| Craft | 12 skills of three levels. None changes how fast a player moves, because the browser predicts movement |
| Amber | Earned on the trail, spent at the camp trader on trails of light and one-run charms |
| Requests | Three a day and one a week, paid automatically. Each far world that a player has been to asks for as many of its own (the hallway asks only for three a day). They are shown, counted, and paid only there. `server/src/game/requests.rt` has them, and what each can count |
| Feats | 12 lifetime counts with five steps each |
| Landmarks | 18 places to discover, shown as question marks on the map |
| Snake mastery | Each snake keeps the experience earned as it, up to level 20 |
| Legends | This week's and all-time boards, by username |

**Great events** come about 5 to 7 minutes after the last one ends, near somebody who is playing. Each works alone or in a crowd, and nobody can take another player's share. Nobody wins one by standing still.

| Event | What to do |
|---|---|
| Starfall | Reach fallen stars before they cool |
| The Ghost Stag | Stay beside a spirit for 40 seconds as it walks |
| Old Thunder | Gather a giant rattler's 12 scales, and leave the ground that glows red |
| Amber Rush | Gather as much as you can in two minutes |

In the valley each of the four comes once before any of them comes again, about every eight minutes. Old Thunder keeps away from somebody new until they have heard a rattle, and until five of their finds are safe at home or they have been out for twenty minutes. Then it is one of the next four events.

There is one at a time in the whole game, where somebody is. A far world has its own, and only those who are there are told. None begins beside a scene of a story, or while whoever is there still waits for the picture of a new world, and one that has begun waits for them. Every world waits for its own next one, so an event elsewhere keeps nobody waiting for more than its own few minutes. On a far world the first may come 100 seconds after somebody arrives. Each could happen nowhere else:

| World | Event | What to do |
|---|---|---|
| Vesper | Loose Sails | The wind blows black sails toward the light, and the tear in each still glows. They outrun you, so get in front of them, and catch five |
| Plume | Everything Lets Go | Seeds fall up, and wait a moment overhead. Jump, and catch five |
| Thaw | A Lost Season | A round of the other season runs in circles. Run with it, and pick eight of its flowers before they close. It is mild inside |
| Umbra | Something Is Humming | Each note is a ring on the ground. Follow the rings back to where they begin, four times |
| Hither | The Mailbag Bursts | Letters fall from between two worlds. Carry up to three, and post five |
| Yon | Somebody Is Waving | A lamp up there lights four stones in turn. Stand on them in the same order, three times |

- Each gives a find that comes from nowhere else. All six make the collection *You Had to Be There*, and the Front Row, three beetles who follow you and clap.
- None begins near somebody with less than 100 seconds of air to spare. One ends 10 seconds after everybody has left its world.
- A full pack does not lose the prize, here or in the valley. It goes to the journal by itself, and is paid for.
- The line at the top says in words all that can be seen or heard: which way, which stone is lit, and how close the humming is.

A trail day lasts 29 minutes, which does not divide a real day, so the light is different each evening at the same hour. Night finds appear only after dark. On the live trail a snake hunts other players and prey. The only computer hiker, Rowan, is in local practice.

Limits that hold for all of this:

- Nothing here is worth money, and nothing is sold. Amber cannot be bought, traded or withdrawn.
- No streaks. Missing a day costs nothing. The welcome gift grows with days played, not days in a row.
- Records stay with the trail server, one small file for each account, and are in the nightly backup. They hold no personal data.

## What other players can see

Public to a player: trail name, saved hiker look, season, nearby hikers, nearby revealed snakes, nearby newborns, nearby gems, bite counts for the current run, scores, and claimed snake traits including age.

The board is shared. Players do not each get a private set of newborns or gems. A claim still clears that newborn for everyone. A gem stays for the next hiker.

Anyone on the trail can see how many hikers and snakes are playing, and flip through them: a snake's name, player, picture and traits, or a hiker's name, rank, score and bites. The list never says where anyone is, or that anyone is near.

Hikers can talk, but only by choosing from the phrases listed in `server/src/game/talk.rt`, such as "Hello!" and "Watch out, snake!". The browser sends a phrase's id and the server ignores anything else, so no player can write to another. Only hikers who see the speaker hear a phrase, for 5 seconds, and a hiker waits 3 seconds between phrases. Snakes hear nothing, so talking never gives a hiker away.

Hidden: players, snakes, newborns, and gems outside sight range. A moving snake inside sight range may be seen. Nearby hikers hear a rattle. A still snake in cover is seen like any other.

Names stay constrained: 1 to 24 characters, letters, digits, spaces, `-`, and `_`. Show text with `textContent`. Never use `innerHTML`.

## CRUD in the game

- Create: start a run, save a hiker look, claim a found newborn, take a mined gem, store a finished score
- Read: landscape, season, live trail, saved hiker look, snake traits and age, run scores, all-time totals
- Update: move, crawl, crouch, jump, climb, hide, rattle, jump-bite, hunt, pick up a pick, mine, bite count, snake age, hiker look
- Delete: abandon a run. A claimed snake stays claimed. A saved hiker look stays with the account.

## Live trail and lasting records

```mermaid
flowchart LR
    player[Player]
    cf[Cloudflare proxy]
    trail[Trail server in Rattle]
    api[Rattle API]
    records[Scores, snakes, and looks]
    player --> cf
    cf --> trail
    trail --> api
    api --> records
    classDef box fill:none,stroke:#64748b,stroke-width:1.5px
    class player,cf,trail,api,records box
```

- The trail server, in Rattle on `rattle-framework-web`, serves the game, sets the player cookie, answers `/api/*`, and runs the live trail. Cloudflare proxies it, for DDoS protection and caching.
- The live trail is one world in that server's memory, behind one lock. The rules never wait for the API, the disk, or a slow browser. Changes are saved to disk every second.
- The live trail holds the live locations of players and owner-played claimed snakes, plus height, stance, hiding, strikes, bites, rattles, newborn spawns, mine picks, gems, and the time-weighted snake count used to scale each hike's finish score. Collision, jump, climb, crouch, and water movement are checked there.
- Uniqueness and the 10,000 claim cap live on the Rattle API, also server-side. The API stores used trait keys, rare-slot counts, and claimed snakes. The browser never assigns traits or claim numbers.
- Walking, crawling, hiding, jumps, and bites stay on the live trail so the live game does not wait on the API hop.
- Newborn birth uses both sides. The spawn clock fires after the random 15 to 60 minute wait, then checks that claimed and unclaimed snakes together are still under 10,000. It then picks one or two birth places and asks the private Rattle API for that many newborns. The API takes them at random from its stock of drawn snakes. It chose their unused traits, and reserved any rare slot, when it listed them for drawing. If the stock is empty, nothing is born, and the trail asks again. The trail server places each newborn on the live trail at once. A player sees an unclaimed snake only after walking into sight range. The trail server never invents traits.
- After a batch is published, the live trail schedules the next spawn for a random time 15 to 60 minutes later. Unclaimed snakes stay on the trail.
- If the snake is claimed, the API turns the newborn into a claimed snake. The live trail then removes that unclaimed snake from the live trail and tells every player who currently has it in sight.
- Spring can still favor the short end of the wait. The wait and the claim gate still apply.
- Each browser opens one secure WebSocket, `wss://rattletrail.com` or `wss://testnet.rattletrail.com`, to the trail server through Cloudflare.
- The live trail admits only browsers with a session. The server checks it before the socket opens. An account may hold eight sockets.
- A player is active while the socket is open and a heartbeat or game action arrived in the last 60 seconds. Otherwise the live trail removes that hiker or snake from the live trail and tells the other players.
- At most 50 players are on the trail at once, to keep hosting small. `MOST_PLAYERS` in `server/src/game/roster.rt` sets it. The next player is told the trail is full and may try again. A page left open on the results gives up its place after 60 seconds.
- 10,000 is the lifetime claim cap. It is not the concurrent player count. Only signed-in active players appear on the live trail.
- One process holds the live trail. Each signed-in active player keeps one WebSocket. Nearby views cut the traffic on those connections. They do not remove the connection.
- A hiker sends a move, crouch, jump, or climb. A snake player sends a crawl or a jump-bite with a direction. The live trail checks collision, water, height, and reach, then stores the new location, height, and stance. A snake that jumps from higher ground falls to the next lower layer.
- The trail server loads the player's saved hiker look from the API and gives that look to the live trail.
- Each update is filtered per player. The live trail sends only hikers, snakes, newborns, and gems inside that player's sight range. Snakes are sent from farther away than hikers, hiding or not.
- A claim still updates every player who currently has that snake in sight, and it stays gone as an unclaimed snake for anyone who arrives later.
- Views are compressed, each with help from the ones before it, because most of a view repeats the last one. Where others are is sent to the millimeter. With 50 players moving without a rest, that takes traffic from 6.4 MB to under 0.5 MB a second, for about a quarter of one processor core in all. `server/tests/load.mjs` crowds a trail to check.
- Moves are timed by the server's clock, so sending them faster gains nothing. A player's own action shows at once. Other players see it within 50 ms.
- A browser that stops reading is let go. A new view replaces one that was not sent yet, so a slow connection skips ahead instead of falling behind.
- Lasting claim records stay on the API. A failed claim can be tried again after the trail is no longer busy.
- The page draws nearby hikers by sliding them toward the latest received positions, so motion looks continuous between updates.
- Send a small heartbeat so home routers and proxies do not drop a quiet connection.
- If the WebSocket cannot open, do not start the game. Show that this network cannot play Rattle Trail, and leave the trail unloaded.
- The Rattle API stores claimed snakes, unclaimed snakes, ages, season, run scores, all-time totals, and each account's hiker look.
- `GET /season` returns the current season and time of year.
- The trail server times each API call and returns `apiMs` in a header, for whoever is looking into speed.
- The API listens on localhost beside the trail server. The public site exposes only the reads named above.

## Scale-out if needed

One server holds one live trail. In a test on the build VM, 100 simulated players used under half of one core, and saw their own steps in 0.5 ms at the median.

A million registered users is not a million live players. Only signed-in active players sit on a trail.

If load outgrows one server, run more trails:

- Each trail server holds its own live hikers, snakes, and nearby views, and a joining player goes to one with room.
- The Rattle API stays the global registry for unique traits, rare slots, claims, the 10,000 cap, scores, and season.
- Newborn batches stay globally scarce. The API creates the newborn, then one trail receives that batch. A claim on that trail clears the newborn for everyone.
- Scores and claimed snakes stay global across trails.

## DDoS and cost

The trail server and the API run on one Linode at a fixed monthly price, so a flood cannot run up a bill. Cloudflare's free plan proxies the site and absorbs most flood traffic. The Linode firewall accepts web traffic only from Cloudflare.

Game code in the browser is public. A secret hidden in that code can be copied, so it cannot prove a call came from the game.

The protection is to keep the API off the public internet:

- Players talk to `https://rattletrail.com`. Game documentation lives with this repo. The framework is documented in [its own repo](https://github.com/jtrefry/rattle-framework).
- The API listens on localhost only. Cheap public routes can still be flooded.
- Only the trail server calls the Rattle API, with a Bearer key. The key is in a file that only root can read. It never goes in HTML, JS, error bodies, or logs. Rotate it if the server may have leaked.
- The trail server checks the player cookie, the request's origin, and every rule. It limits connections, message sizes, sockets per account, and time spent on each request.

A determined person can still replay public game actions. Cookie checks and server-side rules stop that from becoming free scoring.

## API work

Do the API work in `rattle-trail/api/` on the VM, one change at a time, with tests. Build it on the `rattle-framework-api` framework. Do not add game routes or records to `rattle-framework-api`. If the game needs a generic feature, such as listing or deleting stored records, add it to the framework as its own change first.

1. Serve a Rattle API in `api/` with health, Bearer keys, a store, and OpenAPI from the framework.
2. Add snake, newborn, run-score, all-time total, aging, and `GET /season` records, with a 10,000 claim cap. Newborn create assigns unique traits and rare slots.
3. Add hiker-look records keyed by account: create a unique default on first read, then `GET` and `PUT` the saved look.
4. Keep an owner index and serve `GET /owners/{account}/snakes`, so a player can choose a snake without a scan of every record.
5. Update OpenAPI, unit tests, and integration tests.

## UI and trail server

- Create `rattle-trail` as a sibling repo. Build and run it on the Linux VM.
- Static game in `rattle-trail`: HTML, CSS, and JS that draws a playable 3D trail with WebGL. No UI framework. The trail server lives in that same repo.
- Draw the full large 3D landscape, many narrow trails on both sides of the river, multiple starts and finishes, at least three caves, a mineshaft, two or more cabins, three differently shaped ponds, a river with current, rocky cliffs with thin trails, grass that moves in the breeze, and the current season. Draw only nearby hikers, snakes, newborns, and gems. Keep each path tight, with little open ground beside it.
- Draw each live hiker from that player's saved look. Keep Microsoft copyright and MIT notices if Rocketbox assets remain in the build.
- Draw snakes as rattlesnakes from the concept paintings, with crawl, coil, jump, rattle, and bite motion.
- Draw background animals such as frogs and birds, with quiet seasonal calls. Keep them distinct from snakes.
- Hikers can walk through the river and wade through ponds. Snakes can swim, and they move faster than hikers in water. In the river, a swimming snake drifts downstream unless it grabs a rock or log.
- Collision keeps hikers out of solid objects. Hikers can crouch, jump, and climb where the board allows it.
- Snakes can crawl around the board. A hiker may see a moving snake inside sight range. Snakes can crawl under or behind many objects to hide.
- The snake player crawls the snake and can jump it in a chosen direction to bite. From higher ground, that jump falls to the next lower layer.
- Default camera is first person. A UI control switches to a following camera or a higher trail view. Keyboard moves the player. Pointer or drag looks. Click or tap can still walk in the trail view.
- Keep one trail WebSocket open and draw nearby hikers, snakes, newborns, and gems from the live updates.
- If the WebSocket fails, show a network-access message and do not load the trail.
- The sign-in screen lets a player set a trail name, customize the hiker, and enter the trail.
- Hikers get search, claim, pick-up, mine, crouch, jump, and climb controls.
- Snake owners get crawl, jump-bite, hide, rattle, and hunt controls. Jump-bite uses the direction the player chooses.
- Draw nearby food sources. A successful hunt plays a short eat animation and awards the small hunt score.
- Play a rattle sound when a nearby snake rattles, including the random rattle every 1 to 3 minutes.
- Play soft ambiance sounds for nearby frogs, birds, and other background animals. Keep those sounds quieter than a rattle.
- The trail HUD shows role, bites, cooldown, score, season, nearby finds, nearby gems, selected snake traits including age, stance, and the view switch.
- Security headers: CSP with script hashes, `object-src 'none'`, `base-uri 'none'`, `frame-ancestors 'none'`, Trusted Types, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, and `X-Frame-Options: DENY`.

## Accounts

- There is no password, email, or wallet. The server gives each browser a random guest account in a signed cookie, which lasts 400 days from the last visit. A player makes a passkey before entering the trail, and the server lets nobody in without one. It saves the account and opens it on other devices. A player may choose a unique username. No other personal data is kept.
- A guest without a passkey can look around camp. One who clears the cookie, or changes browser, starts a new account. Nobody can restore an account that has lost every passkey.
- A newer way to sign in must keep the account that a browser already has.

## Blockchain, set aside

An earlier version kept snakes and gems as tokens on Base, with pictures on Arweave. It was never released, and the game no longer uses a blockchain. The contracts, the mint flow, and the test deployment are kept on the `onchain-snakes` branch.

## Domain

- `rattle-trail` is the game repo. It deploys to `rattletrail.com`.
- `rattle-trail/api/` is the game's API and records service.
- `rattle-framework-api` is the generic API framework the game API builds on. It holds no game code.
- `rattletrail.com` is the production domain.
- `testnet.rattletrail.com` hosts the test trail.
- The framework is documented in [its own repo](https://github.com/jtrefry/rattle-framework). Game documentation stays with `rattle-trail`.
- `rattletrail.com` is Active on Cloudflare. Its nameservers are `agustin.ns.cloudflare.com` and `sarah.ns.cloudflare.com`, set at Namecheap.

## Build order

Keep the game playable after each change.

1. Hiker animation: idle, walk, and jointed movement, with nearby hikers sliding between updates.
2. First-person camera and the view switch.
3. Collision, crouch, jump, and climb.
4. Water movement for hikers.
5. Unique saved hiker looks, with API records keyed by account.
6. Snake models that match the concept paintings, with player-controlled crawl, coil, directed jump-bite, rattle, and a fall to the next lower layer from higher ground.
7. Photoreal ground, trees, water, and grass that moves in the breeze.
8. Trail HUD and sign-in screen.

## Docs

Document the game API, its records, and its OpenAPI in `rattle-trail`. Leave the `rattle-framework-api` README about the framework. Write the `rattle-trail` README for roles, scoring, aging, seasons, baby claims, mine gems, free entry, live trail, hiker looks, camera views, API speed meter, snake art, and `rattletrail.com`. Keep game documentation out of the framework's repos.

## What I need from you during implementation

- `rattletrail.com` is on Cloudflare, and its Namecheap nameservers point to `agustin.ns.cloudflare.com` and `sarah.ns.cloudflare.com`.
