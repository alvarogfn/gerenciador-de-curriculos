import { describe, expect, it } from '@/test/tools';
import {
  DEFAULT_LOCALE,
  detectRequestLocale,
  parseAcceptLanguage,
  parseLocaleCookie,
} from './locale';

describe('i18n locale detection', () => {
  it('parses lng cookie when valid and ignores unsupported values', () => {
    expect(parseLocaleCookie('foo=bar; lng=en; theme=dark')).toBe('en');
    expect(parseLocaleCookie('lng=pt')).toBe('pt');
    expect(parseLocaleCookie('lng=fr')).toBeNull();
    expect(parseLocaleCookie(null)).toBeNull();
  });

  it('parses Accept-Language by quality weight and base subtag', () => {
    expect(parseAcceptLanguage('fr-FR,fr;q=0.9,en-US;q=0.8,pt-BR;q=0.7')).toBe('en');
    expect(parseAcceptLanguage('pt-BR,pt;q=0.9,en;q=0.8')).toBe('pt');
    expect(parseAcceptLanguage('de-DE,fr;q=0.8')).toBeNull();
  });

  it('prefers Cookie over Accept-Language and falls back to pt', () => {
    const withCookie = {
      headers: new Headers({
        'Accept-Language': 'en-US,en;q=0.9',
        Cookie: 'lng=pt',
      }),
    };
    expect(detectRequestLocale(withCookie)).toBe('pt');

    const withHeader = {
      headers: new Headers({
        'Accept-Language': 'en-US,en;q=0.9',
      }),
    };
    expect(detectRequestLocale(withHeader)).toBe('en');

    const withUnsupported = {
      headers: new Headers({
        'Accept-Language': 'fr-FR,fr;q=0.9',
      }),
    };
    expect(detectRequestLocale(withUnsupported)).toBe(DEFAULT_LOCALE);
  });
});
