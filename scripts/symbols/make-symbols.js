// Draws the app's own symbols (no emoji, no stock icon set) and renders them to PNG with headless Chromium.
// One look for all: thick petrol outline, flat mint / gold / cream fills.
// Run from the repo root: NODE_PATH=$(npm root -g) node scripts/symbols/make-symbols.js   (needs `playwright`)
const path = require('path');
const { chromium } = require('playwright');

const INK = '#003B37';
const MINT = '#79DBDC';
const PALE = '#C6F2EE';
const GOLD = '#F2B84B';
const CREAM = '#FFFEFA';
const CORAL = '#EF7F63';

const OUT = path.join(process.cwd(), 'assets', 'symbols');
const SIZE = 288; // 96pt at 3x

const coin = (x, y, r) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${GOLD}"/><path d="M${x} ${y - r * 0.55}V${y + r * 0.55}M${x + r * 0.32} ${y - r * 0.28}C${x + r * 0.1} ${y - r * 0.5} ${x - r * 0.38} ${y - r * 0.42} ${x - r * 0.32} ${y - r * 0.14}C${x - r * 0.26} ${y + r * 0.08} ${x + r * 0.34} ${y - r * 0.06} ${x + r * 0.34} ${y + r * 0.2}C${x + r * 0.34} ${y + r * 0.46} ${x - r * 0.16} ${y + r * 0.46} ${x - r * 0.34} ${y + r * 0.24}" fill="none" stroke-width="${Math.max(2.6, r * 0.17)}"/>`;

// Each drawing lives in a 96x96 box.
const symbols = {
  // Work: a clock whose worked part is filled in.
  work: `<circle cx="48" cy="50" r="34" fill="${CREAM}"/><path d="M48 50V16A34 34 0 0 1 77.4 67Z" fill="${MINT}" stroke="none"/><circle cx="48" cy="50" r="34" fill="none"/><path d="M48 30V50L62 58" fill="none"/>`,
  coin: coin(48, 48, 34),
  // Spent: a shopping bag with a coin going in.
  spend: `<path d="M20 42H76L81 82Q81.5 88 75 88H21Q14.5 88 15 82Z" fill="${CORAL}"/><path d="M34 54V48M62 54V48" fill="none"/>${coin(48, 24, 16)}`,
  // Saved: a jar with coins, one dropping in.
  save: `<path d="M26 40H70V46Q80 50 80 60V78Q80 88 70 88H26Q16 88 16 78V60Q16 50 26 46Z" fill="${CREAM}"/><path d="M18.5 66H77.5V78Q77.5 85.5 70 85.5H26Q18.5 85.5 18.5 78Z" fill="${MINT}" stroke="none"/><path d="M26 40H70V46Q80 50 80 60V78Q80 88 70 88H26Q16 88 16 78V60Q16 50 26 46Z" fill="none"/>${coin(48, 19, 14)}`,
  // The thing you want: a wrapped box.
  gift: `<rect x="16" y="44" width="64" height="42" rx="6" fill="${MINT}"/><rect x="11" y="30" width="74" height="17" rx="6" fill="${PALE}"/><path d="M41 30H55V86H41Z" fill="${GOLD}"/><path d="M48 30C38 30 28 25 31 16C35 8 46 16 48 30C50 16 61 8 65 16C68 25 58 30 48 30Z" fill="${GOLD}"/>`,
  photo: `<rect x="12" y="20" width="72" height="58" rx="10" fill="${PALE}"/><circle cx="33" cy="39" r="7" fill="${GOLD}"/><path d="M14 70L36 54L48 63L64 46L82 64V68Q82 76 74 76H22Q14 76 14 70Z" fill="${MINT}"/>`,
  food: `<path d="M48 88L14 26Q48 8 82 26Z" fill="${GOLD}"/><path d="M11 28Q48 6 85 28L80 37Q48 19 16 37Z" fill="${CORAL}"/><circle cx="40" cy="44" r="6" fill="${CORAL}"/><circle cx="57" cy="47" r="5" fill="${CORAL}"/><circle cx="48" cy="65" r="5" fill="${CORAL}"/>`,
  coffee: `<path d="M24 34H72L66 88H30Z" fill="${CREAM}"/><path d="M26 50H70L68 70H28Z" fill="${MINT}"/><path d="M28 21H68L74 34H22Z" fill="${GOLD}"/><path d="M50 20L56 8H64" fill="none"/>`,
  clothes: `<path d="M34 16L12 28L20 46L28 42V84H68V42L76 46L84 28L62 16Q58 27 48 27Q38 27 34 16Z" fill="${MINT}"/><path d="M40 56H56" fill="none"/>`,
  fun: `<path d="M12 30H84V42Q76 43 76 50Q76 57 84 58V70H12V58Q20 57 20 50Q20 43 12 42Z" fill="${CORAL}"/><path d="M48 37L52 46L61 47L54 53L56 62L48 57L40 62L42 53L35 47L44 46Z" fill="${GOLD}" stroke-width="3.5"/>`,
  ride: `<path d="M12 72V54Q12 48 18 47L26 28Q28 23 34 23H62Q68 23 70 28L78 47Q84 48 84 54V72Z" fill="${MINT}"/><path d="M27 46L33 32H63L69 46Z" fill="${CREAM}"/><path d="M18 72V81H31V72M65 72V81H78V72" fill="${INK}"/><circle cx="26" cy="59" r="4.5" fill="${GOLD}"/><circle cx="70" cy="59" r="4.5" fill="${GOLD}"/>`,
  other: `<path d="M14 18H46L83 55Q87 59 83 63L61 85Q57 89 53 85L14 46Z" fill="${GOLD}"/><circle cx="31" cy="34" r="6" fill="${CREAM}"/>`,
  bell: `<path d="M38 76Q40 87 48 87Q56 87 58 76Z" fill="${CORAL}"/><path d="M48 14Q70 16 70 42Q70 60 82 70V75H14V70Q26 60 26 42Q26 16 48 14Z" fill="${GOLD}"/>`,
  store: `<path d="M20 44H76V84H20Z" fill="${CREAM}"/><path d="M52 84V60H66V84Z" fill="${GOLD}"/><path d="M18 18H78L86 40Q86 50 76 50Q68 50 67 42Q66 50 57.5 50Q49 50 48 42Q47 50 38.5 50Q30 50 29 42Q28 50 20 50Q10 50 10 40Z" fill="${MINT}"/>`,
};

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: SIZE, height: SIZE } });
  for (const [name, inner] of Object.entries(symbols)) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" width="${SIZE}" height="${SIZE}" stroke="${INK}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">${inner}</svg>`;
    await page.setContent(`<body style="margin:0;background:transparent">${svg}</body>`);
    await page.locator('svg').screenshot({ path: path.join(OUT, `${name}.png`), omitBackground: true });
  }
  await browser.close();
})();
