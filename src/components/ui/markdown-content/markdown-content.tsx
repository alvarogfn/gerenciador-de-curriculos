import type { ReactNode } from 'react';

export interface MarkdownContentProps {
  readonly className?: string;
  readonly content: string;
}

const SAFE_URL_PATTERN = /^https?:\/\//i;
const INLINE_TOKEN_PATTERN =
  /(\[[^\]]+\]\([^)\s]+\)|`[^`]+`|\*\*[^*]+\*\*|__[^_]+__|\*[^*\n]+\*|_[^_\n]+_)/g;

function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const parts = text.split(INLINE_TOKEN_PATTERN);
  return parts.map((part, idx) => {
    const key = `${keyPrefix}-${idx}`;
    if (!part) return null;

    if (part.startsWith('[') && part.includes('](') && part.endsWith(')')) {
      const splitIdx = part.indexOf('](');
      const label = part.slice(1, splitIdx);
      const rawUrl = part.slice(splitIdx + 2, -1);
      if (SAFE_URL_PATTERN.test(rawUrl)) {
        return (
          <a
            className="text-teal-700 underline underline-offset-2 hover:text-teal-800 dark:text-teal-300 dark:hover:text-teal-200"
            href={rawUrl}
            key={key}
            rel="noopener noreferrer"
            target="_blank"
          >
            {label}
          </a>
        );
      }
      return label;
    }

    if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
      return (
        <code
          className="rounded bg-slate-100 px-1 py-0.5 font-mono text-[0.85em] text-slate-800 dark:bg-slate-800 dark:text-slate-200"
          key={key}
        >
          {part.slice(1, -1)}
        </code>
      );
    }

    if (
      (part.startsWith('**') && part.endsWith('**') && part.length > 4) ||
      (part.startsWith('__') && part.endsWith('__') && part.length > 4)
    ) {
      return (
        <strong className="font-semibold text-slate-900 dark:text-slate-100" key={key}>
          {renderInline(part.slice(2, -2), `${key}-b`)}
        </strong>
      );
    }

    if (
      (part.startsWith('*') && part.endsWith('*') && part.length > 2) ||
      (part.startsWith('_') && part.endsWith('_') && part.length > 2)
    ) {
      return (
        <em className="italic" key={key}>
          {renderInline(part.slice(1, -1), `${key}-i`)}
        </em>
      );
    }

    return part;
  });
}

function renderHeading(level: number, text: string, key: string): ReactNode {
  const inline = renderInline(text, key);
  if (level === 1) {
    return (
      <h1 className="text-lg font-bold text-slate-900 dark:text-slate-100" key={key}>
        {inline}
      </h1>
    );
  }
  if (level === 2) {
    return (
      <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100" key={key}>
        {inline}
      </h2>
    );
  }
  return (
    <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100" key={key}>
      {inline}
    </h3>
  );
}

/**
 * Renders safe Markdown as React elements without dangerouslySetInnerHTML.
 * Preserves single line breaks inside metadata blocks and blocks unsafe URL schemes.
 */
export function MarkdownContent({ className = '', content }: MarkdownContentProps): ReactNode {
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  const blocks: ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const rawLine = lines[i] ?? '';
    const trimmed = rawLine.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    if (trimmed.startsWith('```')) {
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !(lines[i] ?? '').trim().startsWith('```')) {
        codeLines.push(lines[i] ?? '');
        i += 1;
      }
      i += 1;
      blocks.push(
        <pre
          className="overflow-x-auto rounded-lg border border-slate-200 bg-slate-50 p-3 font-mono text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          key={`code-${i}`}
        >
          <code>{codeLines.join('\n')}</code>
        </pre>,
      );
      continue;
    }

    const headingMatch = trimmed.match(/^(#{1,6})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1]?.length ?? 1;
      const headingText = headingMatch[2] ?? '';
      blocks.push(renderHeading(level, headingText, `h-${i}`));
      i += 1;
      continue;
    }

    if (/^([-*_]){3,}$/.test(trimmed)) {
      blocks.push(<hr className="border-slate-200 dark:border-slate-700" key={`hr-${i}`} />);
      i += 1;
      continue;
    }

    if (trimmed.startsWith('> ')) {
      const quoteLines: Array<{ lineNo: number; text: string }> = [];
      while (i < lines.length && (lines[i] ?? '').trim().startsWith('> ')) {
        quoteLines.push({ lineNo: i, text: (lines[i] ?? '').trim().slice(2) });
        i += 1;
      }
      blocks.push(
        <blockquote
          className="border-l-2 border-teal-500 pl-3 italic text-slate-600 dark:text-slate-300"
          key={`bq-${i}`}
        >
          {quoteLines.map((entry) => (
            <span className="block" key={`bq-${entry.lineNo}`}>
              {renderInline(entry.text, `bq-${entry.lineNo}`)}
            </span>
          ))}
        </blockquote>,
      );
      continue;
    }

    if (/^[-*+]\s+/.test(trimmed)) {
      const items: Array<{ lineNo: number; text: string }> = [];
      while (i < lines.length && /^[-*+]\s+/.test((lines[i] ?? '').trim())) {
        items.push({ lineNo: i, text: (lines[i] ?? '').trim().replace(/^[-*+]\s+/, '') });
        i += 1;
      }
      blocks.push(
        <ul className="list-disc space-y-1 pl-5" key={`ul-${i}`}>
          {items.map((item) => (
            <li key={`ul-${item.lineNo}`}>{renderInline(item.text, `ul-${item.lineNo}`)}</li>
          ))}
        </ul>,
      );
      continue;
    }

    if (/^\d+\.\s+/.test(trimmed)) {
      const items: Array<{ lineNo: number; text: string }> = [];
      while (i < lines.length && /^\d+\.\s+/.test((lines[i] ?? '').trim())) {
        items.push({ lineNo: i, text: (lines[i] ?? '').trim().replace(/^\d+\.\s+/, '') });
        i += 1;
      }
      blocks.push(
        <ol className="list-decimal space-y-1 pl-5" key={`ol-${i}`}>
          {items.map((item) => (
            <li key={`ol-${item.lineNo}`}>{renderInline(item.text, `ol-${item.lineNo}`)}</li>
          ))}
        </ol>,
      );
      continue;
    }

    const paragraphLines: Array<{ lineNo: number; text: string }> = [];
    while (i < lines.length) {
      const current = (lines[i] ?? '').trim();
      if (
        !current ||
        current.startsWith('```') ||
        /^#{1,6}\s+/.test(current) ||
        /^([-*_]){3,}$/.test(current) ||
        current.startsWith('> ') ||
        /^[-*+]\s+/.test(current) ||
        /^\d+\.\s+/.test(current)
      ) {
        break;
      }
      paragraphLines.push({ lineNo: i, text: current });
      i += 1;
    }

    const firstLineNo = paragraphLines[0]?.lineNo ?? i;
    blocks.push(
      <p className="leading-relaxed" key={`p-${i}`}>
        {paragraphLines.map((entry) => (
          <span
            className={entry.lineNo !== firstLineNo ? 'block' : undefined}
            key={`p-${entry.lineNo}`}
          >
            {renderInline(entry.text, `p-${entry.lineNo}`)}
          </span>
        ))}
      </p>,
    );
  }

  return (
    <div
      className={`space-y-3 text-sm leading-relaxed text-slate-700 dark:text-slate-300 ${className}`.trim()}
    >
      {blocks}
    </div>
  );
}
