# Rattle Trail

## Why this game

The last ranch sketch hid the fun in care clicks. This game uses real rattlesnake behavior: ambush, hiding, a short strike, a warning rattle, and newborns appearing in birth cover. The Rattle API still stores the lasting records. The live trail runs on Cloudflare.

## Scene

**Rattle Trail** at `https://rattletrail.com`.

The game lives in its own repo, `rattle-trail`, on the Linux VM. `rattle-trail` holds the 3D game, Cloudflare Worker, Durable Object, Base mint flow, and the Rattle API for lasting records in `api/`. That API is built on the `rattle-tiny-api` framework and its sibling libraries. Game records never go into `rattle-tiny-api`, which stays a generic API framework.

The game is a playable 3D trail in the browser. The earlier board paintings are layout and look references. The live scene is a high-quality forest with modeled terrain, height, shadow, and volume: trees, rocks, cabins, caves, ponds, the river, cliffs, grass, and the mineshaft. The target look is photoreal enough that a player can read bark, cloth, scales, water, and ground cover.

Each wallet has one hiker. That hiker stays unique on the live trail. Two live players never share the same body, face, and outfit. The player can customize face, body, hair, and clothes. That look stays with the wallet and returns on the next sign-in. Microsoft Rocketbox models may be a rig starting point. If they stay in the build, keep the Microsoft MIT notice. A finished hiker is a rigged figure whose joints bend. Idle, walk, wade, crouch, jump, and climb all play as body motion. The figure does not slide from place to place in a locked pose.

Snakes and newborns use the MIT three.js Procedural Animals rattlesnake. Prey and ambiance animals stay original models. A snake reads as a rattlesnake: scaled body, diamond head, slit eyes, coil, and a segmented rattle. The snake concept paintings are the look reference. Each live snake is built at runtime from its stored traits. A snake crawls, coils, jumps, rattles, and bites. Newborns stay small and stay in birth cover.

The default view is the hiker's own eyes. A UI control switches to a following camera or a higher trail view. Snake play uses a low snake view, with the same kind of switch. Sight range still decides who and what a player can see. The board stays large: many narrow trails, dense trees, rock squeezes, stumps, three differently shaped ponds, a river, brush, burrows, at least three caves, two or more abandoned cabins, a mineshaft, and rocky cliffs with thin trails. Trails continue on both banks of the river. The river is a crossing, not a wall. Each trail is tight and broken. There is no wide safe path around snakes. Players may step off a trail, but brush, rock, and water slow that detour. The painted trails are landmarks, not a forced single path. A hiker can choose a route, leave the trail to explore a cabin, pond, cave, or mineshaft, and snakes can hide or swim in those places.

The board has multiple start points and multiple finish points. A hiker picks a start, then must reach any finish. Trails on both river banks connect those starts and finishes.

The terrain is shared. Live players, snakes, newborns, and gems appear only when they are inside the current player's sight range. A hiker or snake learns who else is nearby by walking or crawling there. Newborns, claims, and gems stay global: one spawn, one claim or mint, gone for everyone who later reaches that cover or mine rock.

The live map means nearby players, snakes, bites, newborns, and gems change while you are on the trail. Rocks, stumps, and trees stay put. Hikers cannot roll rocks or reshape the board. Mining a found gem is a mineshaft action, and the rock stays in place.

Background animals add ambiance: frogs by the ponds and river, birds in the trees, and a few other small forest animals. They move and call on their own. They are scenery. They do not bite, hide, score, or count as snakes. Season changes which animals appear and how often they call. Winter is quieter. Spring and summer are busier around water.

Food sources sit near rocks, brush, cabins, and pond edges: small prey such as mice and lizards. A snake can hunt that prey as a side action. Ambiance frogs and birds stay separate from hunt prey.

