import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ForecastDaySelector } from './ForecastDaySelector';

const days = ['2026-04-10', '2026-04-11', '2026-04-12'];

describe('ForecastDaySelector', () => {
  it('marks the selected date and only offers available forecast dates', () => {
    render(
      <ForecastDaySelector
        days={days}
        selectedDayKey="2026-04-11"
        onSelectDay={() => undefined}
      />
    );

    expect(screen.getAllByRole('button')).toHaveLength(3);
    expect(screen.getByRole('button', { name: 'Seleccionar día 2026-04-11' })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
  });

  it('reports the chosen forecast date', async () => {
    const user = userEvent.setup();
    const onSelectDay = vi.fn();
    render(
      <ForecastDaySelector
        days={days}
        selectedDayKey="2026-04-10"
        onSelectDay={onSelectDay}
      />
    );

    await user.click(screen.getByRole('button', { name: 'Seleccionar día 2026-04-12' }));

    expect(onSelectDay).toHaveBeenCalledWith('2026-04-12');
  });
});
