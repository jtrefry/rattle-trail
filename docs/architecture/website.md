# The website

Anybody can read about what hikers have found, without playing: `/journal` lists the worlds, `/journal/vesper` is one world, and `/journal/vesper/pacer` is somebody who lives there. The server makes the pages. They have no script.

```mermaid
flowchart LR
    words["worlds/NAME/pages.rt<br/>the journal's words"]
    found["found.rt<br/>what players have found"]
    pictures["tools/pictures<br/>pictures from the game"]
    site["website.rt<br/>decides what is told"]
    look["page/website.rt<br/>public/journal.css"]
    words --> site
    found --> site
    pictures --> site
    site --> look
    classDef box fill:none,stroke:#64748b,stroke-width:1.5px
    class words,found,pictures,site,look box
```

## What a page may tell

- **Only what somebody has found.** A world has a page once a player has been there, a creature once a player has met it, and a place is listed once a player has stood in it. Anything else is a 404, exactly like an address that was never real. The valley always has a page, because everybody starts there.
- **Nothing that is better in person.** A page has the first two steps in knowing a creature, never the third. Who depends on whom comes with the second step, as in a player's own journal. It has a story's name and its question, never a piece of the answer. Secrets, endings, and the last world are never on the website, and neither is the snake in the deckchair.
- **No other world by name** until somebody has been there. Hither and Yon speak of each other, so each says "next door" of the other while that one is not found (`quiet` in `website.rt`).
- **Nobody by name.** `found.rt` counts how many players found a thing, each of them once, and keeps no names. Whoever was the first to understand a creature may put their name in the journal of the game, and it is not here either.
- **Nothing at all while `WORLDS` is off.**

Tests in `website.rt` read every page, with everything found and with one world found, and look for each secret, each other world, and the name of a player who agreed to be named.

"Who depends on whom" comes from `needs` in a world's `pages.rt`, such as `("eat the seed of", "pine")` for deer mice. `ties.rt` makes sentences of it for both pages, here and in the journal: "They eat the seed of ponderosa pines", and "Deer mice eat their seed".

## Add a page

Add the world or the life to its `pages.rt`, and it has a page. Then say where the camera stands for its picture in `tools/pictures/shots.mjs`, and take it:

```
cd server && bazel build //:trail_server_unproved && cd ..
node tools/pictures/take.mjs vesper-pacer
```

The tool starts a practice server of its own, walks through the rings, puts a camera there, and writes `public/journal/vesper-pacer.webp` and a small one. `vesper` is the wide picture of that world, `vesper-` is everybody on it, and no name at all takes every picture there is. The tool says who is not there yet. Without a picture, the page and its card show the watercolor that `tools/drawings` made for the journal.

A page must not show what a hiker should find. So the tool takes no picture with a thing in view that its world has only a few of, such as a wall with writing on it, and names those that are farther away, so that somebody looks. `FEW`, `NEAR` and `TELLS_NOTHING` in `shots.mjs` have the rule.

Look at what you took before you keep it, and keep nothing that is poor: a page looks better with the drawing. `NOT_YET` in `shots.mjs` has the names of those who wait for a better model, and why. Each of those models has a line that says so. Whoever makes a better one takes that line out, and `test/website.test.mjs` then asks for the picture. Pictures change by themselves, too: creatures walk, and fog moves, so the same shot is a little different each time. A snake's rattle has to be in the picture, and so does its shadow, or it seems to hang in the air. Take a world's pictures again when the way it is drawn changes.

A world on that list has a painting in place of its picture, by the brush that paints the planets of the journal's star map:

```
node tools/pictures/globes.mjs umbra
```

`GLOBES` in `shots.mjs` says how it hangs there, and `PAINTED` in `website.rt` tells a screen reader that it is painted. Once the game draws the world well, take its picture with `take.mjs`, and take its name off all three. The test says so if one is forgotten.

Search engines find the pages through `/sitemap.xml`. Only the real trail has a `/robots.txt` that lets them in.
