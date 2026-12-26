import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { BottomNav } from './BottomNav';

describe('BottomNav', () => {
  it('marks the active tab and reports tab changes', async () => {
    const user = userEvent.setup();
    const onChangeTab = vi.fn();
    render(<BottomNav activeTab="map" onChangeTab={onChangeTab} />);

    expect(screen.getByRole('navigation', { name: 'Navegación principal' })).toHaveClass('rounded-full');
    expect(screen.getByRole('button', { name: 'Mapa' })).toHaveClass('text-white');
    expect(screen.getByTestId('bottom-nav-indicator')).toHaveStyle({ transform: 'translateX(calc(100% + 4px))' });
    expect(screen.getByRole('button', { name: 'Hoy' })).toHaveClass('text-slate-400');

    await user.click(screen.getByRole('button', { name: 'Capturas' }));
    expect(onChangeTab).toHaveBeenCalledWith('catches');

    await user.click(screen.getByRole('button', { name: 'Hoy' }));
    expect(onChangeTab).toHaveBeenCalledWith('dashboard');
  });
});
