import { deletePhotos, photoDirUri, savePhoto, sweepUnusedPhotos } from '../photoStore';
import { initialState } from '../reducer';
import type { AppState } from '../types';

// In-memory stand-in for expo-file-system (native module is not available in Jest).
jest.mock('expo-file-system', () => {
  const files = new Map<string, string>();
  const dirs = new Set<string>();
  const join = (parts: unknown[]) =>
    parts
      .map((p) => (typeof p === 'string' ? p : (p as { uri: string }).uri))
      .map((p, i) => (i === 0 ? p.replace(/\/+$/, '') : p.replace(/^\/+|\/+$/g, '')))
      .join('/');
  class File {
    uri: string;
    constructor(...parts: unknown[]) {
      this.uri = join(parts);
    }
    get name() {
      return this.uri.slice(this.uri.lastIndexOf('/') + 1);
    }
    get exists() {
      return files.has(this.uri);
    }
    delete() {
      if (!files.delete(this.uri)) throw new Error('missing');
    }
    async copy(dest: File) {
      const data = files.get(this.uri);
      if (data === undefined) throw new Error('source missing');
      if (files.has(dest.uri)) throw new Error('exists');
      files.set(dest.uri, data);
    }
  }
  class Directory {
    uri: string;
    constructor(...parts: unknown[]) {
      this.uri = join(parts) + '/';
    }
    get exists() {
      return dirs.has(this.uri);
    }
    create() {
      dirs.add(this.uri);
    }
    list() {
      return [...files.keys()]
        .filter((k) => k.startsWith(this.uri) && !k.slice(this.uri.length).includes('/'))
        .map((k) => new File(k));
    }
  }
  return { File, Directory, Paths: { document: new Directory('file:///docs') }, __files: files };
});

const files: Map<string, string> = jest.requireMock('expo-file-system').__files;
const DIR = 'file:///docs/item-photos/';

beforeEach(() => files.clear());

it('copies a picked photo into the app folder', async () => {
  files.set('file:///cache/ImagePicker/IMG.jpg', 'pixels');
  const uri = await savePhoto('file:///cache/ImagePicker/IMG.jpg', 'item1');
  expect(uri).toBe(`${DIR}item1.jpg`);
  expect(photoDirUri()).toBe(DIR);
  expect(files.get(uri)).toBe('pixels');
  // The original can disappear; our copy stays.
  files.delete('file:///cache/ImagePicker/IMG.jpg');
  expect(files.has(uri)).toBe(true);
});

it('falls back to the original uri if copying fails', async () => {
  expect(await savePhoto('file:///gone.jpg', 'x')).toBe('file:///gone.jpg');
});

it('deletes owned photos and ignores missing ones', () => {
  files.set(`${DIR}a.jpg`, '1');
  deletePhotos(['a.jpg', 'nope.jpg']);
  expect(files.has(`${DIR}a.jpg`)).toBe(false);
});

it('sweeps files no item or purchase uses', async () => {
  files.set(`${DIR}keep.jpg`, '1');
  files.set(`${DIR}bought.jpg`, '1');
  files.set(`${DIR}orphan.jpg`, '1');
  const state: AppState = {
    ...initialState,
    items: [{ id: 'k', name: 'k', priceCents: 1, imageUri: `${DIR}keep.jpg`, createdAt: 0 }],
    purchases: [{ at: 0, item: { id: 'b', name: 'b', priceCents: 1, imageUri: `${DIR}bought.jpg`, createdAt: 0 } }],
  };
  const { Directory, Paths } = jest.requireMock('expo-file-system');
  new Directory(Paths.document, 'item-photos').create();
  sweepUnusedPhotos(state);
  expect([...files.keys()].sort()).toEqual([`${DIR}bought.jpg`, `${DIR}keep.jpg`]);
});
