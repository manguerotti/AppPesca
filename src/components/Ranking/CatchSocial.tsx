import { useEffect, useState } from 'react';
import { Loader2, MessageCircle, Send, Trash2 } from 'lucide-react';
import { supabase } from '../../lib/supabase';

const EMOJIS = ['🎣','🔥','👏','😮'];
interface Reaction { catch_id: string; user_id: string; emoji: string }
interface Comment { id: string; catch_id: string; user_id: string; author_name: string; body: string; created_at: string }

export function CatchSocial({ catchId, currentUserId, currentDisplayName }: { catchId: string; currentUserId: string; currentDisplayName: string }) {
  const [reactions, setReactions] = useState<Reaction[]>([]);
  const [comments, setComments] = useState<Comment[]>();
  const [commentCount, setCommentCount] = useState<number>();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => { supabase.from('catch_comments').select('id', { count: 'exact', head: true }).eq('catch_id', catchId).then(({ count }) => setCommentCount(count ?? 0)); supabase.from('catch_reactions').select('catch_id,user_id,emoji').eq('catch_id', catchId).then(({ data }) => setReactions((data ?? []) as Reaction[])); }, [catchId]);

  const toggleReaction = async (emoji: string) => {
    const mine = reactions.some((r) => r.user_id === currentUserId && r.emoji === emoji);
    if (mine) { setReactions((prev) => prev.filter((r) => !(r.user_id === currentUserId && r.emoji === emoji))); await supabase.from('catch_reactions').delete().eq('catch_id', catchId).eq('user_id', currentUserId).eq('emoji', emoji); }
    else { setReactions((prev) => [...prev, { catch_id: catchId, user_id: currentUserId, emoji }]); await supabase.from('catch_reactions').insert({ catch_id: catchId, user_id: currentUserId, emoji }); }
  };
  const loadComments = async () => { const { data, error: e } = await supabase.from('catch_comments').select('id,catch_id,user_id,author_name,body,created_at').eq('catch_id', catchId).order('created_at'); if (e) setError('No se pudieron cargar los comentarios.'); else setComments((data ?? []) as Comment[]); };
  const toggleComments = async () => { setOpen((v) => !v); if (!comments) await loadComments(); };
  const addComment = async () => { const body = text.trim(); if (!body) return; setBusy(true); const { data, error: e } = await supabase.from('catch_comments').insert({ catch_id: catchId, user_id: currentUserId, author_name: currentDisplayName || 'Anónimo', body }).select().single(); if (e) setError('No se pudo comentar.'); else { setComments((prev) => [...(prev ?? []), data as Comment]); setCommentCount((count) => (count ?? 0) + 1); setText(''); } setBusy(false); };
  const deleteComment = async (id: string) => { setComments((prev) => prev?.filter((c) => c.id !== id)); setCommentCount((count) => Math.max(0, (count ?? 1) - 1)); await supabase.from('catch_comments').delete().eq('id', id).eq('user_id', currentUserId); };

  return <div className="border-t border-slate-800 px-3 py-2">
    <div className="flex items-center gap-1.5">
      {EMOJIS.map((emoji) => { const count = reactions.filter((r) => r.emoji === emoji).length; const mine = reactions.some((r) => r.user_id === currentUserId && r.emoji === emoji); return <button key={emoji} type="button" aria-label={`Reaccionar ${emoji}`} onClick={() => void toggleReaction(emoji)} className={`rounded-full px-2 py-1 text-sm ${mine ? 'bg-sky-500/25 ring-1 ring-sky-400' : 'bg-slate-800'}`}>{emoji}{count > 0 && <span className="ml-1 text-xs text-slate-300">{count}</span>}</button>; })}
      <button type="button" onClick={() => void toggleComments()} className="ml-auto flex items-center gap-1 rounded-full bg-slate-800 px-2.5 py-1 text-xs font-semibold text-slate-300"><MessageCircle className="h-3.5 w-3.5" />Comentarios ({commentCount ?? comments?.length ?? 0})</button>
    </div>
    {open && <div className="mt-3 space-y-2">
      {!comments ? <p className="flex items-center gap-2 text-xs text-slate-400"><Loader2 className="h-4 w-4 animate-spin" />Cargando comentarios...</p>
      : comments.length === 0 ? <p className="text-xs text-slate-500">Sin comentarios todavía.</p>
      : comments.map((comment) => <div key={comment.id} className="rounded-xl bg-slate-800/60 px-3 py-2"><p className="text-xs"><span className="font-semibold text-white">{comment.author_name}</span> <span className="text-slate-500">· {new Date(comment.created_at).toLocaleDateString('es-ES')}</span>{comment.user_id === currentUserId && <button type="button" aria-label="Borrar comentario" onClick={() => void deleteComment(comment.id)} className="float-right text-slate-500 hover:text-rose-400"><Trash2 className="h-3.5 w-3.5" /></button>}</p><p className="mt-0.5 text-sm text-slate-200">{comment.body}</p></div>)}
      {error && <p role="alert" className="text-xs text-rose-400">{error}</p>}
      <div className="flex gap-2"><input value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') void addComment(); }} maxLength={500} placeholder="Escribe un comentario..." className="min-w-0 flex-1 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white" /><button type="button" disabled={busy || !text.trim()} onClick={() => void addComment()} aria-label="Enviar comentario" className="rounded-xl bg-sky-500 px-3 text-slate-950 disabled:opacity-40"><Send className="h-4 w-4" /></button></div>
    </div>}
  </div>;
}
