import type { CatchLog } from '../types/fishing';

export interface ShareCatchData {
  species: string;
  weightLabel: string | null;
  lengthLabel: string | null;
  author: string;
  dateLabel: string;
  spotLabel: string | null;
  baitOrLure: string;
}

export function buildShareCatchData(
  item: CatchLog,
  spotName: string,
  includeSpot: boolean
): ShareCatchData {
  return {
    species: item.species,
    weightLabel: item.weightKg ? `${item.weightKg.toLocaleString('es-ES', { maximumFractionDigits: 2 })} kg` : null,
    lengthLabel: item.lengthCm ? `${item.lengthCm} cm` : null,
    author: item.author,
    dateLabel: new Intl.DateTimeFormat('es-ES', {
      day: 'numeric', month: 'long', year: 'numeric',
    }).format(new Date(`${item.caughtAt.slice(0, 10)}T12:00:00`)),
    spotLabel: includeSpot ? spotName : null,
    baitOrLure: item.baitOrLure,
  };
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = url;
  });
}

export async function createShareCatchImage(
  data: ShareCatchData,
  photoUrl?: string
): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('No se pudo generar la imagen.');

  const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
  gradient.addColorStop(0, '#082f49');
  gradient.addColorStop(1, '#020617');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  if (photoUrl) {
    try {
      const image = await loadImage(photoUrl);
      const scale = Math.max(canvas.width / image.width, 820 / image.height);
      const width = image.width * scale;
      const height = image.height * scale;
      ctx.drawImage(image, (canvas.width - width) / 2, (820 - height) / 2, width, height);
    } catch {
      // La tarjeta sigue siendo válida sin foto si la URL firmada falla.
    }
  } else {
    ctx.fillStyle = '#0ea5e9';
    ctx.font = 'bold 220px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('~', canvas.width / 2, 470);
  }

  ctx.fillStyle = 'rgba(2, 6, 23, 0.88)';
  ctx.fillRect(0, 820, canvas.width, 530);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 42px system-ui, sans-serif';
  ctx.fillText('MAREA & CAÑA', 72, 900);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 92px system-ui, sans-serif';
  ctx.fillText(data.species, 72, 1010, 936);

  const details = [data.weightLabel, data.lengthLabel].filter(Boolean).join(' · ');
  ctx.font = 'bold 58px system-ui, sans-serif';
  ctx.fillStyle = '#7dd3fc';
  if (details) ctx.fillText(details, 72, 1090, 936);

  ctx.font = '42px system-ui, sans-serif';
  ctx.fillStyle = '#cbd5e1';
  ctx.fillText(`por ${data.author} · ${data.dateLabel}`, 72, 1165, 936);
  if (data.spotLabel) ctx.fillText(data.spotLabel, 72, 1230, 936);
  else if (data.baitOrLure) ctx.fillText(data.baitOrLure, 72, 1230, 936);

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error('No se pudo generar la imagen.')), 'image/png');
  });
}

export async function shareCatchImage(blob: Blob, data: ShareCatchData): Promise<'shared' | 'downloaded'> {
  const file = new File([blob], `captura-${data.species.toLowerCase().replace(/\s+/g, '-')}.png`, { type: 'image/png' });
  const nav = navigator as Navigator & {
    canShare?: (data: ShareData) => boolean;
  };
  if (nav.share && nav.canShare?.({ files: [file] })) {
    await nav.share({
      files: [file],
      title: `Captura de ${data.species}`,
      text: `${data.species}${data.weightLabel ? ` · ${data.weightLabel}` : ''}`,
    });
    return 'shared';
  }
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = file.name;
  link.click();
  URL.revokeObjectURL(url);
  return 'downloaded';
}
