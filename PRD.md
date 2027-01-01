# Stride — Product Requirements (v1)

## Purpose
Stride is a free web app that shows your training plan one week at a time, lets you adjust it, and tracks your progress, all in one place.

## Who it's for
Beginner to intermediate runners, cyclists, swimmers and triathletes who already have a plan (from an AI, a coach or a spreadsheet) but need one clear place to follow it. User #1 is Tasha, training for a half marathon (late 2027) and IRONMAN 70.3 Desaru (July 2028).

## Principles
- **Simple:** open it and see what to do today within 2 seconds.
- **Flexible:** plans change, so moving a session is one swipe or tap.
- **Private:** data stays on the person's own device. No login, no server.
- **Free:** no subscriptions, no paid services.
- **Phone first:** designed for a phone screen, works on desktop too.

## Tech approach (summary — details in CLAUDE.md)
- Plain HTML, CSS and JavaScript. No framework, no build step.
- Installable Progressive Web App (PWA): manifest + service worker, works offline.
- Data saved in the browser on the person's device, with backup and restore.
- Hosted free on GitHub Pages.

## Navigation
Bottom tab bar with 4 tabs: **Week · Plan · Progress · Settings**.

## Screens

### 0. Welcome and setup (first launch only)
- Choose sports: run, bike, swim, strength, other.
- Set a goal (e.g. "Desaru 70.3") and goal date.
- Choose how to get a plan in: ask your AI, paste a spreadsheet, start empty, or load the example plan.
- Then go to the Week screen.

### 1. Week (home)
- Header: "Week N · 4–10 Jan" with previous/next buttons and a **Today** button. Swiping the header left/right changes week.
- Today's day is highlighted and scrolled into view.
- 7 day sections (Mon–Sun), each listing that day's sessions:
  - sport colour and label, title, up to two lines of details, done state (full details are inside the card)
- One **+** button in the top bar adds a session. It starts on today, or Monday when viewing another week; the day is chosen in the form.
- Session card gestures:
  - **Drag to another day** in the week (touch: press and hold first), with **Undo**.
  - **Swipe right:** toggle done.
  - **Swipe left:** reveal **Edit · Move · Delete**.
  - **Tap:** open the Session card to read everything.
  - Delete shows an **"Session deleted · Undo"** toast for ~5 seconds.
- Week summary strip: sessions done / planned, then km run, km ridden and metres swum from logged results (only the ones above zero).
- Backup reminder banner if the last backup was 7+ days ago.

