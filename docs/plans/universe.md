# The universe

Status: a first draft is built, for servers that run with `WORLDS=on`. [The far worlds](../architecture/worlds.md) says how it works, and [the finish line](finish-line.md) says what is left.

These are the rules every world follows. The first world is [Vesper](vesper.md). Secrets are not on these pages, but they are [in this repository](code-secrets.md), for anyone who looks.

## The idea

**A stone ring stands in the valley. Each world it opens to is a real planet, like Earth in most ways, and completely unlike it in one.**

You brew a tonic that lets your body live there, pack what you can carry, step through, and stay as long as your air lasts.

How finds, tonics, medicine, and ranks work is in [rewards](rewards.md).

## The rules

1. **One big difference.** Each world changes one thing about Earth, and everything else follows from it: the sky, the land, the plants, the animals, and what you do there.
2. **Science first, then imagination.** The numbers are worked out before the art. If a world has two shadows, it has two suns.
3. **You can say it in one sentence**, and your friend will want to see it.
4. **Living worlds are rare**, so nothing there is filler. Every plant and animal has a reason, and most can be used by a clever hiker.
5. **You are a visitor.** You look, borrow, help, and carry home a little. You do not conquer anything.
6. **Every world is safe to leave.** The ring there is always open, and always lit.
7. **Every world reaches back.** Something from it shows up in the valley, where everybody can see it.
8. **Every world has secrets**, and the game never says how many.
9. **There is always a rattlesnake.** It got there first. Nobody can explain it, yet.
10. **It is funny somewhere.**

## The ring

- **It stands in plain sight, dead,** with six empty sockets, each the size of a small round vial.
- **A world's tonic is its key.** Set the glowing vial in a socket, and the ring fills with its color and opens. Any vial fits any socket.
- **You brew each tonic once.** Some worlds are first reached by a ring on another world. After that, every way is open to you straight from Earth, for good, and no world is ever closed for a season or an event.
- **Collections do not open doors.** They need rare finds, and a door should never depend on luck.
- **Friends can watch you leave.** The ring hums a different note for each world.

## The kit

Before you go, you pack. This is the heart of every trip.

**The pack has eight slots, and everything competes for them, including what you hope to bring home.** Take more air and you can stay longer, but carry back less. That is the decision, and no answer is right every time.

| Item | Slots | What it does |
|---|---|---|
| Mask | 0 | Always worn. You cannot leave without it |
| Air tank | 1 | About 2 and a half minutes. You must take one |
| Canteen | 1 | Water, for hot places |
| Warm coat | 1 | For cold places |
| Sunshade | 1 | Shade you can carry. Also a sail, and very good at being blown away |
| Lamp | 1 | Light, and a little warmth |
| Rope | 1 | For ledges, and for other people |
| Medicine case | 1 | Any three medicines: antivenom, sun salve, ember wrap, clear breath |
| Sample jar | 1 | Brings home something alive, or something that glows |
| Empty slot | 1 | Holds three finds |

- **The basic kit is always free:** a mask, two tanks, a canteen, and a coat. That leaves four slots. Nobody is ever stuck in the valley because they are out of amber.
- **Amber buys nicer versions**, such as a brighter lamp or a patched coat with a story. Never more air than others can have.
- **Each world needs a different kit.** The Outfitter by the ring shows what the last hikers packed, and how they got on.
- **Tonics take no space.** They hang from your belt.
- **Pack in one tap.** The game remembers your last kit for each world.
- **What you pack in the journal is packed at the ring.** It is for your next trip, to whichever world that is, and stands before the last kit of that world, which is one tap away. The journal counts as the ring does: once the rings are open, the two tanks of every trip already take two of the eight, and the journal says so.
- **Your first trip comes already packed.** You choose for yourself from the second trip on. Whatever you had already chosen stays in, and so do your medicines. What you only brought home stays behind.
- **The Outfitter has a stall by the ring.** The four newest kits for a world stand on the board, each with how long that hiker was away, and how it went. **The Outfitter never says whose they are,** except that one of them was yours. One tap packs the same, or as much of it as you own. The Outfitter is always "they".

