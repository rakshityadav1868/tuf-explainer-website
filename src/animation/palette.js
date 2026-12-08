/* ---------------------------------------------------------------
   Canvas palette. Mirrors the CSS custom properties in
   src/styles/theme.css so the drawings and the page agree.
   --------------------------------------------------------------- */

export const C = {
  // Flat printed colours. Nothing here is a gradient.
  skyTop: '#dceef8',
  skyBottom: '#dceef8',
  cloud: '#ffffff',
  hill: '#cfe9d5',
  hillFar: '#e0f1e4',
  ground: '#efdfc2',
  groundLine: '#d9c39c',

  ink: '#2a251f',
  inkSoft: '#6a5f52',
  inkFaint: '#9a8d7c',
  paper: '#fdf7ea',
  white: '#ffffff',

  vaultBody: '#d9e6f0',
  vaultEdge: '#a9c1d4',
  vaultDoor: '#eaf3fa',
  vaultDark: '#8fa9bd',
  vaultCavity: '#5c7286',

  guardBody: '#4a9ed4',
  guardBodyAlt: '#7b5fc4',
  guardSkin: '#ffe0c2',
  guardHelmet: '#2f7fb0',

  thiefBody: '#6b6a78',
  thiefDark: '#4a4956',
  thiefSkin: '#f4d6b8',

  good: '#2e9e6b',
  goodSoft: '#b9e6cd',
  bad: '#d75f5f',
  badSoft: '#ffd3d3',
  gold: '#ffd97a',
  goldDeep: '#d9a021',
  peach: '#ef8b4d',
  lilac: '#7b5fc4',
};

/** The five guards of the story, same colours on every page. */
export const GUARD_COLORS = [
  { body: '#4a9ed4', hat: '#2f7fb0' },
  { body: '#7b5fc4', hat: '#5b41a0' },
  { body: '#2e9e6b', hat: '#1f7a51' },
  { body: '#ef8b4d', hat: '#c96b31' },
  { body: '#d75f8f', hat: '#ad4470' },
];
