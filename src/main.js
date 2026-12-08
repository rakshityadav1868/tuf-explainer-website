/* ---------------------------------------------------------------
   Storybook page (/): builds the book shell, owns the current page
   index, and runs the page-flip transition.

   The other two pages of the site have their own entries:
   src/landing.js (/) and src/compare.js (/compare/).
   --------------------------------------------------------------- */

import './styles/main.css';
import { inject } from '@vercel/analytics';
import { AudioController } from './audio/index.js';
import { pages } from './pages/index.js';
import { PageView } from './pages/pageView.js';
import { mountToolbar, wireSoundToggle } from './shell/chrome.js';

// Initialize Vercel Web Analytics
inject();

const root = document.getElementById('app');
const audio = new AudioController();

const state = {
  index: 0,
  /** @type {PageView|null} */
  view: null,
  flipping: false,
};

/* ---------------- Shell ---------------- */

const { soundBtn } = mountToolbar(root, { current: 'storybook', prefix: '../', pageTotal: pages.length });

root.insertAdjacentHTML('beforeend', `
  <div class="storybook-shell">
    <div class="spread">
      <button class="pageturn pageturn--prev" type="button" data-nav="prev" aria-label="Previous page">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" d="M15 5 8 12l7 7"/></svg>
      </button>

      <div class="book" id="book"></div>

      <button class="pageturn pageturn--next" type="button" data-nav="next" aria-label="Next page">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" d="m9 5 7 7-7 7"/></svg>
      </button>
    </div>

    <nav class="nav" aria-label="Storybook pages">
      <ul class="nav__dots" role="list"></ul>
      <p class="nav__hint">Click the arrows, or press <kbd>←</kbd> and <kbd>→</kbd>, to turn the page</p>
    </nav>
  </div>
`);

const bookEl = root.querySelector('.book');
const prevBtn = root.querySelector('[data-nav="prev"]');
const nextBtn = root.querySelector('[data-nav="next"]');
const dotsEl = root.querySelector('.nav__dots');

/* ---------------- Page dots ---------------- */

pages.forEach((page, i) => {
  const li = document.createElement('li');
  const dot = document.createElement('button');
  dot.className = 'nav__dot';
  dot.type = 'button';
  dot.setAttribute('aria-label', `Go to page ${i + 1}: ${page.title}`);
  dot.addEventListener('click', () => goTo(i));
  li.appendChild(dot);
  dotsEl.appendChild(li);
});

const dots = [...dotsEl.querySelectorAll('.nav__dot')];

/* ---------------- Deep links ---------------- */

// Every storybook page has its own URL: /#page-3.
// (#storybook/page-3 and #3 are accepted too, for old links.)

/** @returns {number|null} zero-based page index named in the URL, or null */
function pageFromHash() {
  const parts = location.hash.replace(/^#\/?/, '').split('/');
  const last = parts[parts.length - 1].replace(/^page-/, '');
  const n = Number(last);
  return Number.isInteger(n) && n >= 1 && n <= pages.length ? n - 1 : null;
}

function syncHash({ replace = false } = {}) {
  const hash = `#page-${state.index + 1}`;
  if (location.hash === hash) return;
  if (replace) history.replaceState(null, '', hash);
  else location.hash = hash;
}

window.addEventListener('hashchange', () => {
  const index = pageFromHash();
  if (index !== null) goTo(index);
});

/* ---------------- Navigation ---------------- */

/**
 * @param {number} index
 * @param {'next'|'prev'|null} direction  null = no flip (first render)
 */
function goTo(index, direction) {
  if (state.flipping) return;
  const target = Math.max(0, Math.min(index, pages.length - 1));
  if (state.view && target === state.index) return;

  const dir = direction ?? (target > state.index ? 'next' : 'prev');
  const old = state.view;

  state.index = target;
  syncChrome();
  // The very first render is not a navigation: don't add a history entry for it.
  syncHash({ replace: !old });

  // Leaving a page always silences it, narration never overlaps.
  if (old) {
    old.stop();
    audio.stopAll();
    audio.sfx.flip();
    state.flipping = true;
    old.element.classList.add(`is-flipping-out-${dir}`);
    onceAnimationEnd(old.element, 400, () => {
      old.destroy();
      old.element.remove();
      mount(target, dir);
      state.flipping = false;
    });
    return;
  }

  mount(target, null);
}

/**
 * Run `done` when the element's animation finishes, or after
 * `fallbackMs`, whichever happens first. The timeout matters: if the
 * animation never runs (a background tab, a browser that skipped it),
 * the book must not get stuck half-way through a page turn.
 */
function onceAnimationEnd(element, fallbackMs, done) {
  let finished = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    clearTimeout(timer);
    element.removeEventListener('animationend', finish);
    done();
  };
  const timer = setTimeout(finish, fallbackMs);
  element.addEventListener('animationend', finish, { once: true });
}

function mount(index, dir) {
  const view = new PageView(pages[index], { index, total: pages.length, audio });
  const flipClass = dir ? `is-flipping-in-${dir}` : null;
  if (flipClass) view.element.classList.add(flipClass);
  bookEl.appendChild(view.element);
  state.view = view;

  if (flipClass) {
    onceAnimationEnd(view.element, 500, () => view.element.classList.remove(flipClass));
  }

  // Move focus to the new page so keyboard and screen-reader users
  // land in the right place after a flip, and make sure the top of
  // the new page is actually on screen.
  if (dir) {
    view.element.tabIndex = -1;
    view.element.focus({ preventScroll: true });
    bookEl.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
}

function syncChrome() {
  prevBtn.disabled = state.index === 0;
  nextBtn.disabled = state.index === pages.length - 1;
  dots.forEach((dot, i) => dot.setAttribute('aria-current', String(i === state.index)));
  const pageCurrentEl = root.querySelector('.page-indicator__current');
  if (pageCurrentEl) pageCurrentEl.textContent = String(state.index + 1);
}

prevBtn.addEventListener('click', () => goTo(state.index - 1, 'prev'));
nextBtn.addEventListener('click', () => goTo(state.index + 1, 'next'));

document.addEventListener('keydown', (event) => {
  if (event.target.matches('input, textarea')) return;
  if (event.key === 'ArrowRight') goTo(state.index + 1, 'next');
  if (event.key === 'ArrowLeft') goTo(state.index - 1, 'prev');
});

/* ---------------- Sound ---------------- */

wireSoundToggle(soundBtn, audio);

/* ---------------- Go ---------------- */

// Land on the page named in the URL, if there is one.
goTo(pageFromHash() ?? 0, null);

// Dev-only handle for poking at scenes from the console, e.g.
//   __book.seek(4.2)   // jump the current scene to 4.2 seconds
if (import.meta.env.DEV) {
  window.__book = {
    state,
    goTo,
    seek(seconds) {
      state.view.engine.seekTo(seconds);
    },
  };
}
