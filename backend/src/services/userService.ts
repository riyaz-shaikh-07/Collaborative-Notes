import bcrypt from "bcryptjs";
import { query } from "../config/database";
import { User, SafeUser, UserRole, JWTPayload } from "../types";
import { generateToken } from "../middleware/auth";

/**
 * User service for authentication and user management
 */
export class UserService {
  private readonly SALT_ROUNDS = 12;

  /**
   * Create a new user
   */
  async createUser(
    email: string,
    password: string,
    name: string,
    role: UserRole = UserRole.EDITOR
  ): Promise<SafeUser> {
    const hashedPassword = await bcrypt.hash(password, this.SALT_ROUNDS);

    const result = await query<SafeUser>(
      `INSERT INTO users (email, password, name, role)
       VALUES ($1, $2, $3, $4)
       RETURNING id, email, name, role, created_at, updated_at`,
      [email.toLowerCase().trim(), hashedPassword, name.trim(), role]
    );

    return result.rows[0];
  }

  /**
   * Find user by email (includes password for auth)
   */
  async findByEmail(email: string): Promise<User | null> {
    const result = await query<User>("SELECT * FROM users WHERE email = $1", [
      email.toLowerCase().trim(),
    ]);
    return result.rows[0] || null;
  }

  /**
   * Find user by ID (excludes password)
   */
  async findById(id: string): Promise<SafeUser | null> {
    const result = await query<SafeUser>(
      "SELECT id, email, name, role, created_at, updated_at FROM users WHERE id = $1",
      [id]
    );
    return result.rows[0] || null;
  }

  /**
   * Authenticate user and generate JWT token
   */
  async authenticate(
    email: string,
    password: string
  ): Promise<{ user: SafeUser; token: string } | null> {
    const user = await this.findByEmail(email);

    if (!user) {
      return null;
    }

    const isValidPassword = await bcrypt.compare(password, user.password);

    if (!isValidPassword) {
      return null;
    }

    const payload: JWTPayload = {
      userId: user.id,
      email: user.email,
      role: user.role,
    };

    const token = generateToken(payload);

    // Return user without password
    const { password: _, ...safeUser } = user;

    return {
      user: safeUser,
      token,
    };
  }

  /**
   * Update user role
   */
  async updateRole(
    userId: string,
    newRole: UserRole
  ): Promise<SafeUser | null> {
    const result = await query<SafeUser>(
      `UPDATE users SET role = $1 WHERE id = $2
       RETURNING id, email, name, role, created_at, updated_at`,
      [newRole, userId]
    );
    return result.rows[0] || null;
  }

  /**
   * Update user profile
   */
  async updateProfile(userId: string, name: string): Promise<SafeUser | null> {
    const result = await query<SafeUser>(
      `UPDATE users SET name = $1 WHERE id = $2
       RETURNING id, email, name, role, created_at, updated_at`,
      [name.trim(), userId]
    );
    return result.rows[0] || null;
  }

  /**
   * Change user password
   */
  async changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string
  ): Promise<boolean> {
    const result = await query<{ password: string }>(
      "SELECT password FROM users WHERE id = $1",
      [userId]
    );

    if (!result.rows[0]) {
      return false;
    }

    const isValidPassword = await bcrypt.compare(
      currentPassword,
      result.rows[0].password
    );

    if (!isValidPassword) {
      return false;
    }

    const hashedPassword = await bcrypt.hash(newPassword, this.SALT_ROUNDS);

    await query("UPDATE users SET password = $1 WHERE id = $2", [
      hashedPassword,
      userId,
    ]);

    return true;
  }

  /**
   * Check if email already exists
   */
  async emailExists(email: string): Promise<boolean> {
    const result = await query<{ id: string }>(
      "SELECT id FROM users WHERE email = $1",
      [email.toLowerCase().trim()]
    );
    return result.rows.length > 0;
  }

  /**
   * Get all users (admin only)
   */
  async getAllUsers(): Promise<SafeUser[]> {
    const result = await query<SafeUser>(
      "SELECT id, email, name, role, created_at, updated_at FROM users ORDER BY created_at DESC"
    );
    return result.rows;
  }

  /**
   * Delete user by ID
   */
  async deleteUser(userId: string): Promise<boolean> {
    const result = await query<{ id: string }>(
      "DELETE FROM users WHERE id = $1 RETURNING id",
      [userId]
    );
    return result.rows.length > 0;
  }

  /**
   * Get user count by role
   */
  async getUserCountByRole(): Promise<Record<string, number>> {
    const result = await query<{ role: string; count: string }>(
      "SELECT role, COUNT(*) as count FROM users GROUP BY role"
    );

    const counts: Record<string, number> = {};
    result.rows.forEach((row: { role: string; count: string }) => {
      counts[row.role] = parseInt(row.count, 10);
    });

    return counts;
  }
}

export const userService = new UserService();
