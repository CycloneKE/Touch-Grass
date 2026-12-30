import type { ReactNode } from 'react';
import type { PlayerPublic, RoundRevealSummary } from '../shared/types';

/** With no TV, each phone has to say how everyone did: who wrote what, who chose it, who scored. */
export function PhoneRoundResults({
  reveal,
  players,
  meId,
  sw,
  guesses = false,
}: {
  reveal: RoundRevealSummary;
  players: PlayerPublic[];
  meId: string;
  sw: boolean;
  /** Everyone named a number of their own, so there are no votes to count. */
  guesses?: boolean;
}) {
  // Partners with a question each get their own cards instead.
  if (reveal.partners) return null;
  const you = sw ? 'Wewe' : 'You';
  const nameOf = (id: string) => (id === meId ? you : players.find((p) => p.id === id)?.name);
  // Real answer first, then the fakes that caught the most people.
  const answers = [...(reveal.bluffOptions ?? [])].sort(
    (a, b) => Number(b.isReal ?? false) - Number(a.isReal ?? false) || (b.voterIds?.length ?? 0) - (a.voterIds?.length ?? 0)
  );
  const wroteBy = (id?: string, name?: string) => {
    if (id === 'decoy') return sw ? 'Jibu la uongo la mchezo' : 'Fake answer from the game';
    if (id === meId) return sw ? 'Jibu lako la uongo' : 'Your fake answer';
    return sw ? `Jibu la uongo la ${name}` : `${name}’s fake answer`;
  };

  // Someone can score twice in a round, for a right answer and for each person they fooled.
  const scored = new Map<string, { name: string; points: number; reasons: string[] }>();
  for (const w of reveal.winners) {
    const row = scored.get(w.playerId) ?? { name: w.name, points: 0, reasons: [] };
    row.points += w.points;
    row.reasons.push(w.reason);
    scored.set(w.playerId, row);
  }
  const scorers = [...scored].sort((a, b) => b[1].points - a[1].points);

  return (
    <>
      {answers.length > 0 && (
        <Card title={sw ? 'Nani aliandika nini' : 'Who wrote what'}>
          {answers.map((a) => {
            const chose = (a.voterIds ?? []).map(nameOf).filter(Boolean).join(', ');
            return (
              <li key={a.id} className={`p-3 rounded-xl bg-well ${a.isReal ? 'ring-2 ring-gold' : ''}`}>
                <p className="font-semibold leading-snug break-words">{a.text}</p>
                <p className={`text-sm ${a.isReal ? 'font-semibold text-good' : 'text-muted'}`}>
                  {a.isReal ? (sw ? 'Jibu la kweli' : 'Real answer') : wroteBy(a.authorId, a.authorName)}
                </p>
                <p className="text-sm text-soft break-words">
                  {chose
                    ? `${sw ? 'Waliochagua' : 'Chosen by'}: ${chose}`
                    : sw ? 'Hakuna aliyechagua' : 'Nobody chose it'}
                </p>
              </li>
            );
          })}
        </Card>
      )}

      {(reveal.voteTallies?.length ?? 0) > 0 && (
        <Card title={guesses ? (sw ? 'Makisio ya kila mtu' : 'What everyone guessed') : sw ? 'Jinsi mlivyochagua' : 'How everyone chose'}>
          {reveal.voteTallies!.map((t, i) => (
            <li key={i} className={`p-3 rounded-xl bg-well ${t.isWinner ? 'ring-2 ring-gold' : ''}`}>
              <div className="flex items-baseline justify-between gap-3">
                <span className="min-w-0 font-semibold leading-snug break-words">{t.label}</span>
                {!t.detail && !guesses && (
                  <span className="shrink-0 text-sm font-mono-tabular text-soft">
                    {t.count} {sw ? 'kura' : t.count === 1 ? 'vote' : 'votes'}
                  </span>
                )}
              </div>
              <p className="text-sm text-muted break-words">{t.detail ?? t.voterNames.join(', ')}</p>
            </li>
          ))}
        </Card>
      )}

      <Card title={sw ? 'Waliopata alama' : 'Who scored'}>
        {scorers.length === 0 && (
          <li className="text-sm text-soft">{sw ? 'Hakuna aliyepata alama.' : 'Nobody scored this time.'}</li>
        )}
        {scorers.map(([id, row]) => (
          <li key={id} className="flex items-baseline justify-between gap-3">
            <span className="min-w-0">
              <span className="block truncate font-semibold">{id === meId ? you : row.name}</span>
              <span className="block text-sm text-muted leading-snug">{row.reasons.join(', ')}</span>
            </span>
            <span className="shrink-0 font-mono-tabular font-bold text-good">+{row.points}</span>
          </li>
        ))}
      </Card>
    </>
  );
}

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="p-4 rounded-2xl bg-panel space-y-2.5">
      <h3 className="text-sm font-semibold text-muted">{title}</h3>
      <ul className="space-y-2.5">{children}</ul>
    </section>
  );
}
