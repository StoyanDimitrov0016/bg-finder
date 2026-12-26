<!-- intent-skills:start -->

## TanStack Intent skills

The TanStack packages here (Router, Start) ship agent skills inside their npm packages, matched to the
installed version. They are newer than most training data, so before writing or changing code
that uses one of them, find and read its skill:

```sh
pnpm exec intent list                    # every package's skills, with "use when"
pnpm exec intent load <package>#<skill>  # print one skill
```

<!-- intent-skills:end -->

# BG Finder

The folder and package are `bg-finder`. A geography game on a vector map of Bulgaria: its 28 provinces (области) and 265
municipalities (общини). Modes: find a named region on the map, name a highlighted region, name
them all from memory (optionally timed), and route: link two regions on a map with no inner
borders in as few guesses as possible. A game can cover the whole country or the municipalities
of any provinces picked on the map (`Settings.provinces`; empty means all), and on the metro any
of the four lines (`Settings.lines`, the same way). A third level, plates, plays the provinces by registration plate codes
(`src/data/plates.ts`; electric "ЕА"/"ЕМ" plates carry no province and are left out). A fourth,
cities, shows towns from satellite images (Esri World Imagery through Leaflet, lazy-loaded):
pin the city on the map (scored by kilometres off), name it, do both, or name them all. Towns
come in population tiers (100k, 50k, 20k, 10k). A fifth, metro, plays Sofia's 50 metro stations
on their own map (dimmed satellite imagery with the four lines): find a named station, name a
pulsing one, name them all, or route: type every station between two, transfers included. Roads
plays the motorways, European and national roads (`Settings.roads` holds the kinds, empty means
all), and trains the big stations of the railway, on any of its nine main lines
(`Settings.railways`, picked in the dock or on the map), both on the country's map;
`rivers` and `mountains` play its nature. `src/game/levels.ts`
sorts the levels into the menu's groups: territory, transport and nature.
Ideas for later live in `docs/future-plans.md`.

## Stack

Vite + React 19 (React Compiler), Tailwind 4, motion, d3-zoom for pan and pinch, TanStack Router and TanStack Start (SPA mode),
Zod at every boundary: links, saved data, and what the data scripts fetch or read (`scripts/json.ts`) (schemas named in PascalCase ending in `Schema`), react-leaflet for the two Leaflet maps, Vitest. The server is one small Worker for rooms (`src/server/`). Code style: `docs/code-style.md`. Run `pnpm check` after changes (types, lint, knip, format, tests), and `pnpm e2e` after changing a flow (`e2e/`, Playwright on the production build; it uses the Edge already installed, or `E2E_CHANNEL=chrome`). GitHub runs both on every push. The lint plugins carry aliases (`quiz-tailwind`, `quiz-react-compiler`) from when this lived in a shared playground, where one editor process loaded every project's config.

## Deploy

Cloudflare Workers on the free plan: the game is static assets (free and unlimited requests),
and only `/api/*` and `/_serverFn/*` run the Worker and its Durable Objects. When interacting with Cloudflare, use the `cf` CLI, not Wrangler; Cloudflare's
official skills are at github.com/cloudflare/skills. `cloudflare.config.ts` is the config (no
Wrangler file); `cf init` can't set up TanStack Router projects, so it was written by hand.
`pnpm deploy` runs the checks, then `cf deploy`.

## The interface

- Controls are in `src/ui/`: shadcn's components on Base UI, cut down to what the game uses.
  Buttons and toggles are native ones in the same look: Base UI's slowed the first load.
  `components.json` is set up, so `pnpm dlx shadcn@latest add <name>` fetches another; adapt it to
  the code style and the palette before using it. Classes are merged with shadcn's `cn` package.
- Colours have one name each in `src/styles/app.css`, as `light-dark()` pairs; never write a raw
  Tailwind colour or a `dark:` variant in a component. An area that is dark in both themes (over
  satellite imagery) takes `scheme-dark`. Leaflet's SVG reads the same variables
  (`src/ui/palette.ts`); only its canvas roads need real colours, by `useIsDark`.
  `build.cssTarget` keeps the build from replacing `light-dark()`, which breaks `scheme-dark`.
