import { createClient } from '@supabase/supabase-js';
import { eq } from 'drizzle-orm';
import { users } from '@seo-ao/db';
import type { FastifyRequest, FastifyReply } from 'fastify';
import { getDb } from './db';

const DEV_USER_ID = '00000000-0000-0000-0000-000000000001';

const supabaseUrl = process.env['NEXT_PUBLIC_SUPABASE_URL'];
const supabaseServiceKey = process.env['SUPABASE_SERVICE_ROLE_KEY'];

const isAuthConfigured = Boolean(supabaseUrl && supabaseServiceKey);

const supabase = isAuthConfigured
  ? createClient(supabaseUrl!, supabaseServiceKey!)
  : null;

export interface AuthUser {
  id: string;
  email: string;
}

/**
 * Extract authenticated user from the request.
 *
 * Production mode (SUPABASE_SERVICE_ROLE_KEY set):
 *   - Reads Bearer token from Authorization header
 *   - Verifies JWT with Supabase
 *   - Auto-creates user in our users table on first login
 *   - Returns the user's ID
 *
 * Dev mode (no service key):
 *   - Returns the hardcoded DEV_USER_ID
 *   - Allows the system to work without auth config
 */
export async function getAuthUser(request: FastifyRequest): Promise<AuthUser> {
  // Dev mode fallback
  if (!supabase) {
    return { id: DEV_USER_ID, email: 'dev@localhost' };
  }

  const authHeader = request.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    // No token — fall back to dev user in development, reject in production
    if (process.env['NODE_ENV'] === 'production') {
      throw Object.assign(new Error('Authentication required'), { statusCode: 401 });
    }
    return { id: DEV_USER_ID, email: 'dev@localhost' };
  }

  const token = authHeader.slice(7);
  const { data, error } = await supabase.auth.getUser(token);

  if (error || !data.user) {
    throw Object.assign(new Error('Invalid or expired token'), { statusCode: 401 });
  }

  const supaUser = data.user;
  const email = supaUser.email ?? 'unknown@user';

  // Ensure user exists in our users table
  const db = getDb();
  const [existing] = await db.select().from(users).where(eq(users.id, supaUser.id));

  if (!existing) {
    await db.insert(users).values({
      id: supaUser.id,
      email,
      name: supaUser.user_metadata?.['full_name'] ?? email.split('@')[0] ?? 'User',
    }).onConflictDoNothing();
  }

  return { id: supaUser.id, email };
}

/**
 * Fastify preHandler that requires authentication.
 * Attaches the user to request.user.
 */
export async function requireAuth(request: FastifyRequest, reply: FastifyReply) {
  try {
    const user = await getAuthUser(request);
    (request as FastifyRequest & { user: AuthUser }).user = user;
  } catch (err) {
    const error = err as Error & { statusCode?: number };
    reply.status(error.statusCode ?? 401).send({
      error: 'Unauthorized',
      message: error.message,
      statusCode: error.statusCode ?? 401,
    });
  }
}
