import Dexie, { type EntityTable } from 'dexie';
import type {
  BinaryAsset,
  JobPosting,
  JobResearchReport,
  MasterResumeProfile,
  MatchEvaluation,
  ResumeDocument,
  ResumeSnapshot,
  ReviewRun,
  StoredHandle,
} from '@/types/domain';

export class CurriculoDatabase extends Dexie {
  resumes!: EntityTable<ResumeDocument, 'id'>;
  jobs!: EntityTable<JobPosting, 'id'>;
  matches!: EntityTable<MatchEvaluation, 'id'>;
  reviewRuns!: EntityTable<ReviewRun, 'id'>;
  snapshots!: EntityTable<ResumeSnapshot, 'id'>;
  masterProfile!: EntityTable<MasterResumeProfile, 'id'>;
  researchReports!: EntityTable<JobResearchReport, 'id'>;
  binaryAssets!: EntityTable<BinaryAsset, 'id'>;
  handles!: EntityTable<StoredHandle, 'key'>;

  constructor(name = 'curriculo-typst-db') {
    super(name);
    this.version(1).stores({
      binaryAssets: 'id, updatedAt',
      handles: 'key',
      jobs: 'id, status, company, updatedAt',
      matches: 'id, jobId, resumeId, scorePercent, evaluatedAt',
      researchReports: 'id, jobId, generatedAt',
      resumes: 'id, updatedAt, targetJobId, isDraftOnly, *tags',
    });
    this.version(2).stores({
      binaryAssets: 'id, updatedAt',
      handles: 'key',
      jobs: 'id, status, company, updatedAt',
      masterProfile: 'id, updatedAt',
      matches: 'id, jobId, resumeId, scorePercent, evaluatedAt',
      researchReports: 'id, jobId, generatedAt',
      resumes: 'id, updatedAt, targetJobId, isDraftOnly, *tags',
      reviewRuns: 'id, jobId, resumeId, evaluatedAt',
    });
    this.version(3).stores({
      binaryAssets: 'id, updatedAt',
      handles: 'key',
      jobs: 'id, status, company, updatedAt',
      masterProfile: 'id, updatedAt',
      matches: 'id, jobId, resumeId, scorePercent, evaluatedAt',
      researchReports: 'id, jobId, generatedAt',
      resumes: 'id, updatedAt, targetJobId, isDraftOnly, *tags',
      reviewRuns: 'id, jobId, resumeId, evaluatedAt',
      snapshots: 'id, resumeId, createdAt',
    });
  }
}

export const db = new CurriculoDatabase();
