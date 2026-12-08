/* ---------------------------------------------------------------
   ComparisonTable: the threat matrix, drawn.

   Two layers, kept visibly apart:
     1. the cell's colour block   = the worst outcome the attacker can
                                    force on a client (None ... Arbitrary)
     2. the chips under it         = what happens afterwards: how it gets
                                    noticed, and whether clients recover
   Click a cell and a side panel gives the reasoning.

   Deep links: /compare/#<row>/<column>, e.g. /compare/#tufOnline/repo.
   The table never touches the address bar itself. It dispatches a
   `compare:cell` event ({ detail: { key } }, null when closed) and
   src/compare.js turns that into the hash, and back via openCell().
   --------------------------------------------------------------- */

import { SCALE, COLUMNS, ROWS, CELLS, AFTER, GOOD, FLAGS, FEATURE_LABELS, SHORT_LABELS, ASSUMPTIONS, NOTES } from './matrix.js';

const ICONS = {
  good: '<path d="M4 12.5l5 5L20 6.5"/>',
  record: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h3"/>',
  undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>',
  warn: '<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.5"/>',
};
const iconFor = (key) => (FLAGS[key] ? 'warn' : key === 'logged' ? 'record' : key === 'rec' ? 'undo' : 'good');
const icon = (name) => `<svg class="cmp-ico" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${ICONS[name]}</svg>`;
const noteName = (k) => (FLAGS[k] ? FLAGS[k].text : GOOD[k][0]);
const noteDef = (k) => (FLAGS[k] ? FLAGS[k].def : GOOD[k][1]);
const chip = (k) => `<span class="cmp-chip ${FLAGS[k] ? 'cmp-chip--flag' : 'cmp-chip--good'}">${icon(iconFor(k))}${noteName(k)}</span>`;

/* The big name is the headline (Prevention, Replay vulnerable, Arbitrary vulnerable); a replay level adds a small tag. */
const nameOf = (lv) => SCALE[lv].headline + (SCALE[lv].detail ? ` · ${SCALE[lv].detail}` : '');

const meter = (n) => `<span class="cmp-meter" aria-hidden="true">${[1, 2, 3, 4].map(i => `<i${i <= n ? ' class="on"' : ''}></i>`).join('')}</span>`;

const afterKeys = (rowId, colId) => {
  const a = (AFTER[rowId] ?? {})[colId];
  if (!a) return [];
  const out = [];
  if (a.l) out.push([a.l, a.ln]);   // a signature that lands in the log, shown before how else it gets noticed
  if (a.n) out.push([a.n, a.nn]);
  if (a.r) out.push([a.r, a.rn]);
  return out;
};

const srcLinks = (c, sep = ', ') => c.src.map(([t, u]) => `<a href="${u}" target="_blank" rel="noopener noreferrer">${t}</a>`).join(sep);

