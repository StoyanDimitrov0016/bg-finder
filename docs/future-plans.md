# Future plans

Ideas that are not being built yet. Nothing here is a commitment; it is the direction the
owner described on 2026-12-20, written down so the code can be shaped toward it.

## The whole app, in one paragraph

Anyone can play straight away as a guest: solo, or in a room they create and share with a few
friends. Progress (XP, levels, best results) builds up from the first game. When a game ends,
a guest is invited to sign in, with Google, to keep that progress; the local progress is then
moved onto the account. Accounts also put players on leaderboards.

## Order of work

1. **Done:** TanStack Router, with the game's settings in typed search params (`src/game/search.ts`).
2. **Done:** the app on Cloudflare, with a small Worker, Durable Objects and TanStack Start for
   server functions.
3. **Done:** rooms for guests (see "Rooms" in `AGENTS.md`).
4. Progression for guests, kept in the browser (below).
5. Accounts with Google sign-in, which take over the guest's progress.
6. Leaderboards.

Each step works on its own, so the app can ship after any of them.

## Rooms, next

- **Answers checked by the server.** Today each browser checks its own, which is fine among
  friends but not for a public leaderboard. The engine is pure functions over `GameState`, so a
  room could run it and take answers instead of results; it would cost a message and some
  compute per answer.
- **Rounds in step**, where everyone sees each question at the same moment and speed scores.

## Progression

- **XP** for every game, from the points or right answers it scored, with a bonus for a first
  try and a small one for playing at all.
- **Levels** from total XP, on a curve that slows down: early levels come quickly.
- **Streaks** for playing on consecutive days.
- **Badges** for milestones: every province found, a perfect plates round, a city within 1 km.
- A guest's progress lives in the browser (`src/lib/storage.ts` is the one place that reads and
  writes it). Signing in sends it to the account once, and the account keeps it from then on.

## Leaderboards

- Per way of playing (the same key `recordKey` builds for local best results), daily, weekly
  and all time.
- Only signed-in players, and only results the server saw: solo results that reach a
  leaderboard are checked against the game's seed and timing, or come from rooms.

## Accounts

- **Google sign-in** for sure; more providers later if asked for.
- **Better Auth** is the first choice: free, open source, runs on Cloudflare, and its sessions
  live in a database we own (D1). Google sign-in works on a `workers.dev` address, so no own
  domain is needed to start. Clerk's free plan needs your own domain for production.
- An own domain later (Cloudflare sells them at cost) would host every app as a subdomain.

## Keeping the bill at zero

- Stay on the **Workers Free plan** as long as possible: going over a daily limit makes
  requests fail until midnight UTC instead of charging. At the time of writing: 100,000
  requests a day, 5 million database rows read and 100,000 written a day, 5 GB stored.
  Check the current numbers before relying on them.
- The rooms' own limits are in `src/room/limits.ts`. The daily quotas belong to the whole
  Cloudflare account, so other Workers on it share them.
- **Turnstile** (Cloudflare's free bot check) before creating a room if bots ever show up, and
  before signing up. It needs a site key made in the dashboard.
- Leave the paid plan, and its spending limits, for when real players need more.

## Open questions

- Public matchmaking, or private room codes only?
- How much XP should multiplayer give compared with solo?
