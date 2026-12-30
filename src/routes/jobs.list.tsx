import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/db/database';
import { JobColumn } from '@/features/dashboard/JobColumn';

export default function JobsListRoute() {
  const jobs = useLiveQuery(() => db.jobs.orderBy('updatedAt').reverse().toArray(), []) ?? [];
  const resumes = useLiveQuery(() => db.resumes.orderBy('updatedAt').reverse().toArray(), []) ?? [];
  const matches = useLiveQuery(() => db.matches.toArray(), []) ?? [];

  return (
    <div className="mx-auto flex h-full max-w-5xl flex-col overflow-hidden">
      <JobColumn jobs={jobs} resumes={resumes} matches={matches} />
    </div>
  );
}
