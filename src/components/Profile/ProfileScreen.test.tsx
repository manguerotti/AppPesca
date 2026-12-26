import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ProfileScreen } from './ProfileScreen';

describe('ProfileScreen', () => {
  it('saves display name', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(
      <ProfileScreen
        profile={{ userId: 'u1', displayName: 'Anónimo', avatarPath: null }}
        loading={false}
        error=""
        onSave={onSave}
      />
    );
    await user.type(screen.getByPlaceholderText(/Alberto/), 'Alberto');
    await user.click(screen.getByRole('button', { name: 'Guardar perfil' }));
    expect(onSave).toHaveBeenCalledWith('Alberto', undefined, false);
    expect(await screen.findByText('Perfil guardado.')).toBeInTheDocument();
  });

  it('shows migration error', () => {
    render(<ProfileScreen profile={null} loading={false} error="Migración pendiente" onSave={vi.fn()} />);
    expect(screen.getByRole('alert')).toHaveTextContent('Migración pendiente');
  });
});
