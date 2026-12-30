import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { llmsTxt, robotsTxt, sitemapXml } from '../src/server/findable.ts';
import { withLinkPreview } from '../src/server/linkPreview.ts';
import { QUESTIONS_AND_ANSWERS } from '../src/shared/aboutGame.ts';
import { PUBLIC_PAGES } from '../src/shared/pages.ts';

const ORIGIN = 'https://play.example.com';
const shell = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const open = (address: string, found = true) => withLinkPreview(shell, ORIGIN, address, undefined, found);
const count = (html: string, part: string) => html.split(part).length - 1;

// Every public page has one title, one description and one canonical address of its own.
const seen = new Set<string>();
for (const page of PUBLIC_PAGES) {
  const html = open(page.path);
  assert.equal(count(html, '<title>'), 1, page.path);
  assert.equal(count(html, 'name="description"'), 1, page.path);
  assert.ok(html.includes(`<link rel="canonical" href="${ORIGIN}${page.path}" />`), page.path);
  assert.ok(!html.includes('noindex'), page.path);
  assert.equal(count(html, '<h1'), 1, `${page.path} has its heading without running the app`);
  assert.ok(sitemapXml(ORIGIN).includes(`<loc>${ORIGIN}${page.path}</loc>`), page.path);
  const title = /<title>(.*)<\/title>/.exec(html)![1];
  assert.ok(!seen.has(title), `two pages are called "${title}"`);
  seen.add(title);
}

// A shared link with extra parts counts as the plain page.
assert.ok(open('/duel?d=abc').includes(`rel="canonical" href="${ORIGIN}/duel"`));
assert.ok(open('/?daily=1').includes(`rel="canonical" href="${ORIGIN}/daily"`));
assert.ok(open('/daily/').includes(`rel="canonical" href="${ORIGIN}/daily"`));

// Rooms, private links and mistyped addresses stay out of search results.
for (const address of ['/play/ABCD', '/?join=ABCD', '/duel/abc', '/host/ABCD', '/write/x', '/moderate/x', '/admin', '/profile']) {
  assert.ok(open(address).includes('content="noindex"'), address);
  assert.ok(!open(address).includes('rel="canonical"'), address);
}
assert.ok(open('/nothing-here', false).includes('content="noindex"'));

// An AI assistant that does not run the app can still read every answer on "How it works".
const about = open('/about');
const plain = about.replace(/&#x27;/g, "'").replace(/&quot;/g, '"');
for (const { q, a } of QUESTIONS_AND_ANSWERS) assert.ok(plain.includes(q) && plain.includes(a), q);

// The facts for search engines are valid JSON.
const facts = /<script type="application\/ld\+json">(.*?)<\/script>/.exec(open('/'))![1];
assert.equal(JSON.parse(facts)['@graph'].length, 2);

assert.ok(robotsTxt(ORIGIN).includes(`Sitemap: ${ORIGIN}/sitemap.xml`));
assert.ok(llmsTxt(ORIGIN).includes(`${ORIGIN}/about`));

console.log('findable: all checks passed');
