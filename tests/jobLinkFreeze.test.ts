import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '@/db/database';
import { evaluateResumeJobMatchDetailed } from '@/services/opencode/classifier';
import {
  createJob,
  isJobFrozen,
  linkResumeToJob,
  unlinkResumeFromJob,
  updateJobStatus,
} from '@/services/storage/jobRepository';
import type { ResumeDocument } from '@/types/domain';

describe('job resume linking & freeze state', () => {
  beforeEach(async () => {
    await db.jobs.clear();
  });

  it('links a resume, freezes the job, and unlinks cleanly', async () => {
    const job = await createJob({
      title: 'Frontend Senior',
      company: 'Acme',
      description: 'React + TypeScript',
      status: 'tailoring',
    });

    expect(isJobFrozen(job)).toBe(false);

    await linkResumeToJob(job.id, 'resume-123');
    const frozenJob = await db.jobs.get(job.id);
    expect(isJobFrozen(frozenJob)).toBe(true);
    expect(frozenJob?.appliedResumeId).toBe('resume-123');
    expect(typeof frozenJob?.appliedAt).toBe('number');
    expect(frozenJob?.status).toBe('applied');

    await unlinkResumeFromJob(job.id);
    const unfrozenJob = await db.jobs.get(job.id);
    expect(isJobFrozen(unfrozenJob)).toBe(false);
    expect(unfrozenJob?.appliedResumeId).toBeUndefined();
    expect(unfrozenJob?.appliedAt).toBeUndefined();
  });

  it('preserves advanced statuses when linking a resume', async () => {
    const job = await createJob({
      title: 'Tech Lead',
      company: 'Beta',
      description: 'Architecture',
      status: 'saved',
    });
    await updateJobStatus(job.id, 'interview');

    await linkResumeToJob(job.id, 'resume-456');
    const updated = await db.jobs.get(job.id);
    expect(updated?.status).toBe('interview');
    expect(updated?.appliedResumeId).toBe('resume-456');
  });

  it('blocks AI match evaluation when job is frozen', async () => {
    const job = await createJob({
      title: 'Backend Engineer',
      company: 'Gamma',
      description: 'Node.js',
    });
    await linkResumeToJob(job.id, 'resume-789');
    const frozenJob = (await db.jobs.get(job.id))!;

    const resume: ResumeDocument = {
      id: 'resume-789',
      title: 'Currículo Base',
      fileName: 'base.typ',
      sourceFormat: 'typst',
      typstCode: '= Nome',
      plainTextCache: 'Nome Node.js',
      isDraftOnly: false,
      tags: [],
      accessibilityIssuesCount: 0,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    await expect(evaluateResumeJobMatchDetailed(frozenJob, resume)).rejects.toThrow(/congelada/i);
  });
});
