import { useEffect, useState } from 'react';
import { Award, Share2 } from './icons';
import { markTitlesTold, titleShareText, titleText, untoldTitles } from '../lib/topicTitles';
import { buildWhatsAppChatHref } from '../lib/whatsappShare';
import { normalizeLanguageMix, type LanguageMix } from '../shared/types';

/** At the end of a game: the titles this phone has earned and not yet been told about. Often none. */
export function NewTitles({ lang }: { lang: LanguageMix }) {
  const [titles] = useState(() => untoldTitles());
  useEffect(() => markTitlesTold(titles), [titles]);
  if (titles.length === 0) return null;
  const sw = normalizeLanguageMix(lang) === 'swahili';
  return (
    <section role="status" className="p-5 rounded-2xl bg-panel space-y-3 text-left">
      <p className="text-base font-semibold text-accent">
        {sw
          ? titles.length > 1 ? 'Umepata majina mapya ya heshima' : 'Umepata jina jipya la heshima'
          : titles.length > 1 ? 'You earned new titles' : 'You earned a new title'}
      </p>
      <ul className="space-y-3">
        {titles.map((t) => (
          <li key={t.topic} className="flex items-center gap-3">
            <Award className="w-8 h-8 text-accent shrink-0" aria-hidden="true" />
            <span className="flex-1 min-w-0 text-2xl font-display leading-tight">{titleText(t, lang)}</span>
            <a
              href={buildWhatsAppChatHref(titleShareText(t, window.location.origin, lang))}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] px-4 rounded-xl bg-raised text-fg text-base font-bold flex items-center gap-2 shrink-0"
            >
              <Share2 className="w-4 h-4" aria-hidden="true" />
              {sw ? 'Tuma' : 'Share'}
            </a>
          </li>
        ))}
      </ul>
      <p className="text-base text-soft">
        {sw
          ? 'Yanabaki kwenye simu hii. Hakuna mwingine anayeyaona usipoyatuma.'
          : 'Kept on this phone. Nobody else sees a title unless you share it.'}
      </p>
    </section>
  );
}
