import { useCallback, useEffect, useRef, useState } from 'react';
import type { GroupListing } from '../../shared/groups';

interface GroupRow {
  id: string;
  name: string;
  listing: GroupListing;
  reports: number;
  nights: number;
}

const STATE: Record<GroupListing, string> = {
  private: 'Private',
  asked: 'Waiting for you',
  listed: 'On the public board',
  refused: 'Refused',
};

/** Names that groups want on the public board. None of them is public until it is approved here. */
export function GroupsPanel({ token, onUnauthorized }: { token: string; onUnauthorized: () => void }) {
  const [rows, setRows] = useState<GroupRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [armedId, setArmedId] = useState<string | null>(null);
  // Kept in a ref so a new callback from the parent doesn't trigger a reload.
  const onUnauthorizedRef = useRef(onUnauthorized);
  onUnauthorizedRef.current = onUnauthorized;

  const request = useCallback(
    async (path = '') => {
      setError(null);
      setBusy(true);
      try {
        const res = await fetch(`/api/admin/groups${path}`, {
          method: path ? 'POST' : 'GET',
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.status === 401) return onUnauthorizedRef.current();
        if (!res.ok) throw new Error();
        setRows((await res.json()).groups);
      } catch {
        setError(path ? 'Could not save that. Try again.' : 'Could not load the groups.');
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
        <h2 className="text-lg font-bold text-fg">Groups for the public board</h2>
        <p className="text-sm text-muted max-w-2xl">
          Approve a name only if it is clean and is not a real person's name. Private groups are not shown here.
        </p>
      </div>
      {error && <p className="text-sm text-bad">{error}</p>}
      {!rows && !error && <p className="text-sm text-muted">Loading the groups...</p>}
      {rows?.length === 0 && <p className="p-6 rounded-2xl bg-panel text-sm text-muted">No group has asked yet.</p>}
      {rows && rows.length > 0 && (
        <div className="rounded-2xl border border-fg/10 overflow-hidden">
          {rows.map((g) => (
            <div key={g.id} className="px-4 py-3 bg-panel border-b border-fg/8 last:border-b-0 flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="font-semibold text-fg break-words">{g.name}</p>
                <p className="text-sm text-muted">
                  {STATE[g.listing]} · {g.nights} {g.nights === 1 ? 'night' : 'nights'}
                  {g.reports > 0 && <strong className="text-bad"> · reported {g.reports === 1 ? 'once' : `${g.reports} times`}</strong>}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {(g.listing !== 'listed' || g.reports > 0) && (
                  <button type="button" disabled={busy} className={button} onClick={() => void request(`/${g.id}/approve`)}>
                    {g.listing === 'listed' ? 'Name is fine' : 'Approve'}
                  </button>
                )}
                {g.listing !== 'refused' && (
                  <button type="button" disabled={busy} className={button} onClick={() => void request(`/${g.id}/refuse`)}>
                    {g.listing === 'listed' ? 'Take off the board' : 'Refuse'}
                  </button>
                )}
                <button
                  type="button"
                  disabled={busy}
                  className={`${button} !text-bad`}
                  onClick={() => (armedId === g.id ? void request(`/${g.id}/delete`) : setArmedId(g.id))}
                >
                  {armedId === g.id ? 'Press again to delete' : 'Delete'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
