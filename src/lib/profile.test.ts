import { describe, expect, it } from 'vitest';
import { getAvatarPath, profileRowToProfile, validateAvatar } from './profile';

describe('profile helpers', () => {
  it('maps profile rows with a default name', () => {
    expect(profileRowToProfile({ user_id: 'u1', display_name: ' ', avatar_path: null })).toEqual({
      userId: 'u1', displayName: 'Anónimo', avatarPath: null,
    });
  });

  it('builds avatar paths from mime type', () => {
    const file = new File(['x'], 'avatar.png', { type: 'image/png' });
    expect(getAvatarPath('u1', file, 'abc')).toBe('u1/avatar-abc.png');
  });

  it('validates avatar type and size', () => {
    expect(validateAvatar(new File(['x'], 'a.txt', { type: 'text/plain' }))).toMatch(/JPEG/);
    expect(validateAvatar(new File(['x'], 'a.jpg', { type: 'image/jpeg' }))).toBeNull();
  });
});
