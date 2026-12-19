import { mergeProductInfo } from '../item';
import { parseProductPage, shopLinks, storeFromUrl } from '../productPage';

const jsonLd = `<!doctype html><html><head>
<title>Ignore me | Shop</title>
<meta property="og:site_name" content="Nike.com">
<meta property="og:image" content="/img/af1.jpg">
<script type="application/ld+json">{"@context":"https://schema.org","@graph":[
 {"@type":"BreadcrumbList"},
 {"@type":["Product"],"name":"Nike Air Force 1 &#39;07","brand":{"@type":"Brand","name":"Nike"},
  "category":"Shoes > Sneakers","description":"The radiance lives on in the Nike Air Force 1 &amp; more.",
  "image":["https://static.nike.com/af1.png"],
  "offers":[{"@type":"Offer","price":"115.00","priceCurrency":"USD","seller":{"name":"Nike"}}]}
]}</script></head><body></body></html>`;

describe('parseProductPage', () => {
  it('reads schema.org Product data', () => {
    const p = parseProductPage(jsonLd, 'https://www.nike.com/t/af1');
    expect(p).toEqual({
      name: "Nike Air Force 1 '07",
      priceCents: 11500,
      imageUrl: 'https://static.nike.com/af1.png',
      brand: 'Nike',
      kind: 'Sneakers',
      about: 'The radiance lives on in the Nike Air Force 1 & more.',
      store: 'Nike',
    });
  });

  it('falls back to Open Graph tags and makes image links absolute', () => {
    const html = `<head><meta content="Denim Jacket" property="og:title">
      <meta property="product:price:amount" content="1,299.5"><meta property="product:price:currency" content="usd">
      <meta property="og:image" content="/img/j.jpg"><meta name="description" content="Classic fit."></head>`;
    const p = parseProductPage(html, 'https://www.levi.com/p/1');
    expect(p.name).toBe('Denim Jacket');
    expect(p.priceCents).toBe(129950);
    expect(p.imageUrl).toBe('https://www.levi.com/img/j.jpg');
    expect(p.about).toBe('Classic fit.');
    expect(p.store).toBe('levi.com');
  });

  it('skips prices in other currencies and non-web image links', () => {
    const html = `<meta property="og:title" content="Mug"><meta property="product:price:amount" content="20">
      <meta property="product:price:currency" content="EUR"><meta property="og:image" content="javascript:alert(1)">`;
    const p = parseProductPage(html, 'https://shop.example.de/mug');
    expect(p.priceCents).toBeUndefined();
    expect(p.imageUrl).toBeUndefined();
  });

  it('survives broken JSON-LD and uses the page title', () => {
    const p = parseProductPage('<title> Lamp </title><script type="application/ld+json">{oops</script>', 'https://x.com/');
    expect(p.name).toBe('Lamp');
  });
});

describe('helpers', () => {
  it('names the store from the address', () => {
    expect(storeFromUrl('https://www.amazon.com/dp/1')).toBe('amazon.com');
    expect(storeFromUrl('not a url')).toBeUndefined();
  });

  it('builds store search links', () => {
    expect(shopLinks('Air Force 1')[1]).toEqual({ label: 'Amazon', url: 'https://www.amazon.com/s?k=Air%20Force%201' });
    expect(shopLinks('  ')).toEqual([]);
  });

  it('fills only empty form fields', () => {
    const d = mergeProductInfo(
      { name: 'My shoes', price: '', link: 'https://nike.com/x', details: { brand: 'Mine' } },
      { name: 'Air Force 1', priceCents: 11550, imageUrl: 'https://img/x.png', brand: 'Nike', kind: 'Sneakers' },
    );
    expect(d).toEqual({
      name: 'My shoes',
      price: '115.50',
      link: 'https://nike.com/x',
      imageUri: 'https://img/x.png',
      details: { brand: 'Mine', kind: 'Sneakers' },
    });
  });
});
