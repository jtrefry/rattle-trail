# Rattle Trail

A 3D hiking game. The public trail is at [testnet.rattletrail.com](https://testnet.rattletrail.com) while production is still being finished. Hikers cross a shared forest without getting bitten. Snake players hide and strike. On a hike, a hiker can also search for newborn rattlesnakes to claim on Base, and explore two mines for gems.

Lasting snake and gem records stay on the private Rattle API in [`api/`](api/), built on the `rattle-tiny-api` framework. Players talk to `testnet.rattletrail.com`.

## Play the local build

With [Docker](https://www.docker.com/products/docker-desktop/) on a Mac, Windows, or Linux computer:

```sh
docker compose up
```

Wait for `play at http://localhost:8787`, then open [the local game](http://localhost:8787). Changes to the game are built as you save them. [`dev/README.md`](dev/README.md) has the details.

Without Docker, build on x86-64 Linux, with the Rattle libraries cloned beside this repo and Node.js 22 installed. [`server/README.md`](server/README.md) has the details.

```sh
npm ci --ignore-scripts
npm run dev
```

Open [the local game](http://127.0.0.1:8787). The built browser files are in the repo, so `npm run local` skips rebuilding them. Press Ctrl+C in the terminal to stop the server.

Practice records go in `server/data`. Select **Sign in** with the prefilled dummy address. Your hiker and cumulative score across both roles are saved against that address on this machine. The local configuration uses simulated gem collection and a practice snake, with no wallet creation, cloud sign-in, payment or mint. A second browser profile can join the same game with another dummy address.

Choose a western trailhead and reach any gold gate on the east side. Use **M** for the map, **WASD** to move, drag to look and scroll to zoom. Hold **Shift** while moving on dry ground to sprint for up to 12 seconds. Release early to recharge while walking, or empty the meter and wait 8 seconds for a full recovery. **C** crouches, **Space** jumps and **E** climbs. In Eyes view A and D turn. In High view click a destination to walk there. Press **Esc** for controls. **Leave game** opens a confirmation. Entry positions rotate within your chosen trailhead. You are hidden and immune for eight seconds. The eastern gate approach protects you while you cross to save. Listen for rattles and give coiled snakes room. One bite occasionally throws off your stride. A second bite brings stronger, more frequent changes of direction. Stop or correct your line as the hiker catches their balance. Three bites end the run. NPC ambushes are separate from the player count used for scoring.

Run `TZ=UTC npm test` for the map, rig and sound checks. The game rules are tested in [`server/`](server/README.md). Run `npm run test:hair` with Chrome installed for the WebGL color checks. Set `CHROME_BIN` if Chrome is outside its default location. The test uses a temporary loopback page, both Rocketbox rigs and all six hair colors. It compares the temples, nape, ponytail and skin from both sides at close range and checks the smaller wardrobe view.

### Fishing, cabins, and snake ambushes

In local practice, select **River · Fishing practice** to start at the central tackle stump. This shortcut has no claims or crossing rewards. On a normal crossing, look for tackle on the west side of each river ford. Press **F** at the stump to take the axe and knife. Click or press **F** for each of three hatchet swings at the same gold-banded willow. Cut the blue flax near the bank, twist it into line and bind the rod in three separate actions. Face open water and press **F** to cast.

Face water from dry land and press **F** to cast. Casts and splashes scatter fish. A bite on shore can scare a wider school for longer. When a fish reaches the float, the line tugs. Wait 1.4 seconds for the automatic reel, or move or press **F** to release it. A snake can cause the same tug. The pack holds one meal. Larger copper-colored salmon and smaller cool-colored trout share the river. Watch for hidden snakes that investigate the float during practice.

Take your catch to either cabin, enter from the south, and press **F** beside the iron range. Stay there for 3.5 seconds, then eat with **F** when ready. Trout heals one bite once per crossing. Salmon doubles a full sprint from 12 to 24 seconds for 45 seconds. A meal never clears the empty-stamina lock or restores clean crossing status. Cabins and their doorways exclude snakes. Departing hikers get 3.5 seconds of bite protection.

As a juvenile or adult snake, swim close to a bobber and press **F** to latch on. Stay attached to ride the line into a strike or press **F** again to let go. For solo practice, set Rowan to **Fish at the west bank** near a crossing. To ambush from a hollow log, press **F** by an open end, crawl to either end, aim out and strike. **F** also lets you leave without striking. In either mine, look for low, stone-rimmed fissures. **F** takes a snake through the rock in 1.8 seconds. Watch for gravel shifting on both sides during a crossing.

### Trail bag and walking stick

Press **I** or select **Bag** to inspect supplies. Select a tool to equip it or select the equipped tool to stow it. The bag stays live. The walking stick starts in hand. Fishing and crafting use the right tools automatically. The pickaxe and torch stay stowed after you leave a mine.

With the walking stick equipped, press **Q** within two meters of a coiled snake. A snake that waits for one second at the edge of a refuge can also be lifted from the safe side. Carry it to the cup by a cabin stove and press **Q**. This fictional dose heals one bite, or stays ready at the cup until you need it. You get one dose per crossing. Elsewhere **Q** releases the snake. A held snake has one **Space** attempt every ten seconds when the fangs flash. An early press spends that attempt. The snake escapes after 34 seconds.

The brass strip along the front of each porch marks the safe line. After a chase, press **R** within 3.5 seconds of reaching a porch or protected gate to fling pursuers within eight meters. A snake that stays at the porch edge remains eligible after the chase expires. Flinging recharges in 12 seconds and stops working the moment you leave safety, even during temporary bite protection.

For a local drill, select **Cabin · Chase practice**. Hold **W** and stop on the porch. The practice snake follows without biting. Try **R**, or wait for **Q** and take the snake to the cup. You begin with one bite so you can see it heal. Practice awards no points or snakes.

### Cabin basement

Step toward the floor hatch opposite the stove and press **H** with no snake on your stick. Walk around with **WASD**. Select **1** for West Bank or **2** for East Bank, or click the corresponding exit. You arrive inside the selected cabin. Basement travel grants no exploration credit.

### Tracking newborns

Leave the path and watch for disturbed leaves, shed skins and slither marks. Fresh signs suggest the direction the snake traveled. Older signs fade. As a hiker, get within three meters of an unclaimed coil and press **F**. Six local patterns return in new cover roughly 90 to 150 seconds after a claim. Claimed snakes stay with your dummy address even if the crossing fails. No NFT is minted in practice.

Regular maps share a population of wild snakes. The server aims for 12 snakes in total, with at least four wild snakes until 12 distinct active snake players are present. With five active snakes there are seven NPCs. Qualifying requires movement over time. Duplicate wallets, idle sessions, hatchlings confined to a nest and wallets also hiking on the map do not displace NPCs. The population adjusts every five seconds. Nearby encounters, carried snakes and line riders finish before their spots can rotate out of sight.

Roughly half pursue. The server varies the occupied trail margins, pine trunks, river cover, mine fissures, warning time, pursuit duration and fishing responses. NPCs cannot be claimed and never add to the score multiplier, bite credits or player stop rewards. The isolated river drill keeps repeatable line ambushes for testing. Nest placement and wandering keep clear of sanctuaries. Listen for the warning, watch for the coil and sidestep the strike. Rattles mix the original two tones with dry, hollow and short shakes. A warning indicates a broad direction. Loudness varies independently of distance. Unclaimed snakes are quiet and harmless.

### Collect as a snake

Choose **Rattlesnake**. The local practice adult works even with an empty collection. Follow the scent arrow to nearby birth cover. Fresh vibrations and a soft rattle mean a newborn moved recently. Open **M** on the surface for your habitat clues. Move within 3.25 meters of an unclaimed snake, press **F** once, and stay coiled until the bar fills. Moving, attacking, pressing **F** again or losing contact breaks the bond.

In local practice only, three credited bites unlock **B** to call one missing pattern from the same pool. Each opposing wallet counts at most once per ten minutes. If no missing pattern is available the three credits remain saved. The drill, Rowan and self-bites are excluded. This experiment has no live mint path.

A local bond takes up to 2.4 seconds. Another player can claim the animal during that time. The first successful claim removes that one snake for everyone. The winner can play it from camp. A first bond with a missing pattern banks 250 points before bonuses. Other individuals join your collection without a repeat award. The river practice shortcut cannot claim or earn points.

### Practice as a snake

Choose **Rattlesnake** and enter as the adult or one of your hatchlings. During their first day hatchlings slow down over the last 1.5 meters of their eight-meter range. Follow the boundary or turn back when the hint appears. Rowan, a practice hiker, searches for snakes, investigates signs and rattles, and remembers a last sighting briefly. You can hide in cover and slip away. Press **Esc** to set Rowan’s pace and choose Search, Run away, Patrol, Stand still or No practice hiker. **Apply and reset nearby** restarts the drill in front of you where the terrain permits. Try Stand still for an easy target. Use **Shift** to burst for three seconds, followed by eight seconds at reduced speed. Press **Space** for an automatic strike inside a 120° forward cone. **C** coils for 360° reach. Returning to a crawl takes 0.36 seconds. Walls and protected hikers block hits. Your body stays planted. The HUD reports each bite, miss and prey catch. Rowan shows the same unsteady posture as a bitten hiker. Three bites complete the drill. Rowan never claims finds, earns points or affects another player.

### Field notes

Open **Field guide** at camp or **M** on a hike to see the six local diamondback patterns. Approach within four meters of a missing pattern to earn 100 points once per hike. Claiming a new pattern adds 250. Other individuals of a pattern you already own can join your collection without scoring again. A clean solo crossing adds 100. Each distinct opposing snake wallet that moved or scored a bite or hunt in the last minute raises the crossing bonus. Reach a gold gate to bank your points. Three bites cost you the run's points. Your previous total stays intact.

### Individual snake history and practice swaps

At camp, select **Rattlesnake**, choose a snake you own and open **History**. The animal keeps its original ID, hatch date, credited bites, stops, hunts, bonds, best leaderboard place, milestone marks and dated swap history. Its title reflects whether it has mostly ambushed, hunted or bonded. The shared practice adult has no personal record. Older local snakes start with their original hatch date and zero verified events. Prior play cannot be reconstructed from wallet totals.

**Leaderboard → Individuals** ranks the top 20 animals by total credited actions. Open a name to inspect its history. A stop is a failed crossing by a player the snake received credit for biting. It can be a shared assist. Practice targets, self-bites and actions beyond the normal scoring limits earn no combat credit. Each completed bond counts once, including a second animal with a pattern you already know. Ties share a place. The current owner's identity is private. Role bonuses and trading never add to an animal's rank.

To try a local swap, sign in with different dummy addresses in two separate browser profiles. Both need an owned snake at camp.

1. The first player selects a snake, opens **Swap snakes** and creates a code.
2. The second player selects their snake, enters the code in **Swap snakes**, reviews the other animal and approves the pair.
3. The first player chooses **Refresh swap**, inspects the reply and confirms. The second player refreshes to see the new collection.

Either player can cancel before confirmation. Codes expire after ten minutes or a server restart. The game rechecks both owners and moves the pair together. A snake in play cannot change hands.

Your personal scores, field guide discoveries, clues, amethyst ability and eligibility for first-pattern points stay with you. A swap changes the collection count only. Milestone markings appear beside the portrait and in history, leaving the in-world body and camouflage unchanged. Titles never affect movement, strike distance, cooldowns, sensing, bonding or bonuses. The existing age rules still apply. The free practice adult has full adult capabilities.

This feature uses local storage and simulated one-for-one swaps. Dummy addresses do not establish real ownership. No real sale, fee or blockchain transfer takes place. Live support requires the private Rattle API to store history by immutable newborn ID and verify the current token owner on Base. Wallet totals must stay separate.

### Leaderboards and habitat clues

Choose **Leaderboard** at camp or press **Esc** on the trail. **This run** compares active runs on the shared trail. **Hikers**, **Snakes** and **Overall** show all-time banked scores on this local server. Each view shows the top 20 positive scores. Your entry is marked **You**. Older crossing totals enter the rankings the next time you bank points.

Hikers bank at an east gate. A snake banks 50 for biting another player, plus 25 if that hiker subsequently fails the same run. Each pair of wallets can score one such encounter per ten minutes. A hunt pays 10, up to three per ten minutes. Rowan, the river practice shortcut and bites on your own wallet pay nothing.

Every 300 combined points earns a private habitat clue for an available pattern missing from your personal field guide. If there is no eligible pattern, the credit waits. Open **M** in either role to read it. Clues do not reserve a snake, add to the supply or grant a mint. Find the newborn and claim it as a hiker or bond with it as a snake. Only the actual amethyst gives distant hearing.

At camp, the less played role can show a 5–25% bonus, fixed when you join. The local server looks back 30 minutes, counting at most one active role per wallet per five seconds. Travel, new sightings, successful claims and scoring snake actions count. Idle time and the fishing drill do not. After at least 12 active samples, a role below 45% earns 5% for each five percentage points of shortfall, capped at 25%. The server refreshes the offer at camp. Restarting it clears recent activity but keeps saved scores. This is a local balancing experiment. Multiple dummy addresses are easy to create, so these limits cannot establish unique players or guarantee a 50/50 split.

Search assistance also uses the last 30 minutes. The server compares active time by role. Once both roles have at least 12 active samples and four claims between them, it also compares claims per active hour. With enough examples, it compares average active time spent on successful searches and the share of sightings that became claims. An unsuccessful sighting counts after 90 seconds. Reconnecting to see the same animal again does not add a sighting.

At the next join, the disadvantaged role can get up to five steps of assistance. Each step adds 0.8 meters to trail detection, 0.4 meters to sight and 0.1 meters to reach. For snakes each step also shortens the coil by 0.2 seconds. With full assistance, bonding takes 1.4 seconds. The bonus cannot move an animal, create one, or reserve it. Sparse activity may provide only population data.

### Explore the mines

Juniper mine is west of the river and the Old mine is east of it. Approach either timber entrance from the south. Press **F** for the pickaxe and torch, then **F** again to enter. Press **T** to toggle your torch. The survey map (**M**) fills in as you enter each section. Gold marks rail lines and teal marks caves. Each mine has its own survey for the current run. Stand in front of a seam, hit **F** four times, then press **F** again to collect the gem. Return to the shaft entrance and use **F** to leave.

Clusters of stalagmites at wider junctions and upper landings give you room to circle back and break a snake’s line of sight.

Look beside the northern seams for side passages. Walk up the timber stairs to cross a 35-meter suspension bridge. A second climb reaches the upper loop, 11.2 meters above the original tunnels. The Old mine has a bell you can ring with **F** and a survey camp. Juniper has calcite falls, an opal shelf and a star grotto. Violet routes and amber stairs appear on your survey as you explore. Circle the stalagmites on the landings and in the mineral chambers to break a pursuing snake’s line of sight.

Watch the shale at the first rail junction. A torch reveals coiled snakes up to 11 meters away when the passage is clear. They can cut across your path after a warning. In local mode, choose either **Upper cave practice** start for a shortcut to the stairs with a torch, pickaxe and three practice ambushes. Practice disables mining, claims and crossing rewards.

On the surface open **M** and read the field notes. A stone names a region and a landmark when a corresponding snake is present. Turquoise tracks the slate banded pattern in practice. The region changes when that pattern returns. On a live trail the six stones refer to current finds and the notes describe the pattern on the API record. A successful crossing keeps the clues for later hikes. Exploration works without a stone.

Collect **Amethyst** in the Old mine to hear distant rattles immediately. A successful crossing saves this ability with your clue, even if you already collected the ash speckled pattern. Outside, an ordinary call reaches 9 to 14 meters. Amethyst adds eight meters. Distant calls sound softer and diffuse, without a bearing or marker. Nearby calls retain their usual directional sound. Practice ambushes give one early warning without starting the chase. The perk does not change sight, collectible discovery or bite range.

The practice build gives gems no separate score, currency or mint. Collecting a pattern closes its search. The live configuration retains the original gem mint and scoring rules, pending a decision on the live economy.

### Spawn and claim checks in this build

The server draws a separate 32-byte random value per snake and rejects sites on trails, in water, in obstacles and near buildings. It selects among 15 regions. The browser receives a collectible’s position only within four meters with an open path. Nearby tracks describe previous movement. After 3, 9 and 21 claims on the shared trail, signs last 75, 60 and 45 seconds respectively, down from 90. Detection range falls from nine meters to six. The difficulty thresholds are starting values for playtesting.

Save a copy of the commitments from `GET /spawn-proofs` before a claim. The route also lists the last 64 completed reveals. Compare a reveal against that earlier list using the packaged verifier, for example with saved JSON files named before.json and after.json.

```sh
node src/verify-spawns.mjs before.json after.json
```

This checks the initial draw against a previously observed commitment. It cannot rule out a server operator discarding draws, prove the subsequent path or prevent coordinated scouting. The client still has terrain and tunnel geometry for rendering. The survey hides unexplored areas in the UI only.

Live claim passes require an authenticated active player and a two-minute reservation. For a snake claim, hikers need a discovered snake within reach and snake players must complete a bond within reach. Only hikers can claim a gem after four personal strikes at the seam. Completing a live bond enables the mint prompt. It never initiates a payment on its own. A reservation covers one find at a time per wallet. Confirmations check the find ID in the successful mint transaction and verify current token ownership.

Before enabling live minting, configure the trail server's secrets `SESSION_SECRET`, `CLAIM_SIGNER_KEY` for snakes and `GEM_CLAIM_SIGNER_KEY` for gems. Deploy the two contracts with different corresponding signer addresses. Each pass binds the chain, contract address, find, wallet and expiration. The server also requires separate signing keys when both contracts are configured. Use distinct keys per environment. Replace `SESSION_SECRET` to end existing sessions. To rotate the snake key, pause the collection, call `setSigner` with the new address, update the server's key, and unpause. The gem collection has no `setSigner` yet. The trail records a mint by asking the contract who holds the token for that find. It keeps asking until the chain answers, so a player who is bitten, finishes or disconnects while paying keeps the snake. The find is not offered again until the pass has expired and the chain shows no token.

## Status

The test trail is live at [testnet.rattletrail.com](https://testnet.rattletrail.com). Production at `rattletrail.com` is offline until the game is ready. `RATTLE_ENV` selects the environment: `local`, `test`, or `production`. Test uses Base Sepolia. Local `TRAIL_FAST=1` still allows a typed wallet and a local claim. Public play needs a signed wallet session. This branch gives both roles free entry and offers a loaner snake. Claims need a confirmed Base mint after the contracts are deployed on Base Sepolia. The gem mint fee dollar amount is still open, so gem contracts stay undeployed until that amount is chosen. Lasting records stay on the private API, on the same machine as the trail server.

## Run with the private API

Build and start both. [`api/README.md`](api/README.md) lists the API's routes.

```
cd api
bazel build //:trail_api
PORT=8082 API_KEYS=dev-key DATA_DIR=data ./bazel-bin/trail_api
```

In another terminal:

```
cd server
bazel build //:trail_server
RATTLE_ENV=test API_URL=http://127.0.0.1:8082 API_KEY=dev-key SESSION_SECRET=$(openssl rand -hex 32) ./bazel-bin/trail_server
```

A connected trail requires signed play. Production keeps the 1 to 24 hour spawn wait.

## Deploy

[`deploy/README.md`](deploy/README.md) covers the server behind `testnet.rattletrail.com`. Production stays offline.

## Play

A player signs in with a Base wallet and stays on the live trail while active. Roles switch between runs.

- **Hiker.** Start at a trailhead and reach any finish. Avoid bites. On that same hike, search for newborns and mine gems.
- **Snake.** Play one owned snake. Hide in cover, strike at hikers and bond with unclaimed snakes.

Three bites end a hiker run, including while searching or mining. The hiker starts again from a trailhead.

The board is one shared 3D trail: narrow paths on both river banks, ponds, cabins, caves, cliffs, and two mines. Players see nearby hikers, snakes, newborns, and gems only inside sight range. The forest mixes evergreen stands and golden foliage.

## Free entry and optional transactions

Both roles enter free. A starter adult is available on loan without ownership. Gas for optional transactions still needs ETH on Base. Claim fees, gem mint fees, and attestation fees stay separate.

## Newborns and claims

At most 10,000 snakes can ever exist, claimed or unclaimed. One or two newborns appear after a random wait of 15 to 60 minutes, about 56 a day, so all 10,000 take about six months. The wait goes on while 40 are unclaimed, or while no drawn snakes are left. A wallet has no claim limit.

Finding a newborn is not claiming it. A claim needs a Base wallet, a mint, user-paid gas, and a $1 fee in ETH or USDC. One newborn mints once. The first successful mint wins. Early claims keep badges: `first-100`, `first-1000`, `first-10000`.

An unclaimed snake stays near its birth place for up to a day, then it can wander and grow. It stays claimable and cannot bite. Within biting distance it glows so either role can recognize it. Each snake has unique visible traits. Unclaimed snakes age from `bornAt`. Claimed snakes keep that same age.

## Mine gems

Inside the mineshaft, a hiker can pick up a pick and mine a gem if one is found. Finding is not owning. The gem goes to the hiker only after a successful Base mint. Gems mint as their own NFTs, separate from the snake collection. One gem id mints once.

## Scoring

Each finished or failed run stores one score. All-time totals add those scores.

Hiker finish scores scale with the average number of live snakes during that hike. A clean crossing pays the most. Find and claim points stay flat. Snakes score for bites, blocked clean crossings, and hunts.

Leaderboards: this run, all-time hiker, all-time snake, and all-time overall.

## Live trail

```mermaid
flowchart LR
    player[Player]
    cf[Cloudflare proxy]
    trail[Trail server in Rattle]
    api[Rattle API]
    records[Scores, snakes, and gems]
    base[Base mint]
    player --> cf
    cf --> trail
    trail --> api
    api --> records
    player --> base
    classDef box fill:none,stroke:#64748b,stroke-width:1.5px
    class player,cf,trail,api,records,base box
```

The trail server serves the game, keeps the API key, and runs the live trail. Walking, hiding, strikes, and mining stay on that live trail. Lasting claims, gems, and scores stay on the API, which listens on localhost beside it. Cloudflare proxies the site.

The page shows API milliseconds beside the browser total, so Rattle speed stays visible. A trail-map speed panel calls health, season, and totals reads through the trail server.

## Base

Live walking, bites, strikes, and mining stay off-chain. Base is for claims, gem ownership, transfers, attestations, and lasting proof.

- Snake collection: ERC-721, max supply 10,000
- Fees: ETH or native USDC, paid to the creator wallet. ETH amounts convert from the Chainlink ETH/USD feed at transaction time
- Joining never spends credits or starts a transaction. Historical credit records remain read-only in the updated contract source.
- Rare achievements, such as a clean crossing, can be written as attestations for 10 cents
- Game rules stay immutable. Admin can pause, change the treasury wallet, replace the game's signing key, and replace the contract that describes the snakes
- Deploy and mint on Base Sepolia before Base mainnet. Gem mint stays closed until the gem fee dollar amount is chosen

Native USDC on Base is Circle's token `0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913`.

### Snakes on the chain

The contracts hold a snake's traits and the addresses of its three pictures: newborn, juvenile, and adult. A marketplace is always given the one for the snake's age.

| Contract | Part | Can it change? |
|---|---|---|
| `RattleSnakes` | Owner, birth traits, picture addresses, birth and mint times, the 10,000 cap, one mint for each newborn | Never |
| `RattleSnakes` | Badges | The game's key can add them, never remove them |
| `SnakeArt` | Trait names, age, stage, and the site the addresses belong to | Admin can replace it with `setArt` |

![Four snakes, each as a newborn, a juvenile, and an adult](docs/images/snake-stages.webp)

The scene is the snake's birthplace, one of eleven. Most pupils are slits. The rarest are galaxies. Most fangs are ivory. The rarest are gold and crystal.

Eleven epic sets, one for each birthplace, bring matching traits together. At most 10 snakes get each.

![The eleven epic sets](docs/images/snake-epics.webp)

![The eleven birthplaces, the six kinds of pupil, and the eight kinds of fang](docs/images/snake-traits.webp)

- We draw the pictures before a snake is born, from the game's own 3D snake: see [`tools/snakes`](tools/snakes/stock.mjs). No player's browser takes part.
- The signed mint pass includes the snake's traits and picture addresses, so a player cannot mint a rarer snake than the one they found, or choose its picture.
- Age and stage are worked out whenever a wallet asks, so growing costs nothing.
- On the test trail our own server keeps the pictures, which is free. Production will keep them on Arweave: the server is to upload a snake's three pictures just before its birth, so the cost is spread over the births. That upload is not built yet.
- The contract announces changes with [ERC-4906](https://eips.ethereum.org/EIPS/eip-4906), so marketplaces refresh the picture.
- The trait lists in `SnakeArt.sol` and `api/src/traits.rt` must stay in the same order. Only add to the end of a list. `npm test` compares them.
- Live play, scores, and unclaimed snakes stay on the server.

Admin is the wallet that deploys, and it cannot be changed. It can replace the signing key and the art, so on Base mainnet it must be a well-protected wallet, chosen before deployment. The contracts also need an independent security review first.

To test the contracts, with Docker:

```
npm run test:contracts
```

To replace the test collection on Base Sepolia, see [`deploy/README.md`](deploy/README.md#test-contracts).

### Trading and hosting fees

The source contracts for both collections inherit `TrailTrading`. A direct resale sends 2.5% of the listed price to the configured treasury for hosting and the rest to the seller. A 20 USDC purchase sends 0.50 USDC to the treasury and 19.50 USDC to the seller. The fee rounds down to whole units of wei or millionths of a USDC. Listings too small to pay any fee are rejected. A failed payout reverses the sale. The operator uses the proceeds to pay hosting bills.

The owner calls `list(tokenId, price, inUsdc)` or `cancel(tokenId)`. The buyer reads `listings(tokenId)` and calls `buy(tokenId, listingId)` with the exact ETH amount or prior USDC approval. Changing the listing invalidates the previous ID. Gifts clear listings and carry no fee. Outside marketplaces can read the same rate via [ERC-2981](https://eips.ethereum.org/EIPS/eip-2981). Payment on those platforms is voluntary.

These changes are contract source only. The practice game has no trading screen or paid transactions. Existing deployments do not change. Before deployment, verify treasury, signer, native USDC and feed addresses, review the mint authorization and test the full flow on Base Sepolia. The contract tests use a local VM and simulated balances.

## Art

The title illustration and the bark, dirt, moss, trees, understory, pack and rock textures were generated for this build with OpenAI image generation. The forest combines textured trunks, layered foliage, solid terrain and instanced plants. The two base hiker rigs use separate clothing colors and a fitted pack.

Hikers use MIT Microsoft Rocketbox avatars. Keep the Microsoft copyright and MIT notice with those assets. Source: [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox). The browser files are the low-detail glTF conversions from [rocketbox-threejs](https://github.com/ch-bas/rocketbox-threejs), with `public/avatars/LICENSE-ROCKETBOX.md`. Rattlesnakes, hatchlings, and bullfrogs use MIT three.js Procedural Animals, with `public/LICENSE-PROCEDURAL-ANIMALS.md`. The lizard, mice, birds, fish, and gems are original models.

## Docs

- [docs/plans/rattle-trail.md](docs/plans/rattle-trail.md): locked game plan
- [docs/architecture/](docs/architecture/README.md): system layout
- [docs/architecture/network.md](docs/architecture/network.md): how the live test trail is connected
- [AGENTS.md](AGENTS.md): notes for AI agents

## License

MIT License. See [LICENSE](LICENSE). Copyright 2026 James Trefry.
