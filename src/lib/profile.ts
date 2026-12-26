export interface UserProfile {
  userId: string;
  displayName: string;
  avatarPath: string | null;
  avatarUrl?: string | null;
}

export interface ProfileRow {
  user_id: string;
  display_name: string | null;
  avatar_path: string | null;
}

export function profileRowToProfile(row: ProfileRow): UserProfile {
  return {
    userId: row.user_id,
    displayName: row.display_name?.trim() || 'Anónimo',
    avatarPath: row.avatar_path,
  };
}

export function getAvatarPath(userId: string, file: File, uniqueId: string): string {
  const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
  return `${userId}/avatar-${uniqueId}.${ext}`;
}

export function validateAvatar(file: File): string | null {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    return 'La foto debe ser JPEG, PNG o WebP.';
  }
  if (file.size > 5 * 1024 * 1024) return 'La foto no puede superar 5 MB.';
  return null;
}
