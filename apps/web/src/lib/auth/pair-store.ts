import { and, eq, isNull } from './drizzle';
import { extensionPairCodes, getDb, withTenantContext } from '@ja/db';
import type {
  ConsumePairInput,
  ExtensionPairRecord,
  ExtensionPairStore,
  RotateRefreshInput,
  SavePairInput,
} from './pkce';

type PairRow = typeof extensionPairCodes.$inferSelect;

let storeOverride: ExtensionPairStore | null = null;

export function useExtensionPairStore(store: ExtensionPairStore | null): void {
  storeOverride = store;
}

export function getExtensionPairStore(): ExtensionPairStore {
  return storeOverride ?? drizzlePairStore;
}

const drizzlePairStore: ExtensionPairStore = {
  savePair,
  findByPairCodeHash,
  consumePair,
  rotateRefresh,
};

async function savePair(input: SavePairInput): Promise<void> {
  await withTenantContext(input.userId, async (tx) => {
    await tx.insert(extensionPairCodes).values({
      userId: input.userId,
      pairCodeHash: input.pairCodeHash,
      codeChallenge: input.codeChallenge,
      codeChallengeMethod: 'S256',
      deviceLabel: input.deviceLabel,
      expiresAt: input.expiresAt,
    });
  });
}

async function findByPairCodeHash(pairCodeHash: string): Promise<ExtensionPairRecord | null> {
  const rows = await getDb()
    .select()
    .from(extensionPairCodes)
    .where(eq(extensionPairCodes.pairCodeHash, pairCodeHash))
    .limit(1);
  const row = rows[0];
  return row ? toPairRecord(row) : null;
}

// ponytail: redemption runs on the app pool because no consume RPC exists yet.
// Upgrade path: SECURITY DEFINER lookup once ja_app RLS hides the row before user id is known.
async function consumePair(input: ConsumePairInput): Promise<'ok' | 'replay'> {
  const updated = await getDb()
    .update(extensionPairCodes)
    .set({
      consumedAt: input.consumedAt,
      refreshTokenHash: input.refreshTokenHash,
      refreshExpiresAt: input.refreshExpiresAt,
    })
    .where(and(eq(extensionPairCodes.id, input.id), isNull(extensionPairCodes.consumedAt)))
    .returning({ id: extensionPairCodes.id });
  return updated.length === 0 ? 'replay' : 'ok';
}

async function rotateRefresh(
  input: RotateRefreshInput,
): Promise<{ ok: true; userId: string } | { ok: false }> {
  const current = await findByRefreshHash(input.currentHash);
  if (!current || current.revokedAt || !current.refreshExpiresAt) return { ok: false };
  if (current.refreshExpiresAt.getTime() <= input.now.getTime()) return { ok: false };
  const updated = await getDb()
    .update(extensionPairCodes)
    .set({ refreshTokenHash: input.nextHash, refreshExpiresAt: input.refreshExpiresAt })
    .where(
      and(eq(extensionPairCodes.refreshTokenHash, input.currentHash), isNull(extensionPairCodes.revokedAt)),
    )
    .returning({ id: extensionPairCodes.id });
  if (!updated[0]) return { ok: false };
  return { ok: true, userId: current.userId };
}

async function findByRefreshHash(refreshTokenHash: string): Promise<ExtensionPairRecord | null> {
  const rows = await getDb()
    .select()
    .from(extensionPairCodes)
    .where(eq(extensionPairCodes.refreshTokenHash, refreshTokenHash))
    .limit(1);
  const row = rows[0];
  return row ? toPairRecord(row) : null;
}

function toPairRecord(row: PairRow): ExtensionPairRecord {
  return {
    id: row.id,
    userId: row.userId,
    pairCodeHash: row.pairCodeHash,
    codeChallenge: row.codeChallenge,
    codeChallengeMethod: row.codeChallengeMethod,
    expiresAt: row.expiresAt,
    consumedAt: row.consumedAt,
    revokedAt: row.revokedAt,
    refreshTokenHash: row.refreshTokenHash,
    refreshExpiresAt: row.refreshExpiresAt,
  };
}
