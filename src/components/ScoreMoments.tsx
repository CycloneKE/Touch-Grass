import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';

const SHOWN_MS = 2200;

/** A short cheer over the screen, such as "3 in a row". It leaves by itself and blocks nothing. */
export function ScoreMoments({ children }: { children: ReactNode }) {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const id = window.setTimeout(() => setVisible(false), SHOWN_MS);
    return () => window.clearTimeout(id);
  }, []);
  if (!visible) return null;
  return (
    <div
      role="status"
      className="fixed inset-x-4 top-20 z-40 pointer-events-none flex flex-col items-center gap-2 text-center"
    >
      {children}
    </div>
  );
}
