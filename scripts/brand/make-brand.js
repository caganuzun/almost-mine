// Draws the app icon, Android adaptive layers, splash mark and favicon as SVG,
// then renders them to PNG with headless Chromium (Playwright).
// Run from the repo root: node scripts/brand/make-brand.js   (needs `playwright`)
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const PAGE = '#3DD68C'; // page green from the theme
const INK = '#003B37';
const GOLD = '#FFC52E';
const OUT = path.join(process.cwd(), 'assets');

// A price tag in a 1000x1000 box, filled with gold almost to the top. The hole shows what is behind it.
function tag({ scale = 1, mono = false }) {
  const shape = 'M390 130H610L790 310V840Q790 870 760 870H240Q210 870 210 840V310Z';
  const hole = 'M500 225a62 62 0 1 0 0.1 0Z';
  const t = `translate(${500 - 500 * scale} ${500 - 500 * scale}) scale(${scale})`;
  if (mono) return `<g transform="${t}"><path d="${shape}${hole}" fill="#fff" fill-rule="evenodd"/></g>`;
  return `<g transform="${t}">
    <defs><clipPath id="tagClip"><path d="${shape}${hole}" clip-rule="evenodd"/></clipPath></defs>
    <g clip-path="url(#tagClip)"><rect width="1000" height="1000" fill="#fff"/><rect y="455" width="1000" height="545" fill="${GOLD}"/><rect y="430" width="1000" height="42" fill="${INK}"/></g>
    <circle cx="500" cy="287" r="68" fill="none" stroke="${INK}" stroke-width="36"/>
  </g>`;
}

const bg = `<rect width="1000" height="1000" fill="${PAGE}"/>`;
const svg = (inner) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" width="1000" height="1000">${inner}</svg>`;

const files = {
  'icon.png': { size: 1024, svg: svg(bg + tag({ scale: 1 })), opaque: true },
  'android-icon-background.png': { size: 1024, svg: svg(bg), opaque: true },
  // Adaptive icons crop to the inner ~66%, so the tag is drawn smaller.
  'android-icon-foreground.png': { size: 1024, svg: svg(tag({ scale: 0.6 })) },
  'android-icon-monochrome.png': { size: 1024, svg: svg(tag({ scale: 0.6, mono: true })) },
  'splash-icon.png': { size: 1024, svg: svg(tag({ scale: 1 })) },
  'favicon.png': { size: 48, svg: svg(`<clipPath id="c"><rect width="1000" height="1000" rx="220"/></clipPath><g clip-path="url(#c)">${bg}${tag({ scale: 1 })}</g>`) },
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
