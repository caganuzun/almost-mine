// Pictures for the website: Home Screen icons and the preview shown when the link is sent in a chat.
// Run from the repo root: node scripts/brand/make-web.js   (needs `playwright`)
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const root = process.cwd();
const out = (name) => path.join(root, 'public', name);
const data = (file, type) => `data:${type};base64,${fs.readFileSync(path.join(root, file)).toString('base64')}`;
const svg = (name) => fs.readFileSync(path.join(root, 'scripts', 'brand', name), 'utf8');

const ICONS = [
  { name: 'apple-touch-icon.png', size: 180, layers: ['icon.svg'] },
  { name: 'icon-192.png', size: 192, layers: ['icon.svg'] },
  { name: 'icon-512.png', size: 512, layers: ['icon.svg'] },
  // Android crops this one to its own shape, so the tag is the smaller one.
  { name: 'icon-maskable-512.png', size: 512, layers: ['android-icon-background.svg', 'android-icon-foreground.svg'] },
];

const photo = data('assets/photos/demo.jpg', 'image/jpeg');
const font = data('node_modules/@expo-google-fonts/hanken-grotesk/600SemiBold/HankenGrotesk_600SemiBold.ttf', 'font/ttf');
const PREVIEW = `<style>
  @font-face { font-family: H; src: url(${font}); }
  body { margin: 0; width: 1200px; height: 630px; background: #14452F; font-family: H; display: flex; }
  .words { width: 560px; padding: 70px 40px 70px 70px; box-sizing: border-box; display: flex; flex-direction: column; justify-content: space-between; }
  h1 { margin: 0; font-size: 82px; line-height: 88px; font-weight: 600; color: #fff; letter-spacing: -1px; }
  p { margin: 0; font-size: 36px; color: #A6EBC0; }
  .pic { flex: 1; position: relative; overflow: hidden; }
  .pic div { position: absolute; inset: 0; background: url(${photo}) center/cover; }
  .pic .gray { filter: grayscale(1) brightness(1.15); clip-path: inset(0 0 60% 0); }
  .pic i { position: absolute; left: 0; right: 0; top: 40%; height: 4px; background: #fff; }
  .pic b { position: absolute; right: 36px; top: calc(40% - 36px); background: #fff; color: #14452F; font-size: 42px; line-height: 72px; padding: 0 30px; border-radius: 36px; font-weight: 600; }
</style><div class="words"><h1>Your boss is buying you this.</h1><p>Almost Mine</p></div>
<div class="pic"><div></div><div class="gray"></div><i></i><b>60%</b></div>`;

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  for (const { name, size, layers } of ICONS) {
    await page.setViewportSize({ width: size, height: size });
    const css = '<style>body{margin:0}svg{position:absolute;inset:0;width:100%;height:100%}</style>';
    await page.setContent(css + layers.map(svg).join(''));
    await page.screenshot({ path: out(name) });
  }
  await page.setViewportSize({ width: 1200, height: 630 });
  await page.setContent(PREVIEW);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: out('link-preview.jpg'), type: 'jpeg', quality: 86 });
  await browser.close();
})();
