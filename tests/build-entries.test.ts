import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import viteConfig from '../vite.config';

// Guards against the bug fixed in ca18a14: pages linked from nav/footer/sitemap
// but missing from vite.config.ts rollupOptions.input are never emitted to
// dist/public and 404 in production.

const repoRoot = fileURLToPath(new URL('..', import.meta.url));
const clientDir = path.join(repoRoot, 'client');
const sitemapPath = path.join(clientDir, 'public', 'sitemap.xml');

const input = (viteConfig as { build?: { rollupOptions?: { input?: unknown } } })
  .build?.rollupOptions?.input as Record<string, string> | undefined;

if (!input || typeof input !== 'object') {
  throw new Error('Could not read rollupOptions.input from vite.config.ts');
}

/** Basenames of the HTML files registered as build entries, e.g. "sunny.html". */
const entryPages = new Set(Object.values(input).map((p) => path.basename(p)));

/**
 * Normalize an href/URL path to a client page basename, or null if it is not a local page.
 * Canonical URLs are extensionless ("/agentic" serves client/agentic.html), so a
 * single-segment path without an extension maps to "<segment>.html".
 */
function toPageName(href: string): string | null {
  if (/^(https?:|mailto:|tel:|#)/i.test(href)) return null;
  const withoutHashOrQuery = href.split(/[#?]/)[0];
  if (withoutHashOrQuery === '/' || withoutHashOrQuery === '') return 'index.html';
  const cleaned = withoutHashOrQuery.replace(/^\.?\//, '');
  if (cleaned.endsWith('.html')) return cleaned;
  if (/^[\w-]+$/.test(cleaned)) return `${cleaned}.html`;
  return null;
}

/** Collect local .html pages linked from <nav> and <footer> blocks of every client/*.html file. */
function collectNavFooterRefs(): Map<string, Set<string>> {
  const refs = new Map<string, Set<string>>();
  const htmlFiles = fs
    .readdirSync(clientDir)
    .filter((f) => f.endsWith('.html'));

  for (const file of htmlFiles) {
    const content = fs.readFileSync(path.join(clientDir, file), 'utf-8');
    const blocks = content.match(/<(nav|footer)[\s>][\s\S]*?<\/\1>/gi) ?? [];
    for (const block of blocks) {
      for (const match of block.matchAll(/href="([^"]+)"/g)) {
        const page = toPageName(match[1]);
        if (page) {
          if (!refs.has(page)) refs.set(page, new Set());
          refs.get(page)!.add(`client/${file} (nav/footer)`);
        }
      }
    }
  }
  return refs;
}

/** Collect .html pages (and "/") listed in client/public/sitemap.xml <loc> entries. */
function collectSitemapRefs(refs: Map<string, Set<string>>): void {
  const sitemap = fs.readFileSync(sitemapPath, 'utf-8');
  for (const match of sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)) {
    const pathname = new URL(match[1]).pathname;
    const page = pathname === '/' ? 'index.html' : toPageName(pathname);
    if (page) {
      if (!refs.has(page)) refs.set(page, new Set());
      refs.get(page)!.add('client/public/sitemap.xml');
    }
  }
}

describe('vite.config.ts rollupOptions.input stays in sync with linked pages', () => {
  const referencedPages = collectNavFooterRefs();
  collectSitemapRefs(referencedPages);

  it('finds pages referenced from nav/footer/sitemap (sanity check)', () => {
    expect(referencedPages.size).toBeGreaterThan(0);
  });

  it('registers every linked page as a build entry', () => {
    const missing = [...referencedPages.entries()]
      .filter(([page]) => !entryPages.has(page))
      .map(([page, sources]) => `  ${page} — linked from: ${[...sources].join(', ')}`);

    expect(
      missing,
      `These pages are linked from nav/footer/sitemap.xml but missing from ` +
        `rollupOptions.input in vite.config.ts, so they will not be emitted to ` +
        `dist/public and will 404 in production:\n${missing.join('\n')}\n` +
        `Add each one to rollupOptions.input.`
    ).toEqual([]);
  });

  it('maps every build entry to an existing client/*.html file', () => {
    const broken = Object.entries(input)
      .filter(([, filePath]) => !fs.existsSync(filePath))
      .map(([name, filePath]) => `  ${name}: ${filePath}`);

    expect(
      broken,
      `These rollupOptions.input entries in vite.config.ts point to files that ` +
        `do not exist:\n${broken.join('\n')}`
    ).toEqual([]);
  });
});
