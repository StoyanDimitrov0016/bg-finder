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
2. Move the app onto Cloudflare: the Vite app plus a small Worker, through Cloudflare's Vite
   plugin, so the game, the API and Durable Objects run in one dev server and deploy together.
3. Rooms for guests (below).
4. Progression for guests, kept in the browser (below).
5. Accounts with Google sign-in, which take over the guest's progress.
6. Leaderboards.

Each step works on its own, so the app can ship after any of them.

## Rooms

- A route such as `/room/$code`. The code is short and readable, so it can be read out loud.
- One Durable Object per room. It holds the settings, the seed (which already fixes the order,
  the plates and the cities), the players and their results.
- The game rules in `src/game/engine.ts` are pure functions over `GameState`. The room runs the
  same engine, so the server decides who answered first and what counts; the browser sends
  answers and receives state. Nobody can cheat by editing the page.
- Rounds advance on the room's clock, so everyone sees each question at the same moment. The
  3-2-1 countdown already in "name all" can open every multiplayer round.
- Every message a browser sends is checked with a Zod schema before the engine sees it. If that
  ever shows up as slow, `z.compile()` (Zod 4.6+) builds a faster parser, but it generates code
  with `new Function`, which Cloudflare Workers forbid as far as I know: test it in a Worker, or
  use `z.withParser()` with a parser built ahead of time.
- Up to 8 players per room to start with. The room closes itself after a few idle minutes.
- A player who drops can rejoin with the same nickname while the room is open.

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
- **Turnstile** (Cloudflare's free bot check) before creating or joining a room, and before
  signing up.
- **Rate limits:** rooms created per visitor, messages per connection, answers per second.
- **Hibernating WebSockets**, so idle rooms use no compute time.
- Leave the paid plan, and its spending limits, for when real players need more.

## Open questions

- Public matchmaking, or private room codes only?
- Does a room play one mode, or a mix of rounds across levels?
- How much XP should multiplayer give compared with solo?
