import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/db/database';
import type {
  BinaryAsset,
  JobPosting,
  JobResearchReport,
  MasterResumeProfile,
  MatchEvaluation,
  ResumeDocument,
  ResumeSnapshot,
  ReviewRun,
} from '@/types/domain';

const EMPTY_RESUMES: ResumeDocument[] = [];
const EMPTY_JOBS: JobPosting[] = [];
const EMPTY_MATCHES: MatchEvaluation[] = [];
const EMPTY_SNAPSHOTS: ResumeSnapshot[] = [];

export function useResumes(): ResumeDocument[] {
  return (
    useLiveQuery(
      async () => (await db.resumes.toArray()).toSorted((a, b) => b.updatedAt - a.updatedAt),
      [],
    ) ?? EMPTY_RESUMES
  );
}

export function useResume(resumeId: string | undefined): ResumeDocument | undefined {
  return useLiveQuery(() => (resumeId ? db.resumes.get(resumeId) : undefined), [resumeId]);
}

export function useJobs(): JobPosting[] {
  return (
    useLiveQuery(
      async () => (await db.jobs.toArray()).toSorted((a, b) => b.updatedAt - a.updatedAt),
      [],
    ) ?? EMPTY_JOBS
  );
}

export function useJob(jobId: string | undefined): JobPosting | undefined {
  return useLiveQuery(() => (jobId ? db.jobs.get(jobId) : undefined), [jobId]);
}

export function useMatches(): MatchEvaluation[] {
  return useLiveQuery(() => db.matches.toArray(), []) ?? EMPTY_MATCHES;
}

export function useMatchesByJob(jobId: string | undefined): MatchEvaluation[] {
  return (
    useLiveQuery(
      () => (jobId ? db.matches.where('jobId').equals(jobId).toArray() : EMPTY_MATCHES),
      [jobId],
    ) ?? EMPTY_MATCHES
  );
}

export function useResearchReport(jobId: string | undefined): JobResearchReport | undefined {
  return useLiveQuery(() => (jobId ? db.researchReports.get(jobId) : undefined), [jobId]);
}

export function useBinaryAsset(assetId: string | undefined): BinaryAsset | undefined {
  return useLiveQuery(() => (assetId ? db.binaryAssets.get(assetId) : undefined), [assetId]);
}

export function useMasterProfile(): MasterResumeProfile | undefined {
  return useLiveQuery(() => db.masterProfile.get('default'), []);
}

export function useSnapshots(resumeId: string | undefined): ResumeSnapshot[] {
  return (
    useLiveQuery(async () => {
      if (!resumeId) return EMPTY_SNAPSHOTS;
      const all = await db.snapshots.where('resumeId').equals(resumeId).toArray();
      return all.toSorted((a, b) => b.createdAt - a.createdAt);
    }, [resumeId]) ?? EMPTY_SNAPSHOTS
  );
}

export function useReviewRuns(
  jobId: string | undefined,
  resumeId: string | undefined,
): ReviewRun[] | undefined {
  return useLiveQuery(async () => {
    if (!jobId || !resumeId) return [];
    const all = await db.reviewRuns.toArray();
    return all
      .filter((r) => r.jobId === jobId && r.resumeId === resumeId)
      .toSorted((a, b) => b.evaluatedAt - a.evaluatedAt);
  }, [jobId, resumeId]);
}

export function useReviewRun(reviewId: string | undefined): ReviewRun | undefined {
  return useLiveQuery(() => (reviewId ? db.reviewRuns.get(reviewId) : undefined), [reviewId]);
}

export async function saveMasterProfile(profile: MasterResumeProfile): Promise<void> {
  await db.masterProfile.put({ ...profile, id: 'default', updatedAt: Date.now() });
}

export async function attachPdfAssetToResume(
  resumeId: string,
  pdfAssetId: string,
  blob: Blob,
): Promise<void> {
  await db.transaction('rw', db.binaryAssets, db.resumes, async () => {
    await db.binaryAssets.put({
      blob,
      id: pdfAssetId,
      mimeType: 'application/pdf',
      updatedAt: Date.now(),
    });
    await db.resumes.update(resumeId, { pdfAssetId });
  });
}
