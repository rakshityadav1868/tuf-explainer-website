/* ---------------------------------------------------------------
   Compare page (/compare/): the comparison table.

   Deep links: /compare/ opens the table, /compare/#<row>/<column>
   opens that cell's drawer, e.g. /compare/#tufOnline/repo
   (#compare/<row>/<column> is accepted too, for old links).
   --------------------------------------------------------------- */

import './styles/main.css';
import './styles/skin.css'; // Home and Compare keep the dark skin; the storybook does not
import './styles/cmp.css';
import { inject } from '@vercel/analytics';
import { ComparisonTable } from './comparison/ComparisonTable.js';
import { mountIntroVideo } from './video/index.js';
import { mountToolbar } from './shell/chrome.js';

inject();

document.body.classList.add('page--compare');
const root = document.getElementById('app');

mountToolbar(root, { current: 'compare', prefix: '../', sound: false });

const shell = document.createElement('div');
shell.className = 'comparison-shell';
root.appendChild(shell);

const table = new ComparisonTable();
shell.appendChild(table.element);

/* ---------------- Deep links ---------------- */

/** The `<row>/<column>` named in the URL, or null. */
function cellFromHash() {
  const parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  if (parts[0] === 'compare') parts.shift();
  return parts.length === 2 ? parts.join('/') : null;
}

/** Make the address bar match the open cell. */
function syncHash({ replace = false } = {}) {
  const hash = table.open ? `#${table.routeFor(table.open)}` : '';
  if (location.hash === hash || (!hash && !location.hash)) return;
  const url = location.pathname + location.search + hash;
  if (replace) history.replaceState(null, '', url);
  else if (hash) location.hash = hash;
  else history.pushState(null, '', url);   // closing: drop the "#" entirely
}

/** Make the screen match the address bar. Safe to call repeatedly. */
function applyRoute() {
  const cell = cellFromHash();
  if (!cell || !table.openCell(cell)) table.closeCell();
  // An unknown cell falls back to the plain table; say so in the URL.
  syncHash({ replace: true });
}

table.element.addEventListener('compare:cell', () => syncHash());
window.addEventListener('hashchange', applyRoute);
applyRoute();

mountIntroVideo(root, {
  onOpenStorybook() {
    window.location.href = '../storybook/';
  },
});
