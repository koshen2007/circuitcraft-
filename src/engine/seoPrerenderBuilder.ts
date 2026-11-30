import type { BoardSpec, CircuitMission } from '../types/hardware';
import { getBoardAnatomy } from '../data/boardAnatomy';
import {
  buildSeoDocumentMeta,
  getBoardPath,
  getCanonicalUrl,
  getProjectPath,
  GOOGLE_SITE_VERIFICATION,
  SEO_FAQS,
  SITE_ORIGIN,
  type CircuitCraftRoute,
} from './seoRoutes';

export interface PrerenderedPageOutput {
  /** Relative path inside dist/, e.g. "index.html", "boards/esp32-devkit.html" */
  relativePath: string;
  html: string;
}

export interface PrerenderBundleOutput {
  pages: PrerenderedPageOutput[];
  sitemapXml: string;
  robotsTxt: string;
  llmsTxt: string;
}

function escapeHtml(text: string): string {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

function injectPageHeadAndBody(
  templateHtml: string,
  opts: {
    title: string;
    description: string;
    keywords: string;
    canonicalUrl: string;
    jsonLdGraph: unknown[];
    bodyHtml: string;
  },
): string {
  let out = templateHtml;

  out = out.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(opts.title)}</title>`);

  out = out.replace(
    /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="description" content="${escapeHtml(opts.description)}" />`,
  );

  out = out.replace(
    /<meta\s+name="keywords"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="keywords" content="${escapeHtml(opts.keywords)}" />`,
  );

  out = out.replace(
    /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i,
    `<link rel="canonical" href="${escapeHtml(opts.canonicalUrl)}" />`,
  );

  out = out.replace(
    /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:url" content="${escapeHtml(opts.canonicalUrl)}" />`,
  );
  out = out.replace(
    /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:title" content="${escapeHtml(opts.title)}" />`,
  );
  out = out.replace(
    /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:description" content="${escapeHtml(opts.description)}" />`,
  );

  out = out.replace(
    /<meta\s+name="twitter:url"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:url" content="${escapeHtml(opts.canonicalUrl)}" />`,
  );
  out = out.replace(
    /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:title" content="${escapeHtml(opts.title)}" />`,
  );
  out = out.replace(
    /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:description" content="${escapeHtml(opts.description)}" />`,
  );

  if (!out.includes(GOOGLE_SITE_VERIFICATION)) {
    out = out.replace(
      /<head>/i,
      `<head>\n    <meta name="google-site-verification" content="${GOOGLE_SITE_VERIFICATION}" />`,
    );
  }

  const ldPayload = {
    '@context': 'https://schema.org',
    '@graph': opts.jsonLdGraph,
  };
  out = out.replace(
    /<script type="application\/ld\+json">[\s\S]*?<\/script>/i,
    `<script type="application/ld+json">${serializeJsonLd(ldPayload)}</script>`,
  );

  const styledBody = `
    <div id="root">
      <main style="max-width:1080px;margin:0 auto;padding:36px 20px;font-family:system-ui,-apple-system,sans-serif;color:#0F2143;background:#FAF7F1;line-height:1.6;">
        ${opts.bodyHtml}
      </main>
    </div>`;

  out = out.replace(/<div id="root"><\/div>/i, styledBody);
  return out;
}

function buildFaqSchemaNode() {
  return {
    '@type': 'FAQPage',
    mainEntity: SEO_FAQS.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  };
}

function buildWebAppSchemaNode() {
  return {
    '@type': 'WebApplication',
    '@id': `${SITE_ORIGIN}/#app`,
    name: 'CircuitCraft',
    alternateName: ['Circuit Craft', 'CircuitCraft Hardware Lab', 'Circuit Craft Simulator'],
    url: `${SITE_ORIGIN}/`,
    image: `${SITE_ORIGIN}/og-image.png`,
    description:
      'Free interactive 3D hardware lab and online circuit simulator for Arduino Uno R4, ESP32, Raspberry Pi 5, STM32, sensors, and C/C++/Python code.',
    applicationCategory: 'EducationalApplication',
    operatingSystem: 'All',
    inLanguage: ['en', 'hi'],
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
    },
  };
}

