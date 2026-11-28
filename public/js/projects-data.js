/* ==========================================================
   Site data: the only place you edit to add, remove or reorder work.

   SELECTED_WORK  the rows in the home page's "Selected work" list
   PROJECTS       the full-screen cards on the Projects page
   ========================================================== */

/* ---------- Home page: Selected work ----------
   Rendered by js/selected-work.js. Keep it to four rows (they fill one
   screen). The full case for each project lives in PROJECTS below; this
   table only controls what the home page shows and in what order.

   title, meta   project name and the one-line credit under it
   year          shown on the right (hidden on phones)
   href          where the row goes
   external      false to keep the link in the same tab (defaults to true)
   -------------------------------------------------- */
window.SELECTED_WORK = [
  {
    title: 'MYSverse',
    meta: 'Roblox games \u00b7 Contract developer',
    year: '2022\u20132025',
    href: 'https://mysver.se'
  },
  {
    title: 'CLiCScrape',
    meta: 'Chrome extension \u00b7 Creator',
    year: '2026',
    href: 'https://clicscrape.alpintang.xyz'
  },
  {
    title: 'MMU SportsMania',
    meta: 'Event website \u00b7 Designer & developer',
    year: '2026',
    href: 'https://mmusportsmania.xyz/'
  },
  {
    title: 'This website',
    meta: 'Portfolio \u00b7 Designer & developer',
    year: '2026',
    href: 'https://github.com/Ex-lted/alpintang-portfolio'
  }
];

/* ---------- Projects page: full-screen cards ----------
   Each object becomes one full-screen card; the stack effect adapts to any count.

   title, blurb  one-line description (keep it to one sentence)
   kind          small label above the title (category)
   role, year    shown in the meta row
   tags          array of short strings
   href, linkLabel   link button (external links open in a new tab)
   bg, ink       card background (sample it from the image with an eyedropper)
                 and the text colour on it. Keep contrast at 4.5:1 or better.
   image         { src, alt, position }  position = CSS object-position (the focal point)
   video         optional { src, poster }. Plays only while its card is the visible one.
                 When a video is set, `image` is ignored, so use `poster` for the still.
   -------------------------------------------------- */
window.PROJECTS = [
  {
    title: 'MYSverse',
    kind: 'Game development',
    blurb: 'Minigames and core gameplay for Roblox titles like Lebuhraya and Bandaraya, kept healthy after release.',
    role: 'Contract game developer',
    year: '2022\u20132025',
    tags: ['LuaU', 'Game Development', 'UI/UX', 'Full Stack Developer'],
    href: 'https://mysver.se',
    linkLabel: 'Visit mysver.se',
    bg: '#1d2b3f',
    ink: '#f3ecdc',
    image: { src: '/images/projects-header.jpg', alt: 'Trucker job system for Lebuhraya.', position: '50% 50%' }
  },
  {
    title: 'CLiCScrape',
    kind: 'Chrome extension',
    blurb: 'Walks you through MMU\u2019s enrollment pages and builds timetables that fit around every course you pick, all in your browser.',
    role: 'Creator',
    year: '2026',
    tags: ['JavaScript', 'Manifest V3', 'Shadow DOM', 'Chrome extension'],
    href: 'https://clicscrape.alpintang.xyz',
    linkLabel: 'Visit CLiCScrape',
    bg: '#d6dcf0',
    ink: '#18203a',
    image: { src: '/images/clicscrape-demo.png', alt: 'CLiCScrape demo picture', position: '50% 50%' },
    // video: { src: '/videos/clicscrape-demo.mp4', poster: '/images/clicscrape-poster.jpg' }
  },
  {
    title: 'MMU SportsMania',
    kind: 'Event website',
    blurb: 'Live hall scoreboard and match schedule for MMU SportsMania 2026, updated instantly from an admin panel.',
    role: 'Designer & developer',
    year: '2026',
    tags: ['TypeScript', 'Cloudflare Workers', 'D1', 'Durable Objects'],
    href: 'https://mmusportsmania.xyz/',
    linkLabel: 'Visit the site',
    bg: '#cfe0f7',
    ink: '#0b1f4d',
    image: { src: '/images/msm-web.webp', alt: 'Screenshot of the MMU SportsMania website', position: '50% 0%' }
  },
  {
    title: 'This website',
    kind: 'Portfolio website',
    blurb: 'Plain HTML, CSS and JavaScript with scroll animations, an interactive ASCII header and a layout that holds up on phones and desktops.',
    role: 'Designer & developer',
    year: '2026',
    tags: ['HTML', 'CSS', 'JavaScript', 'Cloudflare'],
    href: 'https://github.com/Ex-lted/alpintang-portfolio',
    linkLabel: 'View on GitHub',
    bg: '#e6dcc3',
    ink: '#1d2a0b',
    image: { src: '/images/portfolio.png', alt: 'Screenshot of the About page of this website', position: '50% 0%' }
  }
];
