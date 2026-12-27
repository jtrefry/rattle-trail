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
- **Pictures:** `/var/lib/rattle-pictures`, served by Caddy. Make the folder once: `install -d -m 755 /var/lib/rattle-pictures`. The nightly backup leaves it out, and Linode's backup has it.
- **Address:** `SITE_ORIGIN` in `trail-server.service` is where players open the page. Passkeys belong to that host for good, so a new address means new passkeys for everyone.
- **Secrets:** `/etc/rattle/trail-server.env` and `/etc/rattle/trail-api.env`, readable by root only. The keys were made on the server. `API_KEYS` there has no name in front of the key, and the API takes it as the trail server's: leave it so, or a release that fails could not go back to one from before the names. Never replace `SESSION_SECRET` without need: it signs everybody out, and guests without a passkey would lose their accounts.

## Deploy

1. Merge to `main`, and wait for "Build and check" to pass there.
2. On GitHub, open **Actions**, **Deploy to production**, **Run workflow**. Or run `gh workflow run deploy.yml`.
3. Read what would change on the run's page, and approve it. Only the owner can.

The server installs it within about a minute, and the run turns green when it is live. Players are disconnected for a few seconds. <https://rattletrail.com/release.json> says what is live.

```mermaid
flowchart LR
    main[Tested build of main] --> approve[Owner approves]
    approve --> release[Signed GitHub release]
    server[update.sh on the server] -->|asks every minute| release
    server --> game[Install, check health, or roll back]
    style main fill:none
    style approve fill:none
    style release fill:none
    style server fill:none
    style game fill:none
```

- **Nothing outside can reach in.** GitHub has no login to the server and no address for it. The server asks GitHub, and installs only a release signed by the key in [`release-signers`](release-signers).
- **The key** is the `RELEASE_KEY` secret of the `production` environment. A run gets it only from `main`, after the approval. Whoever has it could replace the game's programs and page, but not get root: [`update.sh`](update.sh) never installs itself, a service, or Caddy's configuration.
- **If the new version is not healthy**, the server puts the old one back and the run fails. Fix it, merge, and deploy again. Nothing that players did on the new one is lost: the old one leaves alone what it does not know, and it is there again after the next release. [`rollback.mjs`](../server/tests/rollback.mjs) goes forward, back, and forward with [`update.sh`](update.sh) itself, in a folder on your own machine. Run it by hand before a release that saves something new, with the server of the last release and the new one.
- **To replace the key:** `ssh-keygen -t ed25519 -N '' -f key`, then `gh secret set RELEASE_KEY --env production <key`, put `key.pub` in `release-signers` here and in `/etc/rattle/release-signers`, and delete `key`.

`journalctl -u trail-update` shows what the updater did. `systemctl stop trail-update.timer` pauses it.

### Set up the updater

Once, and after a change to its files. The first two are copied by hand on purpose:

```
scp deploy/update.sh "$DEPLOY_HOST:/opt/rattle/update.sh"
scp deploy/release-signers "$DEPLOY_HOST:/etc/rattle/release-signers"
scp deploy/trail-update.service deploy/trail-update.timer "$DEPLOY_HOST:/etc/systemd/system/"
ssh "$DEPLOY_HOST" 'systemctl daemon-reload && systemctl enable --now trail-update.timer'
```

### Without GitHub

When GitHub is down, build on the build VM from merged `main`, copy the binaries here, then, from the repo root of that same commit:

```
export DEPLOY_HOST=user@server
DEPLOY_PORT=8082 deploy/deploy.sh path/to/trail_api trail-api /ready
PUBLIC=public deploy/deploy.sh path/to/trail_server trail-server
```

The script checks the checksum on the server, keeps the old binary, restarts the service, and waits for `/health`. If the new binary is not healthy within 10 seconds, it puts the old one back. A trail server deploy replaces the page's files in the same step. `release.json` does not learn of it.

To put back the version before the last one, however it was deployed:

```
deploy/rollback.sh service-name
```

`node deploy/smoke.mjs https://rattletrail.com` plays as a new player with a made-up passkey, and leaves that player's records behind.

## Firewall

When Cloudflare's IP list or the admin address changes:

```
ADMIN_IP=203.0.113.7 deploy/cloudflare-firewall.sh
```

`DEPLOY_HOST` is required. The server's address stays out of this public repo, because Cloudflare hides it. `DEPLOY_KEY`, `DEPLOY_PORT`, and `FIREWALL_ID` override the defaults.

## Caddy

[`Caddyfile`](Caddyfile) goes in `/etc/caddy/Caddyfile`. Caddy closes idle upstream connections after 20 seconds, before the Rattle server's 30 second timeout.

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
npm run snakes -- --to elsewhere 1000
```

Without `--to`, they go to production. Each trail has its own snakes.

A snake takes about 4 seconds to draw, plus the time to send about 1.3 MB. Each is sent as soon as it is drawn, and none stay on the Mac. Stopping early is safe: the next run draws the snakes that were left. It uses `DEPLOY_HOST` from a file named `.env.production`, or `.env.elsewhere`, in the repo root, which git ignores. The API's key is read on the server and never leaves it.

## Backups

`trail-backup.timer` saves all records every night to `/var/backups/rattle` and keeps two weeks. It protects against a bad change. Linode Backups copy the whole server every day, off the server, in case it is lost. To restore records, stop both services, unpack an archive in `/var/lib/private`, and start them again.

## Uptime

[`uptime.yml`](../.github/workflows/uptime.yml) checks `/health`, the page, and the sign-in check on the live trail every 15 minutes. A failed run emails the repository owner. Add hosts to its matrix as they go live. GitHub can be hours late, so it is only the second alarm.

The first is [`trail-ping.timer`](trail-ping.timer). Every minute the server checks Caddy, the trail and the API, and then sends one plain request to a check at healthchecks.io, which emails the owner about 10 minutes after the requests stop. None of its code runs here. The check's address is a secret: `HEALTHCHECK_URL` in `/etc/rattle/ping.env`, readable by root only. Before planned work, pause the check on its page.
