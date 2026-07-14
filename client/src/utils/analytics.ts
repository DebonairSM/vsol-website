/**
 * Conversion event tracking
 * Wraps gtag so every event is gated on cookie consent and carries
 * consistent offer/page/source labels for reporting.
 */

import { hasConsentForAll } from './cookie-consent';

export interface AnalyticsEventParams {
  offer?: string;
  source?: string;
  label?: string;
  [key: string]: unknown;
}

/**
 * Send a GA4 event, but only if the user has consented to analytics
 * cookies and gtag has actually loaded. Silently no-ops otherwise so
 * callers never need to check consent themselves.
 */
export function trackEvent(eventName: string, params: AnalyticsEventParams = {}): void {
  if (!hasConsentForAll() || typeof window.gtag !== 'function') {
    return;
  }

  window.gtag('event', eventName, {
    page_path: window.location.pathname,
    ...params
  });
}