The Rattle API provides the current season from the time of year. The forest changes with spring, summer, autumn, and winter: leaf color, water, cover, grass, and light. Grass moves in the breeze. Open trail edges move more. Winter grass is quieter and thinner. Season also nudges play. Spring can shorten the wait before the next newborn batch. Summer is full activity. Autumn snakes drift toward dens. Winter snakes move less and spend more time in cover. A player who asks for reduced motion still sees the season, with little or no breeze.

The map is large enough that the crossing feels long, with many trails through treacherous ground and room to wander toward cabins, ponds, caves, and the mineshaft. Trails split and rejoin on both sides of the river on the way to a finish. Cliff trails stay thin. Cover sits on those trails and around the cabins: rock gaps, log steps, river stones, porch shade, cave mouths, and brush that pinches the path. A hiker cannot stroll a wide shoulder past a coiled snake.

Three ponds sit as clear water bodies with different shapes and banks, separate from the river. Abandoned cabins stand as 3D buildings with walls, roofs, and porches. Caves and the mineshaft open in rock faces. A player can walk into a cave or the mineshaft. Inside, sight range is shorter, and snakes can hide in the dark. The mineshaft holds a pick a hiker can pick up, and gems a hiker can mine.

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

A snake can crawl under or behind many objects on the board to hide. A still snake in that cover stays hard to see until a hiker is close.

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

A wallet has no claim limit. The rate that newborns appear keeps claims fairly spread. A snake player controls one owned snake at a time.

A player stays on the live trail only while signed in with a Base wallet and active. If the wallet disconnects, the WebSocket closes, or the player goes idle, the Durable Object removes that hiker or snake from the live trail. The claimed snake record stays in the API. The snake returns to the trail only when that owner is signed in and active again.

## Free entry

Both roles play free. A player without a snake borrows an adult for the run. The borrowed snake is never owned, stored, or sold. Claim fees, gem mint fees, and attestation fees stay separate, and gas needs ETH on Base.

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

Hikers see the terrain and only the hikers and snakes inside sight range. A snake can crawl around the board, and a hiker may see that snake moving when it is inside sight range. A still snake under or behind cover stays hard to see until the hiker is close. Nearby hikers can hear a rattle, which gives them a chance to stop or change line. A snake outside sight range stays unseen. A rattle from outside sight range stays unheard.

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
- The Durable Object keeps a spawn alarm. It creates the next batch after a random wait of 1 to 24 hours, even if older unclaimed snakes are still on the trail.
- The next batch never exceeds the snakes still left under the 10,000 cap, counting claimed snakes and unclaimed snakes together.
- The trail Durable Object decides when and where a newborn appears. The Rattle API creates the newborn record and unique traits. The Worker only relays that call.
- Before any player can see a newborn, the Worker publishes that snake's image and metadata to Arweave and stores the Arweave ids on the API record. Players do not wait on that upload.
- A hiker who wants a newborn must walk to the birth cover and find it there. The newborn stays off the board until it is inside sight range.
- Finding is not claiming. Claim needs a Base wallet, a mint, user-paid gas in ETH, and a $1 fee in ETH or USDC to the creator wallet.
- A player cannot claim unless the Base wallet has enough ETH for gas and enough ETH or USDC for the $1 fee. If the wallet is short, the claim button stays closed and the newborn stays on the board.
- A wallet has no claim limit. A hiker can claim every newborn that wallet finds and mints.
- A hiker can be bitten while looking. 3 bites ends the run and sends the hiker back to the trailhead. An unclaimed snake stays on the trail until it is claimed.
- An unclaimed snake stays in its birth area for up to one day. After that it can wander and grow, and it stays unclaimed and claimable.
- An unclaimed snake cannot bite. A claimed snake played by its owner can bite.
- When a hiker comes within biting distance of an unclaimed snake, that snake shows a glow so the hiker can see it is unclaimed.
- Unclaimed snakes age from `bornAt`: newborn on the first day, juvenile through day 7, then adult.
- Scarcity is the point. Players come back to find and claim snakes before others do. The wait between batches and the 10,000 cap keep claims fairly spread.
- Newborns spawn once on the shared trail, in the same birth places. A player sees an unclaimed snake only after walking into sight range.
- One newborn can be claimed by only one wallet. The newborn stays on the board until a mint transaction succeeds, so two hikers may try the same snake.
- The Base contract stores each newborn id. The first successful mint of that newborn wins. A later mint of the same newborn fails and does not take the fee.
- The signed claim names the newborn id and the wallet. A signature for one snake cannot mint a different snake.
- The Durable Object and the API accept only the first confirmed mint of that newborn. After that claim, the newborn disappears from every player's view. A second claim of the same newborn fails.
- Early claims keep badges: `first-100`, `first-1000`, `first-10000`.

