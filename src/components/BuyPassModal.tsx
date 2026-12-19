import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Loader2, Smartphone, X } from 'lucide-react';
import { useAuth } from '../lib/authContext';
import { hostAuthHeaders, type HostAccountSummary } from '../lib/hostAccount';

export interface PassOption {
  kind: 'night' | 'month';
  label: string;
  amount: number;
}

interface PaymentView {
  id: string;
  label: string;
  amount: number;
  status: 'pending' | 'paid' | 'failed' | 'cancelled';
  phoneMasked: string;
  receipt: string | null;
  message: string;
}

const PASS_BLURB: Record<PassOption['kind'], string> = {
  night: '24 hours. 20 AI rounds a day.',
  month: '30 days. 20 AI rounds a day.',
};

/** Which passes can be bought, or null while loading or if M-Pesa is switched off. */
export function usePassOptions(): PassOption[] | null {
  const [options, setOptions] = useState<PassOption[] | null>(null);
  useEffect(() => {
    let cancelled = false;
    fetch('/api/payments/options')
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { enabled?: boolean; passes?: PassOption[] } | null) => {
        if (!cancelled) setOptions(data?.enabled && data.passes ? data.passes : null);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);
  return options;
}

/**
 * Buy a pass with M-Pesa: pick a pass, type the M-Pesa number, then approve
 * the prompt that appears on that phone. This window waits for the result.
 */
export function BuyPassModal({
  options,
  onClose,
  onPaid,
}: {
  options: PassOption[];
  onClose: () => void;
  onPaid: (host: HostAccountSummary | null) => void;
}) {
  const { firebaseUser } = useAuth();
  const [kind, setKind] = useState<PassOption['kind']>(options[0]?.kind ?? 'night');
  const [phone, setPhone] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [payment, setPayment] = useState<PaymentView | null>(null);
  const pollRef = useRef<number | null>(null);
  const phoneRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    phoneRef.current?.focus();
    return () => {
      if (pollRef.current) window.clearTimeout(pollRef.current);
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const poll = (id: string, startedAt: number) => {
    pollRef.current = window.setTimeout(async () => {
      try {
        const res = await fetch(`/api/payments/mpesa/${encodeURIComponent(id)}`, {
          credentials: 'include',
          headers: await hostAuthHeaders(firebaseUser),
        });
        const data = (await res.json().catch(() => ({}))) as { payment?: PaymentView; host?: HostAccountSummary };
        if (data.payment) {
          setPayment(data.payment);
          if (data.payment.status === 'paid') {
            onPaid(data.host ?? null);
            return;
          }
          if (data.payment.status !== 'pending') return;
        }
      } catch {
        // Brief network trouble: keep waiting.
      }
      // Stop asking after four minutes; the server gives up on the prompt before then.
      if (Date.now() - startedAt < 4 * 60 * 1000) poll(id, startedAt);
    }, 3000);
  };

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSending(true);
    try {
      const res = await fetch('/api/payments/mpesa/stk', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json', ...(await hostAuthHeaders(firebaseUser)) },
        body: JSON.stringify({ kind, phone }),
      });
      const data = (await res.json().catch(() => ({}))) as { payment?: PaymentView; error?: string };
      if (!res.ok || !data.payment) {
        setError(data.error ?? 'M-Pesa could not send the prompt right now. Please try again.');
        return;
      }
      setPayment(data.payment);
      poll(data.payment.id, Date.now());
    } catch {
      setError('No connection. Check the internet and try again.');
    } finally {
      setSending(false);
    }
  };

  const chosen = options.find((o) => o.kind === kind);
  const done = payment && payment.status !== 'pending';

  return (
    <div
      className="fixed inset-0 z-[90] bg-black/70 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="buy-pass-title"
    >
      <div className="w-full max-w-md rounded-2xl bg-[#1c1916] border border-[#f6f2ea]/12 p-6 text-[#f6f2ea] shadow-2xl">
        <div className="flex items-start justify-between gap-4 mb-4">
          <h2 id="buy-pass-title" className="text-xl font-bold font-display">
            Get a pass
          </h2>
          {/* Closing while waiting is fine: a payment made later still adds the pass. */}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-1.5 rounded-lg text-[#a89f91] hover:text-[#f6f2ea] hover:bg-[#f6f2ea]/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {!payment && (
          <form onSubmit={send} className="space-y-4">
            <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label="Pass">
              {options.map((o) => (
                <button
                  key={o.kind}
                  type="button"
                  role="radio"
                  aria-checked={kind === o.kind}
                  onClick={() => setKind(o.kind)}
                  className={`text-left p-3.5 rounded-xl border transition-colors ${
                    kind === o.kind
                      ? 'border-[#e09f3e] bg-[#e09f3e]/10'
                      : 'border-[#f6f2ea]/15 hover:border-[#f6f2ea]/35'
                  }`}
                >
                  <span className="block text-sm font-semibold">{o.label}</span>
                  <span className="block text-2xl font-extrabold tabular-nums mt-1">KES {o.amount}</span>
                  <span className="block text-xs text-[#a89f91] mt-1">{PASS_BLURB[o.kind]}</span>
                </button>
              ))}
            </div>

            <label className="block">
              <span className="block text-sm font-semibold mb-1.5">M-Pesa number</span>
              <input
                ref={phoneRef}
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="0712 345 678"
                maxLength={16}
                className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#13110f] border border-[#f6f2ea]/15 text-base tabular-nums focus:outline-none focus:border-[#e09f3e]"
              />
              <span className="block text-xs text-[#a89f91] mt-1.5">
                We will send an M-Pesa prompt to this phone. We only keep the last four digits.
              </span>
            </label>

            {error && <p className="text-sm text-[#e5574f]">{error}</p>}

            <button
              type="submit"
              disabled={sending || phone.trim().length < 9}
              className="w-full min-h-[48px] rounded-xl bg-[#2d936c] text-[#f6f2ea] font-bold hover:opacity-90 disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Smartphone className="w-4 h-4" />}
              {chosen ? `Pay KES ${chosen.amount} with M-Pesa` : 'Pay with M-Pesa'}
            </button>
          </form>
        )}

        {payment?.status === 'pending' && (
          <div className="text-center space-y-3 py-4" aria-live="polite">
            <Loader2 className="w-10 h-10 mx-auto animate-spin text-[#e09f3e]" />
            <p className="text-lg font-semibold">Check your phone</p>
            <p className="text-sm text-[#cfc6b8]">
              Enter your M-Pesa PIN on {payment.phoneMasked} to pay KES {payment.amount} for the {payment.label.toLowerCase()}.
            </p>
            <p className="text-xs text-[#a89f91]">
              This window updates by itself once you pay. If you close it, the pass is still added when the payment goes through.
            </p>
          </div>
        )}

        {done && payment.status === 'paid' && (
          <div className="text-center space-y-3 py-4" aria-live="polite">
            <CheckCircle2 className="w-12 h-12 mx-auto text-[#2d936c]" />
            <p className="text-lg font-semibold">{payment.label} is on</p>
            <p className="text-sm text-[#cfc6b8]">You now have 20 AI rounds a day.</p>
            {payment.receipt && <p className="text-xs text-[#a89f91] tabular-nums">M-Pesa receipt {payment.receipt}</p>}
            <button
              type="button"
              onClick={onClose}
              className="mt-2 min-h-[44px] px-6 rounded-xl bg-[#e09f3e] text-[#13110f] font-bold hover:opacity-90"
            >
              Back to the game
            </button>
          </div>
        )}

        {done && payment.status !== 'paid' && (
          <div className="text-center space-y-3 py-4" aria-live="polite">
            <p className="text-lg font-semibold">No payment made</p>
            <p className="text-sm text-[#cfc6b8]">{payment.message}</p>
            <button
              type="button"
              onClick={() => {
                setPayment(null);
                setError(null);
              }}
              className="mt-2 min-h-[44px] px-6 rounded-xl bg-[#2a2622] border border-[#f6f2ea]/15 font-semibold hover:bg-[#332e29]"
            >
              Try again
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
