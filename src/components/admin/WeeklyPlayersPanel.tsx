import { useCallback, useEffect, useRef, useState } from 'react';

interface PlayerRow {
  id: string;
  name: string;
  points: number;
  reports: number;
  hidden: boolean;
  removed: boolean;
}

/** Nicknames on this week's board. They appear without approval, so a bad one is taken down here. */
export function WeeklyPlayersPanel({ token, onUnauthorized }: { token: string; onUnauthorized: () => void }) {
  const [rows, setRows] = useState<PlayerRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // Kept in a ref so a new callback from the parent doesn't trigger a reload.
  const onUnauthorizedRef = useRef(onUnauthorized);
  onUnauthorizedRef.current = onUnauthorized;

  const request = useCallback(
    async (path = '') => {
      setError(null);
      setBusy(true);
      try {
        const res = await fetch(`/api/admin/weekly${path}`, {
          method: path ? 'POST' : 'GET',
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.status === 401) return onUnauthorizedRef.current();
        if (!res.ok) throw new Error();
        setRows((await res.json()).players);
      } catch {
        setError(path ? 'Could not save that. Try again.' : 'Could not load the players.');
      } finally {
        setBusy(false);
      }
    },
    [token]
  );

  useEffect(() => {
    void request();
  }, [request]);

  const button = 'min-h-[40px] px-3 rounded-lg bg-well border border-fg/15 text-sm font-semibold text-fg hover:border-accent/60 disabled:opacity-50';
  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-lg font-bold text-fg">Nicknames on this week's board</h2>
        <p className="text-sm text-muted max-w-2xl">
          Reported ones come first. After three reports a nickname is hidden until you decide. A player you take off can join again next
          week. Everything here is deleted when the week closes.
        </p>
      </div>
      {error && <p className="text-sm text-bad">{error}</p>}
      {!rows && !error && <p className="text-sm text-muted">Loading the players...</p>}
      {rows?.length === 0 && <p className="p-6 rounded-2xl bg-panel text-sm text-muted">Nobody has joined this week yet.</p>}
      {rows && rows.length > 0 && (
        <div className="rounded-2xl border border-fg/10 overflow-hidden">
          {rows.map((p) => (
            <div key={p.id} className="px-4 py-3 bg-panel border-b border-fg/8 last:border-b-0 flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="font-semibold text-fg break-words">{p.name}</p>
                <p className="text-sm text-muted">
                  {p.removed ? 'Taken off' : p.hidden ? 'Hidden until you decide' : 'On the board'} · {p.points.toLocaleString()} points
                  {p.reports > 0 && <strong className="text-bad"> · reported {p.reports === 1 ? 'once' : `${p.reports} times`}</strong>}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {(p.reports > 0 || p.removed) && (
                  <button type="button" disabled={busy} className={button} onClick={() => void request(`/${p.id}/fine`)}>
                    {p.removed ? 'Put back' : 'Name is fine'}
                  </button>
                )}
                {!p.removed && (
                  <button type="button" disabled={busy} className={`${button} !text-bad`} onClick={() => void request(`/${p.id}/remove`)}>
                    Take off the board
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