- The theme follows the system unless chosen (`src/lib/theme.ts`); a script in the page's head
  applies the choice before the first paint.
- A panel over the game is a `Sheet` (`src/ui/sheet.tsx`): from the bottom on an upright phone,
  at the side elsewhere. Load it through `lazy-sheets.ts` and `OnceOpened`: its library is large.
- Say it with an icon, the grouping and the order first; add a word only where those can't. An
  icon that stands for a word still carries it as a `title` and for screen readers. The language
  and the theme are switches in the header, not a settings panel.
- An icon has no frame of its own. Floating over a map, the icons that belong together share one;
  inside a panel or a field they are bare, with a ground only on hover or for the one selected.
- Texts are in `src/messages/<lang>.json`, read as `t("key")` from `useLang` (use-intl). A text
  with a name or a number in it is one whole message with blanks and plurals, never glued words.

## The map

`src/data/bulgaria.json` is generated; don't edit it. `pnpm map` rebuilds it from `data/raw/`
with `scripts/build-map.ts`, whose header lists every source and its license. The build:

- patches the 2019 source (joins Zlatitsa's two pieces, cuts Sarnitsa out of Velingrad);
- simplifies with shared topology, so neighbors keep identical borders;
- dissolves the provinces from the municipalities, so both layers line up exactly;
- adds the cities (`data/raw/wikidata-cities.json`) with their province and map point, centred
  on OpenStreetMap's town centre (`data/raw/osm-city-centers.json`, refreshed by
  `scripts/fetch-city-centers.ts`) because Wikidata's point can be a kilometre or two off;
- takes how many people live everywhere from `data/raw/wikidata-population.json`, all counted on the
  same day (`node scripts/fetch-population.ts` refreshes it, once a year); a province is the sum of
  its municipalities;
- projects to SVG paths and stores label points, boxes, neighbors and a color slot per region.
  Neighbors must share at least ~0.8 km of border, so the route game never crosses a corner;
- keeps every stretch of border once (`scripts/lines.ts`): a region's `rings` are numbers of
  stretches, -1-n for one walked backwards, and `src/data/lines.ts` puts the paths together.

## Roads and trains

The same build writes `src/data/transport.json` (what is asked) and `transport-paths.json` (the
lines, which only `features/map/map-network.tsx` loads, and only for these levels) with
`scripts/transport.ts`. `node scripts/fetch-transport.ts` refreshes `data/raw/osm-transport.json`
from Overpass.

- A motorway is drawn only where it is open; its relation also follows the old road elsewhere.
- Which stations count is a list in the script. Their neighbours are walked along the track, and
  two stations aren't neighbours when a third lies about on the way. A station belongs to every
  main line it lies on, or on a branch of: a new one goes into `LINES` in the script too.
- Roads share stretches, so the one asked for takes the click there (`nearest.ts`), and "name" shows the kind of
  its sign: E79 and road 1 are nearly the same line.

Dots and lines are too thin to hit: `features/map/snap-picker.tsx` rings the one a click would
choose, as the metro's map does. New things to pick on the country's map use it too.

### Rivers and mountains

`src/data/nature.json` and `nature-paths.json` are generated by `pnpm map` too, from
`scripts/nature.ts`; `node scripts/fetch-nature.ts` refreshes `data/raw/osm-nature.json`.

- Which rivers and mountains are in the game is a hand-written list there; the mountains are the
  ones Wikipedia's "География на България" names, and the four highest it leaves out. A river is
  OpenStreetMap's ways of that name, joined over reservoirs.
- A mountain is an area of OpenStreetMap, smoothed and cut at the border. Fifteen have none there:
  their outlines in the script follow the valleys that limit them. Where two overlap, the smaller
  keeps the place. The Zlatitsa and Vratnik passes divide Stara Planina.
