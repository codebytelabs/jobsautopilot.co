import pg from 'pg';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function lookupInboundUserId(
  connectionString: string,
  token: string,
): Promise<string | null> {
  const client = new pg.Client({ connectionString });
  await client.connect();
  try {
    const result = await client.query<{ user_id: string | null }>(
      'SELECT resolve_user_id_by_inbound_token($1::text) AS user_id',
      [token],
    );
    const id = result.rows[0]?.user_id ?? null;
    return id !== null && UUID_RE.test(id) ? id : null;
  } finally {
    await client.end();
  }
}
