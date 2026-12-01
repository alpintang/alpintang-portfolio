/* ==========================================================
   Site data: the only place you edit to add, remove or reorder work.

   SELECTED_WORK  the rows in the home page's "Selected work" list
   PROJECTS       the stations on the Projects page flythrough
   ========================================================== */

/* ---------- Home page: Selected work ----------
   Rendered by js/selected-work.js as a rack of files. This is the *selection*:
   ids from PROJECTS below, in the order the files stand in the rack. Keep it
   short (two to four). Everything else (title, blurb, tags, links, media)
   comes from the matching PROJECTS entry, so there is one copy of each story.

   To add a file: give the project an id in PROJECTS, then add that id here.
   -------------------------------------------------- */
window.SELECTED_WORK = ['mysverse', 'clicscrape', 'sportsmania', 'portfolio'];

/* ---------- Projects page: flythrough stations ----------
   Rendered by js/flythrough.js. Each object is one station: a lit media
   panel floating in the dark space, and the copy that fades in beside it.
   Add a project by adding an object; the camera path, panels, progress
   nav and the reduced-motion list all adapt to the count.

   title, blurb   project name and one or two sentences
   kind           small label above the title
   role, year     meta row
   tags           array of short strings
   links          [{ label, href }]; every link renders as a button, in the
                  file page and on the Projects page. Add one per place a
                  visitor can go (live site, store listing, source). The
                  first is the main link: the file page shows it brighter and
                  the rest quieter beside it.
   media          [{ src, alt, aspect?, span?, at?, depth? }]
                  The first item is the main panel. Extra items sit on top
                  of it: span is a fraction of the main panel's width, at is
                  [x, y] in panel-width units, depth is world units toward
                  the camera. Use the extras for a logo or a badge.
   video          optional { src, poster }: plays muted, loops, and only
                  while its station is on screen. Without it media[0] is used.
   camera         optional { position:[x,y,z], lookAt:[x,y,z] }
                  Leave it out and the corridor is laid out automatically,
                  which is all a new station needs.

   Panels are drawn from media[*].src, so keep textures <= 2048px and
   compressed (WebP): public/images/work/.
   -------------------------------------------------- */
window.PROJECTS = [
  {
    title: 'MYSverse',
    id: 'mysverse',
    kind: 'Game development',
    role: 'Contributor \u00b7 part-time contract dev',
    year: '2022\u20132025',
    blurb: 'Programmed interactive minigames and core gameplay for Lebuhraya and Bandaraya, then triaged player feedback and shipped updates that kept both playable.',
    tags: ['LuaU', 'Gameplay', 'UI/UX', 'Live ops'],
    links: [{ label: 'Visit mysver.se', href: 'https://mysver.se' }],
    media: [{
      src: '/images/work/work-mysverse.webp',
      alt: 'The trucker job system in Lebuhraya, a MYSverse Roblox game.',
      aspect: 1800 / 1012
    }],
    camera: { position: [0, 0, 0], lookAt: [5.49, 0.55, -11.78] }
  },
  {
    title: 'CLiCScrape',
    id: 'clicscrape',
    kind: 'Chrome extension',
    role: 'Creator',
    year: '2026',
    blurb: 'Walks MMU\u2019s enrollment pages, reads every class option and builds clash-free timetables with the filters you want. Runs entirely in your browser: no server, no account.',
    tags: ['JavaScript', 'Manifest V3', 'Shadow DOM'],
    links: [
      { label: 'Add to Chrome', href: 'https://chromewebstore.google.com/detail/clicscrape/gokpfkgfplfjlohjpkokoeljhdjddpjc' },
      { label: 'View on GitHub', href: 'https://github.com/alpintang/clicscrape' }
    ],
    media: [{
      src: '/images/work/work-clicscrape.webp',
      alt: 'The CLiCScrape timetable builder, with filters for free days and class times.',
      aspect: 1280 / 800
    }],
    // Drop the 60fps demo into public/videos/ and uncomment to play it on the panel:
    // video: { src: '/videos/clicscrape-demo.mp4', poster: '/images/work/work-clicscrape.webp' },
    camera: { position: [1.15, 0.28, -26], lookAt: [6.64, 0.83, -37.78] }
  },
  {
    title: 'MMU SportsMania',
    id: 'sportsmania',
    kind: 'Event website',
    role: 'Designer & developer',
    year: '2026',
    blurb: 'Live hall scoreboard and match schedule for MMU SportsMania 2026, updated instantly from an admin panel.',
    tags: ['TypeScript', 'Cloudflare Workers', 'D1', 'Durable Objects'],
    links: [
      { label: 'Visit the site', href: 'https://mmusportsmania.xyz/' },
      { label: 'View on GitHub', href: 'https://github.com/alpintang/msm-web' }
    ],
    media: [{
      src: '/images/work/work-sportsmania.webp',
      alt: 'The MMU SportsMania site, showing live hall scores and the match schedule.',
      aspect: 1800 / 1022
    }],
    camera: { position: [-0.95, 0.1, -52], lookAt: [4.54, 0.65, -63.78] }
  },
  {
    title: 'This website',
    id: 'portfolio',
    kind: 'Portfolio',
    role: 'Designer & developer',
    year: '2026',
    blurb: 'Plain HTML, CSS and JavaScript: an interactive ASCII header, a road drawn by scroll, and this flythrough. No framework, no build step.',
    tags: ['HTML', 'CSS', 'JavaScript', 'Three.js'],
    links: [{ label: 'View on GitHub', href: 'https://github.com/alpintang/alpintang-portfolio' }],
    media: [{
      src: '/images/work/work-portfolio.webp',
      alt: 'The About page of this portfolio, with the ASCII name field in the hero.',
      aspect: 1800 / 932
    }],
    camera: { position: [0.62, 0.24, -78], lookAt: [6.11, 0.79, -89.78] }
  }
];
