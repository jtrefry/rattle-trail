# Architecture

Rattle Trail is a browser game. The page draws a 3D trail. The trail server in `server/`, written in Rattle with [rattle-framework-web](https://github.com/jtrefry/rattle-framework-web), serves the page, gives each browser its account, and runs the live trail over WebSockets. Lasting snake records stay on the private Rattle API in `api/`, on the same machine. Cloudflare proxies the site for DDoS protection and caching. `RATTLE_ENV` selects `local`, `test`, or `production`. The game is at `rattletrail.com`.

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

The game, its server, and its API all live in `rattle-trail`. Both are built with [Rattle Framework](https://github.com/jtrefry/rattle-framework), which holds no game code.

Read [worlds.md](worlds.md) for how every place in the game is described and how to add one, [journal.md](journal.md) for how the journal works and how to add a page to it, [screen.md](screen.md) for what the screen says and when, [website.md](website.md) for the pages that anybody can read without playing, [network.md](network.md) for every connection in the live test trail, and [../plans/rattle-trail.md](../plans/rattle-trail.md) for the full rules.