### What each item does

These rules are the same on every world. The numbers are in [`kit.rt`](../../server/src/game/kit.rt), [`rope.rt`](../../server/src/game/rope.rt), and [`outdoors.rt`](../../server/src/game/outdoors.rt).

- **Everybody sees everybody's kit.** The hose runs from the mask to the tanks. The coat goes on where it is cold, and is rolled up under the pack where it is not. A jar shows what glows in it.
- **The mask takes no slot,** and comes off where the air is free. The medicine case comes with the first medicine and leaves with the last one, so nobody has to think about it, and nobody can pack an empty one.
- **A tank that you leave for somebody is gone** from your back, your pack, and your gauge. You can put your own back on. There is always a spare at camp to make up your two, but an extra one stays where you left it.
- **The sunshade** keeps the sun and a flare off you, and off a friend within two meters. It is a sail too: you walk a little faster with the wind, and a little slower against it. Wind and your own speed pull on it together. Run against a gust and it shakes for a second and a half, and then it goes. Crouch, and you can hold on in much more. It lands somewhere you can walk to. A friend can pick it up. If you are close, it is yours again at once. If not, they tie it across their own pack, and you have it back when you meet. Somebody who lost their own may use it.
- **The lamp** lights about ten meters, and takes the edge off the cold for everybody close to it: you still use more air there, but less. Whatever is shy of light goes dark within nine meters, and dares again a while after the lamp has gone. A lamp also spoils your own eyes for the far dark, so on Umbra there are times to put it out. Without one, the dark is dark.
- **The rope** goes up or down a ledge. The rock shows where: an iron stake with a rag that flies in the wind, an old ring, and a strip that boots have worn pale. You can start from any side, and walk round to it. Whoever carries the rope throws it once, and anybody may climb it. While it hangs, it is on nobody's back, and it keeps its own color until the last one is off. Somebody at the top can pull, and every good pull takes more than a third off what is left of the climb. A rope goes one way at a time, and two people on it keep a little apart. At the end of it, everybody has a place of their own to stand. Whoever stands right under a rope, where somebody is about to come down or start up, steps softly aside along the rock. With a sunshade you can step off anywhere, and float down as far as the wind takes you. You may always slide down, and a rope in a hole stays until everybody is out. The way home counts the climb.
- **The sample jar** holds one thing that lives or glows. Without a jar it fades in your hand, where everybody near sees it go out, and stays where it was. Whoever still needs one of these for the pot hears it when they come within 60 meters, and hears what it waits for when they stand there. In the valley, foxfire glows in every cave, and a moonflower opens for whoever walks forty meters or so in the dark: the pot never asks for luck. A lamp puts the foxfire out, and the flower shuts when somebody runs at it, as the journal says. There is a spare by every cabin stove and in every camp, so nobody has to go home for one. If your pack is full, you can leave something by the jars to make room.
- **Nicer versions change how a thing looks, and never what it does.** Each item has at least one for amber, and most have one that somebody left out there. A lighthouse lamp shines farther to look at, and warms no more than any other.

**Every far world has one ledge** that no hands can climb, with something on it that nothing else gives. It is never on the way to anything you need. You can see each of them from a trail. The first time that you do, you are told, and it is on your map from then on.

| World | The ledge | How high | What lies there |
|---|---|---|---|
| Vesper | A red rock in the evening light | 6 m up | A sunshade sewn from a sail leaf |
| Plume | The root of a tree that fell long ago | 6 m up | A rope braided from kite thread |
| Thaw | A crack in the blue ice | 7 m down | A mask that was mended eleven times |
| Umbra | A shelf of six-sided stone, where it is quiet | 6 m up | A fiddle case, for a very small fiddle |
| Hither | A hole in the old seabed, with dry coral | 6 m down | A diver's copper bottles |
| Yon | One long step, for longer legs | 6 m up | A jar with the lid at the bottom |

## Air

![Three gauges. In each, a bar shows how much air is left, and a mark shows how much is needed to walk home.](../images/maps/air-gauge.svg)

