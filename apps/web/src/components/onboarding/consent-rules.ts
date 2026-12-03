export interface ConsentGrants {
  ageConfirmed18: boolean;
  coreLedger: boolean;
  crossBorder: boolean;
}

export function canContinue(grants: ConsentGrants): boolean {
  return grants.ageConfirmed18 && grants.coreLedger && grants.crossBorder;
}
