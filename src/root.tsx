import 'virtual:uno.css';
import './styles/main.css';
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

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <Meta />
        <Links />
      </head>
      <body className="bg-[#F6F5F1] text-slate-900 dark:bg-[#0b1120] dark:text-slate-100 font-sans antialiased">
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App() {
  return <Outlet />;
}

export function ErrorBoundary({ error }: { error: unknown }) {
  let title = 'Erro inesperado';
  let details = 'Ocorreu um erro ao carregar esta página.';

  if (isRouteErrorResponse(error)) {
    title = error.status === 404 ? 'Página não encontrada' : `Erro ${error.status}`;
    details = error.statusText || details;
  } else if (error instanceof Error) {
    details = error.message;
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F6F5F1] dark:bg-[#0b1120] p-6">
      <div className="card-surface max-w-md p-6 text-center space-y-2">
        <h1 className="text-lg font-semibold text-slate-900 dark:text-slate-100">{title}</h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">{details}</p>
        <a href="/" className="btn-primary inline-flex mt-2">
          Voltar ao início
        </a>
      </div>
    </main>
  );
}
