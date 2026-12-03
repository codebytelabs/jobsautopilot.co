import type { AtsAdapter } from './types';

export const ashbyAdapter: AtsAdapter = {
  id: 'ashby',
  matchUrl: (url) => /jobs\.ashbyhq\.com/i.test(url),
  rootSelector: 'form[data-testid="application-form"]',
  fixtureUrl: 'https://jobs.ashbyhq.com/example/apply',
};