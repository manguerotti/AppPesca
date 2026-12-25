import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthModal } from './AuthModal';

const authMocks = vi.hoisted(() => ({
  signInWithPassword: vi.fn(),
  signUp: vi.fn(),
}));

vi.mock('../../lib/supabase', () => ({
  supabase: { auth: authMocks },
}));

describe('AuthModal', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    authMocks.signInWithPassword.mockResolvedValue({ error: null });
    authMocks.signUp.mockResolvedValue({ error: null });
  });

  it('signs in with a normalized internal email and closes', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<AuthModal onClose={onClose} />);

    await user.type(screen.getByPlaceholderText('Usuario'), '  Álberto Pérez! ');
    await user.type(screen.getByPlaceholderText('Contraseña'), 'secreto');
    await user.click(screen.getByRole('button', { name: 'Mostrar contraseña' }));
    expect(screen.getByPlaceholderText('Contraseña')).toHaveAttribute('type', 'text');
    await user.click(screen.getByRole('button', { name: 'Ocultar contraseña' }));
    await user.click(screen.getAllByRole('button', { name: 'Entrar' })[1]);

    expect(authMocks.signInWithPassword).toHaveBeenCalledWith({
      email: 'alberto_perez@local.apppesca',
      password: 'secreto',
    });
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('shows the sign-in error without closing', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    authMocks.signInWithPassword.mockResolvedValue({ error: new Error('Credenciales no válidas') });
    render(<AuthModal onClose={onClose} />);

    await user.type(screen.getByPlaceholderText('Usuario'), 'alberto');
    await user.type(screen.getByPlaceholderText('Contraseña'), 'secreto');
    await user.click(screen.getAllByRole('button', { name: 'Entrar' })[1]);

    expect(await screen.findByText('Credenciales no válidas')).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('creates an account and shows the success message', async () => {
    const user = userEvent.setup();
    render(<AuthModal onClose={vi.fn()} />);

    await user.click(screen.getAllByRole('button', { name: 'Crear cuenta' })[0]);
    await user.type(screen.getByPlaceholderText('Usuario'), 'Alberto');
    await user.type(screen.getByPlaceholderText('Contraseña'), 'secreto');
    await user.click(screen.getAllByRole('button', { name: 'Crear cuenta' })[1]);

    expect(authMocks.signUp).toHaveBeenCalledWith({
      email: 'alberto@local.apppesca',
      password: 'secreto',
      options: { data: { username: 'alberto' } },
    });
    expect(await screen.findByText(/Cuenta creada/)).toBeInTheDocument();
  });

  it('shows sign-up errors and validates short passwords', async () => {
    const user = userEvent.setup();
    authMocks.signUp.mockResolvedValue({ error: new Error('El usuario ya existe') });
    render(<AuthModal onClose={vi.fn()} />);

    await user.click(screen.getAllByRole('button', { name: 'Crear cuenta' })[0]);
    await user.type(screen.getByPlaceholderText('Usuario'), 'alberto');
    await user.type(screen.getByPlaceholderText('Contraseña'), '12345');
    await user.click(screen.getAllByRole('button', { name: 'Crear cuenta' })[1]);
    expect(authMocks.signUp).not.toHaveBeenCalled();

    await user.type(screen.getByPlaceholderText('Contraseña'), '6');
    await user.click(screen.getAllByRole('button', { name: 'Crear cuenta' })[1]);
    expect(await screen.findByText('El usuario ya existe')).toBeInTheDocument();
  });
});
