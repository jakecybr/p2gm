import { v4 as uuidv4 } from 'uuid';
import { getDatabase } from '../db';
import type { User } from '@p2gm/shared';

export class UserService {
  private db = getDatabase();

  /**
   * Create a new user
   */
  createUser(username: string, displayName: string, avatar?: string): User {
    const userId = uuidv4();
    const now = Math.floor(Date.now() / 1000);

    this.db
      .prepare(
        `INSERT INTO users (id, username, display_name, avatar, created_at)
         VALUES (?, ?, ?, ?, ?)`
      )
      .run(userId, username, displayName, avatar || null, now);

    console.log(`✓ Created user: ${displayName} (${userId})`);

    return {
      id: userId,
      username,
      displayName,
      avatar,
      createdAt: new Date(now * 1000),
    };
  }

  /**
   * Get user by ID
   */
  getUser(userId: string): User | null {
    const row = this.db
      .prepare('SELECT * FROM users WHERE id = ?')
      .get(userId) as any;

    if (!row) return null;

    return {
      id: row.id,
      username: row.username,
      displayName: row.display_name,
      avatar: row.avatar,
      createdAt: new Date(row.created_at * 1000),
    };
  }

  /**
   * Get user by username
   */
  getUserByUsername(username: string): User | null {
    const row = this.db
      .prepare('SELECT * FROM users WHERE username = ?')
      .get(username) as any;

    if (!row) return null;

    return {
      id: row.id,
      username: row.username,
      displayName: row.display_name,
      avatar: row.avatar,
      createdAt: new Date(row.created_at * 1000),
    };
  }

  /**
   * Get all users
   */
  getAllUsers(): User[] {
    const rows = this.db
      .prepare('SELECT * FROM users ORDER BY display_name ASC')
      .all() as any[];

    return rows.map(row => ({
      id: row.id,
      username: row.username,
      displayName: row.display_name,
      avatar: row.avatar,
      createdAt: new Date(row.created_at * 1000),
    }));
  }

  /**
   * Update user
   */
  updateUser(userId: string, updates: Partial<Omit<User, 'id' | 'createdAt'>>): User | null {
    const user = this.getUser(userId);
    if (!user) return null;

    const { displayName, avatar } = updates;

    this.db
      .prepare(
        `UPDATE users SET display_name = ?, avatar = ? WHERE id = ?`
      )
      .run(
        displayName || user.displayName,
        avatar !== undefined ? avatar : user.avatar,
        userId
      );

    return this.getUser(userId);
  }
}

// Singleton instance
let userService: UserService | null = null;

export function getUserService(): UserService {
  if (!userService) {
    userService = new UserService();
  }
  return userService;
}
