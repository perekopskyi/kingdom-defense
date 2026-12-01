import { and, eq, ne, sql } from 'drizzle-orm';
import type { PublicUser, UpdatePlayerBody } from '@kd/shared';
import type { Database } from '../../database/client';
import { users } from '../../database/schema';
import { conflict, unauthorized } from '../../shared/errors';
import { isUniqueViolation, toPublicUser } from '../auth/auth.service';

export class PlayersService {
  constructor(private readonly db: Database) {}

  async getProfile(userId: string): Promise<PublicUser> {
    const [user] = await this.db.select().from(users).where(eq(users.id, userId)).limit(1);
    if (!user) throw unauthorized('Account no longer exists');
    return toPublicUser(user);
  }

  async updateProfile(userId: string, body: UpdatePlayerBody): Promise<PublicUser> {
    if (body.username !== undefined) {
      const [taken] = await this.db
        .select({ id: users.id })
        .from(users)
        .where(and(sql`lower(${users.username}) = lower(${body.username})`, ne(users.id, userId)))
        .limit(1);
      if (taken) throw conflict('username_taken', 'This username is taken');
    }
    try {
      const [user] = await this.db
        .update(users)
        .set({ ...(body.username !== undefined && { username: body.username }) })
        .where(eq(users.id, userId))
        .returning();
      if (!user) throw unauthorized('Account no longer exists');
      return toPublicUser(user);
    } catch (error) {
      if (isUniqueViolation(error)) throw conflict('username_taken', 'This username is taken');
      throw error;
    }
  }
}
