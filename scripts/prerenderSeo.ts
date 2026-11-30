import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BUILTIN_BOARDS } from '../src/data/boards';
import { BUILTIN_MISSIONS } from '../src/data/missions';
import { buildAllSeoOutputs } from '../src/engine/seoPrerenderBuilder';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');

function run(): void {
  const indexPath = path.join(DIST_DIR, 'index.html');
  if (!fs.existsSync(indexPath)) {
    throw new Error(`Expected Vite build output at ${indexPath}`);
  }

  const templateHtml = fs.readFileSync(indexPath, 'utf8');
  const todayIso = new Date().toISOString().slice(0, 10);
  const bundle = buildAllSeoOutputs(templateHtml, BUILTIN_BOARDS, BUILTIN_MISSIONS, todayIso);

  for (const page of bundle.pages) {
    const outPath = path.join(DIST_DIR, page.relativePath);
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, page.html, 'utf8');
  }

  for (const baseDir of [DIST_DIR, PUBLIC_DIR]) {
    fs.mkdirSync(baseDir, { recursive: true });
    fs.writeFileSync(path.join(baseDir, 'sitemap.xml'), bundle.sitemapXml, 'utf8');
    fs.writeFileSync(path.join(baseDir, 'robots.txt'), bundle.robotsTxt, 'utf8');
    fs.writeFileSync(path.join(baseDir, 'llms.txt'), bundle.llmsTxt, 'utf8');
  }

  console.log(
    `[seo-prerender] Generated ${bundle.pages.length} static HTML pages, sitemap.xml (${BUILTIN_BOARDS.length} boards, ${BUILTIN_MISSIONS.length} projects), robots.txt, and llms.txt`,
  );
}

run();
