import { Route, Routes, useLocation, type Location } from 'react-router';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { JobModalRoute } from './JobModalRoute';
import { ResumeModalRoute } from './ResumeModalRoute';
import { TailorWorkspacePage } from './TailorWorkspacePage';

interface ModalLocationState {
  backgroundLocation?: Location;
}

/**
 * react-router v7 routes using backgroundLocation so /resumes/:resumeId and /jobs/:jobId
 * open as modal overlays over the preserved 2-column Dashboard, while still supporting
 * direct full-page reload on those URLs.
 */
export function AppRoutes() {
  const location = useLocation();
  const state = location.state as ModalLocationState | null;
  const backgroundLocation = state?.backgroundLocation;

  return (
    <>
      <Routes location={backgroundLocation || location}>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/resumes/:resumeId" element={<ResumeModalRoute asModal={false} />} />
        <Route path="/jobs/:jobId" element={<JobModalRoute asModal={false} />} />
        <Route path="/jobs/:jobId/tailor" element={<TailorWorkspacePage />} />
        <Route path="*" element={<DashboardPage />} />
      </Routes>

      {backgroundLocation && (
        <Routes>
          <Route path="/resumes/:resumeId" element={<ResumeModalRoute asModal={true} />} />
          <Route path="/jobs/:jobId" element={<JobModalRoute asModal={true} />} />
        </Routes>
      )}
    </>
  );
}
