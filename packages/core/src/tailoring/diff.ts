export interface BulletProvenance {
  bullet: string;
  truthNodeIds: readonly string[];
  originalExcerpts: readonly string[];
  verifierBadge: 'verified_dual_lock';
}

export function bulletProvenance(
  bullet: string,
  truthNodeIds: readonly string[],
  originalExcerpts: readonly string[],
): BulletProvenance {
  return { bullet, truthNodeIds, originalExcerpts, verifierBadge: 'verified_dual_lock' };
}
