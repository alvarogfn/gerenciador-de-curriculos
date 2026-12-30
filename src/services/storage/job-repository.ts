import { db } from '@/db/database';
import type { ApplicationStatus, JobPosting } from '@/types/domain';

export async function createJob(input: {
  company: string;
  description: string;
  location?: string;
  notes?: string;
  status?: ApplicationStatus;
  title: string;
  url?: string;
}): Promise<JobPosting> {
  const now = Date.now();
  const job: JobPosting = {
    company: input.company.trim(),
    createdAt: now,
    description: input.description.trim(),
    id: crypto.randomUUID(),
    location: input.location?.trim() || undefined,
    notes: input.notes?.trim() || undefined,
    status: input.status ?? 'saved',
    title: input.title.trim(),
    updatedAt: now,
    url: input.url?.trim() || undefined,
  };
  await db.jobs.put(job);
  return job;
}

export async function updateJob(
  id: string,
  patch: Partial<Omit<JobPosting, 'createdAt' | 'id'>>,
): Promise<void> {
  await db.jobs.update(id, {
    ...patch,
    updatedAt: Date.now(),
  });
}

export async function updateJobStatus(id: string, status: ApplicationStatus): Promise<void> {
  await db.jobs.update(id, { status, updatedAt: Date.now() });
}

export function isJobFrozen(job: null | Pick<JobPosting, 'appliedResumeId'> | undefined): boolean {
  return Boolean(job?.appliedResumeId);
}

export async function linkResumeToJob(jobId: string, resumeId: string): Promise<void> {
  const job = await db.jobs.get(jobId);
  if (!job) {
    throw new Error('Vaga não encontrada.');
  }
  const now = Date.now();
  const nextStatus: ApplicationStatus =
    job.status === 'saved' || job.status === 'tailoring' ? 'applied' : job.status;
  await db.jobs.update(jobId, {
    appliedAt: now,
    appliedResumeId: resumeId,
    status: nextStatus,
    updatedAt: now,
  });
}

export async function unlinkResumeFromJob(jobId: string): Promise<void> {
  const job = await db.jobs.get(jobId);
  if (!job) {
    throw new Error('Vaga não encontrada.');
  }
  await db.jobs.update(jobId, {
    appliedAt: undefined,
    appliedResumeId: undefined,
    updatedAt: Date.now(),
  });
}

export async function deleteJob(id: string): Promise<void> {
  await db.transaction('rw', db.jobs, db.matches, db.researchReports, async () => {
    await db.matches.where('jobId').equals(id).delete();
    await db.researchReports.delete(id);
    await db.jobs.delete(id);
  });
}

export interface LibraryBackupPayload {
  exportedAt: number;
  jobs: unknown[];
  matches: unknown[];
  researchReports: unknown[];
  resumes: unknown[];
  version: 1;
}

export async function exportLibraryJson(): Promise<string> {
  const [resumes, jobs, matches, researchReports] = await Promise.all([
    db.resumes.toArray(),
    db.jobs.toArray(),
    db.matches.toArray(),
    db.researchReports.toArray(),
  ]);
  const payload: LibraryBackupPayload = {
    exportedAt: Date.now(),
    jobs,
    matches,
    researchReports,
    resumes,
    version: 1,
  };
  return JSON.stringify(payload, null, 2);
}

export async function importLibraryJson(
  jsonText: string,
): Promise<{ jobs: number; resumes: number }> {
  const parsed = JSON.parse(jsonText) as Partial<LibraryBackupPayload>;
  if (!parsed || parsed.version !== 1) {
    throw new Error('Arquivo de backup inválido ou incompatível.');
  }

  const resumes = Array.isArray(parsed.resumes) ? parsed.resumes : [];
  const jobs = Array.isArray(parsed.jobs) ? parsed.jobs : [];
  const matches = Array.isArray(parsed.matches) ? parsed.matches : [];
  const researchReports = Array.isArray(parsed.researchReports) ? parsed.researchReports : [];

  await db.transaction('rw', db.resumes, db.jobs, db.matches, db.researchReports, async () => {
    if (resumes.length) await db.resumes.bulkPut(resumes as never[]);
    if (jobs.length) await db.jobs.bulkPut(jobs as never[]);
    if (matches.length) await db.matches.bulkPut(matches as never[]);
    if (researchReports.length) await db.researchReports.bulkPut(researchReports as never[]);
  });

  return { jobs: jobs.length, resumes: resumes.length };
}
