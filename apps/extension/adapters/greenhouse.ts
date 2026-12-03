import type { AtsAdapter } from './types';

export const greenhouseAdapter: AtsAdapter = {
  id: 'greenhouse',
  matchUrl: (url) => /(?:boards|job-boards)\.greenhouse\.io/i.test(url),
  rootSelector: '#application_form, form[action*="greenhouse"]',
  fixtureUrl: 'https://boards.greenhouse.io/example/jobs/1',
};