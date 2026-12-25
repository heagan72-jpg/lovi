/**
 * Helper to adjust hex colors (lighten/darken/opacity) and apply dynamic theme variables
 */

export const TYPOGRAPHY_STYLES = {
  editorial: {
    id: 'editorial',
    name: 'Literary Editorial',
    fontFamilyLabel: 'Newsreader + Outfit',
    fontSerif: "'Newsreader', Georgia, serif",
    fontDisplay: "'Outfit', -apple-system, sans-serif",
    fontHeading: "'Newsreader', Georgia, serif",
    headingWeight: '500',
    headingSpacing: '-0.025em',
    headingLineHeight: '1.2',
    fontMain: "'Plus Jakarta Sans', sans-serif",
    quoteStyle: 'italic',
    desc: 'Warm, bookish editorial elegance with gentle humanist body text.'
  },
  celestial: {
    id: 'celestial',
    name: 'Celestial Modern',
    fontFamilyLabel: 'Space Grotesk',
    fontSerif: "'Space Grotesk', -apple-system, sans-serif",
    fontDisplay: "'Space Grotesk', 'Outfit', sans-serif",
    fontHeading: "'Space Grotesk', -apple-system, sans-serif",
    headingWeight: '600',
    headingSpacing: '-0.035em',
    headingLineHeight: '1.18',
    fontMain: "'Plus Jakarta Sans', sans-serif",
    quoteStyle: 'normal',
    desc: 'Sleek, luminous geometric lines tailored for nocturnal quiet hours.'
  },
  heritage: {
    id: 'heritage',
    name: 'Artisanal Heritage',
    fontFamilyLabel: 'Playfair Display',
    fontSerif: "'Playfair Display', Georgia, serif",
    fontDisplay: "'Playfair Display', Georgia, serif",
    fontHeading: "'Playfair Display', Georgia, serif",
    headingWeight: '600',
    headingSpacing: '-0.015em',
    headingLineHeight: '1.22',
    fontMain: "'Plus Jakarta Sans', sans-serif",
    quoteStyle: 'italic',
    desc: 'High-contrast romantic serif reminiscent of classic craft paper & vintage bookshops.'
  },
  botanical: {
    id: 'botanical',
    name: 'Nordic Botanical',
    fontFamilyLabel: 'Lora + Outfit',
    fontSerif: "'Lora', 'Newsreader', Georgia, serif",
    fontDisplay: "'Outfit', sans-serif",
    fontHeading: "'Lora', Georgia, serif",
    headingWeight: '500',
    headingSpacing: '-0.01em',
    headingLineHeight: '1.25',
    fontMain: "'Plus Jakarta Sans', sans-serif",
    quoteStyle: 'normal',
    desc: 'Airy, organic calmness inspired by misty pine forests and quiet sanctuaries.'
  },
  velvet: {
    id: 'velvet',
    name: 'Velvet Romance',
    fontFamilyLabel: 'Fraunces',
    fontSerif: "'Fraunces', 'Newsreader', Georgia, serif",
    fontDisplay: "'Fraunces', Georgia, serif",
    fontHeading: "'Fraunces', Georgia, serif",
    headingWeight: '500',
    headingSpacing: '-0.02em',
    headingLineHeight: '1.2',
    fontMain: "'Plus Jakarta Sans', sans-serif",
    quoteStyle: 'italic',
    desc: 'Pillow-soft warm serif curves echoing handwritten love notes & tender nostalgia.'
  }
};

export function adjustHexColor(hex, percent) {
  let num = parseInt(hex.replace('#', ''), 16);
  let amt = Math.round(2.55 * percent);
  let R = (num >> 16) + amt;
  let G = (num >> 8 & 0x00FF) + amt;
  let B = (num & 0x0000FF) + amt;
  return '#' + (
    0x1000000 +
    (R < 255 ? (R < 1 ? 0 : R) : 255) * 0x10000 +
    (G < 255 ? (G < 1 ? 0 : G) : 255) * 0x100 +
    (B < 255 ? (B < 1 ? 0 : B) : 255)
  ).toString(16).slice(1);
}

export function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  const bigint = parseInt(clean, 16);
  const r = (bigint >> 16) & 255;
  const g = (bigint >> 8) & 255;
  const b = bigint & 255;
  return `${r}, ${g}, ${b}`;
}

export function applyCustomTheme(themeConfig) {
  const root = document.documentElement;
  const {
    primary = '#A8B9A0',
    secondary = '#34445C',
    bg = '#F5F3EE',
    card = '#FFFFFF',
    text = '#292E28',
    typography = 'editorial'
  } = themeConfig;

  // Colors
  root.style.setProperty('--primary', primary);
  root.style.setProperty('--primary-hover', adjustHexColor(primary, -12));
  root.style.setProperty('--primary-light', adjustHexColor(primary, 48));
  root.style.setProperty('--primary-dark', adjustHexColor(primary, -25));

  root.style.setProperty('--secondary', secondary);
  root.style.setProperty('--secondary-hover', adjustHexColor(secondary, -15));
  root.style.setProperty('--secondary-light', adjustHexColor(secondary, 50));
  root.style.setProperty('--secondary-dark', adjustHexColor(secondary, -20));

  root.style.setProperty('--bg-main', bg);
  root.style.setProperty('--bg-card', card);
  root.style.setProperty('--bg-card-subtle', adjustHexColor(card, -4));
  root.style.setProperty('--bg-muted', adjustHexColor(bg, -6));
  root.style.setProperty('--border-subtle', adjustHexColor(bg, -14));

  root.style.setProperty('--text-main', text);
  root.style.setProperty('--text-muted', adjustHexColor(text, 40));

  // Typography
  const typo = TYPOGRAPHY_STYLES[typography] || TYPOGRAPHY_STYLES.editorial;
  root.style.setProperty('--font-serif', typo.fontSerif);
  root.style.setProperty('--font-display', typo.fontDisplay);
  root.style.setProperty('--font-heading', typo.fontHeading);
  root.style.setProperty('--font-main', typo.fontMain);
  root.style.setProperty('--heading-weight', typo.headingWeight);
  root.style.setProperty('--heading-letter-spacing', typo.headingSpacing);
  root.style.setProperty('--heading-line-height', typo.headingLineHeight);
  root.style.setProperty('--quote-style', typo.quoteStyle);
  root.style.setProperty('--typography-name', typo.name);
}

export function clearCustomTheme() {
  const root = document.documentElement;
  const properties = [
    '--primary',
    '--primary-hover',
    '--primary-light',
    '--primary-dark',
    '--secondary',
    '--secondary-hover',
    '--secondary-light',
    '--secondary-dark',
    '--bg-main',
    '--bg-card',
    '--bg-card-subtle',
    '--bg-muted',
    '--border-subtle',
    '--text-main',
    '--text-muted',
    '--font-serif',
    '--font-display',
    '--font-heading',
    '--font-main',
    '--heading-weight',
    '--heading-letter-spacing',
    '--heading-line-height',
    '--quote-style',
    '--typography-name'
  ];
  properties.forEach(prop => root.style.removeProperty(prop));
}
