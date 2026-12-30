import mammoth from 'mammoth';
import { sanitizeHtml } from '@/utils/sanitize';
import type { ExtractedFileContent, SupportedFormat, TextItemLike } from './types';

export function detectFormat(fileName: string): SupportedFormat {
  const ext = fileName.toLowerCase().split('.').pop() ?? '';
  if (ext === 'typ' || ext === 'typst') return 'typst';
  if (ext === 'pdf') return 'pdf';
  if (ext === 'docx') return 'docx';
  if (ext === 'md' || ext === 'markdown') return 'markdown';
  return 'text';
}

/**
 * Removes purely stylistic Typst directives so downstream text classification
 * focuses on document content rather than styling boilerplate.
 */
export function stripTypstDirectivesForText(source: string): string {
  return source
    .replace(/\/\/[^\n]*/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^#(import|include)\s+[^\n]*$/gm, '')
    .replace(/^#set\s+[a-zA-Z0-9_.]+\s*\([\s\S]*?\)\s*$/gm, '')
    .replace(/^#show\s+[^\n]*:[\s\S]*?(?=\n\n|\n#|\n=|$)/gm, '')
    .replace(/#pdf\.artifact\([^)]*\)/g, '')
    .replace(/#v\([^)]*\)/g, '')
    .replace(/\\@/g, '@')
    .replace(/^=+\s*/gm, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * Groups PDF.js text items by vertical y coordinate to preserve lines and bullets.
 */
export function groupPdfItemsIntoLines(items: readonly TextItemLike[]): string {
  const lines = new Map<number, Array<{ x: number; str: string }>>();

  for (const item of items) {
    if (!item.str || !item.str.trim()) continue;
    const x = item.transform[4] ?? 0;
    const y = Math.round((item.transform[5] ?? 0) / 3) * 3;
    const bucket = lines.get(y) ?? [];
    bucket.push({ str: item.str, x });
    lines.set(y, bucket);
  }

  return Array.from(lines.entries())
    .toSorted((a, b) => b[0] - a[0])
    .map(([, segments]) =>
      segments
        .toSorted((a, b) => a.x - b.x)
        .map((s) => s.str)
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim(),
    )
    .filter(Boolean)
    .join('\n');
}

async function extractPdfText(file: File): Promise<string> {
  const [pdfjsLib, workerMod] = await Promise.all([
    import('pdfjs-dist'),
    import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
  ]);
  pdfjsLib.GlobalWorkerOptions.workerSrc = workerMod.default;

  const buffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buffer) });
  const pdf = await loadingTask.promise;
  const pageIndices = Array.from({ length: pdf.numPages }, (_, index) => index + 1);
  const pageTexts = await Promise.all(
    pageIndices.map(async (pageNumber) => {
      const page = await pdf.getPage(pageNumber);
      const content = await page.getTextContent();
      const items: TextItemLike[] = [];
      for (const item of content.items) {
        if ('str' in item && 'transform' in item && typeof item.str === 'string') {
          items.push({ str: item.str, transform: item.transform });
        }
      }
      return groupPdfItemsIntoLines(items);
    }),
  );

  return pageTexts.filter(Boolean).join('\n\n');
}

async function extractDocxContent(
  file: File,
): Promise<{ readonly htmlPreview?: string; readonly plainText: string }> {
  const arrayBuffer = await file.arrayBuffer();
  const rawResult = await mammoth.extractRawText({ arrayBuffer });
  let htmlPreview: string | undefined;
  try {
    const htmlResult = await mammoth.convertToHtml({ arrayBuffer });
    htmlPreview = sanitizeHtml(htmlResult.value);
  } catch {
    htmlPreview = undefined;
  }
  return {
    htmlPreview,
    plainText: rawResult.value.trim(),
  };
}

export async function extractFileContent(file: File): Promise<ExtractedFileContent> {
  const format = detectFormat(file.name);

  if (format === 'typst') {
    const text = await file.text();
    return {
      format,
      isDraftOnly: false,
      plainText: stripTypstDirectivesForText(text),
      typstCode: text,
    };
  }

  if (format === 'pdf') {
    const plainText = await extractPdfText(file);
    return {
      format,
      isDraftOnly: true,
      plainText,
      typstCode: '',
    };
  }

  if (format === 'docx') {
    const { htmlPreview, plainText } = await extractDocxContent(file);
    return {
      format,
      htmlPreview,
      isDraftOnly: true,
      plainText,
      typstCode: '',
    };
  }

  const text = await file.text();
  return {
    format,
    isDraftOnly: true,
    plainText: text.trim(),
    typstCode: '',
  };
}

/**
 * Escapes characters with special meaning in Typst markup mode so imported
 * plain text compiles cleanly without syntax errors.
 */
export function escapeTypstText(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/#/g, '\\#')
    .replace(/\$/g, '\\$')
    .replace(/@/g, '\\@')
    .replace(/</g, '\\<')
    .replace(/>/g, '\\>')
    .replace(/\*/g, '\\*')
    .replace(/_/g, '\\_')
    .replace(/`/g, '\\`')
    .replace(/\[/g, '\\[')
    .replace(/\]/g, '\\]');
}

/**
 * Converts extracted plain text into an accessible, compilable Typst document
 * preserving bullet lists and original text lines.
 */
export function buildTypstFromPlainText(title: string, plainText: string): string {
  const safeTitle = title.replace(/"/g, '\\"').trim() || 'Documento';
  const lines = plainText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line, idx, arr) => line !== '' || (idx > 0 && arr[idx - 1] !== ''));

  const bodyLines = lines.map((line) => {
    if (!line) return '';
    if (/^[•●▪▸►\-*]\s+/.test(line)) {
      const content = line.replace(/^[•●▪▸►\-*]\s+/, '').trim();
      return `- ${escapeTypstText(content)}`;
    }
    return `${escapeTypstText(line)} \\`;
  });

  return `#set document(
  title: "${safeTitle}",
  author: "${safeTitle}",
)
#set text(
  lang: "pt",
  size: 10pt,
)
#set page(
  paper: "a4",
  margin: (x: 1.8cm, y: 1.6cm),
)

#show heading.where(level: 1): set text(size: 16pt, weight: "bold")

= ${escapeTypstText(title.trim() || 'Documento')}

${bodyLines.join('\n').trim()}
`;
}