function buildHomeBodyHtml(boards: readonly BoardSpec[], missions: readonly CircuitMission[]): string {
  const boardLinks = boards
    .map(
      (b) =>
        `<li><a href="${escapeHtml(getBoardPath(b.id))}" style="color:#1E56C5;font-weight:600;text-decoration:none;">${escapeHtml(b.name)}</a> — ${escapeHtml(b.voltage)} · ${escapeHtml(b.mcu)}</li>`,
    )
    .join('\n');

  const missionLinks = missions
    .map(
      (m) =>
        `<li><a href="${escapeHtml(getProjectPath(m.id))}" style="color:#0E7D56;font-weight:600;text-decoration:none;">${escapeHtml(m.title.en)}</a> — ${escapeHtml(m.subtitle.en)}</li>`,
    )
    .join('\n');

  const faqHtml = SEO_FAQS.map(
    (f) =>
      `<article style="margin-bottom:14px;"><h3>${escapeHtml(f.question)}</h3><p>${escapeHtml(f.answer)}</p></article>`,
  ).join('\n');

  return `
    <header style="border-bottom:1px solid #DDD4C4;padding-bottom:18px;margin-bottom:24px;">
      <p style="font-size:12px;text-transform:uppercase;letter-spacing:0.12em;color:#4D5E78;margin:0 0 8px;">Interactive 3D PCB Workbench &amp; Simulator</p>
      <h1 style="font-size:34px;margin:0 0 10px;">CircuitCraft (Circuit Craft) — 3D Hardware &amp; Online Circuit Simulator</h1>
      <p style="margin:0;">Build, wire, inspect 3D PCBs, and simulate Arduino Uno R4 WiFi, ESP32, Raspberry Pi 5, STM32F4, transistors, and sensors online for free in 12 languages including Hinglish, Hindi, and English.</p>
      <nav aria-label="Primary sections" style="margin-top:14px;display:flex;gap:16px;flex-wrap:wrap;">
        <a href="/workbench">Circuit Workbench</a>
        <a href="/compare">Compare ${boards.length} Boards</a>
        <a href="/quiz">PCB Quiz &amp; Assembly</a>
        <a href="/faq">FAQ</a>
      </nav>
    </header>
    <section>
      <h2>Supported 3D Microcontrollers &amp; Motherboards (${boards.length})</h2>
      <ul>${boardLinks}</ul>
    </section>
    <section>
      <h2>Guided Circuit Missions &amp; Wiring Diagrams (${missions.length})</h2>
      <ul>${missionLinks}</ul>
    </section>
    <section>
      <h2>Frequently Asked Questions</h2>
      ${faqHtml}
    </section>
  `;
}

