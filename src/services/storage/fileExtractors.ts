import DOMPurify from 'dompurify';
import mammoth from 'mammoth';

export type SupportedFormat = 'typst' | 'pdf' | 'docx' | 'markdown' | 'text';

export interface ExtractedFileContent {
  format: SupportedFormat;
  plainText: string;
  typstCode: string;
  htmlPreview?: string;
  isDraftOnly: boolean;
}

export function detectFormat(fileName: string): SupportedFormat {
  const ext = fileName.toLowerCase().split('.').pop() ?? '';
  if (ext === 'typ' || ext === 'typst') return 'typst';
  if (ext === 'pdf') return 'pdf';
  if (ext === 'docx') return 'docx';
  if (ext === 'md' || ext === 'markdown') return 'markdown';
  return 'text';
}

/**
 * Removes purely stylistic Typst directives (#set, #show, #import) so keyword
 * classification focuses on the candidate's actual content.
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

interface TextItemLike {
  str: string;
  transform: number[];
}

/**
 * Groups PDF.js text items by vertical y coordinate to preserve lines and bullets.
 */
export function groupPdfItemsIntoLines(items: TextItemLike[]): string {
  const lines = new Map<number, Array<{ x: number; str: string }>>();

  for (const item of items) {
    if (!item.str || !item.str.trim()) continue;
    const x = item.transform[4] ?? 0;
    const y = Math.round((item.transform[5] ?? 0) / 3) * 3;
    const bucket = lines.get(y) ?? [];
    bucket.push({ x, str: item.str });
    lines.set(y, bucket);
  }

  return Array.from(lines.entries())
    .sort((a, b) => b[0] - a[0]) // top-to-bottom in PDF coordinates
    .map(([, segments]) =>
      segments
        .sort((a, b) => a.x - b.x)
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
  const pageTexts: string[] = [];

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const items: TextItemLike[] = [];
    for (const item of content.items) {
      if ('str' in item && 'transform' in item && typeof item.str === 'string') {
        items.push({ str: item.str, transform: item.transform });
      }
    }
    pageTexts.push(groupPdfItemsIntoLines(items));
  }

  return pageTexts.filter(Boolean).join('\n\n');
}

async function extractDocxContent(file: File): Promise<{ plainText: string; htmlPreview?: string }> {
  const arrayBuffer = await file.arrayBuffer();
  const rawResult = await mammoth.extractRawText({ arrayBuffer });
  let htmlPreview: string | undefined;
  try {
    const htmlResult = await mammoth.convertToHtml({ arrayBuffer });
    htmlPreview = DOMPurify.sanitize(htmlResult.value);
  } catch {
    htmlPreview = undefined;
  }
  return {
    plainText: rawResult.value.trim(),
    htmlPreview,
  };
}

export async function extractFileContent(file: File): Promise<ExtractedFileContent> {
  const format = detectFormat(file.name);

  if (format === 'typst') {
    const text = await file.text();
    return {
      format,
      typstCode: text,
      plainText: stripTypstDirectivesForText(text),
      isDraftOnly: false,
    };
  }

  if (format === 'pdf') {
    const plainText = await extractPdfText(file);
    return {
      format,
      typstCode: '',
      plainText,
      isDraftOnly: true,
    };
  }

  if (format === 'docx') {
    const { plainText, htmlPreview } = await extractDocxContent(file);
    return {
      format,
      typstCode: '',
      plainText,
      htmlPreview,
      isDraftOnly: true,
    };
  }

  const text = await file.text();
  return {
    format,
    typstCode: '',
    plainText: text.trim(),
    isDraftOnly: true,
  };
}
