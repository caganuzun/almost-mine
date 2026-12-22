import { ImageManipulator } from 'expo-image-manipulator';

import { shrinkPhoto } from '../shrinkPhoto';

jest.mock('expo-image-manipulator', () => ({
  SaveFormat: { WEBP: 'webp', JPEG: 'jpeg' },
  ImageManipulator: { manipulate: jest.fn() },
}));

const context = { renderAsync: jest.fn(), release: jest.fn() };
const image = { saveAsync: jest.fn(), release: jest.fn() };

beforeEach(() => {
  jest.resetAllMocks();
  (ImageManipulator.manipulate as jest.Mock).mockReturnValue(context);
  context.renderAsync.mockResolvedValue(image);
});

it('falls back to JPEG where WebP can not be written, without decoding the photo twice', async () => {
  image.saveAsync.mockRejectedValueOnce(new Error('no webp')).mockResolvedValueOnce({ uri: 'file:///cache/a.jpg' });
  expect(await shrinkPhoto('file:///a.jpg')).toEqual({ uri: 'file:///cache/a.jpg', type: 'image/jpeg' });
  expect(context.renderAsync).toHaveBeenCalledTimes(1);
  expect(image.release).toHaveBeenCalledTimes(1);
  expect(context.release).toHaveBeenCalledTimes(1);
});

it('frees memory and does not retry when the photo can not be read', async () => {
  context.renderAsync.mockRejectedValue(new Error('broken file'));
  await expect(shrinkPhoto('file:///broken.jpg')).rejects.toThrow('broken file');
  expect(context.renderAsync).toHaveBeenCalledTimes(1);
  expect(context.release).toHaveBeenCalledTimes(1);
});
