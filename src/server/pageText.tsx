import { renderToStaticMarkup } from 'react-dom/server';
import { WHAT_IT_IS } from '../shared/aboutGame.ts';
import { BRAND_NAME, BRAND_TAGLINE } from '../shared/brand.ts';
import { ABOUT_PATH, HOME_PAGE, PUBLIC_PAGES, type PublicPage } from '../shared/pages.ts';
import { AboutView } from '../views/AboutView.tsx';

/** A page's subject and the way to the others, for readers that never see the app itself. */
function PageSummary({ page }: { page: PublicPage }) {
  const isHome = page === HOME_PAGE;
  return (
    <main>
      <h1>{isHome ? `${BRAND_NAME}: ${BRAND_TAGLINE}` : page.title}</h1>
      <p>{isHome ? WHAT_IT_IS : page.description}</p>
      <ul>
        {PUBLIC_PAGES.filter((p) => p !== page).map((p) => (
          <li key={p.path}>
            <a href={p.path}>{p.name}</a>: {p.description}
          </li>
        ))}
      </ul>
    </main>
  );
}

const rendered = new Map<string, string>();

/**
 * The words of a page as plain HTML, put where the app will draw itself. The loading screen
 * covers it and the app replaces it, so players do not see it. Search engines that do not run
 * the app, and AI assistants, read this. "inert" keeps a TV remote off links nobody can see.
 */
export function pageText(page: PublicPage): string {
  let html = rendered.get(page.path);
  if (html === undefined) {
    html = renderToStaticMarkup(<div inert>{page.path === ABOUT_PATH ? <AboutView /> : <PageSummary page={page} />}</div>);
    rendered.set(page.path, html);
  }
  return html;
}
