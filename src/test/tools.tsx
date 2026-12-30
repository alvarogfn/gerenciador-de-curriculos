import { createInstance, type i18n } from 'i18next';
import type { ReactNode } from 'react';
import { I18nextProvider, initReactI18next } from 'react-i18next';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, test } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import {
  render as browserRender,
  type ComponentRenderOptions,
  type RenderResult,
} from 'vitest-browser-react';
import { i18nConfig } from '@/i18n/i18n';
import { DEFAULT_LOCALE, type Locale } from '@/i18n/locale';

export interface CustomRenderOptions extends ComponentRenderOptions {
  readonly locale?: Locale;
}

function createTestI18n(locale: Locale): i18n {
  const instance = createInstance();
  void instance.use(initReactI18next).init({
    ...i18nConfig,
    initAsync: false,
    lng: locale,
  });
  return instance;
}

async function render(
  ui: ReactNode,
  { locale = DEFAULT_LOCALE, wrapper: UserWrapper, ...options }: CustomRenderOptions = {},
): Promise<RenderResult> {
  const testI18n = createTestI18n(locale);
  const Wrapper = ({ children }: { readonly children: ReactNode }): ReactNode => (
    <I18nextProvider i18n={testI18n}>
      {UserWrapper ? <UserWrapper>{children}</UserWrapper> : children}
    </I18nextProvider>
  );
  return browserRender(ui, { ...options, wrapper: Wrapper });
}

export {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  page,
  render,
  test,
  userEvent,
};
