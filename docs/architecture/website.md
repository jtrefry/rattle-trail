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
- **Nobody by name.** `found.rt` counts how many players found a thing, each of them once, and keeps no names.
- **Nothing at all while `WORLDS` is off.**

A test in `website.rt` reads every page with everything found, and looks for each secret in it.

## Add a page

Add the world or the life to its `pages.rt`, and it has a page. Then say where the camera stands for its picture in `tools/pictures/shots.mjs`, and take it:

```
cd server && bazel build //:trail_server_unproved && cd ..
node tools/pictures/take.mjs vesper-pacer
```

The tool starts a practice server of its own, walks through the rings, puts a camera there, and writes `public/journal/vesper-pacer.webp` and a small one. `vesper` is the wide picture of that world, `vesper-` is everybody on it, and no name at all takes every picture there is. The tool says who is not there yet. Without a picture, the page is there and has none.

Look at what you took before you keep it: creatures walk, and fog moves, so the same shot is a little different each time. A snake's rattle has to be in the picture. Take a world's pictures again when the way it is drawn changes.

Search engines find the pages through `/sitemap.xml`. Only the real trail has a `/robots.txt` that lets them in.
