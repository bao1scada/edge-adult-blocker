// content.js — Content script for PureWeb Adult Content Blocker
// Runs at document_start on all URLs

(function () {
  'use strict';

  // Do not run on extension pages (BUG-04 fix: strict origin check, no backdoor)
  const extOrigin = chrome.runtime.getURL('').replace(/\/$/, '');
  if (location.protocol === 'chrome-extension:' || location.origin === extOrigin) {
    return;
  }

  let pageBlocked = false;
  let lastCheckTime = 0;
  const CHECK_DEBOUNCE_MS = 300;
  let debounceTimer = null;

  const ADULT_RATING_VALUES = ['adult', 'mature', 'rta-5042-1996-1400-1577-rta'];

  // Unambiguous adult terms (BUG-05 fix: removed loose words like naked/nude/erotic)
  const ADULT_KEYWORDS = [
    'porn', 'xxx', 'sex video', 'adult video',
    'hentai', 'nsfw',
    'phim sex', 'clip nong', 'vlxx', 'dit nhau', 'thu dam'
  ];

  /**
   * Remove Vietnamese diacritics and normalize text for robust matching.
   */
  function normalizeText(str) {
    if (!str) return '';
    return str
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'd');
  }

  /**
   * Match adult keyword against text using word boundary where appropriate.
   */
  function containsKeyword(raw, norm, kw) {
    const rawLower = raw.toLowerCase();
    const normLower = norm.toLowerCase();
    const kwLower = kw.toLowerCase();

    if (kwLower.includes(' ')) {
      return rawLower.includes(kwLower) || normLower.includes(kwLower);
    }

    if (kwLower === 'xxx' || kwLower === 'nsfw') {
      const boundaryRegex = new RegExp(`(^|[^a-zA-Z0-9])${kwLower}([^a-zA-Z0-9]|$)`, 'i');
      return boundaryRegex.test(rawLower) || boundaryRegex.test(normLower);
    }

    return rawLower.includes(kwLower) || normLower.includes(kwLower);
  }

  /**
   * Check meta tags, document.title, headings, and body text for adult content indicators.
   */
  function checkForAdultContent() {
    if (pageBlocked) return;

    // 1. Meta tag checks (high confidence)
    const metaTags = document.querySelectorAll('meta');
    for (const meta of metaTags) {
      const name = (meta.getAttribute('name') || '').toLowerCase();
      const httpEquiv = (meta.getAttribute('http-equiv') || '').toLowerCase();
      const content = (meta.getAttribute('content') || '').toLowerCase();

      if (name === 'rating' || httpEquiv === 'rating') {
        for (const val of ADULT_RATING_VALUES) {
          if (content.includes(val)) {
            blockPage();
            return;
          }
        }
      }

      if (content.includes('rta-5042-1996-1400-1577-rta')) {
        blockPage();
        return;
      }
    }

    // 2. Document title check
    const rawTitle = document.title || '';
    if (rawTitle) {
      const normTitle = normalizeText(rawTitle);
      for (const kw of ADULT_KEYWORDS) {
        if (containsKeyword(rawTitle, normTitle, kw)) {
          blockPage();
          return;
        }
      }
    }

    // 3. Heading check (h1, h2, h3)
    const headings = document.querySelectorAll('h1, h2, h3');
    for (const h of headings) {
      const hText = h.textContent || '';
      if (!hText.trim()) continue;
      const hNorm = normalizeText(hText);
      for (const kw of ADULT_KEYWORDS) {
        if (containsKeyword(hText, hNorm, kw)) {
          blockPage();
          return;
        }
      }
    }

    // 4. Body content density check (BUG-05 fix: require at least 3 occurrences)
    if (document.body) {
      const bodyText = (document.body.innerText || '').slice(0, 80000);
      if (bodyText) {
        const bodyNorm = normalizeText(bodyText);
        let matchCount = 0;
        for (const kw of ADULT_KEYWORDS) {
          if (containsKeyword(bodyText, bodyNorm, kw)) {
            matchCount++;
            if (matchCount >= 3) {
              blockPage();
              return;
            }
          }
        }
      }
    }
  }

  /**
   * Redirect to standard blocked warning page without destroying DOM (BUG-05 fix).
   */
  function blockPage() {
    if (pageBlocked) return;
    pageBlocked = true;

    try {
      window.stop();
    } catch (e) {}

    window.location.replace(chrome.runtime.getURL('blocked.html'));
  }

  /**
   * Hide SafeSearch toggles on Google and Bing (BUG-27 fix: strict hostname regex).
   */
  function hideUnsafeSearchToggles() {
    const hostname = location.hostname.toLowerCase();
    if (document.querySelector('style[data-adult-blocker="safesearch-protection"]')) {
      return;
    }

    const isGoogle = /(^|\.)google\.[a-z.]+$/.test(hostname);
    const isBing = /(^|\.)bing\.com$/.test(hostname);

    if (!isGoogle && !isBing) return;

    const style = document.createElement('style');
    style.setAttribute('data-adult-blocker', 'safesearch-protection');

    if (isGoogle) {
      style.textContent = `
        [data-safesearch] button,
        #safesearch-toggle,
        [aria-label*="SafeSearch" i],
        [aria-label*="Tìm kiếm an toàn" i],
        .safe-search-toggle,
        div[data-ved] [aria-label*="SafeSearch" i],
        a[href*="safe=off"],
        div[jscontroller] [aria-label*="SafeSearch" i],
        #fbar #ss-status,
        .ss-toggle,
        [data-hveid] [aria-label*="SafeSearch" i],
        a[href*="preferences"][href*="safe"],
        form[action*="setprefs"] input[name="safe"],
        #sw-safesearch,
        .safesearch-card,
        [data-name="safe"],
        input[name="safe"],
        g-dropdown-menu [aria-label*="SafeSearch" i],
        g-menu-item [aria-label*="SafeSearch" i] {
          display: none !important;
          pointer-events: none !important;
          visibility: hidden !important;
          opacity: 0 !important;
          height: 0 !important;
          width: 0 !important;
          margin: 0 !important;
          padding: 0 !important;
        }
      `;
    } else if (isBing) {
      style.textContent = `
        #b_options .safesearch,
        a[href*="safesearch" i],
        .b_safesearch,
        .b_safesearch_m,
        #b_safesearch,
        .b_safesearch_drop,
        [aria-label*="SafeSearch" i],
        [aria-label*="Tìm kiếm An toàn" i],
        #hbsettings_safesearch,
        .b_toggle[data-id*="safesearch" i] {
          display: none !important;
          pointer-events: none !important;
          visibility: hidden !important;
          opacity: 0 !important;
          height: 0 !important;
          width: 0 !important;
          margin: 0 !important;
          padding: 0 !important;
        }
      `;
    }

    (document.head || document.documentElement).appendChild(style);
  }

  /**
   * Debounced check handler for MutationObserver.
   */
  function debouncedCheck() {
    if (pageBlocked) return;
    const now = Date.now();
    if (now - lastCheckTime < CHECK_DEBOUNCE_MS) {
      if (!debounceTimer) {
        debounceTimer = setTimeout(() => {
          debounceTimer = null;
          lastCheckTime = Date.now();
          checkForAdultContent();
        }, CHECK_DEBOUNCE_MS);
      }
      return;
    }
    lastCheckTime = now;
    checkForAdultContent();
  }

  // Initial execution at document_start
  checkForAdultContent();
  hideUnsafeSearchToggles();

  // Watch for dynamic DOM changes (BUG-26 fix)
  const observer = new MutationObserver(debouncedCheck);
  if (document.documentElement) {
    try {
      observer.observe(document.documentElement, {
        childList: true,
        subtree: true
      });
    } catch (e) {}
  }

  document.addEventListener('DOMContentLoaded', () => {
    if (!pageBlocked) {
      checkForAdultContent();
      hideUnsafeSearchToggles();
    }
  });

  window.addEventListener('load', () => {
    if (!pageBlocked) {
      checkForAdultContent();
    }
  });
})();