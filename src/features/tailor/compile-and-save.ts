import { attachPdfAssetToResume } from '@/services/storage/hooks';
import { downloadBlob, writeFileToConnectedFolder } from '@/services/storage/local-folder-sync';
import {
  buildTailoredFileBaseName,
  createResumeFromTemplate,
} from '@/services/storage/resume-repository';
import { getTypstEngine } from 'libraries/typst';
import type { JobPosting, ResumeDocument } from '@/types/domain';

export interface CompileAndSaveResult {
  isTaggedPdf: boolean;
  pdfFileName: string;
  resume: ResumeDocument;
  savedToLocalFolder: boolean;
  typFileName: string;
}

/**
 * Compiles the tailored Typst resume into PDF, stores .typ and PDF asset
 * in Dexie, writes both files to the connected OS folder (when supported/granted),
 * and triggers a Blob download named curriculo-<slug-nome-da-vaga>.pdf.
 */
export async function compileAndSaveTailoredResume(params: {
  baseTemplateResumeId?: string;
  job: JobPosting;
  typstCode: string;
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
    baseTemplateResumeId: params.baseTemplateResumeId,
    fileName: typFileName,
    tags: ['typst', 'sob-medida'],
    targetJobId: params.job.id,
    title: `Currículo — ${params.job.title}`,
    typstCode: params.typstCode,
  });

  const pdfAssetId = `asset-${resume.id}`;
  await attachPdfAssetToResume(resume.id, pdfAssetId, pdfBlob);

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
    isTaggedPdf: pdfResult.isTaggedPdf,
    pdfFileName,
    resume: { ...resume, pdfAssetId },
    savedToLocalFolder,
    typFileName,
  };
}
