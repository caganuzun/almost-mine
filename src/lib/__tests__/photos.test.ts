import { droppedPhotos, isOwnedPhoto, photoFileNameFor, photosInUse, rebasePhotoUri, rebaseState } from '../photos';
import { initialState, reducer } from '../reducer';
import type { AppState, Item } from '../types';

const DIR = 'file:///data/app/Documents/item-photos/';
const item = (id: string, imageUri?: string): Item => ({ id, name: id, priceCents: 1000, imageUri, createdAt: 0 });
const state = (items: Item[], bought: Item[] = []): AppState => ({
  ...initialState,
  items,
  purchases: bought.map((it) => ({ item: it, at: 0 })),
});

describe('isOwnedPhoto', () => {
  it('accepts only files in our photo folder', () => {
    expect(isOwnedPhoto(`${DIR}a.jpg`)).toBe(true);
    expect(isOwnedPhoto('file:///cache/ImagePicker/a.jpg')).toBe(false);
    expect(isOwnedPhoto('data:image/png;base64,xx')).toBe(false);
    expect(isOwnedPhoto(DIR)).toBe(false);
    expect(isOwnedPhoto(undefined)).toBe(false);
  });
});

describe('photoFileNameFor', () => {
  it('keeps the source extension', () => {
    expect(photoFileNameFor('abc-1', 'file:///x/IMG_1.HEIC')).toBe('abc-1.heic');
    expect(photoFileNameFor('abc-1', 'file:///x/pic.png?v=2')).toBe('abc-1.png');
  });
  it('falls back to jpg and cleans the id', () => {
    expect(photoFileNameFor('a/b', 'content://media/123')).toBe('a_b.jpg');
  });
});

describe('rebase', () => {
  it('points owned photos at the current folder', () => {
    expect(rebasePhotoUri('file:///old/uuid/Documents/item-photos/a.jpg', DIR)).toBe(`${DIR}a.jpg`);
    expect(rebasePhotoUri('file:///old/item-photos/a.jpg', DIR.slice(0, -1))).toBe(`${DIR}a.jpg`);
  });
  it('leaves other uris alone', () => {
    expect(rebasePhotoUri('https://shop.com/a.jpg', DIR)).toBe('https://shop.com/a.jpg');
  });
  it('rewrites items and purchases', () => {
    const s = rebaseState(state([item('a', 'file:///old/item-photos/a.jpg')], [item('b', 'file:///old/item-photos/b.jpg')]), DIR);
    expect(s.items[0].imageUri).toBe(`${DIR}a.jpg`);
    expect(s.purchases[0].item.imageUri).toBe(`${DIR}b.jpg`);
  });
});

describe('droppedPhotos', () => {
  const before = state([item('a', `${DIR}a.jpg`), item('b', `${DIR}b.jpg`), item('c', 'https://x/c.jpg')]);

  it('returns the photo of a removed item', () => {
    const after = reducer(before, { type: 'removeItem', id: 'a' });
    expect(droppedPhotos(before, after)).toEqual(['a.jpg']);
  });

  it('keeps the photo of a bought item', () => {
    const after = reducer(before, { type: 'markBought', id: 'a', now: 1 });
    expect(droppedPhotos(before, after)).toEqual([]);
    expect(photosInUse(after).has('a.jpg')).toBe(true);
  });

  it('returns the old photo when an item gets a new one', () => {
    const after = reducer(before, { type: 'updateItem', id: 'b', changes: { imageUri: `${DIR}b2.jpg` } });
    expect(droppedPhotos(before, after)).toEqual(['b.jpg']);
  });

  it('never returns photos we do not own', () => {
    const after = reducer(before, { type: 'removeItem', id: 'c' });
    expect(droppedPhotos(before, after)).toEqual([]);
  });

  it('returns nothing when nothing changed', () => {
    expect(droppedPhotos(before, reducer(before, { type: 'moveItem', id: 'b', delta: -1 }))).toEqual([]);
  });
});
