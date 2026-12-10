# Alpin: Personal Portfolio

A minimalist portfolio for me, Alpin: one HTML document with three client-routed pages, an interactive ASCII hero, a scroll-drawn story roadmap, a scroll-driven 3D project flythrough, and optional sound design.

**Live site:** https://alpintang.xyz
**Contact:** mail@alpintang.xyz

---

## Overview

The site presents who I am, what I've built, and how to reach me, in three pages that share one document and switch without a reload:

| Page | Purpose |
|------|---------|
| **About** (`/`, `/about`) | Home page: ASCII hero, a short introduction, "My story" as a winding roadmap, selected work, and a contact close |
| **Projects** (`/projects`) | A scroll-driven camera flythrough through the projects, built from `js/projects-data.js` |
| **Contact** (`/contact`) | Email address and LinkedIn over a photo |

---

## Pages and Functions

### About (home)
- **Hero.** The name set large in Instrument Serif italic over a live ASCII field, with a one-line pitch and two actions (See my work, Say hello).
- **Introduction.** Portrait, the short version of my background, and body copy that inks in word by word as you scroll.
- **"My story."** A winding road drawn by scroll, with numbered stops that reveal their cards as the road reaches them.
- **Selected work.** Four projects as physical-feeling files in a 3D rack (pure CSS 3D, no library). Clicking a file pulls it forward, swings its cover open on the spine and reveals the project's info; the rest recede. Built from `SELECTED_WORK` in `js/projects-data.js`, with a 'View all projects' link to the Projects page. Keyboard-operable, reduced-motion falls back to an accordion.
- **Contact close.** "Say hi." with email and LinkedIn buttons.

### Projects
Scrolling flies a camera along a spline through a calm, depth-fogged space. Each project is a station: its media floats as a lit panel in 3D, while the title, role, blurb, tags and links stay real DOM beside it. The camera eases to a stop in front of a station, holds while you read, then glides on. A numbered rail tracks progress and jumps to any station, on click or with the arrow keys. With reduced motion or without WebGL the same projects become a plain stacked list, and three.js is never downloaded.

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

### Selected work files (`js/selected-work.js`, `css/selected-work.css`)
- **Pure CSS 3D.** A rack with perspective and `preserve-3d`: each file has a real cover, back cover, spine and top edge, with a radial contact shadow that responds to lift. No Three.js, no WebGL.
- **Opening.** Pulls the file forward, swings the cover on its spine (hinged at the left), and fades the page in; the others recede with translateZ and opacity (no blur). Opening and closing never shift the layout (space is reserved up front).
- **States.** Entrance stagger once on intersection; pointer tilt (fine pointers only, rAF); hover lift with neighbour shift; arrow keys switch files. While a file is open the others are inert (no click, no focus, no hover), so only its X button closes it; Esc does the same for keyboard users. Focus moves into the content on open and returns to the file on close, with a focus trap while open.
- **Pointer handling.** Chrome's compositor can mis-hit-test 3D-transformed covers (clicks land on the stage instead of the file), so the stage resolves the pointer itself: each file owns the strip from its own left edge to the next file's. The covers stay real buttons, so keyboard and screen reader use is unaffected.
- **Phones.** The same rack, dealt as a deck: the four files sit on top of one another, each full-width tab a step higher, so all four are reachable. Tapping a tab brings that file forward and stands its cover open on the spine, which keeps the page readable at 390px. The stage resolves a tap the same way, by the band under each tab.
- **Reduced motion.** The rack becomes a simple accordion list with a fade; the same open/close, focus and sound behaviour applies.
- **Data-driven.** `SELECTED_WORK` is a list of project ids resolved against `PROJECTS` (single source of truth); adding a project is adding one object, no layout edits. 2 to 4 files.
- **Sound.** Reuses `sounds.js` and its localStorage toggle: a paper slide on open, a softer one on close; dispatches `work-open` / `work-close`.
- **Media.** CLiCScrape's demo video is muted and `playsinline`, and loads and plays only while that file is open.

### Projects flythrough (`js/flythrough.js`)
- **Scroll, not hijack.** The section is a tall track (120vh per station) with a sticky, full-viewport stage. Native scrolling drives everything, and the progress is smoothed with a critically damped lerp so the camera has weight.
- **The path.** Camera positions from `PROJECTS[*].camera` feed a `THREE.CatmullRomCurve3`. Scroll maps to a parameter that plateaus at each station and accelerates between them; the camera looks slightly ahead along the curve and turns to face the work as it settles. A couple of degrees of bank follow the curve, and a pointer parallax (fine pointers only) nudges the view.
- **The panels.** Each station's media is a plane with a rim plate, a soft glow and a vignette, so it reads as lit rather than pasted. Extra `media` entries stack a logo or badge on top at their own depth. Panels face their station, fade in from the fog as you approach and slide out of frame as the camera passes. A video, if one is given, plays muted only while its station is on screen.
- **Space.** The fog is the page's own background colour, so the canvas dissolves into the page with no seam. A faint floor grid and dust give the travel parallax; there are no shadows, no post-processing and no extra downloads for textures.
- **Lifecycle.** three.js is imported only when the Projects tab opens (or its nav link is hovered). Rendering stops when the section leaves the viewport or the tab is hidden, and geometries, materials and textures are disposed on `pagehide`, on a lost WebGL context, or when reduced motion switches the section back to the list.
- **Adding a project.** Add an object to `PROJECTS` in `js/projects-data.js`. `camera` is optional: without it the corridor is laid out automatically. The spline, panels, progress rail and the 2D list all follow the array's length.

