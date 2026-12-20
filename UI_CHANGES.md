# UI Changes — CPU Scheduling Simulator (v3 Front-End Polish)

Date: 2026-12-20
Scope: Front-end redesign and modularization of `D:\OS-Project-1\cpu-scheduler\` only.
Git state: Left untouched (no commits, pushes, or deploys performed).

## Untouched Files (Verified via `git status`)
- `src/scheduler.js` — all 11 scheduling algorithms and metric calculations untouched.
- `tests/check.mjs` — all 25 hand-checked test cases untouched.
- `vite.config.js` — `base: "./"` preserved for GitHub Pages.
- `package.json` and `package-lock.json` — zero new npm dependencies added.
- `README.md` and all files outside `cpu-scheduler/` (except new screenshots saved to `D:\OS-Project-1\screenshots\ui_v3\`).

## Files Modified
- `index.html` — title (`CPU Scheduling Simulator — CSC 320`), meta description, Google Fonts (`IBM Plex Sans` 400/500/600 and `IBM Plex Mono` 400/500), flat geometric inline SVG favicon, and `try/catch` theme bootstrap script (reads `localStorage.getItem("theme")`, defaults to `"light"`).
- `src/main.jsx` — wrapped `<App />` in `<React.StrictMode>` (imports `./styles.css`).
- `src/App.jsx` — refactored into a clean shell with semantic landmarks (`<header>`, `.workspace-grid`, `<main>`, `<footer>`), course metadata, 1-line intro, accessible theme toggle (`aria-pressed` + `aria-label`), stable `rowKey` tracking via `useRef`, calm idle empty state, and footer with all three group members and roll numbers.
- `src/styles.css` — replaced with a full light/dark design system on a 4px spacing grid (`IBM Plex Sans` / `IBM Plex Mono`, `tabular-nums`, WCAG AA >= 4.5:1 tokens, custom range sliders, hatched `CS`/`IDLE` patterns, `:focus-visible` outlines, `@media (prefers-reduced-motion: reduce)`, `.table-scroll` with `position: relative`, responsive breakpoints down to 375px).

## Files Added
- `src/utils/ui.js` — shared constants (`SAMPLE`, `MAX_*`, `GROUP_MEMBERS`, `ALGO_DESCRIPTIONS`), WCAG-verified P1–P10 `{ bg, ink }` palette plus contrast-safe HSL fallback for P11–P20 (`P15` darkened automatically to `#277425` with `#ffffff` ink), `colorInfoOf`, `processDotColor`, `wholeNumber`, `readInput`, `randomRows`, `download`, `saveCsv`, `fmt`, and upgraded `saveGanttPng` (`1280×210`, hatch patterns for `IDLE`/`CS`, edge-clamped mono ticks, legend strip).
- `src/components/Icons.jsx` — uniform 16px Lucide-style inline SVG icons (`strokeWidth="1.5"`, `aria-hidden="true"`) plus flat 28×28 geometric `BrandMark`.
- `src/components/ProcessPanel.jsx` — editable process table inside `.table-scroll`, `sr-only` caption, `scope="col"` headers, process color dots, stable row keys, accessible `Remove P#` icon buttons, toolbar actions (`Add process`, `Load sample`, `Random input`, `Clear`), and empty-state row.
- `src/components/SettingsPanel.jsx` — algorithm selector with live 1-line description matching `src/scheduler.js`, separated accessible label for `#quantum-input` and `aria-label` on `#quantum-slider` (fixed invalid double-input `<label>`), `Aging interval` and `Context switch` (`Custom` tag) inputs, `Run` and `Compare all algorithms` buttons, and fixed-height `.status-slot` (`aria-live="polite"`) to prevent vertical layout shift.
- `src/components/GanttChart.jsx` — proportional timeline track (zero right-edge gap), edge-clamped ticks (`0` left, `total` right), hatched `CS` and `IDLE` blocks, click/focus/hover block inspector (works on narrow blocks and touch/keyboard), playback fade + playhead, and full legend (`P1..Pn`, `CS`, `IDLE`).
- `src/components/ResultCard.jsx` — algorithm header + CSV/PNG export actions, `GanttChart`, playback bar (`Play`/`Pause`, `Step back`, `Step`, scrubber, `t = X / total`), `StateAt` strip (`aria-live={playing ? "off" : "polite"}`), 6 symmetrical KPI stat tiles (`Avg waiting`, `Avg turnaround`, `Avg response`, `Context switches`, `CPU utilisation`, `Throughput`), and accessible process metrics table inside `.table-scroll`.
- `src/components/ComparisonCard.jsx` — comparison header + `Export CSV`, 3 winner summary tiles, 11-algorithm table inside `.table-scroll` (emerald best-value cells + `sr-only` `(best)` cue), and honest-scale grouped bar chart (removed `min-width: 34px` distortion, added rounded 4-interval axis gridlines, external mono numeric labels, flex legend, hover `title` tooltips).

