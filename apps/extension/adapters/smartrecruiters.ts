import type { AtsAdapter } from './types';

export const smartrecruitersAdapter: AtsAdapter = {
  id: 'smartrecruiters',
  matchUrl: (url) => /jobs\.smartrecruiters\.com/i.test(url),
  rootSelector: 'form[data-test="application-form"]',
  fixtureUrl: 'https://jobs.smartrecruiters.com/Example/1',
};