# Alpin: Personal Portfolio

A minimalist portfolio for me, Alpin: one HTML document with three client-routed pages, an interactive ASCII hero, a scroll-drawn story roadmap, a stacked project deck, and optional sound design.

**Live site:** https://alpintang.xyz
**Contact:** mail@alpintang.xyz

---

## Overview

The site presents who I am, what I've built, and how to reach me, in three pages that share one document and switch without a reload:

| Page | Purpose |
|------|---------|
| **About** (`/`, `/about`) | Home page: ASCII hero, a short introduction, "My story" as a winding roadmap, selected work, and a contact close |
| **Projects** (`/projects`) | Full-screen stacked cards built from `js/projects-data.js` |
| **Contact** (`/contact`) | Email address and LinkedIn over a photo |

---

## Pages and Functions

### About (home)
- **Hero.** The name set large in Instrument Serif italic over a live ASCII field, with a one-line pitch and two actions (See my work, Say hello).
- **Introduction.** Portrait, the short version of my background, and body copy that inks in word by word as you scroll.
- **"My story."** A winding road drawn by scroll, with numbered stops that reveal their cards as the road reaches them.
- **Selected work.** Four ruled rows built from `SELECTED_WORK` in `js/projects-data.js`, plus a link to the full Projects page.
- **Contact close.** "Say hi." with email and LinkedIn buttons.

### Projects
Each project is a full-screen card with a screenshot, category, description, role, year, tech tags and a link. Scrolling slides the deck; the next card is preloaded before it is uncovered. With reduced motion, or if GSAP fails to load, the cards become a normal vertical list.

### Contact
- Public email `mail@alpintang.xyz`, which is a forwarding alias.
- A button to LinkedIn.

---

## Feature Deep Dive

### Client-side routing (`js/main.js`)
All three pages live in `index.html` as `.page` sections; `main.js` shows one at a time, updates the title and canonical URL, and syncs the address bar with the History API. `/about`, `/projects` and `/contact` are rewritten to `/index.html` on the server, so deep links and refreshes still work.

### ASCII hero (`js/ascii.js`)
- Renders a grid of ASCII characters over the hero, plus a pre-rendered wave field behind it.
- **Hover:** characters near the cursor glow.
- **Click:** a ripple expands outward and plays a pitch-mapped pop through the sound system.
- The field fades in first, then the hero copy rises; the copy sits on a soft veil so the text stays readable.
- Runs at ~30 fps, caps device pixel ratio at 2, pauses off-screen and in hidden tabs, and freezes to a single still frame under `prefers-reduced-motion`.

### Story roadmap (`js/roadmap.js`)
- Builds an SVG path from the measured position of each milestone and draws it as you scroll.
- Each stop lights up and its card slides in when the road reaches it, with a matching pop from `sounds.js`.
- Cards alternate left and right around the road on wide screens; on phones the road runs down the left.

### Theme (`js/main.js`)
Light and dark are CSS custom properties on `:root`. A saved choice is applied by a tiny inline script before the first paint, so the page never flashes the wrong theme; the header button toggles it, and switching back to the system's current scheme clears the stored value so the site follows the OS again. The ASCII field re-tints itself for each theme.

### Sound (`js/sounds.js`)
- Web Audio API with **recorded CC0 (public-domain) sound effects** in `sounds/`.
- **Off by default:** a sound toggle in the header enables or mutes it.
- Covers navigation, hover ticks, scroll reveals, roadmap stops and ASCII clicks — all through one master gain, so the toggle controls everything.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Markup | HTML5 |
| Styling | CSS3 (custom properties, flexbox/grid, transitions and animations) |
| Logic | Vanilla JavaScript (no framework, no build step) |
| Animation | CSS transitions, SVG path drawing, vendored GSAP + ScrollTrigger for the project deck |
| Audio | Web Audio API with CC0 recorded samples |
| Storage | `localStorage` (light/dark preference) |
| Hosting | Cloudflare Workers static assets, deployed from a GitHub repo |

**Why no framework?** The site is small and content-focused. Vanilla HTML/CSS/JS keeps the bundle tiny, loads fast, and has no toolchain to maintain.

---

## Project Structure

