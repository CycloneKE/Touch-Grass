import { useCallback, useEffect, useState } from 'react';

/** How long to wait before each new try. After the last one, only a returning connection tries again. */
const RETRY_DELAYS_MS = [800, 2500, 6000, 12000];
/** A download that has neither arrived nor failed by now is taken to be stuck. Each try gets longer. */
const STUCK_MS = 20000;

interface Progress {
  src: string;
  attempt: number;
  status: 'loading' | 'loaded' | 'failed';
}

/**
 * Keeps trying to load a picture on a weak connection, where one lost request would otherwise leave
 * a player without it for the whole question. Give the <img> `imgKey` as its key, so that every try
 * is a fresh request, and call `onLoad` and `onError` from it.
 */
export function usePictureRetry(src: string) {
  const [saved, setSaved] = useState<Progress>({ src, attempt: 0, status: 'loading' });
  // A new question starts from nothing, whatever happened to the last picture.
  const now: Progress = saved.src === src ? saved : { src, attempt: 0, status: 'loading' };
  const { attempt, status } = now;

  const onLoad = useCallback(() => setSaved({ src, attempt, status: 'loaded' }), [src, attempt]);
  const onError = useCallback(() => setSaved({ src, attempt, status: 'failed' }), [src, attempt]);

  useEffect(() => {
    if (!src || status === 'loaded') return;
    const again = () => setSaved({ src, attempt: attempt + 1, status: 'loading' });
    const delay = attempt < RETRY_DELAYS_MS.length ? (status === 'failed' ? RETRY_DELAYS_MS[attempt] : STUCK_MS * (attempt + 1)) : null;
    const timer = delay === null ? undefined : window.setTimeout(again, delay);
    window.addEventListener('online', again);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('online', again);
    };
  }, [src, attempt, status]);

  return { status: src ? status : ('failed' as const), imgKey: `${src}#${attempt}`, onLoad, onError };
}
