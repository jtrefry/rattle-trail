# Secrets in the code

Status: each world has its folder and its note, and every secret and ending is in the code in plain words. The page for readers is there, and so is the first of the secrets that begin here. It goes with [stories](stories.md) and [the big picture](big-picture.md).

Rattle Trail is a showcase for the Rattle language, for `rattle-framework-web`, which runs the trail server, and for `rattle-framework-api`, which runs the records service. **We want people to read the code, so we hide things in it.** Looking for secrets there is part of the game, and not cheating.

## Two ways to play

| | In the game | In the code |
|---|---|---|
| You start with | Curiosity | Curiosity |
| You find | A strange thing in the world | A strange thing in a file |
| Then you | Work out what it does | Go and do it in the game |

**Reading tells you what to do. It never does it for you.** The server decides everything, so a secret still has to be walked to, timed, or shared with other players. Knowing where the door is does not open it.

## What is in the code

- **Every secret and every story ending,** written as ordinary, clear Rattle. Nothing is scrambled or kept elsewhere.
- **A few secrets that begin in the code** and cannot be found any other way: a riddle in the name of a test, a place that no path leads to, a gesture the game never mentions.
- **The wobbly handwriting.** The Regular has been reading the code too, and leaves a rare comment:

```rust
// Nobody has ever opened this door.
// we have
```

- **A page for readers.** The first secret you do that starts in the code adds a page to your journal, headed *"You looked behind the curtain."* Under it: *"so did we. it is warm back there"*.
  - *How it is built:* the page stands at the end of Stories, between two halves of a curtain. It shows the very lines of the file that gave the secret away, as the server read them when it was built, so they can never be out of date. Under them is where to read on. Before the first such secret there is no sign of the page anywhere. `BEGINS` in `curtain.rt` lists the secrets that count.

## Rules

1. **Clear code comes first.** A secret never makes code harder to read, slower, or stranger. If somebody learning Rattle would copy it, it must be worth copying.
2. **Few and good.** At most one wobbly comment in a file, and none in most.
3. **A real comment is always true.** Only the wobbly ones may joke, so nobody is misled about how the code works.
4. **Real secrets are never part of the hunt.** Keys, tokens, addresses, and player records are not in this repo, and nothing pretends to be one.
5. **Read the code, and leave the server alone.** Attacking the live game finds no secrets. The README says so in one friendly line, beside how to report a real problem.
6. **Playing is enough.** Someone who never opens the code can finish every story and open every ring. The code holds extras, not keys.
7. **Never spoil it by accident.** The website, README, and journal do not give answers. You have to choose to look.

## Secrets that survive being read

The best ones are still good after you have read them. Each should have at least one of these:

- It takes several players at once.
- It happens only at the right moment, in the right light.
- It takes skill.
- It is funnier or more beautiful to see than to know about.

## Code worth reading

The hunt brings people in. What they find should show Rattle at its best.

| What we build | What a reader sees |
|---|---|
| **One folder for each world,** with its sky, places, creatures, snakes, story, and secrets | How to describe something large in a small, typed way |
| **One set of rules for all worlds** | Adding a world without changing the rules |
| **The light line, seasons, and eclipses** | Small functions of time, each with tests |
| **The live trail** | A shared game over WebSockets, on `rattle-framework-web` |
| **World and creature pages on the website** | Pages made on the server, on `rattle-framework-web` |
| **Snakes, journals, and discoveries** | A small, safe records service, on `rattle-framework-api` |

Each world's folder opens with a short note: what is here, where to start reading, and that something in it is hidden.

## When secrets appear

A world's code is merged before it is published, so readers may know a secret a little before anybody can do it. That is fine: they get to be first through the door. The plans for them are in this repository too, and nothing links to them.
