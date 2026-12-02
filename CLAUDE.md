# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A small experimental "piano playground" web app: an Express server that renders HTML fragments server-side and a webpack-bundled browser frontend that plays piano sounds via Tone.js. There's also an unrelated, currently disconnected Emscripten/SDL2 C++ game experiment (`src-cpp/`).

## Important

Do not use chromium, playwright, or similar software.

Do not run `npm run build:main` (or `build-serve`/`start-server`) yourself — the developer always builds and runs it themselves at the end.

## Commands

There is no test suite, linter, or dev-watch script configured — only build and run:

```
npm run build:main    # webpack build (bundles both server and frontend, see below)
npm run start-server  # node ./dist/main.js — serves on http://localhost:3000
npm run build-serve   # build:main + start-server
```

There's no file-watch/reload — after any source change, re-run `npm run build:main` (and restart `start-server`) to see it.

## Architecture

**webpack.config.js builds two separate bundles from one config array:**
1. `serverConfig` — entry `src/server/main.js`, target `node`, output `dist/main.js`. This is the Express app.
2. `appConfig` — entry `src/index.js`, output path `dist/public/` (`index.js` plus lazily loaded page chunks in `chunks/[name].js`, served from `publicPath: "/"`). This is the browser bundle. `CopyPlugin` also copies `src/index.html`, `src/styles.css` and the sound files from `src/server/resources/` into `dist/public/`.

Webpack follows imports regardless of folder: anything `src/index.js` imports (directly or transitively) ends up in the browser bundle, even if it lives under `src/server/`. Keep server-only code out of client imports; code needed by both sides goes in `src/shared/`.

Both configs are exported together, so a single `webpack` invocation builds server and client at once.

**Server-side routing is a custom fragment-serving scheme, not SSR of full pages:**
- `src/server/routes.js` defines `frontendRoutes`: a tree of `{ path, content, children? }`, where `content` is a pre-rendered HTML string. Simple pages are inlined there; larger ones live in `src/server/routes/<page>/<page>.js` + `<page>.html`, where the `.html` is imported as a string via webpack's `asset/source` rule and `interpolator()` (from `src/server/utils/feContentUtils.js`) swaps the `<p replaceme></p>` placeholder for generated markup such as `htmlGenPiano(...)`.
- Nesting: a parent's `content` contains `<div id='router-outlet-1'></div>` (depth 2 uses `router-outlet-2`, etc.), and its `children` fill that outlet. A child's full path is parent + child path (e.g. `/lernen` + `/intervalle`).
- `src/server/main.js` calls `createEndpointsFromRouteConfig` (`feContentUtils.js`), which registers one `/fe-content<fullPath>` endpoint per node. Each returns `{ html: [...] }` — the fragment for every level of the path; the client's `?depth=n` query nulls out the levels it has cached already. The `{ path: "/*" }` 404 entry must stay last.
- Anything else (`/*`) falls through to serving `dist/public/index.html`, the SPA shell.

**Client-side routing fetches those fragments and swaps them into the DOM:**
- `src/index.js` intercepts navigation (`window.onpopstate`, the global `routeFn` called from inline `onclick` handlers in HTML), fetches `/fe-content<path>`, caches each level's fragment in `pathTree`, and injects level `n` into `#router-outlet-n`.
- Page-specific behavior lives in modules under `src/server/routes/pages/`, registered in the `pageModules` map in `route-utils.js` (`fullPath → () => import(/* webpackChunkName: "..." */ "./pages/x.js")`). Each becomes its own chunk, downloaded on first visit. `handleLocation` calls `loadPageModule(path)` first, so the chunk downloads in parallel with the html fetch; after injecting the html it calls `completeRouteLoad(path, pagePromise)`, which runs the shared `pianoControlsRouteLoad()` (zoom/scroll toolbar of every `htmlGenPiano` piano), awaits the module and calls its exported `load()` (skipped if the user has routed elsewhere meanwhile). A new route that needs post-load JS gets a new file in `pages/` plus an entry in `pageModules`; code shared by several pages stays in `route-utils.js` (initial bundle).
- Because routed content lives in the DOM as injected HTML (not framework components), interactivity is attached imperatively per-route, and page markup communicates with global JS via `window.*` functions (see below) rather than imports. There's no unmount hook, so page code guards async work with an `isMounted()` check.

**Sound and globals:** `src/core/music-utils/music-utils.js` wraps Tone.js and exposes `window.playSound`, `window.triggerAttack`/`triggerRelease`, `window.activateSounds`, `window.changeVoice`, `window.voices` etc. via `exposeMusicUtils()`; `src/core/sequencer/sequencus.js` exposes `window.sequencus` via `exposeSequencus()`. Both are called once from `src/index.js`. Since fragment HTML uses inline `onclick`/event wiring outside of any module scope, cross-module calls go through `window`, not ES imports.

**Piano keyboard is generated as absolutely-positioned HTML**, not drawn on a canvas: `src/shared/pianoUtils.js`'s `htmlGenPiano(startOctave, startOffset, endOctave, endIndex)` builds a string of percentage-positioned `<div>`s per key (white keys split into upper/lower halves to fit black keys visually; black keys overlaid). It's used server-side for the fragments and client-side where a page re-renders its piano. Key ids encode the semitone index (`key-<index>-wl|wm|wr|b`), which the page modules parse back out to know which pitch to play.

**`src-cpp/` is a standalone Emscripten/SDL2 experiment** (`game.cpp`), compiled independently via `emcc` into `dist/public/game.out.js`. It is not currently linked into `index.html` (the `<canvas>`/`<script src="game.out.js">` tags are commented out) — treat it as a parked side quest, not part of the main app flow, unless asked to wire it back in.

## Notes

- No package manager lockfile conventions beyond the committed `package-lock.json` — use `npm`.
- `zeugs/` holds the developer's scratch notes (emsdk setup steps, cheatsheet, reference links) — not app code.
- `todo.txt` lists planned features (recorder, song creator tool) and infra todos (prettier config) that don't exist yet.
