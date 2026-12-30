import { index, route, type RouteConfig } from '@react-router/dev/routes';

export default [
  index('routes/home.tsx'),

  route('resumes', 'routes/resumes.layout.tsx', [
    index('routes/resumes.list.tsx'),
    route('create', 'routes/resumes.create.tsx'),
    route(':resumeId', 'routes/resume.tsx'),
  ]),

  route('jobs', 'routes/jobs.layout.tsx', [
    index('routes/jobs.list.tsx'),
    route('create', 'routes/jobs.create.tsx'),
    route(':jobId', 'routes/job.tsx'),
    route(':jobId/tailor', 'routes/tailor.tsx'),
    route(':jobId/resume/:resumeId/reviews', 'routes/jobs.reviews.tsx'),
    route(':jobId/resume/:resumeId/reviews/:reviewId', 'routes/jobs.review-detail.tsx'),
  ]),

  route('master-resume', 'routes/master-resume.tsx'),
  route('matches', 'routes/matches.tsx'),
  route('settings', 'routes/settings.tsx'),
  route('themes', 'routes/themes.tsx'),

  route('api/ai/generate', 'routes/api.ai.generate.ts'),
  route('api/ai/classify', 'routes/api.ai.classify.ts'),
  route('api/ai/models', 'routes/api.ai.models.ts'),
  route('api/opencode/*', 'routes/api.opencode.ts'),
  route('health', 'routes/health.ts'),
] satisfies RouteConfig;
