import { useCallback, useEffect, useState } from 'react'
import type { SupabaseClient } from '@supabase/supabase-js';

/**
 * Standalone moderator dashboard for the Cineverse community chat.
 *   <ModerationPanel supabase={supabase} />
 * Renders nothing for non-moderators. Real authorization is enforced by the
 * database (community_mod_* functions + RLS); this UI is only a convenience.
 */
type Row = Record<string, any>;
type Tab = 'reports' | 'review' | 'users' | 'logs';

const isForever = (v: any) => v === 'infinity' || (v && new Date(v).getFullYear() > 9000);

export default function ModerationPanel({ supabase }: { supabase: SupabaseClient }) {
  const [isMod, setIsMod] = useState<boolean | null>(null);
  const [tab, setTab] = useState<Tab>('reports');
  const [rows, setRows] = useState<Row[]>([]);
  const [names, setNames] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    supabase.rpc('community_am_i_moderator').then(({ data }) => setIsMod(!!data));
  }, [supabase]);

  const load = useCallback(async () => {
    setErr(null);
    let data: Row[] = [];
    if (tab === 'reports') {
      const r = await supabase.from('community_message_reports')
        .select('*, message:community_messages(id, content, user_id, room_id)')
        .eq('status', 'pending').order('created_at', { ascending: false }).limit(100);
      if (r.error) return setErr(r.error.message);
      data = (r.data ?? []).map((x: Row) => ({ ...x, target: x.message?.user_id }));
    } else if (tab === 'review') {
      const r = await supabase.from('community_moderation_logs').select('*')
        .eq('metadata->>source', 'bot_review').eq('metadata->>review_status', 'open')
        .order('created_at', { ascending: false }).limit(100);
      if (r.error) return setErr(r.error.message);
      data = (r.data ?? []).map((x: Row) => ({ ...x, target: x.target_user_id }));
    } else if (tab === 'users') {
      const r = await supabase.from('community_user_mutes').select('*')
        .gt('muted_until', new Date().toISOString()).order('created_at', { ascending: false }).limit(200);
      if (r.error) return setErr(r.error.message);
      data = (r.data ?? []).map((x: Row) => ({ ...x, target: x.user_id }));
    } else {
      const r = await supabase.from('community_moderation_logs').select('*')
        .order('created_at', { ascending: false }).limit(100);
      if (r.error) return setErr(r.error.message);
      data = (r.data ?? []).map((x: Row) => ({ ...x, target: x.target_user_id }));
    }
    const ids = Array.from(new Set(data.flatMap((d) => [d.target, d.reporter_id, d.moderator_id, d.muted_by]).filter(Boolean)));
    if (ids.length) {
      const p = await supabase.from('profiles').select('id, username, name').in('id', ids);
      setNames(Object.fromEntries((p.data ?? []).map((x: Row) => [x.id, x.username || x.name])));
    }
    setRows(data);
  }, [supabase, tab]);

  useEffect(() => { if (isMod) load(); }, [isMod, load]);

  const run = async (fn: string, args: Row) => {
    setBusy(true); setErr(null);
    const { error } = await supabase.rpc(fn, args);
    setBusy(false);
    if (error) setErr(error.message); else load();
  };
  const who = (id?: string | null) => (id ? names[id] || id.slice(0, 8) : 'Cineverse Bot');

  if (!isMod) return null;

  const btn = 'px-2 py-1 rounded bg-white/10 hover:bg-white/20 text-xs disabled:opacity-50';
  const userButtons = (uid: string, reason: string) => (
    <>
      <button disabled={busy} className={btn} onClick={() => run('community_mod_warn', { p_user: uid, p_reason: reason || 'Rule violation', p_severity: 'low' })}>Warn</button>
      <button disabled={busy} className={btn} onClick={() => run('community_mod_mute', { p_user: uid, p_minutes: 60, p_reason: reason })}>Mute 1h</button>
      <button disabled={busy} className={btn} onClick={() => run('community_mod_mute', { p_user: uid, p_minutes: 1440, p_reason: reason })}>Mute 24h</button>
      <button disabled={busy} className={btn} onClick={() => run('community_mod_ban', { p_user: uid, p_reason: reason })}>Ban</button>
    </>
  );

  return (
    <div className="max-w-4xl mx-auto p-4 text-sm text-gray-200">
      <div className="flex items-center gap-2 mb-4 flex-wrap">
        <h2 className="text-lg font-semibold mr-4">Moderation</h2>
        {([['reports', 'Reports'], ['review', 'Bot review'], ['users', 'Muted / banned'], ['logs', 'Logs']] as [Tab, string][]).map(([t, label]) => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-3 py-1 rounded ${tab === t ? 'bg-red-600 text-white' : 'bg-white/10'}`}>{label}</button>
        ))}
        <button onClick={load} className={`${btn} ml-auto`}>Refresh</button>
      </div>
      {err && <div className="mb-3 p-2 rounded bg-red-900/40 text-red-200">{err}</div>}
      {rows.length === 0 && <div className="opacity-60">Nothing here.</div>}

      <div className="space-y-2">
        {tab === 'reports' && rows.map((r) => (
          <div key={r.id} className="p-3 rounded bg-white/5 space-y-2">
            <div>
              <b>{who(r.target)}</b> reported by {who(r.reporter_id)}
              <span className="opacity-50"> · {new Date(r.created_at).toLocaleString()}</span>
            </div>
            {r.message && <div className="p-2 rounded bg-black/30 italic">“{r.message.content}”</div>}
            <div className="opacity-80">Reason: {r.reason}</div>
            <div className="flex flex-wrap gap-2">
              {r.target && userButtons(r.target, r.reason)}
              {r.message && <button disabled={busy} className={btn} onClick={() => run('community_mod_delete_message', { p_message_id: r.message.id })}>Delete message</button>}
              <button disabled={busy} className={btn} onClick={() => run('community_mod_review_report', { p_report: r.id, p_status: 'actioned' })}>Mark actioned</button>
              <button disabled={busy} className={btn} onClick={() => run('community_mod_review_report', { p_report: r.id, p_status: 'dismissed' })}>Dismiss</button>
            </div>
          </div>
        ))}

        {tab === 'review' && rows.map((r) => (
          <div key={r.id} className="p-3 rounded bg-white/5 space-y-2">
            <div><b>{who(r.target)}</b> <span className="opacity-50">· {new Date(r.created_at).toLocaleString()}</span></div>
            <div className="opacity-80">{r.reason}</div>
            <div className="flex flex-wrap gap-2">
              {r.target && userButtons(r.target, r.reason)}
              <button disabled={busy} className={btn} onClick={() => run('community_mod_resolve_flag', { p_log: r.id })}>Resolve</button>
            </div>
          </div>
        ))}

        {tab === 'users' && rows.map((r) => (
          <div key={r.id} className="p-3 rounded bg-white/5 flex items-center gap-3">
            <b>{who(r.user_id)}</b>
            <span className="opacity-70">
              {isForever(r.muted_until) ? 'banned' : `muted until ${new Date(r.muted_until).toLocaleString()}`} · {r.reason}
            </span>
            <button disabled={busy} className={`${btn} ml-auto`} onClick={() => run('community_mod_unmute', { p_user: r.user_id })}>
              {isForever(r.muted_until) ? 'Unban' : 'Unmute'}
            </button>
          </div>
        ))}

        {tab === 'logs' && rows.map((r) => (
          <div key={r.id} className="p-2 rounded bg-white/5 flex gap-3">
            <span className="opacity-50 w-40 shrink-0">{new Date(r.created_at).toLocaleString()}</span>
            <span>
              <b>{who(r.moderator_id)}</b> → {who(r.target)} · {r.action} · <span className="opacity-80">{r.reason}</span>
              {r.metadata?.excerpt && <i className="opacity-60"> · “{r.metadata.excerpt}”</i>}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
