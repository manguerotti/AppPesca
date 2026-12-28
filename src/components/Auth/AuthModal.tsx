import { useState } from 'react';
import { Eye, EyeOff, X } from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface AuthModalProps {
  onClose: () => void;
}

const AUTH_DOMAIN = 'local.apppesca';

function normalizeUsername(username: string): string {
  return username
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9_-]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '');
}

function usernameToInternalEmail(username: string): string {
  return `${normalizeUsername(username)}@${AUTH_DOMAIN}`;
}

export function AuthModal({ onClose }: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(null);

    const normalizedUsername = normalizeUsername(username);

    if (!normalizedUsername || password.length < 6) {
      setError('Introduce un usuario válido y una contraseña de al menos 6 caracteres.');
      setLoading(false);
      return;
    }

    const internalEmail = usernameToInternalEmail(normalizedUsername);

    if (mode === 'login') {
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: internalEmail,
        password,
      });

      if (signInError) {
        setError(signInError.message);
      } else {
        onClose();
      }
    } else {
      const { data: inviteOk, error: inviteError } = await supabase.rpc('reserve_invite_code', { candidate: inviteCode.trim() });
      if (inviteError || !inviteOk) {
        setError('Código de invitación no válido. Pídeselo a quien te pasó la app.');
        setLoading(false);
        return;
      }
      const { error: signUpError } = await supabase.auth.signUp({
        email: internalEmail,
        password,
        options: {
          data: {
            username: normalizedUsername,
          },
        },
      });

      if (signUpError) {
        await supabase.rpc('release_invite_code', { candidate: inviteCode.trim() });
        setError(signUpError.message);
      } else {
        await supabase.rpc('consume_invite_code', { candidate: inviteCode.trim() });
        setSuccess('Cuenta creada. Ya puedes entrar con este usuario y contraseña.');
      }
    }

    setLoading(false);
  };

  return (
    <div className="fixed inset-0 z-[2000] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm space-y-4 rounded-2xl border border-slate-800 bg-slate-900 p-5 text-sm"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-white">
            {mode === 'login' ? 'Iniciar sesión' : 'Crear cuenta'}
          </h2>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-white">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-950 p-1">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError(null);
              setSuccess(null);
            }}
            className={`rounded-lg px-3 py-2 font-medium ${
              mode === 'login' ? 'bg-sky-500 text-slate-950' : 'text-slate-400'
            }`}
          >
            Entrar
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('signup');
              setError(null);
              setSuccess(null);
            }}
            className={`rounded-lg px-3 py-2 font-medium ${
              mode === 'signup' ? 'bg-sky-500 text-slate-950' : 'text-slate-400'
            }`}
          >
            Crear cuenta
          </button>
        </div>

        <input
          type="text"
          required
          autoComplete="username"
          placeholder="Usuario"
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          className="w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-2.5 text-white outline-none focus:border-sky-500"
        />

        <div className="relative">
          <input
            type={showPassword ? 'text' : 'password'}
            required
            minLength={6}
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            placeholder="Contraseña"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-2.5 pr-10 text-white outline-none focus:border-sky-500"
          />
          <button
            type="button"
            onClick={() => setShowPassword((visible) => !visible)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
            aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>

        {mode === 'signup' && (
          <input type="text" required placeholder="Código de invitación" value={inviteCode} onChange={(event) => setInviteCode(event.target.value)} className="w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-2.5 text-white outline-none focus:border-sky-500" />
        )}

        {error && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-rose-200">
            {error}
          </div>
        )}

        {success && (
          <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-emerald-200">
            {success}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-xl bg-sky-500 py-2.5 font-semibold text-slate-950 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading
            ? 'Procesando...'
            : mode === 'login'
              ? 'Entrar'
              : 'Crear cuenta'}
        </button>
      </form>
    </div>
  );
}
