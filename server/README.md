# Race Day — Phase 2 self-hosted server

Zero-cost, zero-dependency backend that runs on this Mac 24×7:

- **Python 3 stdlib only** (`http.server` + `sqlite3`) — nothing to install.
- **SQLite** database in `server/data/race-day.db` (gitignored).
- **cloudflared quick tunnel** gives it a public `https://*.trycloudflare.com`
  URL for free (no account, no domain).

## Run it

```bash
python3 server/app.py            # http://127.0.0.1:8787
~/server-tools/cloudflared tunnel --url http://127.0.0.1:8787
```

The tunnel prints a public URL. Point the game at it by setting
`window.RACE_DAY_API_BASE` before `scripts/game.js` loads, or edit
`API_BASE` in `src/cloud/CloudClient.js`.

## API

| Route | Auth | Body / response |
|---|---|---|
| `POST /api/register` | – | `{username, password}` → `{token, username}` |
| `POST /api/login` | – | `{username, password}` → `{token, username}` |
| `POST /api/logout` | Bearer | → `{ok}` |
| `GET /api/me` | Bearer | → `{username, profile, updated_at}` |
| `PUT /api/profile` | Bearer | `{profile}` → `{ok}` |
| `POST /api/laps` | Bearer | `{bike, timeMs, position}` → `{ok, rank}` |
| `GET /api/leaderboard` | – | `{entries: [{username, bike, timeMs, position, racedAt}]}` (best lap per rider) |
| `GET /api/health` | – | `{ok, laps}` |

Passwords are PBKDF2-HMAC-SHA256 (200k iterations, per-user salt).
Session tokens are 256-bit random; only their SHA-256 hash is stored.
30 req/min/IP rate limit on `/api/*`. Lap times are plausibility-checked
(40s–10min). The server also serves the static game from the repo root
and refuses to serve `/server/` or `/.git/`.

## 24×7 hosting (launchd)

`server/launchd/` contains two plists:

- `com.raceday.server.plist` — runs `app.py`, restarts on crash/reboot.
- `com.raceday.tunnel.plist` — runs cloudflared; its log contains the
  public URL (`~/Library/Logs/raceday-tunnel.log`).

Install with `server/install-launchd.sh`. Note: a *quick* tunnel URL
changes on every restart — for a permanent URL, create a free
Cloudflare account + named tunnel + domain (still $0, needs a domain
you own or a free subdomain service).

## Honest limitations

- **Anti-cheat is plausibility-only.** Lap times are client-reported;
  anyone with curl can post a 40.001s lap. Fine for a friends-and-family
  leaderboard; not for prizes.
- **Availability = this Mac.** Asleep/offline/power-cut = server down.
  The game falls back to the local profile automatically.
- **Quick-tunnel URL rotates** on restart (see above).
- Single-process SQLite: plenty for a small player base, not for scale.