function buildBoardPageHtml(
  templateHtml: string,
  board: BoardSpec,
  boards: readonly BoardSpec[],
  missions: readonly CircuitMission[],
): PrerenderedPageOutput {
  const route: CircuitCraftRoute = { kind: 'board', boardId: board.id };
  const meta = buildSeoDocumentMeta(route, boards, missions);
  const anatomy = getBoardAnatomy(board);
  const relatedMissions = missions.filter((m) => m.boardId === board.id);
  const pinRows = board.pins
    .map(
      (p) =>
        `<tr><td>${escapeHtml(p.label)}</td><td>${escapeHtml(p.id)}</td><td>${escapeHtml(p.role.toUpperCase())}</td><td>${p.voltage !== undefined ? `${p.voltage}V` : `${board.logicVoltage}V`}</td><td>${escapeHtml(p.description ?? p.label)}</td></tr>`,
    )
    .join('\n');

  const partList = anatomy.parts
    .map((pt) => `<li><strong>${escapeHtml(pt.name)}</strong>: ${escapeHtml(pt.description.en)}</li>`)
    .join('\n');

  const missionLinks = relatedMissions
    .map(
      (m) =>
        `<li><a href="${escapeHtml(getProjectPath(m.id))}">${escapeHtml(m.title.en)}</a> — ${escapeHtml(m.subtitle.en)}</li>`,
    )
    .join('\n');

  const siblingLinks = boards
    .filter((b) => b.id !== board.id)
    .slice(0, 8)
    .map((b) => `<a href="${escapeHtml(getBoardPath(b.id))}" style="margin-right:12px;">${escapeHtml(b.shortName)}</a>`)
    .join('');

  const breadcrumbSchema = {
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'CircuitCraft', item: `${SITE_ORIGIN}/` },
      { '@type': 'ListItem', position: 2, name: 'Boards', item: `${SITE_ORIGIN}/compare` },
      { '@type': 'ListItem', position: 3, name: board.name, item: meta.canonicalUrl },
    ],
  };

  const articleSchema = {
    '@type': 'TechArticle',
    headline: `${board.name} — 3D PCB, Pinout & Interactive Simulator`,
    description: meta.description,
    url: meta.canonicalUrl,
    about: board.name,
    publisher: { '@type': 'Organization', name: 'CircuitCraft' },
  };

  const bodyHtml = `
    <nav aria-label="Breadcrumb" style="font-size:13px;margin-bottom:16px;">
      <a href="/">CircuitCraft</a> / <a href="/compare">Boards</a> / <span>${escapeHtml(board.shortName)}</span>
    </nav>
    <h1>${escapeHtml(board.name)} — 3D PCB &amp; Pinout Guide</h1>
    <p>${escapeHtml(board.summary.en)}</p>
    <ul>
      <li><strong>Family:</strong> ${escapeHtml(board.family)}</li>
      <li><strong>MCU / SoC:</strong> ${escapeHtml(board.mcu)}</li>
      <li><strong>Clock:</strong> ${escapeHtml(board.clock)}</li>
      <li><strong>Logic Voltage:</strong> ${escapeHtml(board.voltage)}</li>
      <li><strong>Connectivity:</strong> ${escapeHtml(board.connectivity)}</li>
    </ul>
    <h2>Complete Pinout Reference (${board.pins.length} Pins)</h2>
    <table border="1" cellpadding="6" cellspacing="0" style="border-collapse:collapse;width:100%;">
      <thead><tr><th>Label</th><th>ID</th><th>Role</th><th>Voltage</th><th>Function</th></tr></thead>
      <tbody>${pinRows}</tbody>
    </table>
    <h2>Key Onboard Hardware Components</h2>
    <ul>${partList}</ul>
    ${relatedMissions.length > 0 ? `<h2>Interactive Projects using ${escapeHtml(board.shortName)}</h2><ul>${missionLinks}</ul>` : ''}
    <section style="margin-top:24px;"><h2>Explore More Boards</h2><div>${siblingLinks}</div></section>
  `;

  const html = injectPageHeadAndBody(templateHtml, {
    ...meta,
    jsonLdGraph: [buildWebAppSchemaNode(), breadcrumbSchema, articleSchema],
    bodyHtml,
  });

  return {
    relativePath: `boards/${board.id}.html`,
    html,
  };
}

function buildProjectPageHtml(
  templateHtml: string,
  mission: CircuitMission,
  boards: readonly BoardSpec[],
  missions: readonly CircuitMission[],
): PrerenderedPageOutput {
  const route: CircuitCraftRoute = { kind: 'project', missionId: mission.id };
  const meta = buildSeoDocumentMeta(route, boards, missions);
  const board = boards.find((b) => b.id === mission.boardId);

  const stepItems = mission.steps
    .map(
      (s, idx) =>
        `<li><strong>Step ${idx + 1}: ${escapeHtml(s.title.en)}</strong> — ${escapeHtml(s.instruction.en)} (${escapeHtml(s.whyItMatters.en)})</li>`,
    )
    .join('\n');

  const bomItems = mission.components
    .map((c) => `<li>${escapeHtml(c.label)} (${escapeHtml(c.typeId)})</li>`)
    .join('\n');

  const howToSchema = {
    '@type': 'HowTo',
    name: mission.title.en,
    description: mission.subtitle.en,
    totalTime: 'PT10M',
    step: mission.steps.map((s, idx) => ({
      '@type': 'HowToStep',
      position: idx + 1,
      name: s.title.en,
      text: s.instruction.en,
    })),
  };

  const breadcrumbSchema = {
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'CircuitCraft', item: `${SITE_ORIGIN}/` },
      ...(board
        ? [{ '@type': 'ListItem', position: 2, name: board.shortName, item: getCanonicalUrl(getBoardPath(board.id)) }]
        : []),
      { '@type': 'ListItem', position: board ? 3 : 2, name: mission.title.en, item: meta.canonicalUrl },
    ],
  };

  const bodyHtml = `
    <nav aria-label="Breadcrumb" style="font-size:13px;margin-bottom:16px;">
      <a href="/">CircuitCraft</a> / ${board ? `<a href="${escapeHtml(getBoardPath(board.id))}">${escapeHtml(board.shortName)}</a> / ` : ''}<span>${escapeHtml(mission.title.en)}</span>
    </nav>
    <h1>${escapeHtml(mission.title.en)} — Interactive Circuit Diagram &amp; Code</h1>
    <p>${escapeHtml(mission.subtitle.en)}</p>
    <p><strong>Board:</strong> ${escapeHtml(board?.name ?? mission.boardId)} · <strong>Difficulty:</strong> ${escapeHtml(mission.difficulty)} · <strong>Language:</strong> ${escapeHtml(mission.codeLanguage)}</p>
    <h2>Components Needed (Bill of Materials)</h2>
    <ul>${bomItems}</ul>
    <h2>Step-by-Step Wiring Instructions</h2>
    <ol>${stepItems}</ol>
    <h2>Starter Firmware Code (${escapeHtml(mission.codeLanguage)})</h2>
    <pre style="background:#0E1015;color:#F5F2EB;padding:16px;border-radius:12px;overflow:auto;"><code>${escapeHtml(mission.codeSnippet)}</code></pre>
  `;

  const html = injectPageHeadAndBody(templateHtml, {
    ...meta,
    jsonLdGraph: [buildWebAppSchemaNode(), breadcrumbSchema, howToSchema],
    bodyHtml,
  });

  return {
    relativePath: `projects/${mission.id}.html`,
    html,
  };
}

