// Draws the app icon, Android adaptive layers, splash mark and favicon as SVG,
// then renders them to PNG with headless Chromium (Playwright).
// Run from the repo root: node scripts/brand/make-brand.js   (needs `playwright`)
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const BLUE = '#0C4F49'; // petrol green from the theme
const BLUE_LIGHT = '#17877A';
const FILL = '#7FE3D3'; // mint fill from the theme
const EMPTY = 'rgba(255,255,255,0.32)';
const OUT = path.join(process.cwd(), 'assets');

// Shopping bag in a 1000x1000 box, centered. `fillLevel` 0..1 is how full it is.
function bag({ scale = 1, fillLevel = 0.62, empty = EMPTY, fill = FILL, handle = '#FFFFFF', mono = false }) {
  const x0 = 250, x1 = 750, top = 370, bottom = 830, r = 70;
  const body = `M${x0 + 10} ${top} H${x1 - 10} L${x1} ${bottom - r} Q${x1} ${bottom} ${x1 - r} ${bottom} H${x0 + r} Q${x0} ${bottom} ${x0} ${bottom - r} Z`;
  const waveY = bottom - (bottom - top) * fillLevel;
  const wave = `M0 ${waveY} C 200 ${waveY - 34}, 330 ${waveY + 34}, 500 ${waveY} S 820 ${waveY - 34}, 1000 ${waveY} V1000 H0 Z`;
  const handlePath = `M395 ${top + 8} V300 a105 105 0 0 1 210 0 V${top + 8}`;
  const sw = 46;
  const t = `translate(${500 - 500 * scale} ${500 - 500 * scale}) scale(${scale})`;
  if (mono) {
    return `<g transform="${t}"><path d="${handlePath}" fill="none" stroke="#fff" stroke-width="${sw}" stroke-linecap="round"/><path d="${body}" fill="#fff"/></g>`;
  }
  return `<g transform="${t}">
    <defs><clipPath id="bagClip"><path d="${body}"/></clipPath></defs>
    <path d="${handlePath}" fill="none" stroke="${handle}" stroke-width="${sw}" stroke-linecap="round"/>
    <path d="${body}" fill="${empty}"/>
    <g clip-path="url(#bagClip)"><path d="${wave}" fill="${fill}"/></g>
    <path d="M708 418 l10 26 26 10 -26 10 -10 26 -10 -26 -26 -10 26 -10 z" fill="#FFFFFF" transform="translate(-130 40)" opacity="0.95"/>
  </g>`;
}

const bg = `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${BLUE_LIGHT}"/><stop offset="1" stop-color="${BLUE}"/></linearGradient></defs><rect width="1000" height="1000" fill="url(#g)"/>`;
const svg = (inner) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" width="1000" height="1000">${inner}</svg>`;

const files = {
  'icon.png': { size: 1024, svg: svg(bg + bag({ scale: 1.05 })), opaque: true },
  'android-icon-background.png': { size: 1024, svg: svg(bg), opaque: true },
  // Adaptive icons crop to the inner ~66%, so the bag is drawn smaller.
  'android-icon-foreground.png': { size: 1024, svg: svg(bag({ scale: 0.6 })) },
  'android-icon-monochrome.png': { size: 1024, svg: svg(bag({ scale: 0.6, mono: true })) },
  'splash-icon.png': { size: 1024, svg: svg(bag({ scale: 1 })) },
  'favicon.png': { size: 48, svg: svg(`<clipPath id="c"><rect width="1000" height="1000" rx="220"/></clipPath><g clip-path="url(#c)">${bg}${bag({ scale: 1 })}</g>`) },
};

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  for (const [name, f] of Object.entries(files)) {
    const html = `<html><body style="margin:0;background:transparent">${f.svg.replace('width="1000" height="1000"', `width="${f.size}" height="${f.size}"`)}</body></html>`;
    await page.setViewportSize({ width: f.size, height: f.size });
    await page.setContent(html);
    await page.locator('svg').screenshot({ path: path.join(OUT, name), omitBackground: !f.opaque });
    fs.writeFileSync(path.join(process.cwd(), 'scripts', 'brand', name.replace('.png', '.svg')), f.svg);
    console.log('wrote', name);
  }
  await browser.close();
})();
