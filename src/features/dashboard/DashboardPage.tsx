import { useLiveQuery } from 'dexie-react-hooks';
import { Group, Panel, Separator } from 'react-resizable-panels';
import { AppHeader } from '@/components/layout/AppHeader';
import { db } from '@/db/database';
import { useSettingsStore } from '@/stores/settingsStore';
import { JobColumn } from './JobColumn';
import { ResumeColumn } from './ResumeColumn';

export function DashboardPage() {
  const resumes = useLiveQuery(() => db.resumes.orderBy('updatedAt').reverse().toArray(), []) ?? [];
  const jobs = useLiveQuery(() => db.jobs.orderBy('updatedAt').reverse().toArray(), []) ?? [];
  const matches = useLiveQuery(() => db.matches.toArray(), []) ?? [];
  const focusedJobId = useSettingsStore((s) => s.focusedJobId);

  const focusedJob = jobs.find((j) => j.id === focusedJobId) ?? jobs[0] ?? null;

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-[#F6F5F1]">
      <AppHeader />
      <main className="min-h-0 flex-1 overflow-hidden">
        <Group orientation="horizontal" className="h-full w-full">
          <Panel defaultSize={48} minSize={28} className="min-w-0 overflow-hidden">
            <ResumeColumn resumes={resumes} matches={matches} focusedJob={focusedJob} />
          </Panel>
          <Separator aria-label="Redimensionar colunas" />
          <Panel defaultSize={52} minSize={28} className="min-w-0 overflow-hidden">
            <JobColumn jobs={jobs} resumes={resumes} matches={matches} />
          </Panel>
        </Group>
      </main>
    </div>
  );
}
