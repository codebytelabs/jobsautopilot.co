export function runMigrations(
  connectionString: string | undefined,
): Promise<{ total: number; applied: number }>;
