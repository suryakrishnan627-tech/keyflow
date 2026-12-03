export const THEMES = [
  { id: 'midnight', name: 'Midnight', mode: 'dark', swatch: ['#111318', '#f5b342', '#d8dae0'] },
  { id: 'paper', name: 'Paper', mode: 'light', swatch: ['#f7f5f0', '#d9622b', '#2b2a27'] },
  { id: 'forest', name: 'Forest', mode: 'dark', swatch: ['#0f1714', '#5fd39a', '#d3e4dc'] },
  { id: 'ocean', name: 'Ocean', mode: 'dark', swatch: ['#0c1424', '#5ab0ff', '#d6e2f3'] },
  { id: 'latte', name: 'Latte', mode: 'light', swatch: ['#f3ece3', '#8a5a44', '#3b2f2a'] },
  { id: 'arctic', name: 'Arctic', mode: 'light', swatch: ['#eef3f8', '#2f6fde', '#1d2735'] },
]

export const themeById = (id) => THEMES.find((t) => t.id === id) ?? THEMES[0]