Each claimed snake stores unique public traits: claim number, palette, hue, pattern, contrast, belly, head mark, eye, build, tail band, mark seed, homage, rare, rattle count, temperament, badge, owner wallet, `bornAt`, `claimedAt`, age, stage, and Arweave metadata ids.

## Mine gems

Hikers can mine in the mineshaft on the same hike.

- Inside the mineshaft, a hiker can pick up a pick.
- With the pick, the hiker can mine a gem if they find one.
- Finding is not owning. The gem goes to the hiker only after a successful Base mint.
- Snakes can still hide in the mineshaft. They do not pick up tools or mine.
- Sight range in the mineshaft stays shorter. A hiker can still be bitten while mining. 3 bites ends the run and sends the hiker back to a trailhead. The gem stays in the mine until a mint succeeds.
- Gems stay global: one find, one mint, gone for everyone who later reaches that rock.
- A hiker sees a gem only after walking into sight range of that mine rock.
- Two hikers may try the same gem. The first successful mint wins.
- Gems mint as their own Base NFTs, separate from the 10,000 snake ERC-721.
- Gem mint stays closed unless the wallet presents a signed claim from the game. The signed claim names the gem id and the wallet.
- One gem id can mint only once. A later mint of the same gem fails and does not take the fee.
- Player pays gas in ETH. Gem mint pays a fee in ETH or USDC to the creator wallet.
- A wallet without enough ETH for gas, or without enough ETH or USDC for the gem fee, cannot start a mint. The gem stays in the mine.
- Payment and mint happen in one transaction. A gem is owned only after that transaction succeeds. The API records the gem only after the mint is confirmed. A failed or unpaid transaction leaves the gem in the mine.
- Live walking and mining stay off-chain. Base stores lasting gem ownership.
- Deploy and mint gems on Base Sepolia before Base mainnet.

## Hiker look

Each wallet stores one hiker look on the Rattle API. The live trail draws that saved look for the owner and for every nearby player.

Customizable fields:

- Body and height
- Face, skin, and hair
- Shirt, pants, boots, and pack
- A small set of trail colors

The first sign-in assigns a unique default look for that wallet. The player can change the look before or after a run. A saved look returns on the next wallet sign-in, including on another browser.

Two live hikers stay visually distinct. If a chosen outfit would copy another live hiker, that wallet keeps its own face and body. Nearby players see the saved look, trail name, stance, and movement. They do not see wallet secrets.

The browser never invents another player's look. The Worker reads the API record after the wallet session is open, then the Durable Object sends that look with the nearby view.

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
- `tailBand`: none, single, double
- `markSeed`: unique blotch, band, and speckle placement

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

Most NFT collections keep a few traits on only 10 pieces. Those snakes stand out and can carry higher collector value. Rare marks stay natural to the snake: blotches, color, eyes, and rattle shape.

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
- Claim a found newborn when the wallet can pay gas and the $1 fee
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

## What other players can see

Public to a player: trail name, saved hiker look, season, nearby hikers, nearby revealed snakes, nearby newborns, nearby gems, bite counts for the current run, scores, and claimed snake traits including age.

The board is shared. Players do not each get a private set of newborns or gems. A claim still clears that newborn for everyone. A gem mint still clears that gem for everyone.

