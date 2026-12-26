# Stories, and the journal that tells them

Status: a first draft is built. Every story can be played to its end, but most of it is read and not seen. The journal has all seven sections, the star map, and a page for each planet, creature, and snake: [how it works](../architecture/journal.md). [The finish line](finish-line.md) says what each ending must show. It goes with [the big picture](big-picture.md). Each story's question is here. The answers are in this repository, for anyone who looks.

## How a story works

**Every world has one funny question, and the rattlesnakes are at the bottom of it.**

- **Five pieces and an ending.** A piece is something you see, find, or overhear, in any order. Each one is funny by itself.
- **You finish it by doing something,** never by reading the last page.
- **Nothing stops the game.** No long speeches, and no scenes you cannot walk away from.
- **Pieces are yours, and endings are shared.** Everybody finds their own pieces. An ending happens in the world, where anybody near can see it and join in.
- **Every ending leaves one small thing unexplained,** and the last world explains it.
- **The snakes are funny, and still dangerous.** They take themselves completely seriously.

## The one story

> **Somebody has been here just before you.**

It begins with a small sign in the valley: *Back in five minutes.* Nobody comes back. On the next world there are fresh tracks, and they stop in the middle of nowhere. On the next, a ladder, in a place where no ladder could be. **On every world you are a little closer behind, and at the last ring you catch up.**

- **What you want:** to see what is through the next ring, and who keeps leaving things lying about.
- **What stands in the way:** the worlds. They are hard.
- **What it is about:** why anybody would choose a hard walk over an easy life.

**How the small stories fit.** Each world's own story is about somebody who could have had it easy, and would rather not. Snakes who will not leave a bet. Snakes who jump on purpose. A night shift nobody asked for. Musicians who practice for a thousand years.

**The test for everything in the game:** is it a real challenge, a real discovery, or a good joke? If it is none of these, it goes.

## The stories

### Earth: *The Mitten Problem*

Mittens have been going missing in the valley for as long as anybody can remember. Only ever one from each pair. Everyone blames somebody else. Nobody blames the rattlesnakes, because rattlesnakes do not have hands.

**The question:** what does a rattlesnake want with a mitten?

### Vesper: *The Bet*

Long ago, all of Vesper's rattlesnakes sat down together to watch the sunset. It took a while. Some said it was just about to go down. The rest said it already had, and this was only the glow. Nobody would look foolish by leaving first.

They have not spoken since. The sun side is still waiting, in the shade, with great dignity. The dark side went to bed, and hums loudly so as not to hear them. After so many thousands of generations, they do not even look alike.

**The question:** who wins, on a world where the sun never moves?

### Plume: *On Purpose*

One day a rattlesnake fell out of the tallest tree on Plume, in front of everybody. It landed, looked round, and said: "On purpose."

Every snake on Plume has jumped out of trees ever since. The ones with flat ribs did rather well out of it, and that is how gliding began. But a glide only ever goes down.

**The question:** has any of them ever gone *up*?

### Thaw: *The Night Shift*

When winter comes to Thaw, everything sleeps, and somebody has to stay up and keep watch. The animals drew straws. Rattlesnakes cannot hold straws.

So all winter they patrol under the snow, looking for anyone left out in the cold. They find you by your warmth. They check that you are awake in the only way they know.

**The question:** spring has come and gone many times, so who is still asleep?

### Umbra: *The Critics*

When Umbra goes dark and the galaxy rises, its rattlesnakes hold a concert. They have practiced for a thousand years. They are extremely good, and they cannot bear a wrong note.

Your footsteps are a wrong note.

**The question:** why does the music always stop at the same place, with every snake looking at one empty rock?

### Hither and Yon: *Pen Pals*

One family of snakes was split between two worlds. Now one half works days and the other works nights, so each can see the other's world lit up while it is trying to sleep. Each half believes the other is upside down, and leaves notes at the ring to say so.

**The question:** what happens if you introduce them?

### The last ring

Not written here.

## The journal

**One book holds everything,** in place of today's camp journal and snake field guide. It was somebody else's before it was yours, so some pages have notes already in them.

There is a second handwriting too. It is wobbly, as if written by somebody without hands, and it corrects things:

> **Rattlesnakes** are aggressive and unpredictable.
>
> *we are extremely predictable. you keep stepping on us*

Nobody in the game ever mentions it.

### The wobbly handwriting

**A rattlesnake is reading your journal, and correcting it.** It holds the pencil in its tail, so the letters shake.

- **Printed text** is what hikers believe. It is useful and true about how to play, and sometimes wrong about why snakes do things.
- **Wobbly text** is the snake's side. It is short, all in small letters, polite, and a little offended.
- **It is right about snakes.** Read enough of it, and you start to see that they are not what hikers think.
- **It is rare,** about one page in four, so finding one is a treat. It appears when you are not looking: you come back to a page, and there is a note.
- **It answers what you do.** Get bitten three times by the same snake, and its page says *"he started it"*.
- **It never lies about danger,** and never gives a secret away.
- **It is always there as plain text too,** for screen readers and anyone who finds it hard to read.

