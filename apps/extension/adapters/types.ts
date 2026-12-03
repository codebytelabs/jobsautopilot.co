export type FillAction = 'set_value' | 'skip_honeypot' | 'skip_sensitive';

export type FillPlanItem = {
  selector: string;
  value: string;
  action: FillAction;
};

export type ProfileBasics = {
  name: string;
  email: string;
  phone: string;
};

export type AtsAdapter = {
  id: string;
  matchUrl: (url: string) => boolean;
  rootSelector?: string;
  fixtureUrl: string;
};