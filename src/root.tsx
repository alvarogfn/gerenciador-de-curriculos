import { buttonStyles } from '@/components/ui/button/styles';
import { cardStyles } from '@/components/ui/card/styles';
import { cx } from 'cva';
import 'virtual:uno.css';
import './styles/main.css';
import { useEffect, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import {
  isRouteErrorResponse,
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
  type LinksFunction,
  type MetaFunction,
} from 'react-router';
import { AppFooter } from '@/components/layout/app-footer/app-footer';
import { DownloadProgressBanner } from '@/components/layout/download-progress-banner/download-progress-banner';
import { ClientOnly } from '@/components/ui/client-only/client-only';
import { DEFAULT_LOCALE, isSupportedLocale } from '@/i18n/locale';
import { i18nextMiddleware } from '@/i18n/middleware';

export const middleware = [i18nextMiddleware];

export const meta: MetaFunction = () => [
  { title: 'Gerenciador de Currículos' },
  {
    content: 'Gestor de currículos em Typst e vagas com análise de aderência via OpenCode.',
    name: 'description',
  },
  { content: 'noindex, nofollow, noarchive, nosnippet, noimageindex', name: 'robots' },
  { content: 'noindex, nofollow, noarchive, nosnippet', name: 'googlebot' },
];

export const links: LinksFunction = () => [
  { href: 'https://fonts.googleapis.com', rel: 'preconnect' },
  { crossOrigin: 'anonymous', href: 'https://fonts.gstatic.com', rel: 'preconnect' },
  {
    href: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap',
    rel: 'stylesheet',
  },
];

// Applies saved theme or OS preference before first paint to prevent flash
const THEME_INIT_SCRIPT = `(function(){try{var s=localStorage.getItem('curriculo-typst:theme');var d=s?s==='dark':window.matchMedia('(prefers-color-scheme: dark)').matches;document.documentElement.classList.toggle('dark',d);}catch(e){}})();`;
const THEME_SCRIPT_HTML = { __html: THEME_INIT_SCRIPT };

export function Layout({ children }: { readonly children: ReactNode }): ReactNode {
  const { i18n } = useTranslation();
  const lang = isSupportedLocale(i18n.language) ? i18n.language : DEFAULT_LOCALE;
  const dir = i18n.dir(lang);

  useEffect(() => {
    document.documentElement.lang = i18n.language;
    document.documentElement.dir = i18n.dir(i18n.language);
  }, [i18n]);

  return (
    <html dir={dir} lang={lang} suppressHydrationWarning>
      <head>
        <meta charSet="utf-8" />
        <meta content="width=device-width, initial-scale=1" name="viewport" />
        <script dangerouslySetInnerHTML={THEME_SCRIPT_HTML} />
        <Meta />
        <Links />
      </head>
      <body className="bg-surface-page text-slate-900 dark:bg-surface-page-dark dark:text-slate-100 font-sans antialiased">
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App(): ReactNode {
  return (
    <div className="flex min-h-screen flex-col">
      <div className="flex flex-1 flex-col">
        <Outlet />
      </div>
      <AppFooter />
      <ClientOnly>
        <DownloadProgressBanner />
      </ClientOnly>
    </div>
  );
}

export function ErrorBoundary({ error }: { readonly error: unknown }): ReactNode {
  const { t } = useTranslation('common');
  let title: string = t('errors.unexpectedTitle');
  let details: string = t('errors.unexpectedDetails');

  if (isRouteErrorResponse(error)) {
    title = error.status === 404 ? t('errors.notFoundTitle') : `Erro ${error.status}`;
    details = error.statusText || details;
  } else if (error instanceof Error) {
    details = error.message;
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-surface-page dark:bg-surface-page-dark p-6">
      <div className={cx(cardStyles(), 'max-w-md p-6 text-center space-y-2')}>
        <h1 className="text-lg font-semibold text-slate-900 dark:text-slate-100">{title}</h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">{details}</p>
        <a className={cx(buttonStyles({ variant: 'primary' }), 'inline-flex mt-2')} href="/">
          {t('actions.backHome')}
        </a>
      </div>
    </main>
  );
}