## Bugs Caught and Fixed During Verification
1. **Cross-file class mismatches** (`ComparisonCard.jsx` and `GanttChart.jsx` vs `styles.css`): fixed `.winner-algo`, `.bar-chart-inner`, `.bar-row`, `.bar-algo-label`, `.bar-fill.wt/.tat/.rt`, `.bar-axis`/`.bar-axis-scale`/`.bar-axis-tick`, `.gantt-wrap`, `.gantt-frame`, and `.gantt-ticks`.
2. **Inline span collision in `.state-item` and `.stat-tile`**: added `display: flex; flex-direction: column;` so labels, values, and units stack vertically, and adjusted `.stat-value` sizing (`clamp(18px, 1.7vw, 22px)` with `white-space: nowrap`).
3. **Mobile 375px Compare overflow (`481px` → `375px`)**: added `position: relative;` to `.table-scroll` and `.best-cell` so `.sr-only` `(best)` spans inside the comparison table stay clipped inside the scroll wrapper instead of inflating `document.documentElement.scrollWidth`.
4. **Wide Settings input alignment and footer wrap**: centered table and quantum inputs, left-aligned `.params-grid` inputs, and removed `max-width: 420px` on `.footer-course`.

## Contrast Verification (WCAG AA >= 4.5:1)
Key light/dark pairs and all Gantt process colors verified mathematically via relative luminance in Node:
- Light: text/card `17.65:1`, muted/card `5.74:1`, primary button `7.27:1`, best cell `7.08:1`, error `6.05:1`, `IDLE` `8.66:1`, `CS` `11.15:1`.
- Dark: text/card `15.24:1`, muted/card `6.12:1`, primary button `16.14:1`, accent ink `7.85:1`, best cell `8.78:1`, error `8.52:1`, `IDLE` `9.82:1`, `CS` `8.17:1`.
- Process blocks P1–P10: `5.58:1` (`P2`) to `8.83:1` (`P6`); P11–P20 fallback guarantees `>= 4.5:1`.
- Comparison bar fills vs card surface: `4.52:1`–`5.73:1` (light) and `6.51:1`–`7.79:1` (dark), with all numeric values rendered outside the bars.

## Skills Used
Available and applied in this session:
- `unslop` (audit, direction, 4px spacing, palette/contrast, type, layout, details, motion)
- `karpathy-guidelines` (minimal surgical edits, no speculative abstractions, verifiable goals)
- `full-output-enforcement` (complete unabridged files, zero placeholders)
- `verification-before-completion` (fresh build, test, CDP browser checks, and visual screenshot review)

Not installed in this environment (named in `ANTIGRAVITY_UI_PROMPT.md` but unavailable here): `ui-ux-pro-max`, `impeccable`, `taste-skill / design-taste-frontend`, `emil-design-eng`, `dataviz`, `fix-layout-shift`, `animation-performance`.

