import { draftFromItem, normalizeLink, validateItemDraft } from '../item';

describe('normalizeLink', () => {
  it('adds https when missing', () => {
    expect(normalizeLink('nike.com/shoe')).toBe('https://nike.com/shoe');
    expect(normalizeLink('  www.target.com  ')).toBe('https://www.target.com');
  });

  it('keeps http and https links', () => {
    expect(normalizeLink('https://amazon.com/dp/1?x=2#y')).toBe('https://amazon.com/dp/1?x=2#y');
    expect(normalizeLink('HTTP://shop.example.com')).toBe('http://shop.example.com');
  });

  it('refuses unsafe or broken links', () => {
    expect(normalizeLink('javascript:alert(1)')).toBeNull();
    expect(normalizeLink('file:///etc/passwd')).toBeNull();
    expect(normalizeLink('tel:5551234')).toBeNull();
    expect(normalizeLink('shoes')).toBeNull();
    expect(normalizeLink('nike .com')).toBeNull();
    expect(normalizeLink('')).toBeNull();
  });
});

describe('validateItemDraft', () => {
  it('cleans up good input', () => {
    expect(validateItemDraft({ name: '  Shoes ', price: '$120', link: 'nike.com', imageUri: 'file://a.jpg' })).toEqual({
      ok: true,
      fields: { name: 'Shoes', priceCents: 12000, link: 'https://nike.com', imageUri: 'file://a.jpg' },
    });
  });

  it('allows an empty link', () => {
    const v = validateItemDraft({ name: 'Shoes', price: '80', link: ' ' });
    expect(v.ok && v.fields.link).toBeUndefined();
  });

  it('explains what is missing', () => {
    expect(validateItemDraft({ name: ' ', price: '80', link: '' })).toEqual({ ok: false, error: 'Give it a name.' });
    expect(validateItemDraft({ name: 'x', price: 'abc', link: '' })).toEqual({ ok: false, error: 'Add a price, like 80.' });
    expect(validateItemDraft({ name: 'x', price: '0', link: '' }).ok).toBe(false);
    expect(validateItemDraft({ name: 'x', price: '8', link: 'javascript:void(0)' }).ok).toBe(false);
  });
});

describe('draftFromItem', () => {
  it('round-trips through the form', () => {
    const item = { id: 'a', name: 'Ticket', priceCents: 8550, link: 'https://x.com', imageUri: 'u', createdAt: 0 };
    const d = draftFromItem(item);
    expect(d).toEqual({ name: 'Ticket', price: '85.50', link: 'https://x.com', imageUri: 'u' });
    expect(validateItemDraft(d)).toEqual({ ok: true, fields: { name: 'Ticket', priceCents: 8550, link: 'https://x.com', imageUri: 'u' } });
    expect(draftFromItem({ ...item, priceCents: 12000, link: undefined }).price).toBe('120');
  });
});