Hidden: players, snakes, newborns, and gems outside sight range. A moving snake inside sight range may be seen. Nearby hikers hear a rattle. A still snake under or behind cover stays hidden until close range, rattle, move, or strike, and only if it is already inside sight range.

Names stay constrained: 1 to 24 characters, letters, digits, spaces, `-`, and `_`. Show text with `textContent`. Never use `innerHTML`.

## CRUD in the game

- Create: start a run, save a hiker look, claim a found newborn, mint a mined gem, store a finished score
- Read: landscape, season, live trail, saved hiker look, snake traits and age, gem records, run scores, all-time totals
- Update: move, crawl, crouch, jump, climb, hide, rattle, jump-bite, hunt, pick up a pick, mine, bite count, snake age, hiker look
- Delete: abandon a run. A claimed snake stays claimed. A minted gem stays owned. A saved hiker look stays with the wallet.

## Live trail and lasting records

```mermaid
flowchart LR
    player[Player]
    worker[Cloudflare Worker]
    trail[Live trail]
    api[Rattle API]
    records[Scores, snakes, and gems]
    base[Base mint]
    player --> worker
    worker --> trail
    worker --> api
    api --> records
    player --> base
    classDef box fill:none,stroke:#64748b,stroke-width:1.5px
    class player,worker,trail,api,records,base box
```

