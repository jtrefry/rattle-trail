# Rewards

Status: a first draft is built: fewer finds that are worth more, the pack, medicines, tonics, nerve, and one score. [The finish line](finish-line.md) says what is left. It goes with [the universe](universe.md) and [Vesper](vesper.md).

## The whole game in one line

**Explore, carry what you can, and get home.**

It is true in the valley and on every other world. Anything that does not serve it should go. Today the game has two scores, a satchel, a nerve meter, charms, gems with rules of their own, and finds that turn up wherever you walk. Adding tanks and tonics on top would be a patch on a patch. So the rewards are rebuilt first, and the worlds use the same system with no special cases.

## Each reward has one job

| Reward | Its job |
|---|---|
| **Tonics** | Open worlds |
| **Supplies and medicine** | Let you stay longer, and get you out of trouble |
| **Treasures** | Fill collections and win companions |
| **Amber** | Buys gear and looks |
| **Rank** | Shows who you are |

If a new idea needs a sixth line, it probably belongs in one of these five.

## What a glint is

A glint is the sparkle on something real, lying where it belongs: a feather under a nest, a tin left on a cabin shelf, a fossil in a cave wall. There are **far fewer than today, and each one matters more**.

| Kind | How it looks | How common | Examples |
|---|---|---|---|
| **Supplies** | A low, steady glow | Common | Water, food, a warm stone, a half-full tank |
| **Ingredients** | A slow pulse, rising like a bubble | In known places, never by luck | Foxfire, a moonflower, a crystal |
| **Treasures** | A quick, bright twinkle | Rare | The 60 finds of today, and new ones |

They differ in shape and movement as well as color. Every player sees their own, so nobody can take yours.

## Vials

![A round glowing tonic for Vesper, three tonics not yet known, and four medicines that are not vials: a bandage, a tin, a cloth, and a pouch.](../images/maps/vials.svg)

**Tonics open worlds.** Each world has one, bright and glowing, and like no other.

- **You brew it once, and it is yours for good.** The vial never empties. Gathering for every trip would be a chore.
- **It is the key.** Set it into the stone ring. The ring fills with its color, and opens.
- **You take one sip as you go,** and your body learns to live there. For a moment your veins glow through your sleeves, and everybody near can see it.
- **Every tonic has a silly side effect,** harmless and gone in ten seconds. Everybody near sees it too. Your ten seconds begin when you can see the new world, and not while it is still being drawn. The last tonic has one too: for ten seconds, nothing happens at all.
- **No side effect ever fools anybody about a snake.** While the Frost Tonic slows everybody else down, every snake is drawn just where it is. What a tonic leaves on you, such as Plume's feather in your hat, stays until you leave that world.
- **They stand in a row on your shelf at camp.** That row is how far you have come, with no number needed.

**Medicines fix what goes wrong.** They are for the trip, and are used up. **None of them is a vial,** so nobody mixes up the thing that heals with the thing that opens worlds. Tonics are big, round, and glowing, and hang from your belt, one for each world that is open to you. Medicines are small, dull, and packed away.

| Medicine | What it is for | What happens until you use it | The free way |
|---|---|---|---|
| **Antivenom**, a wrapped bandage | A bite | It counts toward your three | A cooked trout, or a cabin's cup |
| **Sun salve**, a flat tin | A flare burn | Bright light washes out what you see | Rest in shade |
| **Ember wrap**, a red cloth that stays warm | A deep chill | You use air faster | A fire, or a warm animal |
| **Clear breath**, a pouch of leaves for the mask | Spores and bad air | You cough, and snakes hear you | Fresh air at a height |

- **There is always a free way,** only slower. Forgetting one makes a trip harder, never hopeless.
- **You can treat a friend,** and it works faster than treating yourself.
- **Three fit in one slot of the pack.**
- **Four is enough.** A new world may use these in new ways before it adds a fifth.

They are plainly made up, with nothing that looks like a real pill, a real medicine, or a sweet.

**How long everything takes.** The numbers are in [`health.rt`](../../server/src/game/health.rt).

| | A bite | A burn, a chill, or a cough |
|---|---|---|
| How it comes | A snake | 20 seconds in hot, cold, or foul air |
| Medicine, by your own hands | 5 seconds, standing still | The same |
| Medicine, by a friend's | 2 seconds | The same |
| The free way | In the valley, a trout or a cabin's cup. Out there, 30 seconds by the kettle at Base Camp, once a trip | 25 seconds of shade, warmth, or fresh air. At a camp, 8 |
| With nothing done | It stays | It fades after two and a half minutes |

