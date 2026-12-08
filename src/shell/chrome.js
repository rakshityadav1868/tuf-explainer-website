/* ---------------------------------------------------------------
   Shared page chrome: the nav that links the pages of the
   site, plus the page-indicator badge and the sound toggle.

   The site is three real pages, each with its own URL and entry:
     /            Home            (src/landing.js)
     /storybook/  Storybook       (src/main.js)
     /compare/    Compare         (src/compare.js)
   Links are relative, so `prefix` is how far each page sits from
   the site root: '' for Home, '../' for the others.
   --------------------------------------------------------------- */

export const SITE_PAGES = [
  { id: 'home',      label: 'Home',           path: '' },
  { id: 'storybook', label: 'Storybook',      path: 'storybook/' },
  { id: 'compare',   label: 'Compare',         path: 'compare/' },
];

/**
 * Builds the toolbar and appends it to `root`.
 * @param {HTMLElement} root
 * @param {{ current: 'home'|'storybook'|'compare', prefix?: string, sound?: boolean, pageTotal?: number }} opts
 *        pageTotal, when given, adds the "Page 1 of N" badge (Storybook only).
 */
export function mountToolbar(root, { current, prefix = '', sound = true, pageTotal = null }) {
  const toolbar = document.createElement('div');
  toolbar.className = 'toolbar';
  toolbar.innerHTML = `
    <nav class="mode-toggle" aria-label="Site pages">
      ${SITE_PAGES.map(p => `<a class="mode-toggle__btn" href="${prefix}${p.path}"${p.id === current ? ' aria-current="page"' : ''}>${p.label}</a>`).join('')}
    </nav>
    ${pageTotal ? `
    <div class="page-indicator-badge" id="page-indicator">
      Page <span class="page-indicator__current">1</span> of <span class="page-indicator__total">${pageTotal}</span>
    </div>` : ''}
    ${sound ? `
    <button class="sound-toggle" type="button" aria-pressed="true">
      <span aria-hidden="true">🔊</span><span class="sound-toggle__label">Sound on</span>
    </button>` : ''}
  `;
  root.appendChild(toolbar);
  return { toolbar, soundBtn: toolbar.querySelector('.sound-toggle') };
}

/** Wires the Sound on / Sound off button to the audio controller. */
export function wireSoundToggle(soundBtn, audio) {
  if (!soundBtn) return;
  soundBtn.addEventListener('click', () => {
    const on = soundBtn.getAttribute('aria-pressed') === 'true';
    soundBtn.setAttribute('aria-pressed', String(!on));
    soundBtn.querySelector('.sound-toggle__label').textContent = on ? 'Sound off' : 'Sound on';
    soundBtn.firstElementChild.textContent = on ? '🔇' : '🔊';
    audio.setMuted(on);
  });
}
