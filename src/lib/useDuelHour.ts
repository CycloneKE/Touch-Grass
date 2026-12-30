import { useEffect, useState } from 'react';
import { duelHourAt } from '../shared/duelHour';

/**
 * Whether duel hour is on, and how long until that changes. The page is drawn again only when the
 * minute changes, or each second in the last minute.
 */
export function useDuelHour(): { on: boolean; msLeft: number } {
  const read = () => {
    const now = Date.now();
    const { on, startsAt, endsAt } = duelHourAt(now);
    const left = (on ? endsAt : startsAt) - now;
    const step = left > 60_000 ? 60_000 : 1000;
    const rounded = Math.ceil(left / step) * step;
    // One number, so that React can see that nothing changed. Negative while it is on.
    return on ? -rounded : rounded;
  };
  const [value, setValue] = useState(read);
  useEffect(() => {
    const id = window.setInterval(() => setValue(read()), 1000);
    return () => window.clearInterval(id);
  }, []);
  return { on: value < 0, msLeft: Math.abs(value) };
}
