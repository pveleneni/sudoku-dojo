<p align="center">
  <img src="assets/banner.svg" alt="Sudoku dojo — train the habits, not just the hours" width="100%">
</p>

<p align="center">
  <strong>A deliberate-practice sudoku trainer.</strong><br>
  Graded puzzles, 26 techniques, pattern hunts, speed drills, a scan walkthrough,<br>
  a 60-day plan and a stall report — in one focused, dark, zero-build app.
</p>

<p align="center">
  <img alt="No build step" src="https://img.shields.io/badge/build-none-3ecf8e?style=flat-square">
  <img alt="26 techniques" src="https://img.shields.io/badge/techniques-26-ff6b3d?style=flat-square">
  <img alt="Local progress, no account" src="https://img.shields.io/badge/progress-local%20%2F%20no%20account-e3c48a?style=flat-square">
  <img alt="MIT license" src="https://img.shields.io/badge/license-MIT-8a8a93?style=flat-square">
</p>

<p align="center">
  <a href="#see-it-in-action">Demo</a> ·
  <a href="#why-another-sudoku-app">Why</a> ·
  <a href="#screenshots">Screenshots</a> ·
  <a href="#the-technique-path">Techniques</a> ·
  <a href="#keyboard-shortcuts">Keyboard</a> ·
  <a href="#run-locally">Run locally</a>
</p>

---

Most sudoku apps hand you infinite boards and a timer. Sudoku dojo coaches the solver instead: it builds the habits that make fast solvers fast, logs where you stall, and turns those stalls into your next drills.

No account. No backend. Progress lives in your browser, and you can back it up as text any time.

## See it in action

<p align="center">
  <img src="assets/demo.gif" alt="Animated demo of Sudoku dojo: placing a digit on the board, loading the scan guide and stepping through patterns, then opening the Journey view" width="100%">
</p>

<p align="center">
  <sub>Recorded from the real app — solve a cell, run the scan guide, then check the Journey.</sub>
</p>

## Why another sudoku app?

- **The stuck routine.** When you stall, tap **Stuck** instead of staring. It walks digits one at a time, shading the boxes still waiting for that digit, then checks nearly full lines. Every routine you run is logged.
- **Staged hints that log themselves.** **Hint** nudges first (“look for a Hidden single”), then shows the pattern on the board, then offers the exact move with **Apply**. Hints count against your clean time and go into your stall log.
- **A stall report that drills you back.** Your last 7 days of hints and stuck routines roll up into the patterns that cost you time — with one-tap **Drill my stall patterns** and **Hunt** buttons.
- **Learn → hunt → drill.** Step-by-step lessons with shaded regions and a “your turn” check, one-pattern hunts on real boards (ignore the easier move), and drills built from real positions where that technique is the next move.
- **Scan guide.** Paste any puzzle or use the board on screen. It builds a human scan-order route — box scans, full houses, line scans, naked singles — and lets you step through it with each pattern drawn on the board, or flip into practice mode.
- **Sprints and focus sessions.** A 20-placement singles sprint and a 6-unit full-notes sprint sharpen raw scanning speed. Focus sessions come as Quick 15+3, Classic 25+5 and Deep 45+10, break timer included.
- **A 60-day climb.** Ranks from Rookie to Apex, nine crests for proven skills, a 26-technique path, and a daily mission that mixes warm-up, lesson, hunt, drill and real solves.
- **A record you can read.** Solve-time charts per grade with target and elite bars, sprint trends, accuracy and median time per technique, a 12-week activity heatmap, and text backup/merge for moving your progress.

<p align="center">
  <img alt="26 techniques" src="https://img.shields.io/badge/26%20techniques-easiest%20first-ff6b3d?style=flat-square">
  <img alt="24 drillable techniques" src="https://img.shields.io/badge/drills-24%20techniques-e3c48a?style=flat-square">
  <img alt="60 day plan" src="https://img.shields.io/badge/plan-60%20days-3ecf8e?style=flat-square">
</p>

