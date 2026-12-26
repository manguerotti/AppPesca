import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { CatchLog } from '../../types/fishing';
import { ShareCatchModal } from './ShareCatchModal';

const item: CatchLog = {
  id: 'catch-1', spotId: 'samil', author: 'Alberto', species: 'Lubina', weightKg: 1.5,
  baitOrLure: 'Minnow', caughtAt: '2026-04-11', createdAt: '2026-04-11T10:00:00.000Z',
  conditions: { tideState: 'rising', waveHeight: 0.8, wavePeriod: 9, windSpeed: 10, windDirection: 90, pressure: 1015 },
};

describe('ShareCatchModal', () => {
  it('previews without spot and can include it explicitly', async () => {
    const user = userEvent.setup();
    render(<ShareCatchModal item={item} spotName="Samil" onClose={vi.fn()} />);
    expect(screen.getByText('Lubina')).toBeInTheDocument();
    expect(screen.queryByText('Samil')).not.toBeInTheDocument();
    await user.click(screen.getByLabelText(/Incluir el nombre del spot/));
    expect(screen.getByText('Samil')).toBeInTheDocument();
  });
});