export class ComparisonTable {
  constructor() {
    this.open = null;   // "<row>/<column>" of the open cell, or null
    this.element = this._build();
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && this.open) this._close(); });
  }

  _build() {
    const wrap = document.createElement('section');
    wrap.className = 'cmp';
    wrap.setAttribute('aria-label', 'Software update threat matrix');

    const scaleCard = (i) => `
      <li class="cmp-step lv${i}">
        <span class="cmp-step__tag">${meter(i)}<b>${SCALE[i].detail ?? SCALE[i].headline}</b></span>
        <span class="cmp-step__def">${SCALE[i].def}</span>
      </li>`;

    wrap.innerHTML = `
      <header class="cmp__head">
        <h2 class="cmp__title">What can each attacker make a client install?</h2>
        <p class="cmp__lede">Each cell is the worst outcome that attacker can force. Under it, what happens afterwards. Click a cell for the reason.</p>
      </header>

      <div class="cmp-legend">
        <div class="cmp-layer">
          <h3 class="cmp-layer__title"><span>1</span> What the attacker gets</h3>
          <p class="cmp-layer__sub">A cell cut diagonally is safe for some clients (the green part) and vulnerable for others.</p>
          <div class="cmp-groups">
            <div class="cmp-group"><p class="cmp-group__label"><b>Prevention</b>The attack fails</p><ol>${scaleCard(0)}</ol></div>
            <div class="cmp-group cmp-group--wide"><p class="cmp-group__label"><b>Replay vulnerable</b>Reuses content that was once validly signed</p><ol>${scaleCard(1)}${scaleCard(2)}${scaleCard(3)}</ol></div>
            <div class="cmp-group"><p class="cmp-group__label"><b>Arbitrary vulnerable</b>Uses the attacker’s own content</p><ol>${scaleCard(4)}</ol></div>
          </div>
        </div>

        <div class="cmp-layer cmp-layer--after">
          <h3 class="cmp-layer__title"><span>2</span> What happens afterwards</h3>
          <p class="cmp-layer__sub">Shown as chips under each cell: detection for network attacks, recovery for stolen credentials, both for a repository compromise.</p>
          <ul class="cmp-after">
            ${Object.keys(GOOD).map(k => `<li>${chip(k)}<span>${GOOD[k][1]}</span></li>`).join('')}
            ${Object.keys(FLAGS).map(k => `<li>${chip(k)}<span>${FLAGS[k].def}</span></li>`).join('')}
          </ul>
        </div>
      </div>

      <div class="cmp-tablewrap" role="region" aria-label="Threat matrix" tabindex="0">
        <table class="cmp-table">
          <thead>
            <tr>
              <th scope="col" class="cmp-corner">Design</th>
              ${COLUMNS.map(c => `
              <th scope="col" class="cmp-col">
                <span class="cmp-col__title">${c.title}</span>
                <span class="cmp-col__def">${c.def}</span>
                <span class="cmp-col__eg">${c.src.length ? srcLinks(c) : c.none}</span>
              </th>`).join('')}
            </tr>
          </thead>
          <tbody>
            ${ROWS.map(r => `
            <tr>
              <th scope="row" class="cmp-row">
                <span class="cmp-row__name">${r.name}</span>
                <span class="cmp-row__desc">${r.desc}</span>
                <span class="cmp-row__feat">${Object.keys(SHORT_LABELS).filter(k => r.s[k] && r.s[k] !== 'None').map(k => `<span><em>${SHORT_LABELS[k]}</em> ${r.s[k]}</span>`).join('')}</span>
              </th>
              ${COLUMNS.map(c => {
                const cell = CELLS[r.id][c.id];
                const after = afterKeys(r.id, c.id);
                const label = `${r.name}, ${c.title}: ${nameOf(cell.level)}.${cell.split ? ' ' + cell.split : ''}${cell.qualifier ? ' ' + cell.qualifier + '.' : ''}${after.map(([k]) => ' ' + noteName(k) + '.').join('')}`;
                return `
              <td>
                <button type="button" class="cmp-cell lv${cell.level}${cell.split ? ' cmp-cell--split' : ''}" data-route="${r.id}/${c.id}" aria-expanded="false" aria-label="${label}">
                  ${cell.split ? `<span class="cmp-cell__safe">${icon('good')}${cell.split}</span>` : ''}
                  <span class="cmp-cell__top">${meter(cell.level)}<span class="cmp-cell__level">${SCALE[cell.level].headline}</span></span>
                  ${SCALE[cell.level].detail ? `<span class="cmp-cell__detail">${SCALE[cell.level].detail}</span>` : ''}
                  ${cell.qualifier ? `<span class="cmp-cell__q">${cell.qualifier}</span>` : ''}
                  ${after.length ? `<span class="cmp-cell__after">${after.map(([k]) => chip(k)).join('')}</span>` : ''}
                </button>
              </td>`;
              }).join('')}
            </tr>`).join('')}
          </tbody>
        </table>
      </div>

      <div class="cmp-notes">
        <div>
          <h3>Assumptions</h3>
          <ul>${ASSUMPTIONS.map(t => `<li>${t}</li>`).join('')}</ul>
        </div>
        <div>
          <h3>Notes</h3>
          <ul>${NOTES.map(t => `<li>${t}</li>`).join('')}</ul>
        </div>
      </div>

      <aside class="cmp-drawer" id="cmp-drawer" hidden role="dialog" aria-modal="false" aria-labelledby="cmp-d-level">
        <button type="button" class="cmp-drawer__close" id="cmp-d-close">Close</button>
        <p class="cmp-drawer__path" id="cmp-d-path"></p>
        <h3 class="cmp-drawer__level" id="cmp-d-level" tabindex="-1"></h3>
        <p class="cmp-drawer__q" id="cmp-d-q"></p>
        <h4>Who is protected</h4><p id="cmp-d-prot"></p>
        <h4>Why</h4><p id="cmp-d-why"></p>
        <div id="cmp-d-after-wrap"><h4>Afterwards</h4><ul class="cmp-drawer__after" id="cmp-d-after"></ul></div>
        <h4>The attacker</h4><p id="cmp-d-col"></p>
        <h4>This design</h4><p id="cmp-d-desc"></p>
        <dl class="cmp-drawer__feat" id="cmp-d-feat"></dl>
      </aside>
    `;

    wrap.querySelectorAll('.cmp-cell').forEach(btn => {
      btn.addEventListener('click', () => (this.open === btn.dataset.route ? this._close() : this._open(btn.dataset.route, { silent: false })));
    });
    wrap.querySelector('#cmp-d-close').addEventListener('click', () => this._close());
    return wrap;
  }

  /* ── API used by src/compare.js ──────────────────────────── */

  routeFor(key) { return key; }

  openCell(route) {
    if (!this._cellFor(route)) return false;
    if (this.open !== route) this._open(route, { silent: true });
    return true;
  }

  closeCell() { if (this.open) this._close({ silent: true }); }
  activate() {}
  deactivate() { this.closeCell(); }

  /* ── Drawer ──────────────────────────────────────────────── */

  _cellFor(route) {
    const [rowId, colId] = (route ?? '').split('/');
    const row = ROWS.find(r => r.id === rowId);
    const col = COLUMNS.find(c => c.id === colId);
    return row && col ? { row, col, cell: CELLS[rowId][colId] } : null;
  }

  _open(route, { silent }) {
    const found = this._cellFor(route);
    if (!found) return;
    const { row, col, cell } = found;
    const $ = (id) => this.element.querySelector(id);

    $('#cmp-d-path').textContent = `${row.name} against ${col.title.charAt(0).toLowerCase() + col.title.slice(1)}`;
    const level = $('#cmp-d-level');
    level.className = `cmp-drawer__level lv${cell.level}`;
    level.innerHTML = `${meter(cell.level)}<span>${nameOf(cell.level)}</span>`;
    $('#cmp-d-q').textContent = cell.qualifier ? `${cell.qualifier}.` : '';
    $('#cmp-d-q').hidden = !cell.qualifier;
    $('#cmp-d-prot').textContent = cell.protects;
    $('#cmp-d-why').textContent = cell.why;

    const after = afterKeys(row.id, col.id);
    $('#cmp-d-after-wrap').hidden = !after.length;
    $('#cmp-d-after').innerHTML = after.map(([k, note]) => `<li>${chip(k)}<span>${note || noteDef(k)}</span></li>`).join('');
    $('#cmp-d-col').innerHTML = `${col.def} ${col.src.length ? `Examples: ${srcLinks(col, '; ')}.` : `${col.none}.`}`;
    $('#cmp-d-desc').textContent = row.desc;
    $('#cmp-d-feat').innerHTML = Object.keys(FEATURE_LABELS).map(k => `<dt>${FEATURE_LABELS[k]}</dt><dd>${row.f[k]}</dd>`).join('');

    this.element.querySelectorAll('.cmp-cell').forEach(b => b.setAttribute('aria-expanded', String(b.dataset.route === route)));
    this.open = route;
    $('#cmp-drawer').hidden = false;
    level.focus({ preventScroll: true });
    if (!silent) this._announce();
  }

  _close({ silent = false } = {}) {
    this.element.querySelector('#cmp-drawer').hidden = true;
    this.element.querySelectorAll('.cmp-cell').forEach(b => b.setAttribute('aria-expanded', 'false'));
    this.open = null;
    if (!silent) this._announce();
  }

  _announce() {
    this.element.dispatchEvent(new CustomEvent('compare:cell', { detail: { key: this.open } }));
  }
}
