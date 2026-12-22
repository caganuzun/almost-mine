import {
  dropDeadPhotos,
  dropInlinePhotos,
  fillPhotos,
  isPhotoId,
  localPhotos,
  missingPhotos,
  nameInlinePhoto,
  photoId,
  sameInCloud,
  toCloud,
  usedPhotos,
} from '../cloudPhotos';
import { initialState, reducer } from '../reducer';
import type { AppState, Item } from '../types';

const DIR = 'file:///docs/item-photos/';
const PIC = 'data:image/webp;base64,AAAA';
const item = (id: string, extra: Partial<Item> = {}): Item => ({ id, name: id, priceCents: 100, createdAt: 0, ...extra });
const withItems = (...items: Item[]): AppState => ({ ...initialState, onboarded: true, items });

describe('photoId', () => {
  it('uses the file name on phones and the content in the browser', () => {
    expect(photoId(`${DIR}abc-1.jpg`)).toBe('abc-1');
    expect(photoId(PIC)).toBe(photoId(PIC));
    expect(photoId(PIC)).not.toBe(photoId('data:image/webp;base64,AAAB'));
    expect(isPhotoId(photoId(PIC))).toBe(true);
  });
  it('keeps the id of a downloaded inline photo', () => {
    expect(photoId(nameInlinePhoto(PIC, 'abc-1'))).toBe('abc-1');
  });
  it('ignores web links and odd names', () => {
    expect(photoId('https://shop.example/a.jpg')).toBeNull();
    expect(photoId('blob:https://x/1')).toBeNull();
    expect(isPhotoId('../other-user/x')).toBe(false);
  });
});

describe('toCloud', () => {
  it('sends ids, never pictures or phone paths, for the list and for bought things', () => {
    const s: AppState = {
      ...withItems(item('a', { imageUri: `${DIR}a.jpg` }), item('b', { imageUri: PIC }), item('c', { imageUri: 'file:///cache/x.jpg' })),
      purchases: [{ at: 1, item: item('d', { imageUri: `${DIR}d.png` }) }],
    };
    const cloud = toCloud(s);
    expect(JSON.stringify(cloud)).not.toMatch(/data:|file:/);
    expect(cloud.items.map((i) => i.cloudPhoto)).toEqual(['a', photoId(PIC), undefined]);
    expect(cloud.purchases[0].item.cloudPhoto).toBe('d');
    expect(usedPhotos(s)).toEqual(new Set(['a', photoId(PIC), 'd']));
  });
  it('keeps web pictures and photos that are still on their way', () => {
    const s = withItems(item('a', { imageUri: 'https://shop.example/a.jpg' }), item('b', { cloudPhoto: 'b' }));
    expect(toCloud(s)).toEqual(s);
    expect(usedPhotos(s)).toEqual(new Set(['b']));
  });
  it('drops ids that could point somewhere else', () => {
    expect(usedPhotos(withItems(item('a', { cloudPhoto: '../x' }))).size).toBe(0);
  });
});

describe('a new device', () => {
  const phone = withItems(item('a', { imageUri: `${DIR}a.jpg` }), item('b', { imageUri: `${DIR}b.jpg` }));

  it('fills in photos as they arrive, without that counting as a change', () => {
    const fresh = toCloud(phone);
    expect(missingPhotos(fresh)).toEqual(new Set(['a', 'b']));
    const one = reducer(fresh, { type: 'photosReady', photos: new Map([['a', nameInlinePhoto(PIC, 'a')]]) });
    expect(missingPhotos(one)).toEqual(new Set(['b']));
    expect(localPhotos(one)).toEqual(new Map([['a', nameInlinePhoto(PIC, 'a')]]));
    expect(sameInCloud(fresh, one)).toBe(true);
    expect(sameInCloud(phone, one)).toBe(true);
    expect(sameInCloud(one, reducer(one, { type: 'removeItem', id: 'b' }))).toBe(false);
  });
  it('leaves the state alone when nothing fits', () => {
    expect(fillPhotos(phone, new Map([['a', PIC]]))).toBe(phone);
  });
  it('lets a newly picked photo replace one that never arrived', () => {
    const s = reducer(toCloud(phone), { type: 'updateItem', id: 'a', changes: { imageUri: `${DIR}new.jpg` } });
    expect(s.items[0].cloudPhoto).toBeUndefined();
    expect(usedPhotos(s)).toEqual(new Set(['new', 'b']));
  });
});

it('can save without inline pictures and get them back later', () => {
  const s = withItems(item('a', { imageUri: PIC }), item('b', { imageUri: 'https://x.example/b.jpg' }));
  const small = dropInlinePhotos(s);
  expect(JSON.stringify(small)).not.toContain('data:');
  expect(sameInCloud(s, small)).toBe(true);
});

it('drops browser pictures that died with the page', () => {
  expect(dropDeadPhotos(withItems(item('a', { imageUri: 'blob:https://x/1' }))).items[0].imageUri).toBeUndefined();
});
