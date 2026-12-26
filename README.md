<div align="center">

<img src="assets/logo.svg" width="96" alt="Sudoku dojo logo: a dark tile with a 3×3 grid whose last row and column sweep into one glowing orange cell">

# Sudoku dojo

**Train the scan. Learn the patterns. Get fast.**

A sudoku training platform that teaches the way strong solvers actually think:<br>
one technique at a time, found by your own eyes, then drilled until it's automatic.

![Vanilla JS](https://img.shields.io/badge/vanilla-JavaScript-ff6b3d?style=flat-square&labelColor=131316)
![Runtime deps](https://img.shields.io/badge/runtime%20deps-0-ff6b3d?style=flat-square&labelColor=131316)
![Techniques](https://img.shields.io/badge/techniques-26-ff6b3d?style=flat-square&labelColor=131316)
![Puzzles](https://img.shields.io/badge/graded%20puzzles-640-ff6b3d?style=flat-square&labelColor=131316)
![Drill positions](https://img.shields.io/badge/drill%20positions-1%2C343-ff6b3d?style=flat-square&labelColor=131316)

<img src="assets/banner.png" alt="Sudoku dojo: the logo and wordmark beside a sudoku board with its last cell lit orange" width="100%">

</div>

---

## Why this exists

Most sudoku apps hand you puzzles and a hint button. You get faster slowly, by brute force.

Sudoku dojo is built on **deliberate practice** instead. It finds the exact pattern you stall on, teaches it on a real board, makes you hunt for it in live puzzles, drills it until your accuracy holds, and logs every stall so next week's practice targets the patterns that actually slow you down.

Every move it teaches is a **human** move. The engine never guesses or backtracks to explain a step. It names the technique a person would use, shows where to look, and draws the proof on the board.

---

## The tour

| | |
|---|---|
| 🧭 **Path** | All 26 techniques as a ladder. Each one is **Lesson → Hunt → Drill**. Finished steps are saved, and the next step is always one tap away. |
| ♟️ **Play** | Graded puzzles from Easy to Master, with a timer, notes, pair marks, a note checker, undo and redo, a stuck routine and staged hints. |
| ⚡ **Sprints** | A singles sprint (20 boards, no pencil marks, pure scanning) and a notes sprint (fill one unit's candidates fast and clean). |
| 🔁 **Review** | After a sprint, step back through the boards you missed, skipped or guessed, with the **scan route** drawn on the board. |
| 🔍 **Scan guide** | Paste any puzzle as 81 characters and get the whole solve as human steps, with cross-hatch lines, rings and crosses. There's also a practice mode where you find each move first. |
| 🎯 **Drills** | 24 technique drills from 1,343 stored positions, plus "Weakest 3" and "Everything unlocked" mixes. |
| ⏱️ **Focus** | 15, 25 or 45 minute focus rounds with breaks, and a nudge to step away after 15 minutes on one board. |
| 📈 **Record** | A weekly stall report, technique accuracy and speed, and a backup you can copy and paste between browsers. |
| 🏔️ **Journey** | A 60-day plan in five phases, 10 ranks earned by XP, and 9 crests for real milestones. |

---

## How it trains you

### 1. Every technique, three steps

<img src="assets/path.svg" alt="Lesson, then Hunt, then Drill. Lesson: idea, where to look, then you find the move yourself. Hunt: find it 6 times on real puzzles while autopilot plays every other move. Drill: 12 positions, score 80% or more to pass." width="100%">

- **Lesson.** Four stages on a real board: the idea, where to look, **your turn** (you find the move yourself, by tapping the cell and digit or by marking the candidates it removes), then the result.
- **Hunt.** A real puzzle where autopilot plays every other move and stops only when your technique is on the board. Find it 6 times to clear the step. Your best median find time is saved.
- **Drill.** 12 positions taken from real solves, relabelled and reshuffled by symmetry so you never memorise a picture. Score 80% or more to pass.

Your progress is saved per step and synced. Every finish screen leads with **Next**: the next step, or the next lesson. Repeating a step is always your choice.

### 2. The ladder

<img src="assets/techniques.svg" alt="26 techniques grouped by tier: Easy, Medium, Hard, Expert and Master, from Full house to AIC" width="100%">

### 3. The 60-day climb

<img src="assets/plan.svg" alt="Five phases across 60 days: Scanning speed, Subsets and fish, Patterns and wings, Chains, Speed and stamina, with a benchmark every seventh day" width="100%">

Every day has a sprint, a hunt, a drill, a stall fix and real solves. Every seventh day is a benchmark with a stall review.

### 4. Getting stuck is data

When you stall in a puzzle, tap **Stuck** (or press `S`) instead of staring. The **stuck routine** walks you through a fixed search: one pass per digit across the boxes that still need it, then the nearly full lines. Whatever unsticks you goes into your **stall log**, marked as broken by the routine or by a hint. The weekly stall report shows which patterns cost you the most, with a drill button for each.

### 5. Marks that mean something

Every solve earns one mark. Beat the grade's target time for a second, and its elite time for the third. Hinted solves never count toward personal bests.

| Grade | Target | Elite |
|---|---:|---:|
| Easy | 3:00 | 1:30 |
| Medium | 5:00 | 2:30 |
| Hard | 8:00 | 4:00 |
| Expert | 15:00 | 7:00 |
| Master | 25:00 | 12:00 |

### 6. Ranks and crests

10 ranks from **Rookie** to **Apex**, earned by XP from real work. 9 crests for milestones that are hard to fake, such as **Swift Eye** (under 4 seconds a find across a 20-find singles sprint) and **Summit** (a Master puzzle under 25:00 with no hints). The ranks and crests are original to this project.

---

## Keyboard

| Key | Action |
|---|---|
| `1`–`9` | Enter a digit (hold `Shift` or `Alt` for a note) |
| Arrow keys | Move around the board |
| `N` or `Space` | Toggle notes mode |
| `Backspace` / `Delete` / `0` | Erase |
| `Z` / `Y` (or `Ctrl+Z` / `Ctrl+Y`) | Undo / redo |
| `H` | Hint, one stage at a time |
| `A` | Fill all notes |
| `P` | Pair marks |
| `C` | Check notes |
| `S` | Stuck routine in a puzzle, skip in a sprint |
| `G` | Mark a sprint board as guessed |
| `Enter` | Submit, continue or take the next step |
| `Esc` | Clear the selection |

---

## Run it locally

No build step and no runtime dependencies. It's static files.

```bash
git clone https://github.com/pveleneni/sudoku-dojo.git
cd sudoku-dojo
npx serve .
# or: python3 -m http.server 8000
```

Then open the address it prints. Progress is saved in your browser's local storage under the key `sdojo.v1`.

> **Where it came from.** Sudoku dojo started life as a Claude artifact. When it runs inside Claude it also syncs progress to the artifact's per-user database. Anywhere else, that step is skipped quietly and everything runs from local storage. Use **Record → Backup** to copy your progress between browsers.

### Tests

The UI tests run the real page in jsdom and play through sprints, hunts, lessons, drills, reviews and the scan guide.

```bash
npm install
npm test
```

### Regenerating the puzzle bank

`data.js` is generated. This command generates fresh puzzles for the given number of milliseconds, grades each one by the hardest technique it needs, and keeps positions where each technique applies:

```bash
npm run build:data
```

---

## Project structure

```text
.
├── index.html          Page shell, all styles, favicon and app icons
├── app.js              The app: views, modes, path, sprints, review, plan, ranks, storage and sync
├── engine.js           Sudoku engine: generator, solver, 26-technique step finder, grader
├── scan.js             Scan-route solver used by the review and the scan guide
├── data.js             Generated: 640 graded puzzles and 1,343 drill positions
├── manifest.json       Web app manifest
├── icon-32.png         Favicon
├── icon-180.png        Home-screen icon
├── icon-512.png        Large app icon
├── thumb.png           Link-preview image
├── assets/             Images used by this README
└── tools/
    ├── build-data.js   Regenerates data.js
    ├── run-tests.js    Runs every test-*.js
    └── test-*.js       jsdom UI tests
```

---

## Under the hood

### The engine (`engine.js`)

- **State.** Values are an 81-cell array, and candidates are 9-bit masks per cell. Rows, columns, boxes and peers are precomputed once.
- **Step finder.** `nextStep(state)` returns the easiest applicable human technique from a 26-strong ladder: from Full house and Hidden single through subsets, fish, single-digit patterns (Skyscraper, 2-String Kite, Empty rectangle), wings, uniqueness, Simple coloring and BUG+1, up to X-Chains, XY-Chains and AICs. Each step carries what it places or eliminates, the units and cells involved, the key candidates, the chain links to draw, and a plain-language explanation.
- **Grader.** `grade(puzzle)` solves by human steps only and rates the puzzle by the hardest technique it needs, which gives the five grades from Easy to Master.
- **Generator and solver.** It generates unique-solution puzzles and counts solutions. Validity-preserving transforms (digit relabelling, row swaps within bands, column swaps within stacks, band and stack swaps, transposition) make every puzzle and drill look fresh while keeping its exact logic.
- **Portable.** The same file runs in the browser and in Node.

### Scan routes (`scan.js`)

This is a second solver, tuned to how people scan rather than how computers search. For each placement it picks the reason a human would see first: a box scan, a line scan, a full house or a naked single. It also records the ruling digits, so the board can draw cross-hatch lines from them, ring them, and cross out the cells they rule out. The sprint review and the scan guide are built on it.

### The app (`app.js`)

- **One board, many modes.** Play, lesson, hunt, drill, sprint, review and guide are each a small mode object that describes the board (values, notes, cell and candidate highlights, links) and handles input. A single renderer draws whichever mode is active.
- **Progress model.** Day logs record solves, drills, sprints, stalls and hunts. Plan blocks are saved per day, and path steps per technique, each with a timestamp. Syncing merges record by record, so two devices add to each other's progress instead of overwriting it.
- **Feel.** Streak toasts, line-clear banners, soft sounds generated with Web Audio (you can switch them off) and a short logo intro on the first open of a session. All motion respects `prefers-reduced-motion`.
- **First launch.** A new player is offered two ways in: start the path at Full house, or solve the day's board straight away.

---

## Design

Dark graphite surfaces, hairline borders and one signal-orange accent, set in **Geist** and **Geist Mono**. The logo is a 3×3 box whose last row and column turn into streaks that sweep into one lit cell: the moment a scan finds the only place a digit can go.

---

## License

Released under the MIT License. See [LICENSE](LICENSE).

<div align="center">
<br>
<img src="assets/logo.svg" width="28" alt=""><br>
<sub>Built for people who want to see the board faster.</sub>
</div>
