import type { CatchLog, Spot } from '../types/fishing';

export function getSpotCatchCount(catches: CatchLog[], spotId: string): number {
  return catches.filter((item) => item.spotId === spotId).length;
}

export function getNextSelectedSpotId(
  spots: Spot[],
  deletedSpotId: string,
  selectedSpotId: string,
): string {
  if (selectedSpotId !== deletedSpotId) return selectedSpotId;
  return spots.find((spot) => spot.id !== deletedSpotId)?.id ?? '';
}

export function getSpotDeletionBlockMessage(catchCount: number): string {
  const noun = catchCount === 1 ? 'captura asociada' : 'capturas asociadas';
  return `No se puede borrar este spot porque tiene ${catchCount} ${noun}. Borra o reasigna esas capturas antes de eliminar el spot.`;
}