- The Cloudflare Worker serves the game, sets the player cookie, proxies `/api/*`, and talks to a Durable Object for the live trail.
- A Durable Object is server-side code on Cloudflare, like a Worker with a name and private storage. It runs in one Cloudflare location, on one thread, at a time. Every player on the trail talks to that same object. It does not run in the browser.
- Cloudflare docs compare a Durable Object's single thread to a browser event loop. That is a programming model, not a place. The player's browser only draws the trail and sends moves.
- The Worker does not keep a lasting cache of player or snake locations. Cloudflare can stop and restart a Worker isolate at any time.
- The Durable Object holds the live locations of players and owner-played claimed snakes, plus height, stance, hiding, strikes, bites, rattles, newborn spawns, mine picks, gems, and the time-weighted snake count used to scale each hike's finish score. Collision, jump, climb, crouch, and water movement are checked there.
- Uniqueness and the 10,000 claim cap live on the Rattle API, also server-side. The API stores used trait keys, rare-slot counts, and claimed snakes. The browser never assigns traits or claim numbers.
- Walking, crawling, hiding, jumps, and bites stay on the Durable Object so the live game does not wait on the API hop.
- Newborn birth uses both sides. The Durable Object spawn alarm fires after the random 1 to 24 hour wait, then checks that claimed and unclaimed snakes together are still under 10,000. It then picks one or two birth places and asks the Worker to create the records. The Worker calls the private Rattle API. The API draws unused traits, reserves any rare slot, stores the newborn, and returns the newborns. The Worker publishes each snake's image and metadata to Arweave and stores those ids. The Durable Object places a newborn on the live trail only after that publish finishes. A player sees an unclaimed snake only after walking into sight range. The Worker never invents traits or spawn times on its own.
- After a batch is published, the Durable Object schedules the next spawn for a random time 1 to 24 hours later. Unclaimed snakes stay on the trail.
- If the snake is claimed, the API turns the newborn into a claimed snake. The Durable Object then removes that unclaimed snake from the live trail and tells every player who currently has it in sight.
- A claim stays closed unless the wallet has enough ETH for gas and enough ETH or USDC for the $1 fee. A short wallet leaves the newborn on the board.
- Spring can still favor the short end of the wait. The wait and the claim gate still apply.
- Each browser opens one secure WebSocket, `wss://rattletrail.com` or `wss://testnet.rattletrail.com`, to the trail Durable Object through the Worker.
- The live trail admits only players signed in with a Base wallet. The Worker checks the wallet session before the socket joins.
- A player is active while the socket is open and a heartbeat or game action arrived in the last 60 seconds. Otherwise the Durable Object removes that hiker or snake from the live trail and tells the other players.
- 10,000 is the lifetime claim cap. It is not the concurrent player count. Only signed-in active players appear on the live trail.
- One Durable Object holds the live trail. Each signed-in active player keeps one WebSocket. Nearby views cut the traffic on those connections. They do not remove the connection.
- A hiker sends a move, crouch, jump, or climb. A snake player sends a crawl or a jump-bite with a direction. The Durable Object checks collision, water, height, and reach, then stores the new location, height, and stance. A snake that jumps from higher ground falls to the next lower layer.
- The Worker loads the wallet's saved hiker look from the API and gives that look to the live trail.
- Each update is filtered per player. The Durable Object sends only hikers, snakes, newborns, and gems inside that player's sight range. A still snake in cover stays out of the payload until it is close, rattling, moving, or striking.
- A claim still updates every player who currently has that snake in sight, and it stays gone as an unclaimed snake for anyone who arrives later.
- Move and heartbeat traffic is rate-limited so one Durable Object stays under its soft request limit.
- The 1,000 requests per second figure is a soft limit for one Durable Object. It is the same on Workers Free and the $5 Paid plan. Paid raises the monthly request quota. It does not raise that per-object throughput. If the trail object is overloaded, Cloudflare queues extra work, then returns an overloaded error. The game does not wipe the trail. Some moves, strikes, or claims can fail or lag until the load drops.
- On an overloaded error, the Worker and page do not retry at once. Retrying makes the overload worse. The page keeps the last nearby view, drops the failed action, and shows that the trail is busy.
- Lasting claim records stay on the API. A failed claim can be tried again after the trail is no longer busy.
- The page draws nearby hikers by sliding them toward the latest received positions, so motion looks continuous between updates.
- Use the Durable Object WebSocket Hibernation API so idle trails do not stay billed in memory.
- Send a small heartbeat so home routers and proxies do not drop a quiet connection.
- If the WebSocket cannot open, do not start the game. Show that this network cannot play Rattle Trail, and leave the trail unloaded.
- The Rattle API stores claimed snakes, unclaimed snakes, Arweave metadata ids, ages, season, gem records, run scores, all-time totals, and each wallet's hiker look.
- `GET /season` returns the current season and time of year.
- The Worker times each API call and returns `apiMs` beside the browser's total time. The page shows both, so Rattle speed stays visible behind the private hop.
- A trail-map speed panel calls `/health`, `/search`, and note list/read through the Worker and shows API milliseconds and total milliseconds.
- `/health` and `/search` stay on the private API. The public site never exposes those API routes. A public health or search URL would still be a DDoS target.
- Until the API is hosted, lasting scores can live in the Durable Object, and the Worker shows a clear offline state for API-only reads. Cloud Run deploy stays out unless asked.

## Scale-out if needed

The first trail uses one Durable Object. That is enough while concurrent signed-in players stay within one object's soft request limit.

A million registered users is not a million live players. Only signed-in active players sit on a trail.

If concurrent load outgrows one object, split the live game into many trail Durable Objects:

- Each trail object holds its own live hikers, snakes, and nearby views.
- The Worker assigns a joining player to a trail with room.
- The Rattle API stays the global registry for unique traits, rare slots, claims, the 10,000 cap, scores, and season.
- Newborn batches stay globally scarce. The API creates the newborn, then one trail receives that batch. A claim on that trail clears the newborn for everyone.
- Scores and claimed snakes stay global across trails.

Cloudflare can run many Durable Objects. Workers and static files already scale out. The $5 plan would no longer be the expected bill at that size.

## DDoS and cost

The Worker and the Durable Object are server-side code on Cloudflare's network. The game page runs in the browser. The Worker holds secrets, checks cookies, and calls the API. The Durable Object holds the live trail.

Cloudflare Workers Free includes 100,000 Worker requests per day and 10 ms CPU per request. Static game files are free. Durable Objects on Free include 100,000 requests per day. Going over a Free limit fails later requests that day. It does not create a surprise bill.

