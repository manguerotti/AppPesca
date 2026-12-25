import { describe, expect, it } from 'vitest';
import { getCatchPhotoPath } from './catch-photo';

describe('getCatchPhotoPath', () => {
  it('builds a unique path from the mime type instead of the gallery file name', () => {
    expect(
      getCatchPhotoPath('user-1', 'catch-1', { type: 'image/jpeg' }, 'unique-1')
    ).toBe('user-1/catch-1-unique-1.jpg');
    expect(
      getCatchPhotoPath('user-1', 'catch-1', { type: 'image/png' }, 'unique-2')
    ).toBe('user-1/catch-1-unique-2.png');
    expect(
      getCatchPhotoPath('user-1', 'catch-1', { type: 'image/webp' }, 'unique-3')
    ).toBe('user-1/catch-1-unique-3.webp');
  });
});
