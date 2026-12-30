import { useLiveQuery } from 'dexie-react-hooks';
import { Group, Panel, Separator } from 'react-resizable-panels';
import { AppHeader } from '@/components/layout/AppHeader';
import { db } from '@/db/database';
import { useSettingsStore } from '@/stores/settingsStore';
import { JobColumn } from './JobColumn';
import { ResumeColumn } from './ResumeColumn';

export function DashboardPage() {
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
    <div className="flex h-screen flex-col overflow-hidden bg-surface-page">
      <AppHeader />
      <main className="min-h-0 flex-1 overflow-hidden">
        <div className="page-container h-full overflow-hidden">
          <Group orientation="horizontal" className="h-full w-full">
            <Panel defaultSize={30} minSize={20} className="min-w-0 overflow-hidden">
              <ResumeColumn resumes={resumes} matches={matches} focusedJob={focusedJob} />
            </Panel>
            <Separator aria-label="Redimensionar colunas" />
            <Panel defaultSize={70} minSize={35} className="min-w-0 overflow-hidden">
              <JobColumn jobs={jobs} resumes={resumes} matches={matches} />
            </Panel>
          </Group>
        </div>
      </main>
    </div>
  );
}
