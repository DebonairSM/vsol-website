/**
 * Delegated click tracking for conversion-relevant elements.
 *
 * Two ways an element gets tracked:
 *  1. Explicit opt-in via `data-analytics-event` (plus optional
 *     `data-analytics-offer` / `data-analytics-source`) for CTAs whose
 *     purpose isn't derivable from the href (e.g. the Sunny CoWork nav
 *     badge, the "book a meeting" button that opens the booking modal).
 *  2. Automatic detection of outbound Calendly links and mailto links,
 *     anywhere on the site, so those never go untracked just because a
 *     page forgot to annotate its markup. Offer/source labels are read
 *     from the nearest annotated ancestor when present.
 */

import { trackEvent } from './analytics';

const EVENT_ATTR = 'data-analytics-event';
const OFFER_ATTR = 'data-analytics-offer';
const SOURCE_ATTR = 'data-analytics-source';

function labelFor(el: HTMLElement): string {
  return el.getAttribute('aria-label') || el.textContent?.trim() || '';
}

let initialized = false;

export function initConversionTracking(): void {
  if (initialized) return;
  initialized = true;

  document.addEventListener('click', (e) => {
    const target = e.target as HTMLElement | null;
    if (!target) return;

    const explicit = target.closest<HTMLElement>(`[${EVENT_ATTR}]`);
    if (explicit) {
      trackEvent(explicit.getAttribute(EVENT_ATTR)!, {
        offer: explicit.getAttribute(OFFER_ATTR) || undefined,
        source: explicit.getAttribute(SOURCE_ATTR) || undefined,
        label: labelFor(explicit)
      });
    }

    const anchor = target.closest<HTMLAnchorElement>('a[href]');
    if (!anchor) return;

    const href = anchor.getAttribute('href') || '';
    const context = anchor.closest<HTMLElement>(`[${OFFER_ATTR}], [${SOURCE_ATTR}]`);
    const offer = context?.getAttribute(OFFER_ATTR) || undefined;
    const source = context?.getAttribute(SOURCE_ATTR) || undefined;

    if (href.startsWith('mailto:')) {
      trackEvent('mailto_click', { offer, source, label: labelFor(anchor), destination: href });
    } else if (href.includes('calendly.com')) {
      trackEvent('calendly_click', {
        offer: offer || 'consultation',
        source,
        label: labelFor(anchor),
        destination: href
      });
    }
  });
}
