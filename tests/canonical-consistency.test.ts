import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Guards the canonical URL scheme established in PR #3: the public host is
// https://www.vsol.software and content pages are linked extensionless
// (/agentic, not /agentic.html). Policy pages (cookie-policy.html,
// privacy-policy.html) intentionally keep their .html extension and are
// deliberately not part of CONTENT_PAGES.

const repoRoot = fileURLToPath(new URL('..', import.meta.url));
const clientDir = path.join(repoRoot, 'client');

const CANONICAL_HOST = 'https://www.vsol.software';
const CONTENT_PAGES = ['agentic', 'sunny', 'spreadsheet-automation', 'referral', 'talkflow'];

/** Recursively collect .ts files under a directory. */
function collectTsFiles(dir: string): string[] {
  const files: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectTsFiles(full));
    } else if (entry.isFile() && entry.name.endsWith('.ts')) {
      files.push(full);
    }
  }
  return files;
}

describe('canonical URL scheme', () => {
  it('robots.txt advertises the sitemap on the canonical www host', () => {
    const robots = fs.readFileSync(path.join(clientDir, 'public', 'robots.txt'), 'utf-8');
    const sitemapLines = robots
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => /^sitemap:/i.test(line));

    expect(sitemapLines.length, 'robots.txt must declare a Sitemap').toBeGreaterThan(0);
    for (const line of sitemapLines) {
      expect(line).toBe(`Sitemap: ${CANONICAL_HOST}/sitemap.xml`);
    }
  });

  it('no href links a content page with a .html extension', () => {
    const hrefPattern = new RegExp(
      `href=["'][^"']*\\b(?:${CONTENT_PAGES.join('|')})\\.html(?:[?#][^"']*)?["']`,
      'g'
    );

    const files = [
      ...fs
        .readdirSync(clientDir)
        .filter((f) => f.endsWith('.html'))
        .map((f) => path.join(clientDir, f)),
      ...collectTsFiles(path.join(clientDir, 'src')),
    ];

    const offenders: string[] = [];
    for (const file of files) {
      const lines = fs.readFileSync(file, 'utf-8').split(/\r?\n/);
      lines.forEach((line, i) => {
        const matches = line.match(hrefPattern);
        if (matches) {
          offenders.push(`${path.relative(repoRoot, file)}:${i + 1} → ${matches.join(', ')}`);
        }
      });
    }

    expect(
      offenders,
      `Content pages must be linked without .html (use the extensionless canonical URL):\n${offenders.join('\n')}`
    ).toEqual([]);
  });
});
