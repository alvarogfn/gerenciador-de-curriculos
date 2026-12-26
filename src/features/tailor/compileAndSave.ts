import { db } from '@/db/database';
import {
  downloadBlob,
  writeFileToConnectedFolder,
} from '@/services/storage/localFolderSync';
import {
  buildTailoredFileBaseName,
  createResumeFromTemplate,
} from '@/services/storage/resumeRepository';
import { getTypstEngine } from '@/services/typst/engine';
import type { JobPosting, ResumeDocument } from '@/types/domain';

export interface CompileAndSaveResult {
  resume: ResumeDocument;
  pdfFileName: string;
  typFileName: string;
  savedToLocalFolder: boolean;
  isTaggedPdf: boolean;
}

/**
 * RF-13: Compiles the tailored Typst resume into PDF, stores .typ and PDF asset
 * in Dexie, writes both files to the connected OS folder (when supported/granted),
 * and triggers a Blob download named curriculo-<slug-nome-da-vaga>.pdf.
 */
export async function compileAndSaveTailoredResume(params: {
  job: JobPosting;
  typstCode: string;
  baseTemplateResumeId?: string;
}): Promise<CompileAndSaveResult> {
  const baseName = buildTailoredFileBaseName(params.job.title);
  const typFileName = `${baseName}.typ`;
  const pdfFileName = `${baseName}.pdf`;

  const engine = getTypstEngine();
  const pdfResult = await engine.exportPdf(params.typstCode);

  const pdfCopy = new Uint8Array(pdfResult.pdfBytes.byteLength);
  pdfCopy.set(pdfResult.pdfBytes);
  const pdfBlob = new Blob([pdfCopy], { type: 'application/pdf' });

  const resume = await createResumeFromTemplate({
    title: `Currículo — ${params.job.title}`,
    typstCode: params.typstCode,
    fileName: typFileName,
    baseTemplateResumeId: params.baseTemplateResumeId,
    targetJobId: params.job.id,
    tags: ['typst', 'sob-medida'],
  });

  const pdfAssetId = `asset-${resume.id}`;
  await db.binaryAssets.put({
    id: pdfAssetId,
    mimeType: 'application/pdf',
    blob: pdfBlob,
    updatedAt: Date.now(),
  });
  await db.resumes.update(resume.id, { pdfAssetId });

  // Attempt direct write to connected OS directory (Chromium FSA API)
  let savedToLocalFolder: boolean;
  try {
    const wroteTyp = await writeFileToConnectedFolder(typFileName, params.typstCode);
    const wrotePdf = await writeFileToConnectedFolder(pdfFileName, pdfBlob);
    savedToLocalFolder = wroteTyp && wrotePdf;
  } catch {
    savedToLocalFolder = false;
  }

  // Always trigger Blob download so user has curriculo-<vaga>.pdf immediately
  downloadBlob(pdfBlob, pdfFileName);

  return {
    resume: { ...resume, pdfAssetId },
    pdfFileName,
    typFileName,
    savedToLocalFolder,
    isTaggedPdf: pdfResult.isTaggedPdf,
  };
}
