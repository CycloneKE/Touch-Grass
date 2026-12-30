/** This phone's place on the weekly board, and talking to the server about it. */
import { useCallback, useEffect, useRef, useState } from 'react';
import { PLAYER_ID, weekOf, type DayPicks, type WeeklyBoard } from '../shared/weekly';
import type { DailyAttemptResult } from './dailyChallenge';

const STORAGE_KEY = 'tg_weekly_v1';
const COUNTED_KEY = 'tg_daily_counted_v1';
const NO_CONNECTION = 'Could not reach the game server. Check the connection and try again.';

interface WeeklyEntry {
  week: string;
  id: string;
  /** Proves that the entry belongs to this phone. */
  key: string;
  /** Offered again next week. */
  name: string;
}

/** `today`: how many players got 0, 1, 2... right on this phone's day. */
export type Board = WeeklyBoard & { today: number[] };

function readEntry(): WeeklyEntry | null {
  try {
    const e = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? 'null');
    return PLAYER_ID.test(e?.id) && typeof e.key === 'string' && typeof e.week === 'string' ? { ...e, name: String(e.name ?? '') } : null;
  } catch {
    return null;
  }
}

function store(key: string, value: string | null): void {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    // Private browsing: it works until the page is closed.
  }
}

/** Left behind by the daily leaderboard that this board replaced. */
function clearOldBoard(): void {
  for (const key of ['tg_daily_lb_token_v1', 'tg_daily_lb_profile_v1', 'tg_daily_lb_pinned_v1']) store(key, null);
}

const picksOf = (a: DailyAttemptResult): DayPicks => ({
  day: a.dateKey,
  picks: a.answers.map((x) => ({ id: x.questionId, pick: x.selectedIndex })),
});

/** The days of a week that this phone has finished. */
export function playedIn(week: string, history: Record<string, DailyAttemptResult>): DayPicks[] {
  return Object.values(history).filter((a) => weekOf(a.dateKey) === week).map(picksOf);
}

async function call<T>(path: string, init: { method?: string; key?: string; body?: object } = {}): Promise<T> {
  let res: Response;
  let data: { error?: unknown };
  try {
    res = await fetch(path, {
      method: init.method ?? 'GET',
      headers: { 'Content-Type': 'application/json', ...(init.key ? { 'X-Player-Key': init.key } : {}) },
      body: init.body && JSON.stringify(init.body),
    });
    data = await res.json();
  } catch {
    throw new Error(NO_CONNECTION);
  }
  if (!res.ok) throw new Error(typeof data.error === 'string' ? data.error : NO_CONNECTION);
  return data as T;
}

export interface Weekly {
  board: Board | null;
  error: string | null;
  lastName: string;
  show: (league: number) => void;
  /** Each of these fails with a message that can be shown. */
  join: (name: string) => Promise<void>;
  leave: () => Promise<void>;
  report: (id: string) => Promise<void>;
}

export function useWeeklyBoard(history: Record<string, DailyAttemptResult>, today: string): Weekly {
  const [board, setBoard] = useState<Board | null>(null);
  const [error, setError] = useState<string | null>(null);
  const entry = useRef<WeeklyEntry | null | undefined>(undefined);
  if (entry.current === undefined) entry.current = readEntry();
  const league = useRef<number | null>(null);
  const days = Object.keys(history).length;

  const address = useCallback(
    (path = '') => {
      const query = new URLSearchParams({ day: today });
      if (entry.current) query.set('id', entry.current.id);
      if (league.current) query.set('league', String(league.current));
      return `/api/weekly${path}?${query}`;
    },
    [today]
  );

  const refresh = useCallback(async () => {
    try {
      const done = history[today];
      if (done && window.localStorage.getItem(COUNTED_KEY) !== today) {
        await call('/api/daily-totals', { method: 'POST', body: picksOf(done) });
        store(COUNTED_KEY, today);
      }
      let next = await call<Board>(address(), { key: entry.current?.key });
      const missing = next.you && !next.you.removed ? playedIn(next.week, history).filter((d) => !next.you!.sent.includes(d.day)) : [];
      if (entry.current && missing.length > 0) {
        next = await call<Board>(address(`/${entry.current.id}/results`), { method: 'POST', key: entry.current.key, body: { results: missing } });
      }
      setBoard(next);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    }
    // `days` stands for the history, which only ever grows.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [address, days, today]);

  useEffect(() => {
    clearOldBoard();
    void refresh();
    const again = () => void refresh();
    window.addEventListener('online', again);
    return () => window.removeEventListener('online', again);
  }, [refresh]);

  return {
    board,
    error,
    lastName: entry.current?.name ?? '',
    show: (n) => {
      league.current = n;
      void refresh();
    },
    join: async (name) => {
      const week = board?.week ?? weekOf(today);
      league.current = null;
      const made = await call<{ id: string; key: string; board: Board }>(address(), {
        method: 'POST',
        body: { name, adult: true, results: playedIn(week, history) },
      });
      entry.current = { week: made.board.week, id: made.id, key: made.key, name: made.board.you?.name ?? name };
      store(STORAGE_KEY, JSON.stringify(entry.current));
      setBoard(made.board);
    },
    leave: async () => {
      if (!entry.current) return;
      league.current = null;
      const next = await call<Board>(address(`/${entry.current.id}`), { method: 'DELETE', key: entry.current.key });
      entry.current = null;
      store(STORAGE_KEY, null);
      setBoard(next);
    },
    report: async (id) => {
      await call(`/api/weekly/${id}/report`, { method: 'POST' });
    },
  };
}
