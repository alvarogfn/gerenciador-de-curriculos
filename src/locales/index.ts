import { commonEn } from './en/common';
import { homeEn } from './en/home';
import { jobsEn } from './en/jobs';
import { masterResumeEn } from './en/master-resume';
import { matchesEn } from './en/matches';
import { resumesEn } from './en/resumes';
import { settingsEn } from './en/settings';
import { tailorEn } from './en/tailor';
import { themesEn } from './en/themes';
import { commonPt } from './pt/common';
import { homePt } from './pt/home';
import { jobsPt } from './pt/jobs';
import { masterResumePt } from './pt/master-resume';
import { matchesPt } from './pt/matches';
import { resumesPt } from './pt/resumes';
import { settingsPt } from './pt/settings';
import { tailorPt } from './pt/tailor';
import { themesPt } from './pt/themes';

export const resources = {
  en: {
    common: commonEn,
    home: homeEn,
    jobs: jobsEn,
    'master-resume': masterResumeEn,
    matches: matchesEn,
    resumes: resumesEn,
    settings: settingsEn,
    tailor: tailorEn,
    themes: themesEn,
  },
  pt: {
    common: commonPt,
    home: homePt,
    jobs: jobsPt,
    'master-resume': masterResumePt,
    matches: matchesPt,
    resumes: resumesPt,
    settings: settingsPt,
    tailor: tailorPt,
    themes: themesPt,
  },
} as const;
