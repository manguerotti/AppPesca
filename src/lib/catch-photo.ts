const PHOTO_EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

export function getCatchPhotoPath(
  userId: string,
  catchId: string,
  photo: Pick<File, 'type'>,
  uniqueId: string = crypto.randomUUID()
): string {
  const extension = PHOTO_EXTENSIONS[photo.type] ?? 'jpg';
  return `${userId}/${catchId}-${uniqueId}.${extension}`;
}
