# InternTrack

**Live Link:** [https://interntracker-kv2i.vercel.app/](https://interntracker-kv2i.vercel.app/)  
**Program Start Date:** 1 January 2027 (`2027-01-01`)

A mobile-friendly personal planner and web development internship prep tracker built for a 2nd-year B.Tech CSE student targeting a **2027 Web Development Internship** and **2029 SDE Placements**.

Built with **pure HTML, CSS, and vanilla JavaScript** — zero frameworks, zero external dependencies, and 100% local privacy using browser `localStorage`.

> No job-site scraping, no auto-apply, and no passwords asked.

---

## Features Built

### 1. Today Page
- **Hourly Routine Planner:** Starter schedule (Wake-up, College, Lunch & Rest, Coaching, Self Study, Dinner, Sleep) with editable times, labels, categories, tick boxes, add/delete support, and automatic sorting by start time.
- **SDE-Focused Study Tasks (defaults for new days):**
  1. **Java + DSA** — 1 hour (solve 2 problems, one easy and one medium)
  2. **JavaScript / Web** — 1 hour (build or improve one small feature, then push to GitHub)
  3. **CS fundamentals** — 30 minutes (DBMS, OS, networks or OOP, one topic a day)
  4. **AI learning** — 30 minutes (prompting, Python, APIs, following the monthly plan)
  5. **Communication** — 15 minutes (explain yesterday's code out loud or write a short LinkedIn post)
  6. **GitHub push** — commit today's work with a clear message
- **Per-Day Snapshots:** Every day saves its own copy of routine slots and study tasks. Adding, editing, or deleting items today never changes past saved days.
- **Clean Unused-Day Tracking:** Days you never used show `—` instead of a fake `0` score.
- **Daily Rollover:** Switching dates (or crossing midnight) gives you a fresh day while keeping past days saved.

### 2. Java Challenge Page
- **2 Daily Problems:** Track difficulty (`Easy`, `Medium`, `Hard`), problem title, optional problem link (`Open ↗`), and solved checkboxes.
- **LinkedIn Accountability:** "Posted on LinkedIn" checkbox and post URL with an `Open Post ↗` button.
- **Live Streaks & History:** Current streak (counts back from yesterday if today isn't done yet), best streak, total problems solved, total LinkedIn posts, and clickable history list.

### 3. Shared Tools
- **Quick-Open Job Portals:** One-tap links to Internshala, Naukri, Indeed India, and LinkedIn (open in a new tab).
- **Dark Mode:** Light/dark toggle saved in `localStorage`.
- **JSON Backup:** Export and import your entire app state as a `.json` file with validation.
- **Mobile-First UI:** Bottom navigation bar on phones, top navigation tabs on desktop.

---

## Roadmap
- [x] **Page 1: Today** — Hourly routine planner, SDE study tasks, per-day snapshots
- [x] **Page 2: Java Challenge** — 2 problems/day, LinkedIn tick & link, streak tracker
- [ ] **Page 3: Internships** — Company, role, platform, job link, status, follow-up date, search & filter
- [ ] **Page 4: Progress** — Weekly stats and simple chart

---

## Tech Stack
- **HTML5** — Semantic markup and accessible modals/forms
- **CSS3** — CSS custom properties (light/dark themes), Flexbox, Grid, responsive breakpoints
- **Vanilla JavaScript (ES6+)** — Modular scripts with `localStorage` persistence
- **Storage** — Browser `localStorage` under a single key (`interntrack_v1`)

---

## Folder Structure
```text
interntrack/
├── index.html      # App layout, navigation, modals, and pages
├── styles.css      # Mobile-first styling and light/dark themes
├── storage.js      # localStorage layer, per-day snapshots, URL sanitizer, JSON export/import
├── today.js        # Page 1: Routine planner, study tasks, saved-days strip
├── challenge.js    # Page 2: Daily Java challenge, LinkedIn tracker, streaks
├── app.js          # Theme toggle, navigation, modals, backup controls, toasts
├── README.md       # Project documentation
└── .gitignore      # Ignored OS/editor/env files
```

---

## Run Locally
1. Clone or download this repository.
2. Open `index.html` directly in Chrome, Edge, or any modern browser — no build step required.

## Deploy
This is a pure static site:
- **Vercel:** Import the GitHub repository on [vercel.com/new](https://vercel.com/new) and click **Deploy** (no build command needed).
- **GitHub Pages:** Go to **Settings → Pages → Source: Deploy from a branch → `main` / `/ (root)` → Save**.