A live multiplayer trail burns Durable Object requests quickly, because every move, heartbeat, and alarm counts. Free is enough for a short private test. A public trail with signed-in players needs Workers Paid. There is no HTTPS polling fallback.

Cloudflare host cost for this demo:

- Workers Free: $0. Useful for a short private test. Durable Objects stop after 100,000 requests a day.
- Workers Paid: $5 per month minimum. The demo will use this plan. Static game files are free. Worker requests include 10 million a month. Durable Objects include 1 million requests and 400,000 GB-s a month.
- Incoming WebSocket messages bill at 20 messages per Durable Object request. Outgoing broadcasts and protocol pings are free.
- One trail Durable Object with hibernating WebSockets should stay near the $5 floor while concurrent signed-in players stay modest. A busy trail may add Durable Object request overage. Duration for one object stays near the included amount. Nearby views keep each update smaller.
- A million-user scale-out would use many trail objects and a larger Cloudflare bill. That path stays out of the first build.
- SQLite storage for live trail state is tiny next to the included Paid storage.
- Custom domain DNS and HTTPS on Cloudflare are free on the Cloudflare Free website plan. Namecheap domain renewal is separate.
- The Rattle API host is not a Cloudflare cost. Cloud Run stays deferred unless asked.
- Use hibernating WebSockets, a Durable Object spending limit, and an email alert. Skip standard `accept()` WebSockets, which keep the object awake and bill duration for the whole connection.

Official prices: [Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/) and [Durable Objects pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/).

Game code in the browser is public. A secret hidden in that code can be copied, so it cannot prove a call came from the game.

The protection is to keep the API off the public internet:

- Players talk to `https://testnet.rattletrail.com`. Production at `https://rattletrail.com` stays offline until the game is ready. Game documentation lives with this repo. `https://rattle-tiny-api.com` is for framework documentation only.
- The API host stays private, including `/health` and `/search`. Cheap public routes can still be flooded.
- The Worker serves the game, checks the player cookie, and rate-limits each player and IP.
- Only the Worker calls the Rattle API, with a Bearer key stored as a Worker secret. The page never receives that key when the Worker is written correctly.
- A Worker secret is still stealable if the Worker echoes it, logs it, ships it in client code, or if the Cloudflare account is compromised. The API host staying private is the stronger lock.
- Direct calls to the API host fail because that host is private, or because they lack the Worker key.
- Cloudflare sits in front of the domain and absorbs most flood traffic before it becomes game or API work.
- Request size limits, timeouts, and cheap rejected requests keep a flood from turning into a large bill.

A determined person can still replay public game actions through the Worker. Rate limits, cookie checks, and server-side rules stop that from becoming free scoring or unbounded cost.

Worker rules for the key: keep it in a Cloudflare secret, send it only on server-to-API requests, never put it in HTML, JS, error bodies, or logs, and rotate it if the Worker or account may have leaked.

## API work

Do the API work in `rattle-trail/api/` on the VM, one change at a time, with tests. Build it on the `rattle-tiny-api` framework. Do not add game routes or records to `rattle-tiny-api`. If the game needs a generic feature, such as listing or deleting stored records, add it to the framework as its own change first.

1. Serve a Rattle API in `api/` with health, Bearer keys, a store, and OpenAPI from the framework.
2. Add snake, newborn, gem, run-score, all-time total, aging, and `GET /season` records, with a 10,000 claim cap. Newborn create assigns unique traits and rare slots.
3. Add hiker-look records keyed by wallet: create a unique default on first read, then `GET` and `PUT` the saved look.
4. Keep an owner index and serve `GET /owners/{wallet}/snake`, so a join reads one record instead of scanning every snake.
5. Update OpenAPI, unit tests, and integration tests.

## UI and Worker

