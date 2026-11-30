import assert from 'node:assert/strict';
import test from 'node:test';
import { BUILTIN_BOARDS } from '../data/boards';
import { BUILTIN_MISSIONS } from '../data/missions';
import { buildAllSeoOutputs } from './seoPrerenderBuilder';
import { GOOGLE_SITE_VERIFICATION } from './seoRoutes';

const MOCK_TEMPLATE = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="google-site-verification" content="${GOOGLE_SITE_VERIFICATION}" />
    <link rel="canonical" href="https://circuitcraft-self.vercel.app/" />
    <title>Placeholder</title>
    <meta name="description" content="Placeholder" />
    <meta name="keywords" content="Placeholder" />
    <meta property="og:url" content="https://circuitcraft-self.vercel.app/" />
    <meta property="og:title" content="Placeholder" />
    <meta property="og:description" content="Placeholder" />
    <meta name="twitter:url" content="https://circuitcraft-self.vercel.app/" />
    <meta name="twitter:title" content="Placeholder" />
    <meta name="twitter:description" content="Placeholder" />
    <script type="application/ld+json">{}</script>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/assets/index.js"></script>
  </body>
</html>`;

test('buildAllSeoOutputs pre-renders index, sections, all 15 boards, and all missions with valid JSON-LD and verification tag', () => {
  const bundle = buildAllSeoOutputs(MOCK_TEMPLATE, BUILTIN_BOARDS, BUILTIN_MISSIONS);

  const expectedCount = 1 + 5 + BUILTIN_BOARDS.length + BUILTIN_MISSIONS.length;
  assert.equal(bundle.pages.length, expectedCount);

  for (const page of bundle.pages) {
    assert.ok(
      page.html.includes(GOOGLE_SITE_VERIFICATION),
      `${page.relativePath} missing Google verification meta tag`,
    );
    assert.ok(
      !page.html.includes('<div id="root"></div>'),
      `${page.relativePath} should contain static pre-rendered content inside #root`,
    );

    const ldMatch = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(page.html);
    assert.ok(ldMatch, `${page.relativePath} missing JSON-LD`);
    const parsed = JSON.parse(ldMatch[1]);
    assert.ok(Array.isArray(parsed['@graph']), `${page.relativePath} JSON-LD missing @graph`);
  }

  assert.ok(!bundle.sitemapXml.includes('#'), 'sitemap.xml must not use # hash anchors');
  for (const board of BUILTIN_BOARDS) {
    assert.ok(bundle.sitemapXml.includes(`/boards/${board.id}</loc>`));
  }
  for (const mission of BUILTIN_MISSIONS) {
    assert.ok(bundle.sitemapXml.includes(`/projects/${mission.id}</loc>`));
  }

  assert.match(bundle.llmsTxt, /CircuitCraft \(Circuit Craft\)/);
  assert.match(bundle.robotsTxt, /Sitemap: https:\/\/circuitcraft-self\.vercel\.app\/sitemap\.xml/);
});
