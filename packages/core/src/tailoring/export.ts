export const EXPORT_BLOCKED_UNVERIFIED_CLAIM = 'EXPORT_BLOCKED_UNVERIFIED_CLAIM';

export interface ExportClaim {
  verified: boolean;
  truthNodeIds: readonly string[];
  factStatus: string;
}

export interface ExportDecision {
  allowed: boolean;
  code: string;
  httpStatus: number;
}

const OPEN = new Set(['confirmed', 'edited']);

export function decideExport(claims: readonly ExportClaim[]): ExportDecision {
  if (claims.length === 0 || claims.some(blocked)) {
    return { allowed: false, code: EXPORT_BLOCKED_UNVERIFIED_CLAIM, httpStatus: 422 };
  }
  return { allowed: true, code: 'OK', httpStatus: 200 };
}

function blocked(claim: ExportClaim): boolean {
  if (!claim.verified || claim.truthNodeIds.length === 0) return true;
  return !OPEN.has(claim.factStatus);
}
