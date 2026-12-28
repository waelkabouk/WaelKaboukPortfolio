// Opens the splash that index.html draws. The paper field settles into the hero
// sheet, the navy field clears the portrait, and the mark travels to its own place
// in the header, so the splash turns into the page rather than fading off it.
const EASE = 'cubic-bezier(0.7, 0, 0.2, 1)';
const OPEN_MS = 950;
const PORTRAIT_WAIT_MS = 1500;
const SCROLL_EVENTS = ['wheel', 'touchmove'];

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const inset = (...sides) => `inset(${sides.map((v) => `${Math.max(0, v)}px`).join(' ')})`;

const open = async (splash) => {
  const drawing = splash.getAnimations({ subtree: true });
  const portrait = document.querySelector('.stage img');

  // The page must hold still while the fields settle onto it.
  const hold = (e) => e.cancelable && e.preventDefault();
  SCROLL_EVENTS.forEach((type) => window.addEventListener(type, hold, { passive: false }));

  try {
    const drawn = Promise.all(drawing.map((a) => a.finished)).then(() => wait(180));
    const pictured = Promise.race([portrait.decode().catch(() => {}), wait(PORTRAIT_WAIT_MS)]);
    await Promise.race([Promise.all([drawn, pictured]), window.splashSkipped]);
    drawing.forEach((a) => a.finish());

    const narrow = window.matchMedia('(max-width: 900px)').matches;
    const rtl = document.documentElement.dir === 'rtl';
    const { width: w, height: h } = splash.getBoundingClientRect();
    const sheet = document.querySelector('.sheet').getBoundingClientRect();
    const target = document
      .querySelector(narrow ? '.topbar .wordmark svg' : '.sheet-top .mark svg')
      .getBoundingClientRect();

    const paperTo = inset(sheet.top, w - sheet.right, h - sheet.bottom, sheet.left);
    let navyTo;
    if (narrow) navyTo = inset(0, 0, h - document.querySelector('.topbar-in').offsetHeight, 0);
    else navyTo = rtl ? inset(0, w / 2, h, 0) : inset(0, 0, h, w / 2);

    const timing = { duration: OPEN_MS, easing: EASE, fill: 'forwards' };
    const moves = [
      splash.querySelector('.splash-paper').animate({ clipPath: paperTo }, timing),
      splash.querySelector('.splash-navy').animate({ clipPath: navyTo }, timing),
    ];
    splash.querySelectorAll('svg').forEach((svg) => {
      const from = svg.getBoundingClientRect();
      const to = `translate(${target.left - from.left}px, ${target.top - from.top}px) scale(${target.width / from.width})`;
      moves.push(svg.animate({ transform: ['none', to] }, timing));
    });
    portrait.animate({ transform: ['scale(1.12)', 'none'] }, { duration: OPEN_MS + 500, easing: EASE });
    await Promise.all(moves.map((m) => m.finished));

    // Everything now lies exactly over its real counterpart; let the page through.
    splash
      .animate({ opacity: 0 }, { duration: 260, fill: 'forwards' })
      .finished.finally(() => {
        document.documentElement.classList.remove('splash-on');
        splash.remove();
      });
  } catch {
    document.documentElement.classList.remove('splash-on');
    splash.remove();
  } finally {
    SCROLL_EVENTS.forEach((type) => window.removeEventListener(type, hold));
  }
};

let opening;

// Resolves when the page is in view; at once when there is no splash.
export const openSplash = () => {
  if (!opening) {
    const splash = document.getElementById('splash');
    if (splash && document.documentElement.classList.contains('splash-on')) {
      opening = open(splash);
    } else {
      splash?.remove();
      opening = Promise.resolve();
    }
  }
  return opening;
};