## Verification Results
- `npm run build` — succeeded (`dist/assets/index-2azDJamq.css` 21.46 kB, `dist/assets/index-C7jOpzTf.js` 181.71 kB).
- `npm test` — **25 of 25 tests passed**.
- Headless Chrome interactive verification (`24 of 24` checks passed, `0` console errors):
  - Default theme light, dark/light toggle updates `data-theme`, `aria-pressed`, and `localStorage.theme`.
  - `#algo-select` contains all `11` algorithms.
  - `Add process`, `Remove P5`, `Random input`, `Clear` (shows `role="alert"` `"Add at least one process."`), `Load sample`, invalid decimal burst `1.5` (`role="alert"`), quantum numeric + slider sync, aging input active on `page`.
  - `CS` hatched blocks present on RR `q=2, cs=1` (`11` blocks); `IDLE` hatched block present when P1 arrival is `3`.
  - Clicking a Gantt block updates `.gantt-inspector` (`"P2 · t = 3 to 5 · duration 2"`).
  - Playback (`Play`/`Pause`, `Step back`, `Step`, slider) updates `t` and `.state-grid`.
  - `Export CSV`, `Save Gantt PNG`, and Compare `Export CSV` run with zero JS errors.
  - Sample input Compare-all metrics unchanged: **FCFS** avg waiting `5.75` / avg turnaround `11.25`, **SJF** avg waiting `5.25`, **SRTF** avg waiting `5.00`.
  - Desktop 1280px: `scrollWidth = 1280`, `innerWidth = 1280`.
  - Mobile 375px FCFS and Compare: `scrollWidth = 375`, `innerWidth = 375`, `0` elements overflowing outside `.table-scroll`.
  - Bar chart proportions verified at axis max `20` (`min-width: 0px`): SRTF WT `5.00` = `25%`, LRTF TAT `19.00` = `95%`, MLFQ RT `1.50` = `7.5%`.

## Screenshots (`D:\OS-Project-1\screenshots\ui_v3\`)
Before:
- `before_01_desktop_light_input.png` (1280×900)
- `before_02_desktop_light_fcfs.png` (1265×1131)
- `before_03_desktop_light_compare.png` (1265×1705)
- `before_04_desktop_dark_fcfs.png` (1265×1131)
- `before_05_mobile_light_fcfs.png` (375×1516)

After:
- `after_01_desktop_light_input.png` (1280×900)
- `after_02_desktop_light_fcfs.png` (1265×1532)
- `after_03_desktop_light_rr_cs1.png` (1265×1549)
- `after_04_desktop_light_compare.png` (1265×2260)
- `after_05_desktop_dark_fcfs.png` (1265×1532)
- `after_06_desktop_dark_compare.png` (1265×2260)
- `after_07_mobile_light_fcfs.png` (375×2727)
- `after_08_mobile_light_compare.png` (375×3795)

## Open Items & Things for Claude / Next Session
1. **Instructor name discrepancy**: `START_HERE_PROMPT.md` lists **Ms. Sabira Feroz**, while the existing report title page reportedly says **Dr. Sabina**. The UI omits the instructor name until confirmed.
2. **Downloaded file inspection not performed**: `Export CSV` and `Save Gantt PNG` fired with zero errors, and `saveGanttPng` canvas code was upgraded, but exported file contents/pixels on disk were not visually opened (downloads disabled in headless mode). Worth one quick manual click check before finalizing report screenshots.
3. **11 Dec brief still on hold**: D1 (proposal), D4 (demo video), D5 (slides), D6 (signed contribution form), extra report sections, and C-style repo layout are outside this UI scope.
4. **Minor unused export**: `InfoIcon` in `src/components/Icons.jsx` is exported but currently unused.
5. **Report screenshots update**: `report/build_report_v2.py` still points at the older `screenshots/*.png` images. Claude can swap in `screenshots/ui_v3/after_*.png` (plus capture extra algorithm views such as SRTF, HRRN, MLFQ, Priority with aging, and validation error if needed for the updated report).
6. **Git/deploy**: Changes are uncommitted on `main`. Do not push/deploy until reviewed. Also note `START_HERE_PROMPT.md` flags that all 4 prior commits were by one author (`JunaidAhmed13`).
