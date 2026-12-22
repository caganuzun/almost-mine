import { removeAllPhotos, syncPhotos } from '../photoBackup';
import { initialState } from '../reducer';
import type { AppState, Item } from '../types';

type Stored = { mimetype: string; created_at: string };
const mockFiles = new Map<string, Stored>();
let mockFailUpload = '';

jest.mock('../photoStore', () => ({
  readForUpload: async () => ({ body: new ArrayBuffer(1), type: 'image/webp' }),
  storeDownloaded: async (url: string, id: string) => `file:///docs/item-photos/${id}.webp?${url}`,
}));
jest.mock('../supabase', () => ({
  supabase: {
    storage: {
      from: () => ({
        list: async (dir: string, { limit, offset }: { limit: number; offset: number }) => ({
          data: [...mockFiles]
            .filter(([k]) => k.startsWith(`${dir}/`))
            .slice(offset, offset + limit)
            .map(([k, f]) => ({ name: k.slice(dir.length + 1), created_at: f.created_at, metadata: { mimetype: f.mimetype } })),
          error: null,
        }),
        upload: async (path: string, _b: unknown, o: { contentType: string }) => {
          if (mockFailUpload && path.endsWith(mockFailUpload)) return { error: new Error('offline') };
          mockFiles.set(path, { mimetype: o.contentType, created_at: new Date().toISOString() });
          return { error: null };
        },
        remove: async (paths: string[]) => {
          paths.forEach((p) => mockFiles.delete(p));
          return { error: null };
        },
        createSignedUrl: async (path: string) => ({ data: { signedUrl: `signed/${path}` }, error: null }),
      }),
    },
  },
}));

const OLD = { mimetype: 'image/webp', created_at: '2026-01-01T00:00:00Z' };
const item = (id: string, extra: Partial<Item> = {}): Item => ({
  id, name: id, priceCents: 1, createdAt: 0, imageUri: `file:///docs/item-photos/${id}.jpg`, ...extra,
});
const state = (...items: Item[]): AppState => ({ ...initialState, items });
const none = () => {};

beforeEach(() => {
  mockFiles.clear();
  mockFailUpload = '';
});

it('uploads new photos and removes ones no longer used', async () => {
  mockFiles.set('u1/gone', OLD);
  mockFiles.set('u1/a', OLD);
  mockFiles.set('u2/other', OLD);
  expect(await syncPhotos('u1', state(item('a'), item('b')), none)).toBe(true);
  expect([...mockFiles.keys()].sort()).toEqual(['u1/a', 'u1/b', 'u2/other']);
});

it('downloads what this device lacks and never deletes it', async () => {
  mockFiles.set('u1/a', OLD);
  const got: string[] = [];
  const waiting = item('a', { imageUri: undefined, cloudPhoto: 'a' });
  const later = item('b', { imageUri: undefined, cloudPhoto: 'b' });
  expect(await syncPhotos('u1', state(waiting, later), (id) => got.push(id))).toBe(true);
  expect(got).toEqual(['a']);
  expect(mockFiles.has('u1/a')).toBe(true);
});

it('spares a photo another device just added, but erasing everything leaves nothing', async () => {
  mockFiles.set('u1/fresh', { mimetype: 'image/webp', created_at: new Date().toISOString() });
  await syncPhotos('u1', state(item('a')), none);
  expect(mockFiles.has('u1/fresh')).toBe(true);
  await syncPhotos('u1', initialState, none);
  expect(mockFiles.size).toBe(0);
});

it('carries on after one photo fails and asks to be tried again', async () => {
  mockFailUpload = 'a';
  expect(await syncPhotos('u1', state(item('a'), item('b')), none)).toBe(false);
  expect([...mockFiles.keys()]).toEqual(['u1/b']);
});

it('removes every photo of one user, past the first page', async () => {
  for (let i = 0; i < 250; i++) mockFiles.set(`u1/p${i}`, OLD);
  mockFiles.set('u2/keep', OLD);
  await removeAllPhotos('u1');
  expect([...mockFiles.keys()]).toEqual(['u2/keep']);
});