### Theme (`js/main.js`)
Light and dark are CSS custom properties on `:root`. A saved choice is applied by a tiny inline script before the first paint, so the page never flashes the wrong theme; the header button toggles it, and switching back to the system's current scheme clears the stored value so the site follows the OS again. The ASCII field re-tints itself for each theme.

### Sound (`js/sounds.js`)
- Web Audio API with **recorded CC0 (public-domain) sound effects** in `sounds/`.
- **Off by default:** a sound toggle in the header enables or mutes it.
- Covers navigation, hover ticks, scroll reveals, roadmap stops, the flythrough (a soft whoosh between stations, a settle as each arrives) and ASCII clicks — all through one master gain, so the toggle controls everything.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Markup | HTML5 |
| Styling | CSS3 (custom properties, flexbox/grid, transitions and animations) |
| Logic | Vanilla JavaScript (no framework, no build step) |
| Animation | CSS transitions, SVG path drawing, vendored GSAP + ScrollTrigger on the home page, three.js for the project flythrough |
| 3D | three.js r185, vendored locally and loaded only for the Projects page |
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
│   │   ├── selected-work.css      the Selected work files rack (3D + reduced motion + mobile stack)
│   │   └── flythrough.css        the projects stage, copy overlay, progress rail, list fallback
│   ├── images/                    portrait, project screenshots, og image
│   │   └── work/                  compressed WebP textures for the flythrough panels
│   ├── js/
│   │   ├── main.js                routing, theme, word reveal, progress line
│   │   ├── ascii.js               interactive ASCII hero
│   │   ├── roadmap.js             scroll-drawn story road
│   │   ├── sounds.js              opt-in sound system
│   │   ├── projects-data.js       the only file to edit: SELECTED_WORK and PROJECTS
│   │   ├── selected-work.js       builds the home page's Selected work rows
│   │   ├── flythrough.js          the projects flythrough: scroll, camera, panels
│   │   └── vendor/                gsap.min.js, ScrollTrigger.min.js, three r185
│   ├── sounds/                    CC0 mp3s and CREDITS.txt
│   ├── index.html                 all three pages
│   ├── 404.html                   real not-found page
│   ├── _headers                   security and cache headers
│   ├── _redirects                 clean URLs → index.html (200 rewrites)
│   ├── icon.svg, favicon-v2.ico, apple-touch-icon.png
├── scripts/
│   └── exa-search.mjs           Exa web search for research (Node, not shipped)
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

## Web search (Exa)

`scripts/exa-search.mjs` asks [Exa](https://exa.ai/docs) for the pages that answer a question and prints each result with the excerpts most relevant to it, for research on project copy and links. It is plain Node tooling: nothing here is bundled or deployed with the site.

```bash
npm ci
Copy-Item .env.example .env   # then paste your key from https://dashboard.exa.ai/api-keys
npm run search -- "cloudflare workers static assets" 5
npm run search -- "scroll-driven animations" 5 --json
```

`EXA_API_KEY` is read from the environment, and a local `.env` is loaded when present (it is git-ignored; `.env.example` holds the empty variable). Without a key the script exits with a message pointing at `.env.example`. The module also exports `searchWeb(query, options)` for other Node scripts in the repo.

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

### Search engines
`public/robots.txt` allows all crawlers and points them at the sitemap. `public/sitemap.xml` is served at https://www.alpintang.xyz/sitemap.xml and lists the four pages. Change its `<lastmod>` dates when the pages change.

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
- The projects stage caps DPR at 2 (1.5 on touch), shares one plane geometry, uses no shadows or post-processing, and stops its render loop whenever the section or the tab is hidden.
- Images are lazy-loaded, the intro portrait carries its intrinsic dimensions, and the first project card is fetched at high priority.
- Every animation has a reduced-motion path: a still ASCII frame, a fully drawn road, and a plain project list.
- Sound is opt-in and never starts on load.
- Alt text on images, a skip link, visible focus rings, one `h1` per page, and heading order preserved.
- Contrast is checked against the cream and dark grounds; the accent used for text is a darker matcha than the fill colour.

---

## Credits

- Sound effects: CC0 / public-domain recordings (see `public/sounds/CREDITS.txt`)
- 3D: three.js r185, MIT licence
- Fonts: Instrument Serif, Plus Jakarta Sans, JetBrains Mono and Caveat via Google Fonts
- Project logos and media: owned by their respective projects (MYSverse, MMU SportsMania)

© Alpin. All rights reserved.
