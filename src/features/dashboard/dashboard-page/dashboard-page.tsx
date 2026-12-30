import { Group, Panel, Separator } from 'react-resizable-panels';
import { AppHeader } from '@/components/layout/app-header/app-header';
import { useJobs, useMatches, useResumes } from '@/services/storage/hooks';
import { JobColumn } from '../job-column/job-column';
import { ResumeColumn } from '../resume-column/resume-column';

export function DashboardPage() {
  const resumes = useResumes();
  const jobs = useJobs();
  const matches = useMatches();

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-surface-page">
      <AppHeader />
      <main className="min-h-0 flex-1 overflow-hidden">
        <div className="page-container h-full overflow-hidden">
          <Group className="h-full w-full" orientation="horizontal">
            <Panel className="min-w-0 overflow-hidden" defaultSize={30} minSize={20}>
              <ResumeColumn resumes={resumes} />
            </Panel>
            <Separator aria-label="Redimensionar colunas" />
            <Panel className="min-w-0 overflow-hidden" defaultSize={70} minSize={35}>
              <JobColumn jobs={jobs} matches={matches} resumes={resumes} />
            </Panel>
          </Group>
        </div>
      </main>
    </div>
  );
}
