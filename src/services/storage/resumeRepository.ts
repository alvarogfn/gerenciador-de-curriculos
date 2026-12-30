import { db } from '@/db/database';
import { lintTypstAccessibility } from '@/services/typst/accessibilityLinter';
import type { ResumeDocument } from '@/types/domain';
import { extractFileContent, stripTypstDirectivesForText } from './fileExtractors';

/**
 * Computes a deterministic SHA-256 hex hash of resume content for cache invalidation.
 */
export async function computeContentHash(content: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(content.trim());
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * Deterministic slug generator for output filenames: curriculo-nome-da-vaga
 */
export function buildJobSlug(text: string): string {
  const normalized = text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  return normalized || 'vaga';
}

export function buildTailoredFileBaseName(jobTitle: string): string {
  return `curriculo-${buildJobSlug(jobTitle)}`;
}

export async function importResumeFiles(files: File[]): Promise<ResumeDocument[]> {
  const created: ResumeDocument[] = [];
  const now = Date.now();

  for (const file of files) {
    const extracted = await extractFileContent(file);
    const id = crypto.randomUUID();
    const title = file.name.replace(/\.[^.]+$/, '') || 'Currículo Importado';
    const accessibilityIssuesCount = extracted.typstCode
      ? lintTypstAccessibility(extracted.typstCode).length
      : 0;

    let pdfAssetId: string | undefined;
    if (extracted.format === 'pdf') {
      pdfAssetId = `asset-${id}`;
      await db.binaryAssets.put({
        id: pdfAssetId,
        mimeType: 'application/pdf',
        blob: file,
        updatedAt: now,
      });
    }

    const doc: ResumeDocument = {
      id,
      title,
      fileName: file.name,
      sourceFormat: extracted.format,
      typstCode: extracted.typstCode,
      plainTextCache: extracted.plainText,
      isDraftOnly: extracted.isDraftOnly,
      tags: extracted.isDraftOnly ? ['esboço'] : ['typst'],
      accessibilityIssuesCount,
      pdfAssetId,
      createdAt: now,
      updatedAt: now,
    };

    await db.resumes.put(doc);
    created.push(doc);
  }

  return created;
}

export async function createResumeFromTemplate(params: {
  title: string;
  typstCode: string;
  tags?: string[];
  baseTemplateResumeId?: string;
  targetJobId?: string;
  fileName?: string;
}): Promise<ResumeDocument> {
  const now = Date.now();
  const id = crypto.randomUUID();
  const baseSlug = params.fileName
    ? params.fileName.replace(/\.typ$/i, '')
    : buildJobSlug(params.title);
  const fileName = `${baseSlug}.typ`;
  const accessibilityIssuesCount = lintTypstAccessibility(params.typstCode).length;

  const doc: ResumeDocument = {
    id,
    title: params.title,
    fileName,
    sourceFormat: 'typst',
    typstCode: params.typstCode,
    plainTextCache: stripTypstDirectivesForText(params.typstCode),
    isDraftOnly: false,
    baseTemplateResumeId: params.baseTemplateResumeId,
    targetJobId: params.targetJobId,
    tags: params.tags ?? ['typst'],
    accessibilityIssuesCount,
    createdAt: now,
    updatedAt: now,
  };

  await db.resumes.put(doc);
  return doc;
}

export async function updateResumeTypstCode(
  id: string,
  typstCode: string,
  extra?: Partial<Pick<ResumeDocument, 'title' | 'tags' | 'pdfAssetId'>>,
): Promise<void> {
  const plainTextCache = stripTypstDirectivesForText(typstCode);
  const accessibilityIssuesCount = lintTypstAccessibility(typstCode).length;
  await db.resumes.update(id, {
    typstCode,
    plainTextCache,
    isDraftOnly: false,
    accessibilityIssuesCount,
    updatedAt: Date.now(),
    ...extra,
  });
}

export async function deleteResume(id: string): Promise<void> {
  await db.transaction('rw', db.resumes, db.matches, db.binaryAssets, async () => {
    const doc = await db.resumes.get(id);
    if (doc?.pdfAssetId) {
      await db.binaryAssets.delete(doc.pdfAssetId);
    }
    await db.matches.where('resumeId').equals(id).delete();
    await db.resumes.delete(id);
  });
}