function buildComparePageHtml(
  templateHtml: string,
  boards: readonly BoardSpec[],
  missions: readonly CircuitMission[],
): PrerenderedPageOutput {
  const meta = buildSeoDocumentMeta({ kind: 'section', section: 'compare' }, boards, missions);
  const rows = boards
    .map(
      (b) =>
        `<tr><td><a href="${escapeHtml(getBoardPath(b.id))}">${escapeHtml(b.name)}</a></td><td>${escapeHtml(b.mcu)}</td><td>${escapeHtml(b.clock)}</td><td>${b.logicVoltage}V</td><td>${escapeHtml(b.connectivity)}</td><td>${b.pins.length}</td></tr>`,
    )
    .join('\n');

  const bodyHtml = `
    <nav style="font-size:13px;margin-bottom:16px;"><a href="/">CircuitCraft Home</a> / Compare Boards</nav>
    <h1>Compare ${boards.length} Arduino, ESP32, Raspberry Pi &amp; Motherboard Specs Side-by-Side</h1>
    <p>Compare MCU clock speeds, operating voltages, wireless connectivity, and GPIO counts across all ${boards.length} hardware boards supported in CircuitCraft (Circuit Craft).</p>
    <table border="1" cellpadding="6" cellspacing="0" style="border-collapse:collapse;width:100%;">
      <thead><tr><th>Board</th><th>MCU / Chip</th><th>Clock</th><th>Logic</th><th>Connectivity</th><th>Pins</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
  `;

  return {
    relativePath: 'compare.html',
    html: injectPageHeadAndBody(templateHtml, {
      ...meta,
      jsonLdGraph: [buildWebAppSchemaNode()],
      bodyHtml,
    }),
  };
}

