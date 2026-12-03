import type { AtsAdapter } from './types';

export const personioAdapter: AtsAdapter = {
  id: 'personio',
  matchUrl: (url) => /\.jobs\.personio\.(de|com)/i.test(url),
  rootSelector: 'form#application-form',
  fixtureUrl: 'https://example.jobs.personio.de/job/1',
};