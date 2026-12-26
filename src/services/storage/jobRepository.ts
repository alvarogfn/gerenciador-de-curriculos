import { db } from '@/db/database';
import type { ApplicationStatus, JobPosting } from '@/types/domain';

export async function createJob(input: {
  title: string;
  company: string;
  location?: string;
  url?: string;
  description: string;
  status?: ApplicationStatus;
  notes?: string;
}): Promise<JobPosting> {
  const now = Date.now();
  const job: JobPosting = {
    id: crypto.randomUUID(),
    title: input.title.trim(),
    company: input.company.trim(),
    location: input.location?.trim() || undefined,
    url: input.url?.trim() || undefined,
    description: input.description.trim(),
    status: input.status ?? 'saved',
    notes: input.notes?.trim() || undefined,
    createdAt: now,
    updatedAt: now,
  };
  await db.jobs.put(job);
  return job;
}

export async function updateJob(
  id: string,
  patch: Partial<Omit<JobPosting, 'id' | 'createdAt'>>,
): Promise<void> {
  await db.jobs.update(id, {
    ...patch,
    updatedAt: Date.now(),
  });
}

export async function updateJobStatus(id: string, status: ApplicationStatus): Promise<void> {
  await db.jobs.update(id, { status, updatedAt: Date.now() });
}

export async function deleteJob(id: string): Promise<void> {
  await db.transaction('rw', db.jobs, db.matches, db.researchReports, async () => {
    await db.jobs.delete(id);
    await db.matches.where('jobId').equals(id).delete();
    await db.researchReports.delete(id);
  });
}

export interface LibraryBackupPayload {
  version: 1;
  exportedAt: number;
  resumes: unknown[];
  jobs: unknown[];
  matches: unknown[];
  researchReports: unknown[];
}

export async function exportLibraryJson(): Promise<string> {
  const [resumes, jobs, matches, researchReports] = await Promise.all([
    db.resumes.toArray(),
    db.jobs.toArray(),
    db.matches.toArray(),
    db.researchReports.toArray(),
  ]);
  const payload: LibraryBackupPayload = {
    version: 1,
    exportedAt: Date.now(),
    resumes,
    jobs,
    matches,
    researchReports,
  };
  return JSON.stringify(payload, null, 2);
}

export async function importLibraryJson(jsonText: string): Promise<{ resumes: number; jobs: number }> {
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

  return { resumes: resumes.length, jobs: jobs.length };
}
