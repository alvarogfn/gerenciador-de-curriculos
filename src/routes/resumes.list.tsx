import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/db/database';
import { ResumeColumn } from '@/features/dashboard/ResumeColumn';
import { useSettingsStore } from '@/stores/settingsStore';

export default function ResumesListRoute() {
  const resumes =
    useLiveQuery(
      async () => (await db.resumes.toArray()).sort((a, b) => b.updatedAt - a.updatedAt),
      [],
    ) ?? [];
  const jobs =
    useLiveQuery(
      async () => (await db.jobs.toArray()).sort((a, b) => b.updatedAt - a.updatedAt),
      [],
    ) ?? [];
  const matches = useLiveQuery(() => db.matches.toArray(), []) ?? [];
  const focusedJobId = useSettingsStore((s) => s.focusedJobId);
  const focusedJob = jobs.find((j) => j.id === focusedJobId) ?? jobs[0] ?? null;

  return (
    <div className="mx-auto flex h-full max-w-5xl flex-col overflow-hidden">
      <ResumeColumn resumes={resumes} matches={matches} focusedJob={focusedJob} />
    </div>
  );
}
