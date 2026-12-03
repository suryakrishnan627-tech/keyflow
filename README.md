# Keyflow — typing speed test

**Live:** https://suryakrishnan627-tech.github.io/keyflow/

A fast, minimal typing test built with React, Vite, Tailwind CSS v4, GSAP, Recharts and Lucide icons. All statistics live in `localStorage`; there is no backend.

## Run it

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # engine unit tests (Vitest)
npm run build    # production build in dist/
```

Requires Node 20+.

## Deploying to GitHub Pages

The site is served from the `gh-pages` branch, which holds the contents of `dist/`. `vite.config.js` uses `base: './'` and the app uses hash routes, so the build works under the `/keyflow/` subpath.

```bash
npm run build
cd dist && touch .nojekyll && git init -b gh-pages && git add -A && git commit -m "Deploy" \
  && git push -f https://github.com/suryakrishnan627-tech/keyflow.git gh-pages
```

## Features

- **Modes:** time (15 / 30 / 60 / 120 s), word count (10 / 25 / 50 / 100), custom text
- **Content:** random words or sentences; easy / medium / hard; punctuation and numbers toggles
- **Live:** countdown, WPM, accuracy, progress bar, real-time WPM graph, smooth caret, instant mistake highlighting
- **Results:** WPM, accuracy, raw, consistency, correct / incorrect / extra / missed chars, total typed, time, per-second chart with error markers, comparison with the previous attempt, last-10 average and personal best
- **Stats page:** progression chart with rolling average, speed distribution, personal bests per duration, 15-week activity heatmap, paginated history with delete, JSON export
- **Daily challenge:** the same seeded text for everyone each day, a WPM + accuracy goal, streak tracking and a 4-week calendar
- **Settings:** 6 themes (3 dark, 3 light), caret style, smooth caret, 4 fonts, 3 sizes, live widget toggles, synthesized key sounds, confidence mode (no backspace), focus mode

## Keyboard

| Key | Action |
| --- | --- |
| `Tab` | Restart / next test |
| `Enter` | Next test (results), start (daily page) |
| `Esc` | Settings |
| `Ctrl/Alt + Backspace` | Delete word |
| `Alt + 1–4` | Duration / word count |
| `Alt + M / D / P / N / W` | Mode / difficulty / punctuation / numbers / words↔sentences |
| `Alt + T` | Light / dark |
| `Alt + S / Y / K` | Stats / daily / test |

## How the numbers are calculated

The engine (`src/lib/engine.js`) is a pure reducer, so every number is unit-tested.

- **WPM** = (characters of correctly typed words + their spaces) ÷ 5 ÷ minutes. A word in progress counts only while every typed character is correct.
- **Raw** = every character in your final input (including mistakes and spaces) ÷ 5 ÷ minutes.
- **Accuracy** = correct keystrokes ÷ all keystrokes, so a corrected mistake still counts against you.
- **Consistency** = 100 × (1 − standard deviation ÷ mean) of per-second raw speed.
- Per-second samples come from keystroke timestamps, not timer ticks, so they stay exact if the tab is throttled.
- Timed tests end at exactly the limit; keystrokes after it are ignored. Results under 2 seconds or above 350 WPM are shown as invalid and not saved.
- You can backspace into the previous word only if it contains a mistake.

## Structure

```
src/
  lib/        engine.js (typing reducer + math), words.js (word banks, seeded generator),
              daily.js, storage.js, sound.js, themes.js, format.js
  hooks/      useTypingTest (clock, word supply, completion), useThemeColors, useHashRoute
  context/    SettingsContext, DataContext (history, bests, daily, meta)
  components/ Navbar, ConfigBar, WordsDisplay, LiveStats, LiveGraph, ResultsDashboard,
              PerformanceChart, SettingsPanel, CustomTextModal, Modal, CountUp, ui
  pages/      TestPage, StatsPage, DailyPage
tests/        engine.test.js
```