- Create `rattle-trail` as a sibling repo. Build and run it on the Linux VM.
- Static game in `rattle-trail`: HTML, CSS, and JS that draws a playable 3D trail with WebGL. No UI framework. The Worker and Durable Object live in that same repo.
- Draw the full large 3D landscape, many narrow trails on both sides of the river, multiple starts and finishes, at least three caves, a mineshaft, two or more cabins, three differently shaped ponds, a river with current, rocky cliffs with thin trails, grass that moves in the breeze, and the current season. Draw only nearby hikers, snakes, newborns, and gems. Keep each path tight, with little open ground beside it.
- Draw each live hiker from that wallet's saved look. Keep Microsoft copyright and MIT notices if Rocketbox assets remain in the build.
- Draw snakes as rattlesnakes from the concept paintings, with crawl, coil, jump, rattle, and bite motion.
- Draw background animals such as frogs and birds, with quiet seasonal calls. Keep them distinct from snakes.
- Hikers can walk through the river and wade through ponds. Snakes can swim, and they move faster than hikers in water. In the river, a swimming snake drifts downstream unless it grabs a rock or log.
- Collision keeps hikers out of solid objects. Hikers can crouch, jump, and climb where the board allows it.
- Snakes can crawl around the board. A hiker may see a moving snake inside sight range. Snakes can crawl under or behind many objects to hide.
- The snake player crawls the snake and can jump it in a chosen direction to bite. From higher ground, that jump falls to the next lower layer.
- Default camera is first person. A UI control switches to a following camera or a higher trail view. Keyboard moves the player. Pointer or drag looks. Click or tap can still walk in the trail view.
- Keep one trail WebSocket open and draw nearby hikers, snakes, newborns, and gems from the live updates.
- If the WebSocket fails, show a network-access message and do not load the trail.
- The sign-in screen lets a player connect a wallet, set a trail name, customize the hiker, and enter the trail.
- Hikers get search, claim, pick-up, mine, crouch, jump, and climb controls.
- Snake owners get crawl, jump-bite, hide, rattle, and hunt controls. Jump-bite uses the direction the player chooses.
- Draw nearby food sources. A successful hunt plays a short eat animation and awards the small hunt score.
- Play a rattle sound when a nearby snake rattles, including the random rattle every 1 to 3 minutes.
- Play soft ambiance sounds for nearby frogs, birds, and other background animals. Keep those sounds quieter than a rattle.
- The trail HUD shows role, bites, cooldown, score, season, nearby finds, nearby gems, selected snake traits including age, stance, and the view switch.
- A quiet debug panel can still show API milliseconds for health, search, and season reads through the Worker.
- Security headers: CSP with script hashes, `object-src 'none'`, `base-uri 'none'`, `frame-ancestors 'none'`, Trusted Types, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, and `X-Frame-Options: DENY`.

## Mint

- Base ERC-721, max supply 10,000.
- A wallet has no mint limit. Newborn spawn rate keeps claims fairly spread.
- Player pays gas in ETH.
- The player chooses ETH or native USDC for the $1 claim fee, the gem mint fee, and the 10 cent attestation fee.
- Native USDC on Base is Circle's token `0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913`.
- Claim pays a $1 fee in ETH or USDC to the creator Base wallet `0x7900Fa45781Aa25296E93853c32C6C0E9F1Ae377`.
- Rare achievements, such as a clean crossing or a first claim, can be written as Base attestations. Each attestation pays a 10 cent fee in ETH or USDC to the creator wallet.
- USDC fees use the dollar amount directly: 10 cents is `0.10` USDC, and $1 is `1.00` USDC. ETH fees convert the dollar amount at transaction time from a live ETH/USD price.
- A USDC payment still needs ETH on Base for gas.
- Claim badges stay game traits. They are not soulbound tokens.
- Mint stays closed unless the wallet presents a signed claim from the game. The live trail signs a claim only for a newborn or found gem that the wallet's hiker is standing beside. The signed claim names the chain, the contract, the item id, the wallet, and an expiry, so a pass works on one contract on one chain.
- The game records a claim only when the chain shows the wallet owns the token minted for that id.
- The contract stores each newborn id. One newborn can mint only once. If two wallets race, the first successful mint wins. The later transaction fails and does not take the fee.
- Payment and mint happen in one transaction. A snake is claimed only after that transaction succeeds. The API records the claim only after the mint is confirmed. A failed or unpaid transaction leaves the newborn unclaimed.
- A wallet without enough ETH for gas, or without enough ETH or USDC for the $1 fee, cannot start a claim. The newborn stays on the board.
- Traits are fixed at mint. Age and rattle count can change in metadata. `metadataUri` points at the snake's public traits.
- Gems mint as their own Base NFTs, separate from the snake ERC-721. The signed gem claim names the gem id and the wallet. One gem id mints once. A gem is owned only after that mint succeeds.
- The game rules stay immutable: 10,000 cap, fees, signed mint, one newborn per token, and one gem per token. Admin can pause, change the treasury wallet, and change the metadata base URI.
- Deploy and mint on Base Sepolia before Base mainnet.
- Live walking, bites, strikes, and mining stay off-chain. Base is for claims, gem ownership, transfers, attestations, and lasting proof.