- **Only a chill costs air.** A burn costs you your eyes, and a cough costs you your secrets. If all three cost air, they would be one trouble with three names.
- **Anything warm will do:** a warm animal, a hot spring, a kettle, or a friend within two meters. Two people who are both cold still warm each other, and neither gets colder while they stand together.
- **A medicine stays on for three minutes,** where everybody can see it, and keeps its own trouble away for that long.
- **Every trouble is drawn on the body.** A chill shivers, and breathes white. A burn is red, and shades its eyes. A cough bends you over, and leaves a small green cloud. A bite has a mark, a limp, and a hand on the leg. Each moves in its own way, so nobody needs color to tell them apart.
- **The sick, and whoever helps them, put their staff away** until it is over.
- **Shade and warmth do two things at once.** They ease the trouble, and the ground stops eating your air while you stay.
- **On a very first trip, heat and cold do nobody any harm.** The second one is early enough to learn that.

## Brewing

Brew at any cabin stove, where you can already cook a fish and make a healing dose.

- **A tonic needs something from home, things from where you have been, and a drop of venom.** Each is a small adventure in a place that makes sense. The full list is in [the big picture](big-picture.md#the-tonics).
- **The journal gives a hint, not a map marker.**
- **Each world grows something the next tonic needs,** so the journey builds on itself.
- **Medicines are simple:** two common things, or trade for them with the Outfitter.
- **A stove takes what is already safe.** A cabin makes finds safe at its door, so nobody still holds any at its stove. The two come out of everything that the hiker has banked, on any trip, and from whatever there is most of. A button beside the stove shows them, and the four medicines, before anything goes in.
- **The first medicine is on the way, and not in a manual.** Whoever comes into a cabin with two common finds is told once that its stove is hot, and the first page of the journal asks for that medicine next.
- **A find in a pot is used up, and still found.** The journal keeps its page and its place in the collection, with "None left". The next one of its kind is not paid as a first.

## The pack

**One pack, eight slots, everywhere.** It replaces the satchel.

- An empty slot holds three finds. With nothing packed that is 24, the same as today, so the valley feels no smaller.
- Charms such as the clover and the whistle become things you pack, and take up a slot like anything else.
- Three bites, or running out of air, still costs most of what you carry, and the best is kept first.

## Nerve

Nerve stays, as the reason to go one step further. It now grows with **danger and distance from safety**, and not with each thing you pick up. On other worlds it is drawn as part of the air gauge, so there is never a second meter to watch.

## One score, everywhere

**Experience is the score.** Every world pays into it, for hikers and snakes, and the leaderboard ranks it. Points stop being a second score.

| What earns it | Paid when |
|---|---|
| Finds and treasures, more for danger and distance | You get them home: a cabin, a gate, or a ring |
| Crossings, claims, bites, and close calls, which earn points today | At once, as now |
| First time in a place, first time understanding a creature, first time brewing a tonic | Once for each player |
| Helping: sharing air, treating a bite, guiding a new hiker | At once, with a daily limit for each pair of players |

- **Two boards: this week and all time.** The weekly one starts everybody at zero, so a new player can win it.
- **The valley must pay as well for an evening as any other world.** Farther worlds pay more for a trip, and take longer and risk more. Nobody should have to leave Earth to compete.
- **A board for each world,** for fun: the longest time out on two tanks, and home again.
- **Secrets pay little or nothing.** They are in the public code, so they must not decide who is first.
- **The server decides every score,** as it does now.
- **Points already earned are kept** on the old boards, as a record. They are not turned into experience, because the two were never worth the same.
- **Clues to newborn habitats,** which points buy today, are earned from the same score, at about the same pace. Clues already bought are kept.

## What changes

| Today | Becomes |
|---|---|
| Finds placed ahead of you as you explore | Things lying where they belong |
| Extra copies of a find | Traded to the Outfitter for supplies |
| Satchel of 24 | The pack |
| Charms | Items in the pack |
| Mine gems and clues | Ingredients and treasures, by the same rules as the rest |
| Points and experience, with a board each | One score. The old boards are kept as a record |
| Contracts that count things, like "pick up 8 finds" | Requests with a reason: "Leave a tank at Bell Hollow for whoever needs it" |
| Feats | Kept as a quiet history in the journal |
| Trader | The Outfitter, by the ring |

**What does not change:** newborns and claims, bites, companions, ranks, amber, and great events.

## Nobody loses anything

- Every find, companion, rank, snake, trail of light, and grain of amber carries over.
- Unused charms become the same item in your pack.
- Experience is kept as it is. Points stay on the old boards, and are not mixed into a new number.
- Anybody who already has an ingredient, such as foxfire or a moonflower, starts with it done.

## Order

1. **Test the air gauge** alone, with no art, away from the live game. If it is not fun, the pack changes too.
2. **Try real glints in one part of the valley,** such as the caves. Fewer finds must feel richer, and not emptier.
3. **Move the valley to the new rewards,** and release that by itself. It should be a better game even if no ring ever opens.
4. **Add brewing and the Dusk Tonic.**
5. **Open Vesper.**

## Decided

The open questions are answered in [the finish line](finish-line.md#questions-that-were-open-now-settled).
