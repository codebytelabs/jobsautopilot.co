import type { AtsAdapter } from './types';

export const leverAdapter: AtsAdapter = {
  id: 'lever',
  matchUrl: (url) => /jobs\.lever\.co/i.test(url),
  rootSelector: 'form.postings-form, form.application',
  fixtureUrl: 'https://jobs.lever.co/example/apply',
};