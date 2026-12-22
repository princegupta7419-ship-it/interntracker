# InternTrack

A mobile-friendly personal planner and web development internship prep tracker built with **HTML, CSS, and vanilla JavaScript**. All data is stored locally in the browser using `localStorage` (no scraping, no auto-apply, no passwords).

## Features Built So Far
- **Today Page:**
  - Editable hourly routine planner (wake-up, college, coaching, study, rest, sleep) with tick boxes
  - SDE-focused default study tasks (Java + DSA, JavaScript / Web, CS fundamentals, AI learning, Communication, GitHub push) with add, edit, delete, and tick support
  - Per-day saved snapshots: editing or deleting items today never changes past saved days
  - Unused days display `—` instead of a fake `0` score
- **Java Challenge Page:**
  - 2 daily problems with difficulty selector, optional problem link, and solved checkboxes
  - "Posted on LinkedIn" checkbox and post link
  - Live current streak, best streak, total problems solved, and challenge history
- **Shared Tools:**
  - Quick-open buttons for Internshala, Naukri, Indeed India, and LinkedIn
  - Dark mode toggle (saved in `localStorage`)
  - Full JSON export/import backup

## Planned Next
- **Internships Page:** Application tracker with company, role, platform, job link, status, follow-up date, search, and filters
- **Progress Page:** Weekly summary stats and simple progress chart

## Run Locally
Open `index.html` in any modern browser — no build step or server required.

## Live Hosting
This is a static site and can be hosted directly on **GitHub Pages** or **Vercel**.
