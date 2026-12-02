/**
 * parseText(text) -> array of tokens in original order:
 *   { type: 'text' | 'link' | 'email' | 'mention' | 'phone',
 *     value: string, start: number, end: number }
 *
 * Joining every token's `value` gives back the original text exactly.
 *
 * Compatibility: no named groups, no lookbehind, no matchAll, so it runs
 * on any React Native JS engine (older Hermes, JSC).
 */

// Numbered groups: 1 = link, 2 = email, 3 = mention, 4 = phone
const TYPES = [null, 'link', 'email', 'mention', 'phone'];

const PATTERN_SOURCE = [
  '(\\b(?:https?:\\/\\/|www\\.)[^\\s<>"\']+)',
  '(\\b[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\\.[A-Za-z0-9-]+)+\\b)',
  '(@[A-Za-z0-9_]{1,30}\\b)',
  '([+(]?\\d[\\d\\s().-]{5,18}\\d(?!\\w))',
].join('|');

const TRAILING_PUNCT = /[.,;:!?)\]}'"]+$/;
const DATE_LIKE =
  /^\d{4}[-/.]\d{1,2}[-/.]\d{1,2}$|^\d{1,2}[-/.]\d{1,2}[-/.]\d{2,4}$/;

function isValidPhone(raw) {
  const digits = raw.replace(/\D/g, '');
  if (digits.length < 7 || digits.length > 15) return false;
  if (DATE_LIKE.test(raw.trim())) return false;
  return true;
}

export function parseText(text) {
  const tokens = [];
  if (!text) return tokens;

  const regex = new RegExp(PATTERN_SOURCE, 'g'); // fresh lastIndex each call
  let cursor = 0;
  let match;

  const pushText = (end) => {
    if (end > cursor) {
      tokens.push({
        type: 'text',
        value: text.slice(cursor, end),
        start: cursor,
        end,
      });
    }
  };

  while ((match = regex.exec(text)) !== null) {
    let type = null;
    for (let i = 1; i < TYPES.length; i++) {
      if (match[i] !== undefined) {
        type = TYPES[i];
        break;
      }
    }
    if (!type) continue;

    let value = match[0];
    const start = match.index;
    const prev = start > 0 ? text.charAt(start - 1) : '';

    if (type === 'link') {
      value = value.replace(TRAILING_PUNCT, '');
    } else if (type === 'mention') {
      // not part of a word, email or another mention
      if (/[\w@.]/.test(prev)) continue;
    } else if (type === 'phone') {
      if (/[\w+]/.test(prev)) continue;
      value = value.replace(/[\s.-]+$/, '');
      if (!isValidPhone(value)) continue;
    }

    if (start < cursor) continue;

    pushText(start);
    const end = start + value.length;
    tokens.push({ type, value, start, end });
    cursor = end;
  }

  pushText(text.length);
  return tokens;
}

export function extract(text, type) {
  return parseText(text)
    .filter((t) => t.type === type)
    .map((t) => t.value);
}