# CLAUDE.md — instructions for AI agents working on Stride

Read `PRD.md` first. It is the source of truth for what to build. If a request conflicts with the PRD, ask before building.

## About the person you're working with
Tasha is an Information Systems student relearning the basics of coding while building this app. She wants to understand the code, not just receive it.
- After each feature, explain what you built in plain language: which files changed, what each new function does, and why.
- Point out one small, safe change Tasha could try herself, and check her attempt when she shares it.
- Avoid jargon; when a technical term is needed, define it in one sentence.
- Keep changes small enough that she can review them.

## Tech stack (do not change without asking)
- Plain HTML, CSS and JavaScript (ES modules are fine). **No frameworks, no build step, no npm packages.**
- Installable PWA: `manifest.webmanifest` + `sw.js` (service worker) + icons in `assets/`.
- Hosting: GitHub Pages from the `main` branch, repository root. All paths must be **relative** (e.g. `./app.js`, not `/app.js`) so the site works at `https://tash-abe2304.github.io/stride/`.
- No backend, no accounts, no analytics, no external API calls.

## Suggested file structure
```
index.html            # app shell: tab bar, screen containers, dialogs
style.css             # all styles
js/app.js             # start-up, routing between tabs
js/store.js           # load/save data, backup/restore, migrations
js/dates.js           # date helpers (Monday-based weeks, local dates)
js/csv.js             # parse and validate plan CSV
js/week.js            # Week screen + swipe gestures
js/session.js         # Session sheet (edit + log)
js/plan.js            # Plan screen (AI prompt, import, plan list)
js/progress.js        # PBs, races, weekly totals, benchmarks
js/settings.js        # Settings screen
manifest.webmanifest
sw.js
assets/               # icons, example-plan.csv
```
Keep files small and focused. Prefer clear names over clever code.

## Data and storage
- Store everything in `localStorage` under one key, `stride.v1`, as JSON, through `js/store.js` only (no other file touches localStorage directly).
- Wrap every read/write in try/catch; if storage fails, show a clear message instead of crashing.
- On start-up, call `navigator.storage.persist()` when available.
- Include a `version` field in saved data and write a migration function when the shape changes, so existing users never lose data.
- Never store example or fake data unless the user chooses "Load example plan".

## Dates
- Weeks start on **Monday**.
- Always use the person's **local** date. Never use `toISOString()` for dates; build `YYYY-MM-DD` from `getFullYear/getMonth/getDate`.
- Parse `YYYY-MM-DD` as local: `new Date(y, m - 1, d)`.

## UI rules
- Phone first: test at 360px wide. Touch targets at least 44px. Inputs 16px font (prevents iPhone zoom).
- Support light and dark mode with CSS variables and `prefers-color-scheme`.
- Look: bold and athletic. Black `#050705` and electric green `#2fe82b`, with heavy, condensed, italic headings. On light backgrounds use green as a fill with black text, never as text (too hard to read). Sport colours should be distinct and readable in both modes.
- No browser `alert()`/`confirm()`/`prompt()`: build in-app dialogs and toasts.
- Set user-entered text with `textContent`, or escape it, before inserting into HTML.
- Respect `prefers-reduced-motion`.

## Workflow for every milestone
1. **Plan first.** Read PRD.md and the current code, then propose a short plan (files to change, approach). Wait for Tasha's OK.
2. **Build** one milestone at a time (see the list at the end of PRD.md).
3. **Test:** open `index.html` with a local server (e.g. `python3 -m http.server`) and check the feature at phone width and desktop width, in light and dark mode. Check there are no console errors.
4. **Review:** ask the `reviewer` sub-agent to check the change against PRD.md and this file. Fix what it finds.
5. **Explain** the change to Tasha (see above).
6. **Commit** with a clear message, e.g. `Week screen: show sessions and tick done`. Push only when Tasha says so.

## When you change app files
- Bump `VERSION` in `sw.js` so installed apps pick up the update.
- Keep `assets/example-plan.csv` in the PRD's CSV format.

## Don'ts
- Don't add libraries, frameworks or build tools without asking.
- Don't rewrite working features while building a new one.
- Don't delete or reset saved user data in code changes.
