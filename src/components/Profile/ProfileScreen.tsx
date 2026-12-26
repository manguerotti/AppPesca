import { useEffect, useState } from 'react';
import { Camera, Loader2, Trash2, UserRound } from 'lucide-react';
import type { UserProfile } from '../../lib/profile';
import { validateAvatar } from '../../lib/profile';

interface ProfileScreenProps {
  profile: UserProfile | null;
  loading: boolean;
  error: string;
  onSave: (displayName: string, avatar?: File, removeAvatar?: boolean) => Promise<void>;
}

export function ProfileScreen({ profile, loading, error, onSave }: ProfileScreenProps) {
  const [displayName, setDisplayName] = useState('');
  const [avatar, setAvatar] = useState<File>();
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [removeAvatar, setRemoveAvatar] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setDisplayName(profile?.displayName === 'Anónimo' ? '' : profile?.displayName ?? '');
    setPreviewUrl(profile?.avatarUrl ?? null);
    setRemoveAvatar(false);
    setAvatar(undefined);
  }, [profile]);

  useEffect(() => () => {
    if (previewUrl?.startsWith('blob:')) URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  const handleAvatar = (file?: File) => {
    setFormError('');
    setSaved(false);
    if (!file) return;
    const validation = validateAvatar(file);
    if (validation) return setFormError(validation);
    setAvatar(file);
    setRemoveAvatar(false);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setFormError('');
    setSaved(false);
    if (!displayName.trim()) return setFormError('El nombre visible es obligatorio.');
    setSaving(true);
    try {
      await onSave(displayName.trim(), avatar, removeAvatar);
      setSaved(true);
    } catch (saveError) {
      setFormError(saveError instanceof Error ? saveError.message : 'No se pudo guardar el perfil.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 rounded-2xl border border-slate-800 bg-slate-900 p-8 text-sm text-slate-400">
        <Loader2 className="h-5 w-5 animate-spin" /> Cargando perfil...
      </div>
    );
  }

  return (
    <section className="space-y-4">
      <header>
        <h1 className="flex items-center gap-2 text-xl font-bold text-white">
          <UserRound className="h-6 w-6 text-sky-400" /> Mi perfil
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Este nombre y avatar se mostrarán en el ranking.
        </p>
      </header>

      <form onSubmit={handleSubmit} className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
        <div className="flex items-center gap-4">
          {previewUrl && !removeAvatar ? (
            <img src={previewUrl} alt="Avatar" className="h-20 w-20 rounded-full object-cover" />
          ) : (
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-slate-800 text-slate-500">
              <UserRound className="h-9 w-9" />
            </div>
          )}
          <div className="space-y-2">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-sky-500 px-3 py-2 text-sm font-semibold text-slate-950">
              <Camera className="h-4 w-4" />
              {previewUrl ? 'Sustituir foto' : 'Añadir foto'}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                aria-label="Foto de avatar"
                onChange={(event) => handleAvatar(event.target.files?.[0])}
              />
            </label>
            {previewUrl && !removeAvatar && (
              <button
                type="button"
                onClick={() => { setRemoveAvatar(true); setAvatar(undefined); }}
                className="flex items-center gap-1 text-sm text-rose-400"
              >
                <Trash2 className="h-4 w-4" /> Quitar foto
              </button>
            )}
          </div>
        </div>

        <label className="block text-xs text-slate-400">
          Nombre visible
          <input
            value={displayName}
            onChange={(event) => { setDisplayName(event.target.value); setSaved(false); }}
            placeholder="Ej. Alberto"
            maxLength={40}
            className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-white outline-none focus:border-sky-500"
          />
        </label>

        {(error || formError) && <p role="alert" className="text-sm text-rose-400">{formError || error}</p>}
        {saved && <p className="text-sm text-emerald-400">Perfil guardado.</p>}

        <button
          type="submit"
          disabled={saving}
          className="w-full rounded-xl bg-sky-500 py-2.5 font-semibold text-slate-950 disabled:opacity-60"
        >
          {saving ? 'Guardando...' : 'Guardar perfil'}
        </button>
      </form>
    </section>
  );
}
