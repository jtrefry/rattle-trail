# Deploy to Linode

The game server runs on one Linode behind Cloudflare. [Network](../docs/architecture/network.md) shows every connection.

```mermaid
flowchart LR
    player[Player] --> cf[Cloudflare proxy]
    cf -->|HTTPS, Origin CA cert| caddy[Caddy on 443]
    caddy -->|HTTP and WebSockets| app[Trail server on 127.0.0.1:8080]
    app --> api[Game API on 127.0.0.1:8082]
    style player fill:none
    style cf fill:none
    style caddy fill:none
    style app fill:none
    style api fill:none
```

- **Server:** `rattle-trail-test`, Linode `g6-standard-2` in Dallas, Ubuntu 24.04.
- **Firewall:** `rattle-trail-test-fw`. Ports 80 and 443 accept only Cloudflare's ranges. SSH accepts only the admin address, with keys only.
- **TLS:** Cloudflare SSL mode Full (strict). Caddy serves a Cloudflare Origin CA certificate. Its private key was made on the server and never left it.
- **Services:** [`trail-server.service`](trail-server.service) and [`trail-api.service`](trail-api.service) are hardened systemd units that run as throwaway users. Binaries and the page's files are in `/opt/rattle`, records in `/var/lib/rattle-trail` and `/var/lib/rattle-trail-api`. [`rattle-service.service`](rattle-service.service) is the template for another one.
- **Pictures:** `/var/lib/rattle-pictures`, served by Caddy. Make the folder once: `install -d -m 755 /var/lib/rattle-pictures`. Backups leave it out.
- **Secrets:** `/etc/rattle/trail-server.env` and `/etc/rattle/trail-api.env`, readable by root only. The keys were made on the server.

## Deploy

Build on the build VM from merged `main`, copy the binaries here, then, from the repo root of that same commit:

```
export DEPLOY_HOST=user@server
DEPLOY_PORT=8082 deploy/deploy.sh path/to/trail_api trail-api /ready
PUBLIC=public deploy/deploy.sh path/to/trail_server trail-server
node deploy/smoke.mjs https://testnet.rattletrail.com
```

The script checks the checksum on the server, keeps the old binary, restarts the service, and waits for `/health`. If the new binary is not healthy within 10 seconds, it puts the old one back. A trail server deploy replaces the page's files in the same step.

```
deploy/rollback.sh service-name
```

## Test contracts

While the game is in testing, a new version of the contracts means a new collection. This command replaces the one on Base Sepolia:

```
npm run contracts:testnet
```

1. Refuses to go on unless the site, the chain, and the branch are the test trail, Base Sepolia, and an up to date `main`.
2. Runs the contract tests, then deploys and checks `Rattle Trail Test N`, one number higher than the last.
3. Backs up the test records, then clears the old snakes. Scores, hiker looks, and gems stay.
4. Points the trail at the new contracts and checks that it answers. If it does not, the old records and contracts go back.

The new trail is empty until you draw snakes. See the next section.

Deploy the matching server first: the command reads the signing address from it. It needs Docker, `npm ci`, and a file named `.env.testnet` in the repo root, which git ignores:

```
DEPLOYER_KEY=
TREASURY=
DEPLOY_HOST=
```

`DEPLOYER_KEY` is the key of a wallet made only for this, holding a little test ETH: about 0.00015 for each deploy. That wallet is the test contracts' admin. Never use a wallet that holds anything real. `TREASURY` is the address that receives the test fees.

Base mainnet has no such command, on purpose. That collection is deployed once and never replaced.

## Firewall

When Cloudflare's IP list or the admin address changes:

```
ADMIN_IP=203.0.113.7 deploy/cloudflare-firewall.sh
```

`DEPLOY_HOST` is required. The server's address stays out of this public repo, because Cloudflare hides it. `DEPLOY_KEY`, `DEPLOY_PORT`, and `FIREWALL_ID` override the defaults.

## Caddy

[`Caddyfile`](Caddyfile) goes in `/etc/caddy/Caddyfile`. Caddy closes idle upstream connections after 20 seconds, before the Rattle server's 30 second timeout.

Rattle has no TLS yet, so Caddy also carries the server's outbound HTTPS. This port listens on localhost only and forwards to one fixed upstream:

| Port | Upstream | Use |
|---|---|---|
| `127.0.0.1:9101` | `https://sepolia.base.org` | Base Sepolia JSON-RPC |

The server calls it with the rattle-http `Client`. When Rattle supports TLS, the server calls the upstream directly and this block goes away.

## Spending cutoff

The server has a fixed price and a monthly allowance of outgoing traffic. Traffic past the allowance costs extra, so `trail-traffic.timer` runs [`traffic-guard.sh`](traffic-guard.sh) every minute and stops Caddy before the allowance runs out. The site goes offline and the uptime check emails the owner. It comes back in the next month, or when the limit is raised.

The limit is in `/etc/rattle/traffic.env`, in GB. Keep it below the server's allowance. A new server gets a smaller allowance in its first month:

```
LIMIT_GB=3500
FIRST_MONTH=2027-01
FIRST_LIMIT_GB=1000
```

`/opt/rattle/traffic-guard.sh status` shows this month's use. Starting Caddy by hand does not help past the limit: the next check stops it again.

When the cutoff stops the site, it logs the reason and saves a report in `/var/lib/rattle-traffic/reports`: the busiest hours, visitors, files, and programs. To see the log and the report:

```
journalctl -t traffic-guard.sh
ls /var/lib/rattle-traffic/reports
/opt/rattle/traffic-report.py show
```

The last command reports on the traffic so far, at any time. The report comes from Caddy's visitor log in `/var/log/caddy`, which holds visitors' IP addresses. The log is deleted within 7 days and reports after 90. Never copy either into this repo.

Caddy also refuses page files with a query, such as `/game.js?x=1`, because those skip Cloudflare's cache.

## Draw snakes

The trail takes its newborns from a stock of drawn snakes, at random. On a Mac with Google Chrome, after `npm ci`:

```
npm run snakes              draw 10
npm run snakes -- 10000     draw them all
npm run snakes -- --count   how many are ready
```

A snake takes about 4 seconds to draw, plus the time to send about 1.3 MB. Each is sent as soon as it is drawn, and none stay on the Mac. Stopping early is safe: the next run draws the snakes that were left. It uses `DEPLOY_HOST` from `.env.testnet`. The API's key is read on the server and never leaves it.

## Backups

`trail-backup.timer` saves all records every night to `/var/backups/rattle` and keeps two weeks. This is for testnet only: it protects against a bad change, not against losing the server. Production will also keep backups off the server, set up before it opens. To restore, stop both services, unpack an archive in `/var/lib/private`, and start them again.

## Uptime

[`uptime.yml`](../.github/workflows/uptime.yml) checks `/health`, the page, and the sign-in check on the live trail every 15 minutes. A failed run emails the repository owner. Add hosts to its matrix as they go live.
