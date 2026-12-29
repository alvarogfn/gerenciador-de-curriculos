import { index, route, type RouteConfig } from '@react-router/dev/routes';

export default [
  index('routes/home.tsx'),
  route('resumes/:resumeId', 'routes/resume.tsx'),
  route('jobs/:jobId', 'routes/job.tsx'),
  route('jobs/:jobId/tailor', 'routes/tailor.tsx'),
  route('api/opencode/*', 'routes/api.opencode.ts'),
  route('health', 'routes/health.ts'),
] satisfies RouteConfig;