**Air is the clock.** When it runs out, the trip is over, so the screen must always answer one question: *can I still get home?*

- **The bar is your air. The mark is the way home.** The mark moves as you walk, because the server measures the path back to the ring.
- **Above the mark, explore. At the mark, choose.** Past it, you need a plan.
- **Three signs, not just color:** the bar, the words, and the sound of your own breathing. It works for players who cannot see the colors or hear the breath.
- **Running uses air twice as fast.** So does panic, which is why snakes matter.

**You can make it last.** This is what a good explorer learns:

- **Every world has a natural source of air**, and finding it is the first skill you learn there.
- **Share.** Stand together and pass the hose. It takes from one and gives to the other, and it is the kindest thing one player can do for another. It stops by itself while the giver can still walk home, with 15 seconds to spare.
- **Cache a tank.** Leave one on the trail for the way back. Other people can find it. Most will leave it. Only somebody with room for half of it can take it, and one player can have eight things lying about at once. Whoever left it is thanked when it is taken, or when they next come back.
- **Base Camp is free.** The air close to the ring always fills your tank.

**If it runs out,** nobody dies. The edges go dark, the mask pulls its cord, and you wake up in the valley on your back beside the ring. You keep the best few of your finds, by the same rule as three bites. **The rest stay in your pack where you fell**, and are still there on your next trip, if you can reach them. So is what you gathered for the pot. In the valley that stays in your pocket, whatever happens to you.

## Water and warmth

Air is the only clock. Water and warmth change how fast it runs:

- **Too hot with no water, or too cold with no warmth, and you use air twice as fast.**
- **Only one shows at a time**, and only where it matters. In a mild place you see neither.
- **The world itself can help:** shade, springs, hot stones, warm animals, and other hikers.
- **Shade is where you see the shadow lie.** A low sun throws a long one, so behind a sail tree there is shade a long way off, and none under the leaf. That is true for trees, rocks, ledges and creatures, in every world with a sun.
- **Two hikers within two meters warm each other,** coat or no coat, and even if both are cold. The screen says how near.

**On a first trip there is only air, and the way home.** Heat and cold wait until later trips, and arrive one at a time. A new player only has to learn one gauge, showing two things.

## Snakes on other worlds

- **Snakes need no mask.** They have not noticed there is a problem.
- **They follow their player.** A snake can go only where its player has already been as a hiker, and on other worlds you change form only at a camp or by a ring. The camp lends the standard snake to whoever has none, because nobody can begin a run there.
- **They are always a threat, and always look like themselves.** Each world's adaptation, and the rules for it, are in [the big picture](big-picture.md#the-rattlesnakes).
- **They need heat.** A snake player charges up in warm places and spends it in cold ones, so hikers and snakes run on different clocks.
- **Every world has one giant**, very old and very bad-tempered, with a silly weakness that comes from its size. The jagged ring always shows how far it can bite.
- **The Regular,** one small snake with a crooked rattle, is on every world, already settled in and dressed for it.

## What a world design must have

A world is ready to build when its page answers all of these:

1. The one difference, with numbers that work, and the one true idea it teaches
2. The one thing in it that is always moving or changing
3. What you pack, and why it is hard to choose
4. Its tonic: color, ingredients, and silly side effect
5. Where the air is
6. Ten places, on an outline map
7. Its sky, which nobody could mistake for another world's
8. A small web of living things, each useful to a player
9. What hikers, snakes, and groups can do only there
10. Its snakes' adaptation, how a hiker outsmarts it, and how their own traits still show
11. Its giant snake, and what the Regular is wearing
12. The big moment
13. What it sends back to the valley
14. Its story: one funny question, five pieces, and an ending you do
15. Its journal pages, by the rules in [stories](stories.md)
16. At least ten secrets

## The other worlds

How many there are, how they connect, and what each one teaches is in [the big picture](big-picture.md). Each has its own page: [Vesper](vesper.md), [Plume](plume.md), [Thaw](thaw.md), [Umbra](umbra.md), and [Hither and Yon](twins.md). They may change as we learn from building the first.

The star map, and every other way to learn about a world, is in [stories](stories.md).
