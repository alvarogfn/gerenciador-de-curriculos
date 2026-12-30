import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/db/database';
import { JobColumn } from '@/features/dashboard/JobColumn';

export default function JobsListRoute() {
  const jobs =
    useLiveQuery(
      async () => (await db.jobs.toArray()).sort((a, b) => b.updatedAt - a.updatedAt),
      [],
    ) ?? [];
  const resumes =
    useLiveQuery(
      async () => (await db.resumes.toArray()).sort((a, b) => b.updatedAt - a.updatedAt),
      [],
    ) ?? [];
  const matches = useLiveQuery(() => db.matches.toArray(), []) ?? [];

  return (
    <div className="page-container flex h-full flex-col overflow-hidden">
      <JobColumn jobs={jobs} resumes={resumes} matches={matches} variant="page" />
    </div>
  );
}
