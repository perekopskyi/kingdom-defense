import { eq, sql } from 'drizzle-orm';
import type { LoginBody, PublicUser, RegisterBody } from '@kd/shared';
import type { Database } from '../../database/client';
import { playerStatistics, users } from '../../database/schema';
import { conflict, unauthorized } from '../../shared/errors';
import { hashPassword, verifyPassword } from '../../shared/password';

type UserRow = typeof users.$inferSelect;

export function toPublicUser(user: UserRow): PublicUser {
  return {
    id: user.id,
    email: user.email,
    username: user.username,
    createdAt: user.createdAt.toISOString(),
  };
}

/** Postgres unique_violation. */
export function isUniqueViolation(error: unknown): boolean {
  const code = (error as { code?: string; cause?: { code?: string } }).code;
  const causeCode = (error as { cause?: { code?: string } }).cause?.code;
  return code === '23505' || causeCode === '23505';
}

/** Used to spend the same time on unknown emails as on wrong passwords. */
const DUMMY_HASH = await hashPassword('not-a-real-password');

export class AuthService {
  constructor(private readonly db: Database) {}

  async register(body: RegisterBody): Promise<PublicUser> {
    await this.assertAvailable(body.email, body.username);
    const passwordHash = await hashPassword(body.password);
    try {
      return await this.db.transaction(async (tx) => {
        const [user] = await tx
          .insert(users)
          .values({ email: body.email, username: body.username, passwordHash })
          .returning();
        await tx.insert(playerStatistics).values({ userId: user!.id });
        return toPublicUser(user!);
      });
    } catch (error) {
      // Two concurrent registrations can both pass the pre-check; the unique index decides.
      if (isUniqueViolation(error)) throw conflict('account_exists', 'Email or username is taken');
      throw error;
    }
  }

  async login(body: LoginBody): Promise<PublicUser> {
    const [user] = await this.db.select().from(users).where(eq(users.email, body.email)).limit(1);
    const valid = await verifyPassword(body.password, user?.passwordHash ?? DUMMY_HASH);
    if (!user || !valid) throw unauthorized('Invalid email or password');
    return toPublicUser(user);
  }

  async findById(id: string): Promise<PublicUser | null> {
    const [user] = await this.db.select().from(users).where(eq(users.id, id)).limit(1);
    return user ? toPublicUser(user) : null;
  }

  private async assertAvailable(email: string, username: string): Promise<void> {
    const [byEmail] = await this.db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, email))
      .limit(1);
    if (byEmail) throw conflict('email_taken', 'An account with this email already exists');
    const [byName] = await this.db
      .select({ id: users.id })
      .from(users)
      .where(sql`lower(${users.username}) = lower(${username})`)
      .limit(1);
    if (byName) throw conflict('username_taken', 'This username is taken');
  }
}