- Both levels are over the satellite image, as the ground itself says where the mountains and
  valleys are. Only the metro has a switch between the
  two (`Settings.metroStyle`; links say `map=satellite`).
- Satellite images come from Esri's server, which promises nothing. When they fail or take over six
  seconds (`use-imagery-health.ts`), the country maps and the metro are drawn until they come;
  naming a city can only say so, as its image is the question.
- `map-nature.tsx` draws them, and loads with their shapes only on these levels.

## Plate series

`src/data/plate-series.json` lists, per plate code, the two-letter series already issued (oldest
first, from each block's "Ред/Order" rows) and the one running now. Question plates pick a series
weighted by age (1, 2, 3... so newer is likelier); hover plates show each code's newest series. `pnpm plates`
(`scripts/fetch-plate-series.ts`) builds it from plate spotters' public Google Sheet. The CSV
export drops the cell colours that mark a series free, used up or running, so the script reads
the sheet's HTML view, takes the colours from the sheet's own legend, and names each series by
its row and column (cell text has typos). The "Order" label cell spans its rows, so the rows below it start straight with series. A run that finds fewer than 28
codes or an empty one writes nothing. `.github/workflows/plate-series.yml` runs it daily and commits only when the file changed, after `pnpm check`.

## The metro

`src/data/metro.json` and `src/data/metro-background.json` are generated too: `pnpm metro` builds
them with `scripts/build-metro.ts` from two raw files. `node scripts/fetch-metro.ts` refreshes
`data/raw/wikidata-metro.json` (stations, opening dates, per-line neighbours, transfers, line
colours); `node scripts/fetch-metro-osm.ts` refreshes `data/raw/osm-metro.json` from Overpass
(the track of every subway route, the city's border, and the main roads down to secondary). It
prints the data's date: mirrors can lag months behind and miss newer track, so rerun if it is
old, trying several servers because
Overpass is often at capacity. Only stations already open are kept. Wikidata gives no line
names, so they come from the colours (M1 red, M2 blue, M3 green, M4 yellow). The build also
holds the operator's names where Wikidata differs (it calls Krasno selo "Tsar Boris III") and
short forms people type ("NDK", "Balan").

Each station-to-station segment is shaped along OpenStreetMap's rails: a shortest path from
every track node near one station to every node near the next, because each direction runs on
its own rails, joined only at the termini, so starting from one nearest node can loop out to the
end of the line. A path far longer than the gap falls back to a straight line (today only
Obelya to Slivnitsa, which OSM's M4 doesn't cover).

The map has two styles, switched on the map and remembered: "drawn" (the default: dark ground,
main roads on one canvas, the land outside the city darkened) and "satellite" (dimmed Esri
imagery). Both draw the city's border: OpenStreetMap's boundary of Sofia itself (about the ring
road, out to the districts under Vitosha), not Stolichna municipality with its villages and the
mountain; panning stops just past it. In "find" rounds a
click snaps to the nearest station within a few dozen pixels, with a ring showing which before
the click: there is no free pin.

## TanStack Start

Start gives the app its document, its routes and server functions. It runs in SPA mode: the build
renders one empty page (`src/routes/__root.tsx`), saved as `index.html`, and Cloudflare serves it
for every address without running the Worker. Keep it that way: rendering pages on the server
would spend the day's Worker requests on visits, and solo games must work when they run out. So:

- the root route is `ssr: false`: routes and components may read localStorage and `window`, but
  the root's `Document` may not, because it is rendered during the build;
- for something the browser asks the server, write a server function (`src/room/open-room.ts`),
  not a new `/api` path. Start checks its input with the schema and refuses calls from other
  sites. The handler gets what it needs from the Worker through `ServerContext`;
- `/api/rooms/<code>` stays a plain path in the Worker's own entry (`src/server/index.ts`): it is
  a WebSocket passed on to a Durable Object, which Start has nothing for;
- load a heavy component with the router's `lazyRouteComponent`, not React's `lazy`: it reloads
  the page once when a deploy has replaced the file under an open tab;
- `public/_headers` sets how long browsers keep built files; the comment there says why not longer;
- leave `verbatimModuleSyntax` off: Start's docs warn it pulls server code into the browser.

## Rooms

Guests race in a room at `/room/<code>`, without accounts. Everyone deals the same game from the
room's settings and seed (`dealGame`), plays it at their own pace with the solo reducer, and
reports progress. Browsers check their own answers; the room refuses only what no game could have
scored (`possible-progress.ts`, from the points in `src/game/scoring.ts`). A believable lie gets
through; that is the trade for rooms that cost almost nothing. Times are the room's own clock.

- `src/room/`: what both sides share. `protocol.ts` has the Zod schemas of every message,
  `room-rules.ts` the whole room as pure functions (joining, hosts, rounds, closing), tested in
  `room-rules.test.ts`; put new rules there, not in the Durable Object. `limits.ts` holds every
  limit, and `limits.test.ts` checks that a full day of rooms at their caps stays in the free
  plan. (Someone set on using up the day's requests still can, from many addresses.)
- `src/server/`: its own TypeScript project, with Workers types. `index.ts` is the Worker (checks
  the rate limits, opens rooms, connects players, and hands the rest to Start), `room-object.ts` one room (hibernating WebSockets,
  storage and the alarm), `room-quota.ts` counts the day's rooms. A player's live progress rides
  on their connection's attachment, not in storage, because writes are the scarcest quota.
- `src/features/room/`: `use-room-connection.ts` keeps the socket, `room-context.tsx` brings the
  game in line with the room and reports back, `guest.ts` is who this browser is and its run in
  progress (so a reload goes on where it was).
- To turn a connection away, a room answers with a close code and the Worker closes the socket
  with it. A hibernating socket closed before its handshake is over never tells the browser.
- `ROOMS` in `cloudflare.config.ts` is the off switch: anything but `"on"` closes the rooms.
- Dev and preview run the real Worker and Durable Objects locally; open a second browser profile
  for a second player (two tabs of one profile are the same guest).

## Practice, the daily challenge and progress

- `GameState.kind` says what a game is: "free", "practice" (picked places, `practiceAction` and
  `weakSpotsAction` in `new-game.ts`) or "daily". Only free games keep a best result. A practice's
  settings are not the menu's: `menuSettings(state)` is what the address, the saved settings and
  the menu go by.
- `regionIds` is every place in play, `queue` the ones asked: a short round (`roundSize`) keeps the
  whole map clickable. Totals and misses count the queue.
- The Back button: `features/game/steps.ts` makes a level, a mode, a game and a sheet each a
  history entry; smaller options replace the one they're on. A game or a sheet is in the entry's
  `state`, not in the address, so links stay the same.
- `solo-run.ts` keeps an unfinished solo game, `daily-run.ts` the day's. Neither saves the deal:
  settings and seed deal it again, and `runFits` drops a run when the data changed what they deal.
- The daily challenge (`src/game/daily.ts`, route `/daily`) needs no server: the date in Sofia
  picks the game and the seed. Changing `LINEUP`, `dailySeed`, `shuffle` or the order of the data
  changes the questions, so players on the old and the new version differ that day.
- `src/progress/`: `progress.ts` and `badges.ts` are pure rules; `progress-store.ts` keeps the value
  in the browser and shares it (`useProgress`). `game-context.tsx` calls `recordProgress` after
  every action, solo, daily or in a room. `knowledge-view.ts` draws it on the maps.
- `public/`: the icons, `manifest.webmanifest` (the game installs as an app; there is no service
  worker, so it needs a connection) and `og.jpg`, the picture chats show for a link.

## On the screen

- Pictures, icons and buttons lead; a caption that repeats what the screen shows goes. The question
  itself stays in words for screen readers (`question-prompt.tsx`).
- Phones: the `short:` variant is one held sideways, `keyboard:` one with its keyboard open
  (`use-keyboard-fit.ts` fits the screen above it), and `tap-area` gives small buttons a finger's
  room.

## Code map

- `src/game/state.ts`: the domain model (settings, state, the rules' numbers);
  `src/game/engine.ts`: the rules, as pure functions over it.
- `src/game/view.ts`: what the map shows for a state (region states, labels, camera), with
  `city-view.ts`, `route-view.ts` and the shared `view-parts.ts`. A route's distances from
  both ends are measured once when it's dealt (`Route.fromStart`, `fromEnd`).
- `src/game/people.ts`: the rules about how many people live somewhere, for the modes "compare" and
  "estimate" . Everything goes by ratios.
  A "compare" round is a chain: `anchor`, then `queue`, each place judged by the one before, so the
  order carries meaning. These modes leave the knowledge map alone (it is about where places are),
  and are not in the daily `LINEUP`. `people-view.ts` shades the map; its five colours are
  `--people-1` to `-5` in `app.css`, chosen to stay apart for colour-blind players.
- `src/game/graph.ts`: shortest paths over neighbors (regions, or stations with their transfers),
  for the route game.
- `src/game/metro-view.ts` and `src/features/metro/`: the metro map (Leaflet, split into
  geometry, station looks, layers, the snap picker and the camera;
  lazy-loaded with the satellite view; both share `src/features/satellite/map-parts.tsx`: the
  imagery and a resize watcher). Both are react-leaflet components: what changes with the game
  is a prop, and only the camera moves are effects.
- Game state: `src/game/reducer.ts` is one pure reducer over the engine's functions. Actions
  carry the time and anything random (`new-game.ts` deals a game in the event handler), so the
  same state and action always give the same next state. It also runs the clock's work on
  "ticked": the countdown, the time limit, and moving on from a shown answer. `game-context.tsx`
  follows React's "Scaling Up with Reducer and Context": a GameProvider with a state context and
  a dispatch context (`useGame`, `useGameDispatch`), plus `useStartGame` and
  `useChangeSettings` for the menu, the result panel and the restart button. Its dispatch runs
  the reducer once itself (as React's docs suggest for acting on the next state) to save
  settings, update the address and keep a beaten best score, so it changes with every state.
  One interval drives "ticked" while a game is on.
- The `/` route's `beforeLoad` redirects to the full link for a visit's settings.
- Rules the components used to compute live in plain helpers: `modes.ts` (modes per level,
  apart from the map data, for the room server too), `setup.ts` (time limits, level switching),
  `scoreboard.ts` (top bar, countdown, result titles),
  `prompts.ts` (string keys for placeholders and captions), `layout.ts` (which panes show).
- Language: `src/lib/lang-context.tsx` (`useLang` gives `lang`, `t` and `setLang`).
- Dead code: `pnpm knip` looks twice, the second time (`--production`) without the tests, so code only
  its own test uses is found too. What the game uses and a test also needs is tagged `@internal`.
- Tests are few and about behaviour; each one has to be worth running every time.
  - `pnpm test` (Vitest, under a second): only rules with many moving parts, such as the reducer's
    transitions, dealing and resuming, the rooms, the daily streak, progress, links and answer
    matching. Nothing TypeScript already guarantees, no one-line helpers, no numbers repeated from
    the code.
  - `pnpm e2e` (Playwright, about half a minute): `modes.spec.ts` plays every mode of every level from
    `modesFor`, so a new mode is played by itself; `solo.spec.ts` and `rooms.spec.ts` hold the
    journeys that need more than that. While working, run only what a change touches
    (`pnpm e2e -g "cities"`), and everything once before a commit. The tests move the game's time
    through `controlTime`, not Playwright's clock, which holds back animations.
- `src/data/places.ts`: one name lookup across regions, cities and stations, for the dock.
- Routing is TanStack Router with file-based routes in `src/routes/`; TanStack Start generates
  `src/route-tree.gen.ts` from them in dev and build (never edit it). The game is the `/` route; its settings live in typed search params
  (`src/game/search.ts`, a Zod schema: `?level=cities&mode=find&pop=100000&view=near`,
  `?level=metro&mode=name&map=satellite`), so each tab keeps its own and a link opens the same
  game. Anything a link should reproduce belongs in `Settings` and this schema (the metro map
  style too); only the game in progress (random, changing every tick) stays in memory. `validateSearch` must name every field (undefined when
  invalid), because the router spreads it over the raw params. The browser's saved settings
  only seed a visit without params, and are checked field by field when read.
- `src/lib/storage.ts` is the one place that reads and writes localStorage (keys keep the old
  `bgq:` prefix, so saved records survive the rename). Every read takes a schema; every entry
  carries `createdAt` and `updatedAt`.
- Plans for progression, accounts and leaderboards: `docs/future-plans.md`.
- `src/lib/names.ts`: answer matching (Cyrillic, Latin, chat Latin, small typos through
  `fastest-levenshtein`, aliases). A number
  standing alone stays part of the name, and II or III count as 2 or 3, so "Mladost 1" and
  "Mladost 3" differ and "Serdika 2" means Serdika II.
- `src/data/cities.ts`: city list, tiers, and pin distances (one km-per-unit factor fits the
  whole conformal map to within a percent).
- `src/features/game/`: the page, which only arranges panes (`map-pane.tsx` wires the level's
  map to the game; `src/features/satellite/city-pane.tsx` the satellite image).
- `src/features/map/`: the SVG map and its camera; `src/features/dock/`: the bottom panel (the
  menu is `setup-panel.tsx`); `game-bar.tsx`, shared with a room's host, is one bar of lists
  (`src/ui/picker.tsx`; Base UI's Select loads after the buttons are up): the level, the mode with
  its one rule (`rule.ts`) and the places (`scope.ts`; nothing picked means everything). The three
  never move, resize or disappear: where a level plays all its places, the third is locked.
  Provinces, railway lines, metro lines
  and kinds of road are picked on the map as well (`mapSelected` in the menu); the dock's panel is
  keyed by phase only, so changing a setting never re-enters it;
  `src/features/satellite/`: the Leaflet satellite view. "City only" keeps panning and
  zoom close to the town (Zoom out widens it for a try); "Whole map" lifts both.
- The clock's ticks change the state only when a new second starts, and the map's pulses end: an
  endless SVG animation paints the whole map on every frame.
- The header shows the clock only where time matters: with a limit, or in a room. Otherwise the
  result tells the time.
- Timed "name all" rounds open with a 3-2-1 countdown (`clockPending` in the engine); the input
  is focused during it, and the clock and answers start when it ends.
- Pins are scored from the city's edge (a radius estimated from population), not its centre.
- The pin map's imagery stops at zoom 9 on purpose, so the city can't be looked up on it; the towns' dots are a hint that costs a try. A pin lands only in Bulgaria (`src/data/border.ts`): just past the border it lands on it.
- Pin rounds: a click places a pin that can be moved; nothing counts until Confirm (or Enter
  with a name, in "both"). Regions take no hover or clicks while pinning.
- The setup panel keeps the same rows in every level and mode, so it never shifts.
- Errors: anything thrown on purpose is an `AppError` (`src/lib/app-error.ts`) with a code, an
  English message and a player's description in both languages. Each domain keeps its own in a
  `*.errors.ts` file (`src/data/data.errors.ts` for missing or empty generated data,
  `src/game/game.errors.ts` for broken game state); `MissingProviderError` sits with the base
  class because both providers use it. Our own data and state are trusted: code throws one of
  these instead of quietly falling back. `describeError` is what the error page shows; the
  error and 404 pages share `features/shell/status-page.tsx` (header, language, one card).
- Styles: `src/styles/app.css` holds the theme (`--color-ink`), the shared utilities
  (`btn-primary`, `glass`) and the `short:` variant (a phone held sideways: the dock moves to
  the right of the map); the map styles are in the files it imports. Colours for Leaflet come
  from `src/ui/palette.ts`. The dock is a size container, so its contents follow its width.