### 2. Session card (pops up over the Week screen)
- Opens showing the session's info: sport, day, title and full details. Close with the × in the corner, a tap outside, or Esc.
- **Edit** switches to a form for the plan fields: date, sport, title, details. Changing the date moves the session.
- Actions: Change date (Stride's own calendar, Monday first, with a dot on days that have sessions), Duplicate, Delete.
- Details are the plan (free text). Progress comes only from logged results, never from details.
- Log a result (fields depend on sport):

| Sport | Logged | Calculated |
|---|---|---|
| Run | distance (km), time, intervals, avg HR, max HR, effort 1–10, notes | pace (min/km) |
| Bike | distance (km), time, intervals, avg HR, indoor/outdoor, effort, notes | avg speed (km/h) |
| Swim | distance (m), time, intervals, longest non-stop (m), effort, notes | pace per 100 m |
| Strength | exercises (name, sets × reps × kg, add/remove rows), effort, notes | total sets |
| Other | time, effort, notes | — |

- Strength exercise names are suggested from earlier logs, so each exercise keeps one history, and the last result is shown beside it.
- Time accepts `45` (minutes), `45:30` (mm:ss) or `1:05:00` (h:mm:ss).
- Intervals are optional rows of distance and time (run and swim in m, bike in km), each with its own pace or speed, plus the average and fastest. They don't count towards the main distance, time or weekly totals. Interval times need a colon (`1:45`, `0:45`), because a plain `45` could mean minutes or seconds.
- Every box is optional, but at least one must be filled in. Strength amounts can be reps or seconds (e.g. planks); no kg means bodyweight.
- A saved result is shown in the session card and can be edited or removed. Changing the sport removes it, after asking. Removing a result leaves the session ticked as done.
- Saving a result marks the session done.
- If the result is a new personal best, show a "🎉 New PB!" toast and badge.

### 3. Plan
- **Get a plan in:**
  - **Ask your AI:** a ready-made prompt filled with the person's sports, goal, goal date and start date, with a Copy button. They paste it into Claude/ChatGPT and paste the reply back.
  - **Paste or import CSV:** paste text or choose a `.csv` file.
  - **Load example plan:** `assets/example-plan.csv`.
- **Preview before importing:** "206 sessions found, 28 Dec – 23 Jun", then **Add to my plan** or **Replace my plan**. Show any rows that couldn't be read.
- **Full plan list:** grouped by week; tapping a week opens it on the Week screen.

#### Plan CSV format
```
date,sport,title,details
2027-01-05,run,Quality run,"5 × 2 min at ~7:00/km, 2 min jog"
```
- `date`: YYYY-MM-DD
- `sport`: run, bike, swim, strength or other (accept common synonyms: ride/cycling → bike, gym → strength)
- Rest days are simply left out.
- Fields containing commas are quoted.
- Be forgiving: ignore ``` fences and text before the header row that AIs sometimes add.

### 4. Progress
1. **Personal bests (automatic from logged sessions)**
   - Run: longest run, fastest 5 km, fastest 10 km (from runs at least that long, using average pace), fastest pace (runs ≥ 1 km)
   - Bike: longest ride, fastest average speed (rides ≥ 10 km)
   - Swim: longest swim, fastest pace per 100 m (swims ≥ 100 m)
   - Strength: heaviest weight for each exercise
   - Consistency: most sessions in a week, longest streak of weeks with ≥ 80% of planned sessions done
2. **Race results (entered manually):** name, date, distance, time, place, note.
3. **Weekly totals:** last 8 weeks, sessions done vs planned, and distance per sport, as simple bar charts.
4. **Benchmarks:** the person creates their own tests (name, unit type: time or number, lower-is-better or higher-is-better), adds dated results, and sees a trend line, best and latest. Offer starter suggestions: 5 km time trial, 20-min bike test, continuous swim, push-ups.

### 5. Settings
- Sports, goal, goal date.
- **Backup:** copy all data as text (JSON); shows last backup date.
- **Restore:** paste a backup to replace current data (confirm first).
- "Add to Home Screen" instructions for iPhone and Android.
- Clear all data (confirm first).

## Data (stored on the device)
- **Sessions:** id, date, sport, title, details, done, log (fields above), pbs
- **Races:** id, name, date, distance, time, place, note
- **Benchmarks:** id, name, unit type, direction, entries (date, value)
- **Settings:** sports, goal, goal date, onboarded, last backup date

## Out of scope for v1 (later)
- Energy level, period day and "how it felt" on each session
- Ramadan mode (auto-lighter weeks, after-iftar timing)
- Garmin / Strava sync
- Cloud sync with login
- Reminders and notifications
- Built-in plan templates, sharing a plan with a friend
- Miles (v1 is km only)

## Success looks like
- Tasha opens it most days and ticks off 80%+ of planned sessions.
- The training doc and spreadsheet are no longer needed.
- A few friends install it and use it for a month.

## Milestones
1. App skeleton: 4 tabs, layout, styles
2. Data storage + load the example plan
3. Week screen: days, sessions, tick done
4. Session card: (a) open, edit, add; (b) log, calculated pace/speed
5. Swipe actions + undo
6. Plan import: AI prompt, paste/import CSV, preview
7. Progress: PBs, races, weekly totals, benchmarks
8. Settings + backup/restore, PWA (manifest, service worker, icons), deploy to GitHub Pages
