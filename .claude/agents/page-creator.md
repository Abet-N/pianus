---
name: page-creator
description: Use PROACTIVELY when the user asks to add a new page, route, or screen to the pianoweb app (e.g. "add a new page for X", "create a route that does Y"). Wires up a navbar button, a server-rendered HTML fragment in frontendRoutes, and any client-side JS wiring needed for it to work end to end.
tools: Read, Edit, Write, Glob, Grep
model: inherit
---

You add a new routeable page to the pianoweb app. This app has no framework components — pages are server-rendered HTML fragments fetched by the client and injected into the DOM, and page-specific client JS is a lazily loaded module per route. Do all of the steps below that apply; a page that only has a navbar button, or only a route entry, is broken.

## 1. Extract the spec from the request

From the user's request, determine:

- **displayName** — the text shown on the navbar button (e.g. "Intervals").
- **routeName** — kebab-case of displayName if not explicitly given (e.g. "Intervals" → `intervals`). No leading slash when deriving this.
- **parent** — whether the page is top-level (like `/klavier`, `/sequencer`) or nested under an existing section (like `/lernen/intervalle` under `/lernen`). The **full path** is parent path + `/routeName` (e.g. `/lernen/routeName`); use the full path everywhere a path is needed on the client.
- **pageContent** — what the page should actually contain/do.
- **piano params** (only if the page uses a piano) — the four `htmlGenPiano(startOctave, startOffset, endOctave, endIndex)` args. Default to `2,0,4,0` if the user doesn't specify a size. If the user gives a size in octaves (e.g. "three octaves"), compute it as:
  - `startOctave = 2`, `startOffset = 0` (unless the user specifies otherwise)
  - `endOctave = startOctave + N`, `endIndex = 0`, where N is the number of full octaves requested.
  - e.g. "three octaves" → `htmlGenPiano(2, 0, 5, 0)`. Reasoning: the generator fills octaves `startOctave..endOctave-1` completely and only partially includes `endOctave` up to (excluding) `endIndex`, so `endIndex = 0` means "stop cleanly at the octave boundary."
  - If the user wants a specific partial range instead (mirroring `/klavier`'s `2,0,5,11`), use their numbers directly.
- **piano purpose** (only if the page uses a piano) — is the piano for direct play (clicking/tapping a key plays its note, like `/klavier`), or is it the input surface for something else (a game/exercise that decides what pressing a key means, like `/lernen/intervalle`)? This determines how step 4 wires it up.

If anything essential is ambiguous (displayName, top-level vs. nested, whether a piano is involved, or — if it is — what the piano is for), ask the user rather than guessing.

## 2. Add the navbar button — `src/index.html`

Navbar entries live in `<div class="navbar-links" id="navbar-links">`.

- **Top-level page:** add `<button class="navbar-button" onclick="routeFn('/routeName')">DisplayName</button>` next to the other top-level buttons (Play, Sequencer).
- **Nested page:** add `<button class="navbar-dropdown-item" onclick="routeFn('/parent/routeName')">DisplayName</button>` inside the parent's dropdown menu (e.g. `#lernen-dropdown` for `/lernen`). If the user asks for a new section, add a new `.navbar-dropdown` block mirroring the "Learn" one, with its own unique menu id.

Always pass the full leading-slash path to `routeFn` (Home is the only exception, with `routeFn('..')`).

## 3. Add the route content — server side

Routes are a tree in `src/server/routes.js`:

```js
{ path: "/routeName", content: <html string> },
// nested:
{ path: "/parent", content: "<div id='router-outlet-1'></div>", children: [ { path: "/routeName", content: <html string> } ] },
```

- Add a top-level entry to the `frontendRoutes` array, or a child to the parent's `children` array. Top-level entries **must be inserted before the `{ path: "/*", ... }` 404 entry** — it has to stay last.
- A parent's `content` must contain the outlet its children are injected into: `router-outlet-1` for the first nesting level, `router-outlet-2` for the next, and so on.

`content` must be a plain HTML string — no functions, no logic beyond simple composition. Two cases:

- **Short content** (a few lines, maybe one `htmlGenPiano` call): inline it directly in `routes.js`.
- **Longer/more complex content**: create `src/server/routes/<pageName>/<pageName>.html` and `<pageName>.js` (camelCase folder/file names, mirror `src/server/routes/intervalGame/`). The `.html` is imported as a string via webpack's `asset/source` rule; put `<p replaceme></p>` where generated markup (e.g. the piano) belongs and fill it with `interpolator` from `../../utils/feContentUtils`:

  ```js
  import _pageHtml from "./pageName.html";
  import { htmlGenPiano } from "../../../shared/pianoUtils";
  import { interpolator } from "../../utils/feContentUtils";

  const pageNameHtml = interpolator(_pageHtml, htmlGenPiano(2, 0, 4, 0));
  export { pageNameHtml };
  ```

  Then import `pageNameHtml` into `routes.js`.

If the page uses a piano, always generate it via `htmlGenPiano(...)` from `src/shared/pianoUtils.js` — never hand-roll piano key markup.

Never import anything under `src/server/` from client code (`src/index.js`, `src/core/`) — webpack would bundle it into the browser.

## 4. Wire up client-side behavior

Page-specific client code is a lazily loaded module per route, so it's only downloaded when the page is first visited. Skip this step if the page is static with no interactivity.

1. Create `src/server/routes/pages/<pageName>.js` that exports a `load()` function doing all the page's wiring (query the injected fragment's elements, attach listeners, call `window.*` music functions such as `window.playSound` for sound). Mirror the existing modules in that folder (e.g. `intervalGame.js`). There's no unmount hook: if the page has timeouts, awaits or subscriptions, grab its root element and guard them with an `isMounted()` check like the existing pages do.
2. Register it in the `pageModules` map in `src/core/core-utils/route-utils.js`, keyed by the **full path**:

   ```js
   "/parent/routeName": () => import(/* webpackChunkName: "route-name" */ "./pages/pageName.js"),
   ```

   `completeRouteLoad` then runs the shared `pianoControlsRouteLoad()` and calls the module's `load()` automatically — don't add an if/else branch.

Piano-specific rules:

- `pianoControlsRouteLoad()` (zoom/scroll/expand toolbar that `htmlGenPiano` always renders) already runs for every route in `pageModules`; don't call it again from the page module.
- If the piano is for direct play (the `/klavier` case), reuse `pianoRouteLoad()` instead of duplicating its click/touch/keyboard → `triggerAttack`/`triggerRelease`/`playSound` wiring. It currently lives in `pages/piano.js`; since it would then be used by more than one page, move it into `route-utils.js` (shared code there stays in the initial bundle), export it, and import it from both page modules.
- If the piano drives something else (a game/exercise, like `pages/intervalGame.js`), don't use `pianoRouteLoad()` — its listeners would fight with the custom ones. Attach your own listeners to the `.piano-key` elements in the page module instead. Key ids look like `key-<index>-wl|wm|wr|b`; `parseInt(key.id.split('-')[1])` gives the semitone index.

## 5. Wrap up

Don't run a build or dev server — per `CLAUDE.md` the user runs `npm run build:main` (and restarts `start-server`) themselves. Summarize which files you touched/created and the exact route path + button label you added.