*How it is built:* there are 24 notes that answer something a player did, all in one table, `ANSWERS` in `margins.rt`: what somebody has to do, how often, which page it goes to, and what it says. Each waits until the player has left that page and come back. A snake that has bitten you gets a page of its own, and at its third bite the note. A journal keeps the twelve snakes that bit most.

*How rare they are:* there is never more than one note on an open page, and none on the first visit. When several belong to one page they take turns: a new one comes first, and then the one of longest ago. One that somebody has read already comes back only after three pages with none. So with many notes to find there are more of them at first, and later about one page in four has one (`src/client/book/notes.ts`).

Who is writing is a mystery the player can work out.

![Two pages of the journal. The star map shows Vesper close to its red star, with its light and dark halves. The snake page shows one snake, its own traits, the world it is on, and a wobbly note in the margin.](../images/maps/journal.svg)

**The first page always shows one next step,** such as *"Something glows in the cave after dark."* Only one, in plain words. Players can ignore it, but nobody should ever feel lost.

| Section | What is in it |
|---|---|
| **Star map** | Every star system you know. Turn it, move in on a planet, and see its suns, moons, and year moving |
| **Worlds** | The sky, air, gravity, weather, places you have found, and what to pack |
| **Rattlesnakes** | Each kind, and every snake of your own |
| **Living things** | Every creature and plant, and how they depend on each other |
| **Stories** | The pieces you have, with gaps where the others go |
| **Vials** | Tonics and medicines, with hints for the ingredients |
| **Treasures** | Collections and companions |

## Where players see it

**A little at a time where you are, and all of it at home.** Nobody should have to read while their air runs out.

| Where | What you see |
|---|---|
| **On the trail** | Look at something for a moment, and its name appears with one short line. That adds it to the journal |
| **At the ring** | Choosing a world shows the star map, with its sky, air, and dangers, and what others have packed |
| **At camp** | The whole journal, with free air |
| **On the website** | A page for each world and creature that players have discovered, to read or share without playing. No secrets and no endings |

### Knowing something takes three steps

| Step | How | What the journal shows |
|---|---|---|
| **Seen** | Look at it | A sketch, a name, and one line |
| **Watched** | See it do what it does | How it lives, and what it eats |
| **Understood** | Use what you learned: hide under a Pacer in a flare | The funny part, and a tip that helps you |

What you have not met is an empty outline. You can see that something is there, but not what.

### A planet's page

1. **One sentence,** as a hiker would say it to a friend.
2. **Compared with home:** how wide the sun looks, how heavy you feel, how long a year is. Few numbers, always beside Earth's.
3. **Its star system:** the star, the neighbors, and why the world is like this.
4. **True, or stretched?** What is real science, and where we bent it.
5. **What to bring.**
6. **Who lives there,** with outlines for those you have not met.
7. **Its story so far.**

Neighboring planets that nobody can visit still get a line each. *"Too hot. Nobody has gone back to check."*

### A snake's page

For **each snake you own**, as well as each kind:

- Its colors, pattern, markings, rattle, and any rare trait, turning slowly so you can see it all
- The worlds it has been to, and how each one changed it
- **Its own life story,** written from what it has really done: the worlds it has seen, hikers it has surprised, the best place it ever hid
- One wobbly comment in the margin, always the same for that snake

*How it is built:* the server writes down what a snake does as it happens, in a record beside the snake's own, and every line of the story is made from that. Nothing is made up: a snake that has not done much has a short story, and says so. The page can show it as it was on another world, in the heat and in the cold.

### First to find it

The first player ever to understand a creature has their username on its page for everybody, if they agree to it.

*How it is built:* the question stands on the page called Today, and is asked once. Nothing is shown until somebody says yes. Whoever says no is not asked again, and the page says only that somebody was first. A name can be taken off again on the creature's page, at any time.

## An example: Pacers

> **Seen.** Six legs, no hurry. Like a tent that has decided to leave.
>
> **Watched.** They follow the light line, back and forth, for their whole lives. They eat breath-bells, and spread the seed.
>
> **Understood.** Stand under one in a flare. It will not mind. It will not notice.
>
> *we noticed. there were nine of you under there*

## Keeping it good

- **Short.** A step is three sentences at most.
- **Funny first, then useful, then true.** The best lines are all three.
- **Never needed.** A player who reads nothing can still finish. One who reads plays better.
- **Easy to read** on a phone, by a screen reader, and without relying on color. The wobbly writing is also there as plain text.
- **Secrets are in the code, and that is on purpose.** Reading it is [part of the fun](code-secrets.md). The game, its website, and these pages still never give an answer away.

## Decided

The open questions are answered in [the finish line](finish-line.md#questions-that-were-open-now-settled).
