import { BrandLogo } from '../components/BrandMark';
import { HOW_TO_START, QUESTIONS_AND_ANSWERS, WHAT_IT_IS } from '../shared/aboutGame';
import { BRAND_NAME } from '../shared/brand';
import { CATEGORY_GROUPS } from '../shared/categoryGroups';
import { ABOUT_PATH, HOME_PAGE, PUBLIC_PAGES } from '../shared/pages';
import { FORMAT_META } from '../shared/types';

const WAYS_TO_PLAY = ['/host', '/daily', '/duel', '/reference', '/brackets', '/groups', '/local'];

/** Adds a full stop, unless the line already ends in a question mark. */
const sentence = (text: string) => (text.endsWith('?') ? text : `${text}.`);

/**
 * "How it works". The server also writes this page into the HTML it sends (src/server/pageText.tsx),
 * because AI assistants read a page without running it. So it uses plain links and no browser features.
 */
export function AboutView() {
  return (
    <div className="min-h-screen text-fg flex flex-col">
      <header className="max-w-4xl w-full mx-auto flex items-center justify-between gap-4 px-6 py-5 border-b border-fg/10">
        <a href={HOME_PAGE.path} aria-label={`${BRAND_NAME} home`} className="rounded-lg">
          <BrandLogo size="md" />
        </a>
        <a
          href="/host"
          className="px-4 min-h-[44px] inline-flex items-center rounded-xl bg-gold text-ink text-sm font-semibold hover:bg-gold-hi transition-colors whitespace-nowrap"
        >
          Host a game
        </a>
      </header>

      <main className="max-w-4xl w-full mx-auto px-6 py-10 sm:py-14 space-y-14 flex-1">
        <section className="space-y-4">
          <h1 className="text-4xl sm:text-5xl font-display leading-tight">How {BRAND_NAME} works</h1>
          <p className="text-lg text-soft leading-relaxed max-w-2xl">{WHAT_IT_IS}</p>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl sm:text-3xl font-display">Start a game</h2>
          <ol className="list-decimal pl-6 space-y-3 text-base sm:text-lg text-soft leading-relaxed max-w-2xl">
            {HOW_TO_START.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl sm:text-3xl font-display">Ways to play</h2>
          <ul className="grid sm:grid-cols-2 gap-3">
            {PUBLIC_PAGES.filter((p) => WAYS_TO_PLAY.includes(p.path)).map((p) => (
              <li key={p.path}>
                <a href={p.path} className="block h-full p-5 rounded-xl bg-panel hover:brightness-110 transition">
                  <span className="block text-xl font-display">{p.name}</span>
                  <span className="block mt-1.5 text-base text-soft leading-snug">{p.description}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>

        <section className="space-y-6">
          <h2 className="text-2xl sm:text-3xl font-display">Categories</h2>
          {CATEGORY_GROUPS.map((group) => (
            <div key={group.title} className="space-y-2">
              <h3 className="text-xl font-display">{group.title}</h3>
              <ul className="space-y-1.5 text-base text-soft leading-relaxed">
                {group.formats.map((format) => (
                  <li key={format}>
                    <strong className="text-fg">{sentence(FORMAT_META[format].label)}</strong> {sentence(FORMAT_META[format].tagline)}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>

        <section className="space-y-6">
          <h2 className="text-2xl sm:text-3xl font-display">Common questions</h2>
          {QUESTIONS_AND_ANSWERS.map(({ q, a }) => (
            <div key={q} className="space-y-1.5 max-w-2xl">
              <h3 className="text-xl font-display">{q}</h3>
              <p className="text-base sm:text-lg text-soft leading-relaxed">{a}</p>
            </div>
          ))}
        </section>
      </main>

      <footer className="max-w-4xl w-full mx-auto px-6 py-8 border-t border-fg/10 flex flex-wrap gap-x-6 gap-y-3 text-sm text-muted">
        {PUBLIC_PAGES.filter((p) => p.path !== ABOUT_PATH && !WAYS_TO_PLAY.includes(p.path)).map((p) => (
          <a key={p.path} href={p.path} className="hover:text-fg transition-colors">
            {p.name}
          </a>
        ))}
      </footer>
    </div>
  );
}
