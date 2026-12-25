/**
 * security.js
 * Comprehensive backend & client-side security defense module for Lovi.
 * 
 * Capabilities:
 * 1. Prototype Pollution Defense: Recursively guards all data payloads against __proto__, constructor, and prototype injection.
 * 2. XSS & HTML Injection Sanitization: Cleans text before persistence or rendering (strips scripts, iframes, and javascript: URIs).
 * 3. Safe URL Validation: Ensures media, avatar, and photobooth links adhere to safe protocols.
 * 4. Action Rate Limiter: In-memory sliding-window throttle to prevent quota exhaustion and packet flooding.
 */

// Disallowed prototype pollution property names
const BANNED_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

// Regex patterns for unsafe HTML / script injection
const DANGEROUS_TAGS_REGEX = /<\s*\/?\s*(script|iframe|object|embed|applet|meta|link|style|form|input)[^>]*>/gi;
const DANGEROUS_LINKS_REGEX = /\s*(javascript:|data:text\/html)[^"'>\s]*/gi;
// Only inside a tag: matching "on" anywhere used to delete words like "only", "song" and "honey" from letters
const EVENT_ATTRIBUTE_REGEX = /(<[a-z][^>]*?)[\s/"']on\w+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]*)/gi;

/**
 * Deeply sanitizes objects against Prototype Pollution and circular reference DoS.
 * @param {*} val - Value to sanitize
 * @param {number} depth - Recursion tracking
 * @returns {*} Sanitized value
 */
export function sanitizeObjectDeep(val, depth = 0) {
  if (depth > 12) return null;
  if (val === undefined) return null;
  if (val === null || typeof val !== 'object') return val;

  // Preserve Firestore Sentinels, Dates, and Blobs
  if (val._methodName || (typeof val.toMillis === 'function') || (val instanceof Date) || (typeof Blob !== 'undefined' && val instanceof Blob)) {
    return val;
  }

  if (Array.isArray(val)) {
    return val
      .filter(item => item !== undefined)
      .map(item => sanitizeObjectDeep(item, depth + 1));
  }

  const clean = {};
  for (const [k, v] of Object.entries(val)) {
    if (BANNED_KEYS.has(k)) {
      console.warn(`[Security Alert] Blocked prototype pollution attempt on key "${k}"`);
      continue;
    }
    if (v !== undefined) {
      clean[k] = sanitizeObjectDeep(v, depth + 1);
    }
  }
  return clean;
}

/**
 * Sanitizes user-provided string inputs to prevent XSS, HTML injection, and control character abuse.
 * @param {string} str - Raw input string
 * @param {number} maxLength - Maximum allowable length (default: 5000)
 * @returns {string} Safe string
 */
export function sanitizeText(str, maxLength = 5000) {
  if (typeof str !== 'string') return '';
  if (!str) return '';

  let sanitized = str
    .replace(DANGEROUS_TAGS_REGEX, '')
    .replace(DANGEROUS_LINKS_REGEX, '');
  for (let before = ''; before !== sanitized;) { before = sanitized; sanitized = sanitized.replace(EVENT_ATTRIBUTE_REGEX, '$1'); }

  if (sanitized.length > maxLength) {
    sanitized = sanitized.slice(0, maxLength);
  }

  return sanitized.trim();
}

/**
 * Validates that an image or media URL is safe to load and display.
 * Rejects javascript:, vbscript:, and malicious data: HTML URIs.
 * @param {string} url - Target URL
 * @returns {boolean} Whether URL is safe
 */
export function isSafeUrl(url) {
  if (!url || typeof url !== 'string') return false;
  const clean = url.trim().toLowerCase();

  // Allowed protocols
  if (clean.startsWith('https://') || clean.startsWith('http://') || clean.startsWith('/')) {
    return true;
  }

  // Safe data URIs (images and videos only, never text/html or scripts)
  if (clean.startsWith('data:image/') || clean.startsWith('data:video/')) {
    return true;
  }

  // Safe blob URIs
  if (clean.startsWith('blob:')) {
    return true;
  }

  return false;
}

/**
 * Sliding-window rate limiter for network operations.
 * Prevents rapid button tapping, write loops, and quota exhaustion attacks.
 * @param {number} maxRequests - Max operations allowed in window
 * @param {number} windowMs - Window duration in milliseconds
 * @returns {Function} Function(key) -> boolean (true if allowed, false if rate limited)
 */
export function createRateLimiter(maxRequests = 30, windowMs = 5000) {
  const timestampsByKey = new Map();

  return function checkRateLimit(key = 'default') {
    const now = Date.now();
    let timestamps = timestampsByKey.get(key) || [];

    // Filter out timestamps outside the active window
    timestamps = timestamps.filter(ts => now - ts < windowMs);

    if (timestamps.length >= maxRequests) {
      console.warn(`[RateLimiter] Rate limit exceeded for action: "${key}". Throttling request.`);
      return false; // Throttled
    }

    timestamps.push(now);
    timestampsByKey.set(key, timestamps);
    return true; // Allowed
  };
}

// Global default rate limiter for live events and syncs (max 60 events per 5 seconds per channel)
export const globalEventRateLimiter = createRateLimiter(60, 5000);