```
.
├── public/
│   ├── css/
│   │   ├── style.css              tokens, header, hero, home sections, buttons, project cards
│   │   ├── roadmap.css            the story road, stops and card reveals
│   │   └── projects-stack.css     the pinned project deck
│   ├── images/                    portrait, project screenshots, og image
│   ├── js/
│   │   ├── main.js                routing, theme, word reveal, progress line
│   │   ├── ascii.js               interactive ASCII hero
│   │   ├── roadmap.js             scroll-drawn story road
│   │   ├── sounds.js              opt-in sound system
│   │   ├── projects-data.js       the only file to edit: SELECTED_WORK and PROJECTS
│   │   ├── selected-work.js       builds the home page's Selected work rows
│   │   ├── projects-stack.js      renders the project deck from the same data
│   │   └── vendor/                gsap.min.js, ScrollTrigger.min.js
│   ├── sounds/                    CC0 mp3s and CREDITS.txt
│   ├── index.html                 all three pages
│   ├── 404.html                   real not-found page
│   ├── _headers                   security and cache headers
│   ├── _redirects                 clean URLs → index.html (200 rewrites)
│   ├── icon.svg, favicon-v2.ico, apple-touch-icon.png
└── wrangler.jsonc
```

---

## Running Locally

The clean URLs (`/about`, `/projects`, `/contact`) are served by Cloudflare rewrites, so a plain static server only gets you `/index.html`. Use Wrangler to run the site the way it is deployed:

```bash
npx wrangler dev --ip 127.0.0.1 --port 8787
```

Then open http://127.0.0.1:8787.

Opening `index.html` from the filesystem, or serving `public/` with `python -m http.server`, will show the home page but break `/about`-style links and module/audio loading.

---

## Deployment and Infrastructure

### Domain and DNS
1. Domain `alpintang.xyz` registered at **Exabytes** (28 Oct 2026).
2. Nameservers point to **Cloudflare**, so DNS, hosting and email routing are managed in one place.

### Hosting and deployment
Cloudflare serves the contents of `public/` as Workers static assets and deploys every push to `main` from the connected GitHub repo. There is no build step; what you commit is what ships.

```bash
git add .
git commit -m "Update site"
git push
```

`wrangler.jsonc` sets `html_handling: "none"` and `not_found_handling: "404-page"`, so `/index.html` is served as-is (no trailing-slash redirects that would fight the rewrites) and unknown paths return `404.html` with a real 404 status instead of a copy of the home page.

### Caching
`_headers` keeps the site safe to cache without content-hashed filenames: JS and CSS get a short TTL plus `stale-while-revalidate`, images and sounds get 30 days, and icons get 7 days. It also sets `nosniff`, a referrer policy, `X-Frame-Options: DENY` and a restrictive permissions policy.

---

## Design Principles

- **One restrained palette:** cream and ink with a single matcha accent; dark mode swaps the same tokens.
- **Type does the work:** Instrument Serif italic for the name, Plus Jakarta Sans for headings and body, JetBrains Mono for labels and buttons.
- **Square, flat and quiet:** no rounded cards, no drop shadows on content, hairline rules and generous whitespace.
- **A real first screen:** the hero says what I ship and offers a next step, rather than only a name.
- **Motion with purpose:** the hero entrance, the word ink-in and the road exist to guide reading; everything rests under `prefers-reduced-motion`.
- **Playful but optional:** the ASCII field, the road and the sounds add character without being required to use the site.

---

## Performance and Accessibility Notes

- Static files only: no framework runtime, no build step. GSAP and ScrollTrigger are vendored locally.
- Canvas is capped at 2× DPR, runs at ~30 fps, pauses when the hero is off-screen or the tab is hidden, and is `aria-hidden`.
- Images are lazy-loaded, the intro portrait carries its intrinsic dimensions, and the first project card is fetched at high priority.
- Every animation has a reduced-motion path: a still ASCII frame, a fully drawn road, and a plain project list.
- Sound is opt-in and never starts on load.
- Alt text on images, a skip link, visible focus rings, one `h1` per page, and heading order preserved.
- Contrast is checked against the cream and dark grounds; the accent used for text is a darker matcha than the fill colour.

---

## Credits

- Sound effects: CC0 / public-domain recordings (see `public/sounds/CREDITS.txt`)
- Fonts: Instrument Serif, Plus Jakarta Sans, JetBrains Mono and Caveat via Google Fonts
- Project logos and media: owned by their respective projects (MYSverse, MMU SportsMania)

© Alpin. All rights reserved.
