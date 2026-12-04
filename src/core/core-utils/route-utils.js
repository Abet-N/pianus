// Shared, initially loaded route wiring. Page-specific code lives in ./pages/
// and is fetched as a separate webpack chunk the first time its route loads.

const PIANO_ZOOM_STEP = 0.25;
const PIANO_MIN_ZOOM = 1;
const PIANO_MAX_ZOOM = 2.5;
const PIANO_SCROLL_WHITE_KEYS_PER_CLICK = 4;

// also exported for pages that re-render their piano after the route loaded
export function pianoControlsRouteLoad() {
  const wrap = document.querySelector('.piano-wrap');
  if (!wrap) return;

  const pianoScroll = document.getElementById('piano-scroll');
  const pianoEl = document.getElementById('piano-el');
  const zoomInBtn = document.getElementById('piano-zoom-in');
  const zoomOutBtn = document.getElementById('piano-zoom-out');
  const scrollLeftBtn = document.getElementById('piano-scroll-left');
  const scrollRightBtn = document.getElementById('piano-scroll-right');
  const expandHint = document.getElementById('piano-expand-hint');
  const collapseBtn = document.getElementById('piano-collapse-btn');
  const minWidthPx = parseFloat(pianoEl.dataset.minWidth) || pianoEl.clientWidth;
  const numWhiteKeys = pianoEl.querySelectorAll(
    '.piano-key[id$="-wl"], .piano-key[id$="-wm"], .piano-key[id$="-wr"]'
  ).length;

  let zoomScale = PIANO_MIN_ZOOM;

  // "natural" width is whatever the piano would render at with no zoom applied
  // (container width, or the server-computed touch-friendly minimum, whichever is larger)
  const naturalWidthPx = () => Math.max(pianoScroll.clientWidth, minWidthPx);

  const updateControlsState = () => {
    const overflowing = pianoScroll.scrollWidth > pianoScroll.clientWidth + 1;
    zoomOutBtn.disabled = !overflowing || zoomScale <= PIANO_MIN_ZOOM + 0.001;
    zoomInBtn.disabled = zoomScale >= PIANO_MAX_ZOOM - 0.001;
    scrollLeftBtn.disabled = !overflowing || pianoScroll.scrollLeft <= 0;
    scrollRightBtn.disabled =
      !overflowing ||
      pianoScroll.scrollLeft >= pianoScroll.scrollWidth - pianoScroll.clientWidth - 1;
  };

  const applyZoom = (nextScale) => {
    zoomScale = Math.min(PIANO_MAX_ZOOM, Math.max(PIANO_MIN_ZOOM, nextScale));
    pianoEl.style.width = `${naturalWidthPx() * zoomScale}px`;
    updateControlsState();
  };

  zoomInBtn.addEventListener('click', () => applyZoom(zoomScale + PIANO_ZOOM_STEP));
  zoomOutBtn.addEventListener('click', () => applyZoom(zoomScale - PIANO_ZOOM_STEP));

  const scrollStepPx = () =>
    (pianoEl.clientWidth / numWhiteKeys) * PIANO_SCROLL_WHITE_KEYS_PER_CLICK;

  scrollLeftBtn.addEventListener('click', () => {
    pianoScroll.scrollBy({ left: -scrollStepPx(), behavior: 'smooth' });
  });
  scrollRightBtn.addEventListener('click', () => {
    pianoScroll.scrollBy({ left: scrollStepPx(), behavior: 'smooth' });
  });

  expandHint.addEventListener('click', () => {
    wrap.classList.add('toolbar-expanded');
    expandHint.setAttribute('aria-expanded', 'true');
  });
  collapseBtn.addEventListener('click', () => {
    wrap.classList.remove('toolbar-expanded');
    expandHint.setAttribute('aria-expanded', 'false');
  });

  pianoScroll.addEventListener('scroll', updateControlsState);
  window.addEventListener('resize', () => applyZoom(zoomScale));

  applyZoom(zoomScale);
}

// one lazily loaded module per route; each exports load()
const pageModules = {
  "/klavier": () => import(/* webpackChunkName: "piano" */ "../../server/routes/pages/piano.js"),
  "/lernen/intervalle": () => import(/* webpackChunkName: "interval-game" */ "../../server/routes/pages/intervalGame.js"),
  "/lernen/quintenzirkel": () => import(/* webpackChunkName: "circle-of-fifths" */ "../../server/routes/pages/circleOfFifths.js"),
  "/sequencer": () => import(/* webpackChunkName: "sequencer" */ "../../server/routes/pages/sequencer.js"),
};

// Starts loading the page's module (the chunk is downloaded on first visit,
// afterwards it resolves from webpack's module cache). Call it as early as
// possible so the download runs in parallel with the html fetch. Resolves to
// null for routes without page code or if the chunk failed to load.
export function loadPageModule(path) {
  const loadPage = pageModules[path];
  if (!loadPage) return Promise.resolve(null);
  return loadPage().catch((error) => {
    console.error(`failed to load page module for "${path}"`, error);
    return null;
  });
}

// Call after the route's html has been injected, with the promise returned by
// loadPageModule(path).
export async function completeRouteLoad(path, pagePromise) {
  window.changeVoice('klavier'); // reset to default voice on every route load
  if (!pageModules[path]) return;

  pianoControlsRouteLoad(); // every page with page-specific code has the piano controls
  const page = await pagePromise;
  // the chunk may still have been downloading; if the user routed elsewhere in
  // the meantime, don't wire this page's behaviour onto the new page's DOM
  if (!page || window.location.pathname !== path) return;
  page.load();
}