## Screenshots

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="assets/screenshot-train.png" alt="Train view with a graded sudoku board, notes, tools, today's mission and the rank chip" width="100%">
      <p align="center"><sub><strong>Train</strong> — graded boards, smart notes, pair marks, note check, undo/redo, staged hints and the stuck routine.</sub></p>
    </td>
    <td width="50%" valign="top">
      <img src="assets/screenshot-scan.png" alt="Scan guide showing a step-by-step scan route with the active pattern drawn on the board" width="100%">
      <p align="center"><sub><strong>Scan guide</strong> — load a puzzle, get a scan-order route, then step through it, practice it or copy it.</sub></p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="assets/screenshot-lesson.png" alt="A sudoku lesson step with shaded cells explaining where to look" width="100%">
      <p align="center"><sub><strong>Lessons</strong> — guided examples with shaded regions and a “Your turn” check before you move on.</sub></p>
    </td>
    <td width="50%" valign="top">
      <img src="assets/screenshot-drills.png" alt="Drills view with speed sprints and a grid of technique drills showing accuracy and median times" width="100%">
      <p align="center"><sub><strong>Drills</strong> — speed sprints and per-technique drills with accuracy and median times measured against target pace.</sub></p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="assets/screenshot-learn.png" alt="Learn view showing six solver habits and the 26-technique path" width="100%">
      <p align="center"><sub><strong>Learn</strong> — the six habits behind fast solving, plus all 26 techniques with lesson, hunt and drill actions.</sub></p>
    </td>
    <td width="50%" valign="top">
      <img src="assets/screenshot-journey.png" alt="Journey view showing rank, crests and the 60-day climb" width="100%">
      <p align="center"><sub><strong>Journey</strong> — rank progress, nine crests for proven skills and the 60-day climb.</sub></p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="assets/screenshot-record.png" alt="Record view showing stats, stall report, solve time charts and technique mastery" width="100%">
      <p align="center"><sub><strong>Record</strong> — streak and volume at a glance, stall report, solve-time charts, sprint trends, mastery table and a 12-week heatmap.</sub></p>
    </td>
    <td width="50%" valign="top">
      <p align="center"><img src="assets/screenshot-mobile.png" alt="Sudoku dojo on a phone showing the board and tools" width="230"></p>
      <p align="center"><sub><strong>Pocket dojo</strong> — the same trainer on a phone, ready for one-handed practice.</sub></p>
    </td>
  </tr>
</table>

## The technique path

The path runs easiest first. Each technique has a lesson; all but the two basic singles have dedicated drills too.

| Grade | Techniques |
| --- | --- |
| **Easy** | Full house · Hidden single |
| **Medium** | Naked single · Pointing · Claiming |
| **Hard** | Naked pair · Hidden pair · Naked triple · Hidden triple · X-Wing |
| **Expert** | Skyscraper · 2-String Kite · Empty rectangle · Naked quad · Hidden quad · Swordfish · XY-Wing · XYZ-Wing · W-Wing · Unique rectangle · Simple coloring |
| **Master** | Jellyfish · BUG+1 · X-Chain · XY-Chain · AIC |

A technique counts as **mastered** when your last 20 reps show at least 10 attempts, 90% accuracy and a median time under the target. Under that bar, weak spots surface in Record and feed the “Drill my weakest 3” and focus-session pools.

## Inside the board

- **Smart notes** mark candidates for you as you go; **A** fills everything only when you ask for it.
- **Pair marks** (P) pencil a digit only where it has exactly two spots in a box — the pair-first habit.
- **Check notes** flags stale or wrong marks so a stall is sometimes just an old pencil mark.
- **Peers and repeats** light up rows, columns, boxes and matching digits as you select a cell.
- **Mistake tracking**, optional sound, breaks and resume-where-you-left-off are saved with your game.
- **Paste your own puzzle** in Play, or copy the current board out as a string.

## Keyboard shortcuts

| Key | Action |
| --- | --- |
| `1`–`9` | Enter the digit in the selected cell |
| `Shift` + digit | Toggle a note (pencil mark) |
| `N` or `Space` | Toggle note mode |
| Arrow keys | Move the selection |
| `Backspace` / `Delete` / `0` | Erase the cell |
| `Z` | Undo |
| `Y` or `Shift+Z` | Redo |
| `S` | Stuck routine (skip in a sprint or hunt) |
| `P` | Fill pair marks |
| `C` | Check notes |
| `A` | Fill all notes |
| `H` | Hint |
| `Enter` | Next / confirm |
| `Esc` | Clear selection |

## Run locally

No build step, no dependencies, no package install. Serve the repo root with any static file server:

```bash
python3 -m http.server 8765
```

Then open <http://localhost:8765>.

The UI loads the Geist and Geist Mono webfonts from Google Fonts; without a connection it falls back to system fonts and keeps working. Progress is stored in `localStorage` under `sdojo.v1`.

## Deploying

The app is five static files — `index.html`, `engine.js`, `scan.js`, `data.js` and `app.js`. Copy those to any static web root. `assets/` and `stubs/` are not needed at runtime.

`stubs/nginx.conf` is a minimal port-80 nginx placeholder config with no domain baked in. Replace `__GIT_REPO_URL__`, `__GIT_BRANCH__` and `__SITE_DIR__` before using it, and add your own host and TLS settings as needed.

## Project structure

```text
index.html   app shell, layout and theme (dark graphite + signal orange)
app.js       app logic: trainer modes, lessons, hunts, drills, scans, plan, progress
engine.js    sudoku generator, solver, human-style technique finder and grader
scan.js      scan-order route builder for the walkthrough player
data.js      puzzle bank and technique drill positions
assets/      README banner, screenshots and demo GIF
stubs/       port-80 nginx stub config and placeholders for deployment
```

## License

Released under the MIT License. See [LICENSE](LICENSE).
