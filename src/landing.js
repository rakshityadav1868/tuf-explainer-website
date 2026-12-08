/* ---------------------------------------------------------------
   Landing page (/): a dark hero panel with the cast, then three
   pastel panels, one for each place to go.
   --------------------------------------------------------------- */

import './styles/main.css';
import './styles/skin.css'; // Home and Compare keep the dark skin; the storybook does not
import './styles/landing.css';
import { inject } from '@vercel/analytics';
import { IntroVideoPlayer } from './video/player.js';
import { TOTAL_DURATION } from './video/scenes.js';
import { crowd, guard, vault, sparkle, svg, CAST } from './art/characters.js';

inject();

const root = document.getElementById('app');

const seconds = Math.round(TOTAL_DURATION);
const length = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

/* The art for each card: one of the guards, plus the thing the card is about. */
const FILM_ART = svg(`
  <rect x="10" y="40" width="250" height="170" rx="18" fill="#0b1218"/>
  <circle cx="135" cy="125" r="38" fill="#5aa7e0"/><path d="M123 105v40l34-20z" fill="#fff"/>
  <rect x="30" y="190" width="150" height="6" rx="3" fill="#2c3a47"/><rect x="30" y="190" width="64" height="6" rx="3" fill="#d9503a"/>
  ${guard({ ...CAST[0], pose: 'wave', x: 230, y: -20, s: 0.78 })}${sparkle(40, 20, 12, '#0b1218')}`, 420, 340, '');

const BOOK_ART = svg(`
  <path d="M20 90 Q120 60 210 90 V250 Q120 220 20 250Z" fill="#fff"/><path d="M210 90 Q300 60 400 90 V250 Q300 220 210 250Z" fill="#f6ecff"/>
  <path d="M50 120h130M50 148h110M50 176h120M240 120h120M240 148h100" stroke="#e1c4f5" stroke-width="8" stroke-linecap="round"/>
  ${vault({ x: 240, y: 170, s: 0.2 })}${sparkle(380, 40, 14, '#0b1218')}${sparkle(30, 50, 10, '#0b1218')}`, 420, 340, '');

const COLORS = ['#137a36', '#1565b0', '#e0ad00', '#e26a00', '#c42b14', '#7a0c19'];
const TABLE_ART = svg(`
  ${[0, 1, 2, 3].map(r => [0, 1, 2, 3, 4, 5].map(c => {
    const lv = Math.min(5, Math.max(0, Math.round((5 - c) * 0.6 + r * 0.9 + (c % 2 ? 0.4 : 0))));
    return `<rect x="${14 + c * 60}" y="${30 + r * 44}" width="54" height="38" rx="10" fill="${COLORS[lv]}"/>`;
  }).join('')).join('')}
  ${sparkle(390, 30, 14, '#0b1218')}${sparkle(20, 22, 9, '#0b1218')}`, 420, 230, '');

const page = document.createElement('div');
page.className = 'landing';
page.innerHTML = `
  <header class="hero">
    <nav class="hero__nav" aria-label="Site pages">
      <span class="hero__brand">Checked, Not Guessed</span>
      <span class="hero__links">
        <a href="./" aria-current="page">Home</a>
        <a href="storybook/">Storybook</a>
        <a href="compare/">Compare</a>
      </span>
    </nav>
    <div class="hero__body">
      <div class="hero__copy">
        <h1 class="hero__title">Checked, Not Guessed</h1>
        <p class="hero__sub">How your software updates stay safe, even when a server gets hacked.</p>
        <button type="button" class="pill pill--sky" id="landing-film">Watch the film <span>${length}</span></button>
      </div>
      <div class="hero__art">${crowd()}</div>
    </div>
  </header>

  <section class="panel panel--lime">
    <div class="panel__copy">
      <h2>Watch the film</h2>
      <p>Why TUF exists, in under two minutes.</p>
      <button type="button" class="pill" id="landing-film-2">Play</button>
    </div>
    <div class="panel__art">${FILM_ART}</div>
  </section>

  <section class="panel panel--lav">
    <div class="panel__copy">
      <h2>Read the storybook</h2>
      <p>Four TUF roles, told as one story in seven pages.</p>
      <a class="pill" href="storybook/">Open</a>
    </div>
    <div class="panel__art">${BOOK_ART}</div>
  </section>

  <section class="panel panel--pink">
    <div class="panel__copy">
      <h2>Compare the options</h2>
      <p>The same attacks, against every approach.</p>
      <a class="pill" href="compare/">Open</a>
    </div>
    <div class="panel__art">${TABLE_ART}</div>
  </section>
`;
root.appendChild(page);

/* The film is a layer over Home: its end card, its close button, Esc and the browser's Back all
   return to Home. It never navigates away. */
let player = null;
function openFilm(trigger) {
  if (!player) {
    player = new IntroVideoPlayer({ endCardLabel: 'Back to home' });
    document.body.appendChild(player.element);
    const closePlayer = player.close.bind(player);
    player.close = () => {
      closePlayer();
      if (history.state?.film) history.back();   // drop the entry added when it opened
    };
    window.addEventListener('popstate', () => closePlayer());
  }
  history.pushState({ film: true }, '');
  player.show(trigger);
}
for (const id of ['#landing-film', '#landing-film-2']) {
  const btn = page.querySelector(id);
  btn.addEventListener('click', () => openFilm(btn));
}
