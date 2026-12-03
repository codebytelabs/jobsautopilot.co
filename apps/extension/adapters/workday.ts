import type { AtsAdapter } from './types';

export const workdayAdapter: AtsAdapter = {
  id: 'workday',
  matchUrl: (url) => /\.myworkdayjobs\.com/i.test(url),
  rootSelector: '[data-automation-id="applyFlowRoot"]',
  fixtureUrl: 'https://example.wd5.myworkdayjobs.com/en-US/careers/job/1',
};