## Other Base options still open

- Let a connected wallet be the player identity for the live trail, claims, and snake play.
- Remove a hiker or snake from the live trail when the wallet is disconnected or the player is idle.
- Require snake ownership to play as a snake.
- Use the mint timestamp as `claimedAt` for aging.
- Put snake art and traits in on-chain metadata.
- Show a Basename such as `name.base.eth` on the trail.

## Domain

- `rattle-trail` is the game repo. It deploys to `rattletrail.com`.
- `rattle-trail/api/` is the game's API and records service.
- `rattle-tiny-api` is the generic API framework the game API builds on. It holds no game code.
- `rattletrail.com` is the production domain. It stays offline until the game is ready.
- `testnet.rattletrail.com` hosts the test trail. It uses Base Sepolia and the Arweave testnet.
- `rattle-tiny-api.com` hosts framework documentation only. Game documentation stays with `rattle-trail`.
- Both domains are on the Cloudflare account. Assigned nameservers are `agustin.ns.cloudflare.com` and `sarah.ns.cloudflare.com`.
- Namecheap now points both domains at those Cloudflare nameservers.
- `rattletrail.com` is Active on Cloudflare. `rattle-tiny-api.com` is still Pending while Cloudflare finishes activation.
- After the game and docs are built, deploy the Worker and attach both custom domains.

## Build order

Keep the test trail playable after each change. Production stays offline.

1. Hiker animation: idle, walk, and jointed movement, with nearby hikers sliding between updates.
2. First-person camera and the view switch.
3. Collision, crouch, jump, and climb.
4. Water movement for hikers.
5. Unique saved hiker looks, with API records keyed by wallet.
6. Snake models that match the concept paintings, with player-controlled crawl, coil, directed jump-bite, rattle, and a fall to the next lower layer from higher ground.
7. Photoreal ground, trees, water, and grass that moves in the breeze.
8. Trail HUD and sign-in screen.

## Docs

Document the game API, its records, and its OpenAPI in `rattle-trail`. Leave the `rattle-tiny-api` README about the framework. Write the `rattle-trail` README for roles, scoring, aging, seasons, baby claims, mine gems, free entry, live trail, hiker looks, camera views, API speed meter, Base mint, ETH or USDC fees, attestations, and `rattletrail.com`. Keep game documentation off `rattle-tiny-api.com`.

## What I need from you during implementation

- Creator Base wallet: `0x7900Fa45781Aa25296E93853c32C6C0E9F1Ae377`. The $1 claim fee and the 10 cent attestation fee go here, in ETH or USDC.
- Wrangler is logged in on this laptop as `james.trefry@gmail.com`.
- Both domains are on Cloudflare, and Namecheap nameservers now point to `agustin.ns.cloudflare.com` and `sarah.ns.cloudflare.com`.
