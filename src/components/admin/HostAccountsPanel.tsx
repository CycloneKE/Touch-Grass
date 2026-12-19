import { useCallback, useEffect, useRef, useState } from 'react';
import { RefreshCw, Ticket } from 'lucide-react';

interface HostAccountRow {
  id: string;
  provider: string;
  displayName: string;
  email: string | null;
  createdAt: number;
  lastSeenAt: number;
  activePass: { kind: 'night' | 'month'; label: string; expiresAt: number } | null;
  passTimeEndsAt: number | null;
}

interface PaymentRow {
  id: string;
  label: string;
  amount: number;
  status: 'pending' | 'paid' | 'failed' | 'cancelled';
  phoneMasked: string;
  receipt?: string;
  resultDesc?: string;
  passGranted: boolean;
  hostName: string | null;
  createdAt: number;
}

const STATUS_STYLE: Record<PaymentRow['status'], string> = {
  paid: 'bg-[#2d936c]/15 text-[#4cc38a]',
  pending: 'bg-[#e09f3e]/15 text-[#e09f3e]',
  failed: 'bg-[#c83e37]/15 text-[#e5574f]',
  cancelled: 'bg-[#13110f] text-[#a89f91]',
};

function formatWhen(ts: number): string {
  return new Date(ts).toLocaleString('en-KE', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Admin list of hosts who have signed in, with buttons to give a night or month
 * pass (for venue pilots and testing), and the list of M-Pesa payments.
 */
export function HostAccountsPanel({ token, onUnauthorized }: { token: string; onUnauthorized: () => void }) {
  const [accounts, setAccounts] = useState<HostAccountRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [payments, setPayments] = useState<{ enabled: boolean; environment?: string; rows: PaymentRow[] } | null>(null);
  // Kept in a ref so a new callback from the parent doesn't trigger a reload.
  const onUnauthorizedRef = useRef(onUnauthorized);
  onUnauthorizedRef.current = onUnauthorized;

  const load = useCallback(async () => {
    setError(null);
    try {
      const res = await fetch('/api/admin/host-accounts', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        onUnauthorizedRef.current();
        return;
      }
      const data = await res.json();
      setAccounts(Array.isArray(data.accounts) ? data.accounts : []);
      const payRes = await fetch('/api/admin/payments', { headers: { Authorization: `Bearer ${token}` } });
      if (payRes.ok) {
        const pay = await payRes.json();
        setPayments({
          enabled: Boolean(pay.enabled),
          environment: pay.environment,
          rows: Array.isArray(pay.payments) ? pay.payments : [],
        });
      }
    } catch {
      setError('Could not load host accounts.');
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  async function givePass(account: HostAccountRow, kind: 'night' | 'month') {
    setBusyId(account.id);
    setNotice(null);
    setError(null);
    try {
      const res = await fetch(`/api/admin/host-accounts/${encodeURIComponent(account.id)}/passes`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ kind, note: 'Given from admin console' }),
      });
      if (res.status === 401) {
        onUnauthorizedRef.current();
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not give the pass.');
        return;
      }
      setNotice(`${kind === 'night' ? 'Night pass' : 'Month pass'} given to ${account.displayName}.`);
      await load();
    } catch {
      setError('Could not give the pass.');
    } finally {
      setBusyId(null);
    }
  }

  const q = search.trim().toLowerCase();
  const shown = (accounts ?? []).filter(
    (a) => !q || a.displayName.toLowerCase().includes(q) || (a.email ?? '').toLowerCase().includes(q)
  );

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[#f6f2ea]">Hosts</h2>
          <p className="text-sm text-[#a89f91] max-w-2xl">
            People who have signed in to host a game. A pass gives 20 AI rounds a day instead of 3. A night
            pass lasts 24 hours and a month pass lasts 30 days. Hosts can buy one with M-Pesa, or you can
            give one here. A second pass adds the time on after the current one.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name or email"
            className="min-h-[40px] px-3 rounded-xl bg-[#13110f] border border-[#f6f2ea]/15 text-sm text-[#f6f2ea] placeholder:text-[#a89f91]/60"
          />
          <button
            type="button"
            onClick={() => void load()}
            className="min-h-[40px] px-3 rounded-xl bg-[#201d1a] border border-[#f6f2ea]/15 text-xs font-semibold text-[#f6f2ea] flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>
        </div>
      </div>

      {notice && <p className="text-sm text-[#2d936c]">{notice}</p>}
      {error && <p className="text-sm text-[#c83e37]">{error}</p>}

      {!accounts ? (
        <p className="text-sm text-[#a89f91]">Loading hosts...</p>
      ) : shown.length === 0 ? (
        <p className="p-6 rounded-2xl bg-[#201d1a] border border-[#f6f2ea]/10 text-sm text-[#a89f91]">
          {accounts.length === 0
            ? 'No hosts yet. A host appears here the first time they sign in on the host screen.'
            : 'No hosts match that search.'}
        </p>
      ) : (
        <div className="rounded-2xl border border-[#f6f2ea]/10 overflow-hidden">
          {shown.map((a) => (
            <div
              key={a.id}
              className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-[#201d1a] border-b border-[#f6f2ea]/8 last:border-b-0"
            >
              <div className="min-w-0">
                <p className="font-semibold text-[#f6f2ea] truncate">{a.displayName}</p>
                <p className="text-xs text-[#a89f91] truncate">
                  {a.email ?? 'No email'} · {a.provider} · last seen {formatWhen(a.lastSeenAt)}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span
                  className={`text-xs font-semibold px-2.5 py-1 rounded-lg ${
                    a.activePass ? 'bg-[#2d936c]/15 text-[#4cc38a]' : 'bg-[#13110f] text-[#a89f91]'
                  }`}
                >
                  {a.activePass && a.passTimeEndsAt
                    ? `${a.activePass.label} until ${formatWhen(a.passTimeEndsAt)}`
                    : 'Free'}
                </span>
                {(['night', 'month'] as const).map((kind) => (
                  <button
                    key={kind}
                    type="button"
                    disabled={busyId === a.id}
                    onClick={() => void givePass(a, kind)}
                    className="min-h-[36px] px-3 rounded-lg bg-[#13110f] border border-[#f6f2ea]/15 text-xs font-semibold text-[#f6f2ea] hover:border-[#e09f3e]/60 disabled:opacity-50 flex items-center gap-1.5"
                  >
                    <Ticket className="w-3.5 h-3.5 text-[#e09f3e]" />
                    Give {kind === 'night' ? 'night' : 'month'} pass
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="pt-4 space-y-3">
        <div>
          <h2 className="text-lg font-bold text-[#f6f2ea]">M-Pesa payments</h2>
          <p className="text-sm text-[#a89f91] max-w-2xl">
            {payments?.enabled
              ? `Newest first. ${payments.environment === 'production' ? 'Live payments.' : 'Test mode (Safaricom sandbox): no real money moves.'}`
              : 'M-Pesa is switched off on this server. Add the M-Pesa settings to switch it on.'}
          </p>
        </div>
        {payments?.enabled && payments.rows.length === 0 && (
          <p className="p-6 rounded-2xl bg-[#201d1a] border border-[#f6f2ea]/10 text-sm text-[#a89f91]">No payments yet.</p>
        )}
        {payments?.enabled && payments.rows.length > 0 && (
          <div className="rounded-2xl border border-[#f6f2ea]/10 overflow-hidden">
            {payments.rows.map((p) => (
              <div
                key={p.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-[#201d1a] border-b border-[#f6f2ea]/8 last:border-b-0"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-[#f6f2ea] truncate">
                    {p.hostName ?? 'Unknown host'} · {p.label} · KES {p.amount}
                  </p>
                  <p className="text-xs text-[#a89f91] truncate">
                    {formatWhen(p.createdAt)} · {p.phoneMasked}
                    {p.receipt ? ` · receipt ${p.receipt}` : ''}
                    {p.status !== 'paid' && p.resultDesc ? ` · ${p.resultDesc}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {p.status === 'paid' && !p.passGranted && (
                    <span className="text-xs font-semibold text-[#e5574f]">Paid but pass not added: give it by hand</span>
                  )}
                  <span className={`text-xs font-semibold px-2.5 py-1 rounded-lg capitalize ${STATUS_STYLE[p.status]}`}>
                    {p.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
