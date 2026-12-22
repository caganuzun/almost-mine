// Draws the app's own symbols (no emoji, no stock icon set) and renders them to PNG with headless Chromium.
// One look for all: flat cut-out shapes in shades of one green, no outlines, once per theme.
// Run from the repo root: NODE_PATH=$(npm root -g) node scripts/symbols/make-symbols.js   (needs `playwright`)
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const LIGHT = { INK: '#14452F', RED: '#3E9C6C', YELLOW: '#9ADBB5', PALE: '#DCEFE4', WHITE: '#FFFFFF' };
const DARK = { INK: '#F3F7F4', RED: '#6CC993', YELLOW: '#A6EBC0', PALE: '#3A6B55', WHITE: '#1A3B2E' };

const OUT = path.join(process.cwd(), 'assets', 'symbols');
const SIZE = 288; // 96pt at 3x

const draw = ({ INK, RED, YELLOW, PALE, WHITE }) => {
  const line = (d, color, w) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;

  const coin = (x, y, r) => {
    const k = (n) => (n * r) / 36;
    const s = `M${x + k(11)} ${y - k(9)}C${x + k(6)} ${y - k(18)} ${x - k(12)} ${y - k(16)} ${x - k(11)} ${y - k(7)}C${x - k(10)} ${y + k(2)} ${x + k(12)} ${y - k(2)} ${x + k(12)} ${y + k(8)}C${x + k(12)} ${y + k(17)} ${x - k(7)} ${y + k(18)} ${x - k(12)} ${y + k(9)}M${x} ${y - k(21)}V${y + k(22)}`;
    return `<circle cx="${x}" cy="${y}" r="${r}" fill="${INK}"/><circle cx="${x}" cy="${y}" r="${r * 0.8}" fill="${YELLOW}"/>${line(s, INK, k(6.5))}`;
  };

  // Each drawing lives in a 96x96 box.
  return {
    // Work: a clock with the worked hours cut out of it.
    work: `<circle cx="48" cy="48" r="40" fill="${INK}"/><path d="M48 48V14A34 34 0 0 1 77.4 65Z" fill="${YELLOW}"/>${line('M48 24V48L64 57', WHITE, 7)}`,
    coin: coin(48, 48, 40),
    // Spent: a shopping bag with a coin going in.
    spend: `${coin(48, 23, 19)}<path d="M16 38H80L86 84Q86.5 90 80 90H16Q9.5 90 10 84Z" fill="${RED}"/>${line('M34 50Q34 64 48 64Q62 64 62 50', WHITE, 6)}`,
    // Saved: a jar with coins, one dropping in.
    save: `${coin(48, 17, 14)}<rect x="22" y="35" width="52" height="11" rx="3" fill="${INK}"/><path d="M26 48H70Q82 54 82 64V80Q82 91 71 91H25Q14 91 14 80V64Q14 54 26 48Z" fill="${PALE}"/><path d="M14 68H82V80Q82 91 71 91H25Q14 91 14 80Z" fill="${INK}"/><circle cx="34" cy="79" r="6" fill="${YELLOW}"/><circle cx="54" cy="79" r="6" fill="${YELLOW}"/>`,
    // The thing you want: a wrapped box.
    gift: `<rect x="13" y="48" width="70" height="42" fill="${YELLOW}"/><rect x="7" y="29" width="82" height="19" fill="${YELLOW}"/><path d="M7 48H89V52H7Z" fill="${INK}" opacity=".25"/><rect x="39" y="29" width="18" height="61" fill="${INK}"/><path d="M48 30Q18 30 22 14Q28 2 48 30Q68 2 74 14Q78 30 48 30Z" fill="${INK}"/>`,
    photo: `<path d="M32 18H64L70 29H82Q90 29 90 37V74Q90 82 82 82H14Q6 82 6 74V37Q6 29 14 29H26Z" fill="${INK}"/><circle cx="48" cy="54" r="19" fill="${WHITE}"/><circle cx="48" cy="54" r="11" fill="${RED}"/><circle cx="78" cy="40" r="4" fill="${YELLOW}"/>`,
    food: `<path d="M8 44Q8 12 48 12Q88 12 88 44Z" fill="${YELLOW}"/><path d="M6 48H90L82 60L72 51L62 60L52 51L42 60L32 51L22 60L12 52Z" fill="${PALE}"/><rect x="8" y="59" width="80" height="12" rx="6" fill="${INK}"/><path d="M8 74H88Q88 88 74 88H22Q8 88 8 74Z" fill="${YELLOW}"/><path d="M8 44Q8 12 48 12Q88 12 88 44Z" fill="none"/><path d="M30 27L36 24M48 22H55M64 30L70 33" stroke="${WHITE}" stroke-width="5" stroke-linecap="round"/>`,
    coffee: `<path d="M22 32H74L67 91H29Z" fill="${RED}"/><path d="M25 48H71L69 69H27Z" fill="${WHITE}"/><path d="M27 14H69L77 31H19Z" fill="${INK}"/><circle cx="48" cy="58.5" r="6" fill="${INK}"/>`,
    clothes: `<path d="M32 12L6 28L17 50L27 45V88H69V45L79 50L90 28L64 12Q59 25 48 25Q37 25 32 12Z" fill="${INK}"/><path d="M27 56H69V67H27Z" fill="${YELLOW}"/>`,
    fun: `<path d="M5 26H91V41Q82 42 82 49Q82 56 91 57V74H5V57Q14 56 14 49Q14 42 5 41Z" fill="${RED}"/><path d="M42 33L47 44L58 45L50 53L52 65L42 59L32 65L34 53L26 45L37 44Z" fill="${WHITE}"/>${line('M69 34V66', INK, 4).replace('/>', ' stroke-dasharray="1 9"/>')}`,
    ride: `<path d="M5 70V52Q5 45 12 44L23 24Q26 19 32 19H60Q66 19 69 24L80 44Q91 45 91 54V70Z" fill="${RED}"/><path d="M23 43L32 28H44V43ZM50 43V28H60L70 43Z" fill="${WHITE}"/><circle cx="25" cy="71" r="13" fill="${INK}"/><circle cx="71" cy="71" r="13" fill="${INK}"/><circle cx="25" cy="71" r="5" fill="${WHITE}"/><circle cx="71" cy="71" r="5" fill="${WHITE}"/>`,
    other: `<path d="M10 12H48L88 52L54 88L10 46Z" fill="${INK}"/><circle cx="29" cy="30" r="7" fill="${YELLOW}"/>`,
    bell: `<circle cx="48" cy="80" r="11" fill="${INK}"/><path d="M48 8Q74 12 74 42Q74 60 86 74H10Q22 60 22 42Q22 12 48 8Z" fill="${RED}"/>`,
    store: `<rect x="14" y="44" width="68" height="46" fill="${INK}"/><rect x="52" y="58" width="20" height="32" fill="${YELLOW}"/><rect x="23" y="58" width="21" height="16" fill="${PALE}"/><path d="M14 12H82L92 40Q92 52 78.3 52Q64.6 52 64.6 40Q64.6 52 48 52Q31.4 52 31.4 40Q31.4 52 17.7 52Q4 52 4 40Z" fill="${RED}"/><path d="M37 12H59L64.6 40Q64.6 52 48 52Q31.4 52 31.4 40Z" fill="${WHITE}"/>`,
  };
};

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: SIZE, height: SIZE } });
  for (const [dir, inks] of [[OUT, LIGHT], [path.join(OUT, 'dark'), DARK]]) {
  fs.mkdirSync(dir, { recursive: true });
  for (const [name, inner] of Object.entries(draw(inks))) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" width="${SIZE}" height="${SIZE}">${inner}</svg>`;
    await page.setContent(`<body style="margin:0;background:transparent">${svg}</body>`);
    await page.locator('svg').screenshot({ path: path.join(dir, `${name}.png`), omitBackground: true });
  }
  }
  await browser.close();
})();
