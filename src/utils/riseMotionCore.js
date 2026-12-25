/**
 * riseMotionCore.js - Framework-agnostic rise-motion engine for text inputs.
 * 
 * Requirements:
 * - Animating ONLY transform and opacity.
 * - Render typed value as a row of inline character spans over a transparent native input.
 * - Each new character animates: opacity 0 -> 1, translateY 9px -> 0 over ~220ms cubic-bezier(0.16, 1, 0.3, 1).
 * - Deleted characters remove instantly.
 * - Never animate on programmatic changes — only user keystrokes.
 * - Under reduced-motion, characters display instantly.
 */

let charCounter = 0;
export function createCharId() {
  charCounter = (charCounter + 1) % 1000000;
  return `rc_${Date.now().toString(36)}_${charCounter}`;
}

/**
 * Diffs previous character items with new raw string value.
 * @param {Array<{id: string, rawChar: string, displayChar: string, animate: boolean}>} prevItems 
 * @param {string} nextRawValue 
 * @param {boolean} isUserKeystroke 
 * @param {boolean} isPassword 
 * @returns {Array<{id: string, rawChar: string, displayChar: string, animate: boolean}>}
 */
export function diffRiseCharacters(prevItems = [], nextRawValue = '', isUserKeystroke = false, isPassword = false) {
  const nextChars = Array.from(nextRawValue || '');
  const prevChars = prevItems.map(item => item.rawChar);

  // Helper to format displayed character (bullet for password, non-breaking space for spaces)
  const formatChar = (c) => {
    if (isPassword) return '•';
    if (c === ' ') return '\u00A0';
    return c;
  };

  // If no user keystroke (programmatic change, init, or reset), do not animate any character
  if (!isUserKeystroke) {
    return nextChars.map((c) => ({
      id: createCharId(),
      rawChar: c,
      displayChar: formatChar(c),
      animate: false,
    }));
  }

  // Find common prefix length
  let prefixLen = 0;
  while (
    prefixLen < prevChars.length &&
    prefixLen < nextChars.length &&
    prevChars[prefixLen] === nextChars[prefixLen]
  ) {
    prefixLen++;
  }

  // Find common suffix length
  let suffixLen = 0;
  while (
    suffixLen < (prevChars.length - prefixLen) &&
    suffixLen < (nextChars.length - prefixLen) &&
    prevChars[prevChars.length - 1 - suffixLen] === nextChars[nextChars.length - 1 - suffixLen]
  ) {
    suffixLen++;
  }

  const result = [];

  // 1. Preserved Prefix (keep existing item reference, animate: false)
  for (let i = 0; i < prefixLen; i++) {
    const existing = prevItems[i];
    result.push({
      id: existing ? existing.id : createCharId(),
      rawChar: nextChars[i],
      displayChar: formatChar(nextChars[i]),
      animate: false,
    });
  }

  // 2. Newly Inserted Characters (these animate!)
  const insertedCount = nextChars.length - prefixLen - suffixLen;
  for (let i = 0; i < insertedCount; i++) {
    const charIndex = prefixLen + i;
    result.push({
      id: createCharId(),
      rawChar: nextChars[charIndex],
      displayChar: formatChar(nextChars[charIndex]),
      animate: true,
    });
  }

  // 3. Preserved Suffix (keep existing item reference, animate: false)
  const prevSuffixStart = prevChars.length - suffixLen;
  const nextSuffixStart = nextChars.length - suffixLen;
  for (let i = 0; i < suffixLen; i++) {
    const existing = prevItems[prevSuffixStart + i];
    result.push({
      id: existing ? existing.id : createCharId(),
      rawChar: nextChars[nextSuffixStart + i],
      displayChar: formatChar(nextChars[nextSuffixStart + i]),
      animate: false,
    });
  }

  return result;
}

/**
 * Framework-agnostic vanilla JS helper to attach rise motion directly to any HTMLInputElement.
 * @param {HTMLInputElement} inputEl 
 * @param {Object} options 
 * @returns {{ destroy: () => void, update: () => void }}
 */
export function attachRiseMotion(inputEl, options = {}) {
  if (!inputEl || !inputEl.parentElement) return { destroy: () => {}, update: () => {} };

  // Create overlay container
  const overlay = document.createElement('div');
  overlay.className = 'rise-input-overlay';
  overlay.setAttribute('aria-hidden', 'true');
  inputEl.classList.add('rise-native-input');

  // Insert overlay right before the input in DOM
  inputEl.parentElement.style.position = 'relative';
  inputEl.parentElement.insertBefore(overlay, inputEl);

  let currentItems = [];
  let isUserKeystroke = false;

  const syncMetrics = () => {
    const style = window.getComputedStyle(inputEl);
    overlay.style.paddingTop = style.paddingTop;
    overlay.style.paddingRight = style.paddingRight;
    overlay.style.paddingBottom = style.paddingBottom;
    overlay.style.paddingLeft = style.paddingLeft;
    overlay.style.fontFamily = style.fontFamily;
    overlay.style.fontSize = style.fontSize;
    overlay.style.fontWeight = style.fontWeight;
    overlay.style.letterSpacing = style.letterSpacing;
    overlay.style.lineHeight = style.lineHeight;
    overlay.style.color = style.color;
    overlay.style.textAlign = style.textAlign;
  };

  const renderSpans = (items) => {
    overlay.innerHTML = '';
    const frag = document.createDocumentFragment();
    items.forEach(item => {
      const span = document.createElement('span');
      span.className = `rise-char ${item.animate ? 'is-animating' : ''}`;
      span.textContent = item.displayChar;
      frag.appendChild(span);
    });
    overlay.appendChild(frag);
    overlay.scrollLeft = inputEl.scrollLeft;
  };

  const update = () => {
    const isPassword = inputEl.type === 'password';
    currentItems = diffRiseCharacters(currentItems, inputEl.value, isUserKeystroke, isPassword);
    renderSpans(currentItems);
    isUserKeystroke = false;
  };

  const onKeyDown = () => {
    isUserKeystroke = true;
  };

  const onBeforeInput = (e) => {
    if (e.isTrusted) isUserKeystroke = true;
  };

  const onInput = (e) => {
    if (e.isTrusted) isUserKeystroke = true;
    update();
  };

  const onScroll = () => {
    overlay.scrollLeft = inputEl.scrollLeft;
  };

  syncMetrics();
  update();

  inputEl.addEventListener('keydown', onKeyDown);
  inputEl.addEventListener('beforeinput', onBeforeInput);
  inputEl.addEventListener('input', onInput);
  inputEl.addEventListener('scroll', onScroll);
  window.addEventListener('resize', syncMetrics);

  return {
    destroy: () => {
      inputEl.removeEventListener('keydown', onKeyDown);
      inputEl.removeEventListener('beforeinput', onBeforeInput);
      inputEl.removeEventListener('input', onInput);
      inputEl.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', syncMetrics);
      if (overlay.parentElement) overlay.remove();
      inputEl.classList.remove('rise-native-input');
    },
    update,
  };
}