export function buildSitemapXml(
  boards: readonly BoardSpec[],
  missions: readonly CircuitMission[],
  lastmod = '2026-11-30',
): string {
  const entries: Array<{ loc: string; priority: string; changefreq: string }> = [
    { loc: `${SITE_ORIGIN}/`, priority: '1.0', changefreq: 'daily' },
    { loc: `${SITE_ORIGIN}/workbench`, priority: '0.9', changefreq: 'weekly' },
    { loc: `${SITE_ORIGIN}/compare`, priority: '0.85', changefreq: 'weekly' },
    { loc: `${SITE_ORIGIN}/quiz`, priority: '0.8', changefreq: 'weekly' },
    { loc: `${SITE_ORIGIN}/lesson`, priority: '0.8', changefreq: 'weekly' },
    { loc: `${SITE_ORIGIN}/faq`, priority: '0.75', changefreq: 'monthly' },
    ...boards.map((b) => ({
      loc: getCanonicalUrl(getBoardPath(b.id)),
      priority: '0.85',
      changefreq: 'weekly',
    })),
    ...missions.map((m) => ({
      loc: getCanonicalUrl(getProjectPath(m.id)),
      priority: '0.8',
      changefreq: 'monthly',
    })),
  ];

  const xmlUrls = entries
    .map(
      (e) => `  <url>
    <loc>${escapeHtml(e.loc)}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>${e.changefreq}</changefreq>
    <priority>${e.priority}</priority>
  </url>`,
    )
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${xmlUrls}\n</urlset>\n`;
}

export function buildLlmsTxt(
  boards: readonly BoardSpec[],
  missions: readonly CircuitMission[],
): string {
  const boardLines = boards
    .map((b) => `- [${b.name}](${getCanonicalUrl(getBoardPath(b.id))}): ${b.summary.en}`)
    .join('\n');
  const missionLines = missions
    .map((m) => `- [${m.title.en}](${getCanonicalUrl(getProjectPath(m.id))}): ${m.subtitle.en}`)
    .join('\n');

  return `# CircuitCraft (Circuit Craft)
> Free interactive 3D hardware lab, online microcontroller workbench, pinout inspector, and real-time circuit simulator supporting Arduino, ESP32, Raspberry Pi 5, STM32, sensors, transistors, and C/C++/Python execution in 12 languages.

Website: ${SITE_ORIGIN}/
Compare Boards: ${SITE_ORIGIN}/compare
Circuit Workbench: ${SITE_ORIGIN}/workbench
3D Hardware Quiz: ${SITE_ORIGIN}/quiz
Sitemap: ${SITE_ORIGIN}/sitemap.xml

## Supported 3D Boards & Pinouts (${boards.length})
${boardLines}

## Interactive Circuit Projects & Wiring Guides (${missions.length})
${missionLines}
`;
}

export function buildRobotsTxt(): string {
  return `User-agent: *
Allow: /

Host: ${SITE_ORIGIN}
Sitemap: ${SITE_ORIGIN}/sitemap.xml
`;
}

export function buildAllSeoOutputs(
  templateHtml: string,
  boards: readonly BoardSpec[],
  missions: readonly CircuitMission[],
  lastmod = '2026-11-30',
): PrerenderBundleOutput {
  const pages: PrerenderedPageOutput[] = [];

  const homeMeta = buildSeoDocumentMeta({ kind: 'home' }, boards, missions);
  pages.push({
    relativePath: 'index.html',
    html: injectPageHeadAndBody(templateHtml, {
      ...homeMeta,
      jsonLdGraph: [
        buildWebAppSchemaNode(),
        {
          '@type': 'WebSite',
          '@id': `${SITE_ORIGIN}/#website`,
          url: `${SITE_ORIGIN}/`,
          name: 'CircuitCraft',
          alternateName: 'Circuit Craft',
          description: homeMeta.description,
        },
        buildFaqSchemaNode(),
      ],
      bodyHtml: buildHomeBodyHtml(boards, missions),
    }),
  });

  pages.push(buildComparePageHtml(templateHtml, boards, missions));

  for (const section of ['workbench', 'quiz', 'lesson', 'faq'] as const) {
    const secMeta = buildSeoDocumentMeta({ kind: 'section', section }, boards, missions);
    pages.push({
      relativePath: `${section}.html`,
      html: injectPageHeadAndBody(templateHtml, {
        ...secMeta,
        jsonLdGraph: [
          buildWebAppSchemaNode(),
          ...(section === 'faq' ? [buildFaqSchemaNode()] : []),
        ],
        bodyHtml: `<h1>${escapeHtml(secMeta.title)}</h1><p>${escapeHtml(secMeta.description)}</p>${buildHomeBodyHtml(boards, missions)}`,
      }),
    });
  }

  for (const board of boards) {
    pages.push(buildBoardPageHtml(templateHtml, board, boards, missions));
  }

  for (const mission of missions) {
    pages.push(buildProjectPageHtml(templateHtml, mission, boards, missions));
  }

  return {
    pages,
    sitemapXml: buildSitemapXml(boards, missions, lastmod),
    robotsTxt: buildRobotsTxt(),
    llmsTxt: buildLlmsTxt(boards, missions),
  };
}
