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
  type LoaderFunctionArgs,
  type MetaFunction,
} from 'react-router';
import { DEFAULT_LOCALE, isSupportedLocale, type Locale } from '@/i18n/locale';
import { getLocale, i18nextMiddleware } from '@/i18n/middleware';

export const middleware = [i18nextMiddleware];

export function loader({ context }: LoaderFunctionArgs): { readonly locale: Locale } {
  const detected = getLocale(context as Parameters<typeof getLocale>[0]);
  return { locale: isSupportedLocale(detected) ? detected : DEFAULT_LOCALE };
}

export function shouldRevalidate(): boolean {
  return false;
}

export const meta: MetaFunction = () => [
  { title: 'Gerenciador de Currículos' },
  {
    name: 'description',
    content: 'Gestor de currículos em Typst e vagas com análise de aderência via OpenCode.',
  },
  { name: 'robots', content: 'noindex, nofollow, noarchive, nosnippet, noimageindex' },
  { name: 'googlebot', content: 'noindex, nofollow, noarchive, nosnippet' },
];

export const links: LinksFunction = () => [
  { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
  { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossOrigin: 'anonymous' },
  {
    rel: 'stylesheet',
    href: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap',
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
  return <Outlet />;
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
      <div className="card-surface max-w-md p-6 text-center space-y-2">
        <h1 className="text-lg font-semibold text-slate-900 dark:text-slate-100">{title}</h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">{details}</p>
        <a className="btn-primary inline-flex mt-2" href="/">
          {t('actions.backHome')}
        </a>
      </div>
    </main>
  );
}
