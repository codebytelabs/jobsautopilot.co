import type { AtsAdapter } from './types';

export const recruiteeAdapter: AtsAdapter = {
  id: 'recruitee',
  matchUrl: (url) => /\.recruitee\.com/i.test(url),
  rootSelector: 'form#offer-form, form.careers-form',
  fixtureUrl: 'https://example.recruitee.com/o/example',
};