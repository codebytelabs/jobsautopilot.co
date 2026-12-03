import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { nextCookies } from 'better-auth/next-js';
import { magicLink } from 'better-auth/plugins';
import { accounts, getDb, sessions, users, verifications } from '@ja/db';
import { deliverMagicLink } from './magic-link-mailer';

type AuthInstance = ReturnType<typeof createAuth>;

let authInstance: AuthInstance | null = null;

export function getAuth(): AuthInstance {
  authInstance ??= createAuth();
  return authInstance;
}

function createAuth() {
  const google = googleProvider();
  return betterAuth({
    appName: 'JobsAutopilot',
    baseURL: process.env.BETTER_AUTH_URL ?? 'http://localhost:3000',
    secret: authSecret(),
    telemetry: { enabled: false },
    database: drizzleAdapter(getDb(), {
      provider: 'pg',
      schema: { users, sessions, accounts, verifications },
      usePlural: true,
    }),
    user: { fields: { name: 'fullName' } },
    ...(google ? { socialProviders: google } : {}),
    // better-auth 1.7.29 has no passkey plugin. Organization tables do not match orgs.
    plugins: [
      magicLink({ expiresIn: 900, storeToken: 'hashed', sendMagicLink: deliverMagicLink }),
      nextCookies(),
    ],
    databaseHooks: {
      user: {
        create: { before: dropUnstoredImage },
        update: { before: dropUnstoredImage },
      },
    },
    advanced: {
      cookiePrefix: 'ja',
      useSecureCookies: true,
      defaultCookieAttributes: { httpOnly: true, sameSite: 'lax', secure: true, path: '/' },
      // users has no image column, so runtime schema validation would demand a migration.
      database: { generateId: 'uuid', validateSchema: false },
    },
  });
}

function authSecret(): string {
  const secret = process.env.BETTER_AUTH_SECRET ?? '';
  if (secret.length < 32) throw new Error('BETTER_AUTH_SECRET must be at least 32 characters');
  return secret;
}

function googleProvider(): { google: { clientId: string; clientSecret: string } } | null {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) return null;
  return { google: { clientId, clientSecret } };
}

async function dropUnstoredImage(): Promise<{ data: { image: undefined } }> {
  return { data: { image: undefined } };
}
