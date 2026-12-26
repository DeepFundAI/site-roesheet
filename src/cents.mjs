// Strict BigInt integer-cent money arithmetic, Gregorian YYYY-MM-DD validation,
// and Service Canada W-2.0 UTF-8 restricted charset / XML escaping helpers.
// Never silently coerces blank, negative, currency-formatted, or malformed values to zero.

export const MAX_PP_AMOUNT_CENTS = 99999999n;       // $999,999.99 single pay-period cap
export const MAX_B15B_TOTAL_CENTS = 999999999n;     // $9,999,999.99 total insurable earnings cap
export const MAX_BLK_UTF8_BYTES = 1048576;          // 1 MB (1,048,576 bytes) Service Canada ROE Web limit

export function parseStrictCents(raw, { allowZero = true, maxCents = MAX_B15B_TOTAL_CENTS, label = 'Amount' } = {}) {
  if (typeof raw === 'bigint') {
    if (allowZero ? raw < 0n : raw <= 0n) {
      return { ok: false, cents: null, error: `${label} must be ${allowZero ? '$0.00 or greater' : 'greater than $0.00'}.` };
    }
    if (raw > maxCents) return { ok: false, cents: null, error: `${label} exceeds maximum ${formatCad(maxCents)}.` };
    return { ok: true, cents: raw, error: null };
  }
  const s = String(raw ?? '').trim();
  if (!s) return { ok: false, cents: null, error: `${label} is blank or missing.` };
  if (/[\$,]/.test(s)) {
    return { ok: false, cents: null, error: `${label} "${s}" must be a plain decimal without "$" or commas.` };
  }
  if (s.startsWith('-')) {
    return { ok: false, cents: null, error: `${label} "${s}" cannot be negative.` };
  }
  if (!/^\d+(?:\.\d{1,2})?$/.test(s)) {
    return { ok: false, cents: null, error: `${label} "${s}" is invalid (expected plain decimal with up to 2 decimal places).` };
  }
  const [whole, frac = ''] = s.split('.');
  const cents = BigInt(whole) * 100n + BigInt(frac.padEnd(2, '0'));
  if (!allowZero && cents <= 0n) {
    return { ok: false, cents: null, error: `${label} "${s}" must be strictly greater than $0.00.` };
  }
  if (cents > maxCents) {
    return { ok: false, cents: null, error: `${label} "${s}" exceeds maximum ${formatCad(maxCents)}.` };
  }
  return { ok: true, cents, error: null };
}

export function formatCad(cents) {
  if (cents === null || cents === undefined) return 'INVALID';
  const val = typeof cents === 'bigint' ? cents : BigInt(cents);
  const neg = val < 0n;
  const abs = neg ? -val : val;
  const dollars = abs / 100n;
  const rem = (abs % 100n).toString().padStart(2, '0');
  const withCommas = dollars.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${neg ? '-$' : '$'}${withCommas}.${rem}`;
}

export function formatPlainDecimal(cents) {
  if (cents === null || cents === undefined) return '';
  const val = typeof cents === 'bigint' ? cents : BigInt(cents);
  const neg = val < 0n;
  const abs = neg ? -val : val;
  const dollars = abs / 100n;
  const rem = (abs % 100n).toString().padStart(2, '0');
  return `${neg ? '-' : ''}${dollars.toString()}.${rem}`;
}

export function isValidIsoDate(raw) {
  const s = String(raw ?? '').trim();
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!m) return false;
  const y = Number.parseInt(m[1], 10);
  const mo = Number.parseInt(m[2], 10);
  const d = Number.parseInt(m[3], 10);
  if (y < 1900 || y > 2100 || mo < 1 || mo > 12 || d < 1 || d > 31) return false;
  const dt = new Date(Date.UTC(y, mo - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === mo - 1 && dt.getUTCDate() === d;
}

export function utf8ByteLength(str) {
  return new TextEncoder().encode(String(str ?? '')).length;
}

// Service Canada W-2.0 accepts printable ASCII + Canadian French Latin-1 accented characters (0xA0-0xFF) + whitespace \t\r\n.
// Rejects ASCII control characters and out-of-range symbols/emoji.
export function findDisallowedChars(text) {
  const s = String(text ?? '');
  const bad = [];
  for (let i = 0; i < s.length; i += 1) {
    const cp = s.codePointAt(i);
    if (cp > 0xFFFF) {
      bad.push({ index: i, char: String.fromCodePoint(cp), code: `U+${cp.toString(16).toUpperCase()}` });
      i += 1;
      if (bad.length >= 5) break;
      continue;
    }
    const isWs = cp === 0x09 || cp === 0x0A || cp === 0x0D;
    const isAsciiPrint = cp >= 0x20 && cp <= 0x7E;
    const isLatin1Supplement = cp >= 0xA0 && cp <= 0xFF;
    const isCommonPunct = cp === 0x2018 || cp === 0x2019 || cp === 0x201C || cp === 0x201D || cp === 0x2013 || cp === 0x2014;
    if (!isWs && !isAsciiPrint && !isLatin1Supplement && !isCommonPunct) {
      bad.push({ index: i, char: s[i], code: `U+${cp.toString(16).toUpperCase().padStart(4, '0')}` });
      if (bad.length >= 5) break;
    }
  }
  return bad;
}

export function escapeXml(raw) {
  return String(raw ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function maskSin(sin, reveal = false) {
  const digits = String(sin ?? '').replace(/\D/g, '');
  if (digits.length !== 9) return String(sin ?? '') || '-';
  if (reveal) return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6, 9)}`;
  return `***-***-${digits.slice(6, 9)}`;
}
