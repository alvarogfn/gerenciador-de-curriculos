export const SUPPORTED_LOCALES = ['pt', 'en'] as const;
export type Locale = (typeof SUPPORTED_LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'pt';
export const LOCALE_COOKIE_NAME = 'lng';

export function isSupportedLocale(value: unknown): value is Locale {
  return typeof value === 'string' && (SUPPORTED_LOCALES as readonly string[]).includes(value);
}

export function parseLocaleCookie(cookieHeader: null | string): Locale | null {
  if (!cookieHeader) return null;
  const parts = cookieHeader.split(';');
  for (const part of parts) {
    const trimmed = part.trim();
    if (!trimmed.startsWith(`${LOCALE_COOKIE_NAME}=`)) continue;
    const rawValue = trimmed.slice(LOCALE_COOKIE_NAME.length + 1).trim();
    let decoded: string;
    try {
      decoded = decodeURIComponent(rawValue);
    } catch {
      return null;
    }
    if (isSupportedLocale(decoded)) {
      return decoded;
    }
  }
  return null;
}

export function parseAcceptLanguage(header: null | string): Locale | null {
  if (!header) return null;
  const candidates = header
    .split(',')
    .map((entry) => {
      const [langPart, ...params] = entry.trim().split(';');
      const qParam = params.find((p) => p.trim().startsWith('q='));
      const qValue = qParam ? Number.parseFloat(qParam.trim().slice(2)) : 1;
      const base = (langPart ?? '').trim().toLowerCase().split('-')[0] ?? '';
      return { base, q: Number.isFinite(qValue) ? qValue : 0 };
    })
    .filter((item) => item.base.length > 0 && item.q > 0)
    .toSorted((a, b) => b.q - a.q);

  for (const candidate of candidates) {
    if (isSupportedLocale(candidate.base)) {
      return candidate.base;
    }
  }
  return null;
}

export function detectRequestLocale(request: Pick<Request, 'headers'>): Locale {
  const fromCookie = parseLocaleCookie(request.headers.get('Cookie'));
  if (fromCookie) return fromCookie;

  const fromHeader = parseAcceptLanguage(request.headers.get('Accept-Language'));
  if (fromHeader) return fromHeader;

  return DEFAULT_LOCALE;
}

export function persistClientLocale(locale: Locale): void {
  if (typeof document === 'undefined') return;
  document.cookie = `${LOCALE_COOKIE_NAME}=${encodeURIComponent(locale)}; Path=/; Max-Age=31536000; SameSite=Lax`;
}
