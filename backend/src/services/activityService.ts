import { query } from "../config/database";
import {
  ActivityLog,
  ActivityAction,
  ActivityLogWithDetails,
  PaginatedResponse,
} from "../types";
import { parsePagination } from "../utils/helpers";

/**
 * Activity service for logging and retrieving user actions
 */
export class ActivityService {
  /**
   * Log a user activity
   */
  async logActivity(
    userId: string,
    action: ActivityAction,
    noteId?: string | null,
    metadata?: Record<string, unknown> | null
  ): Promise<ActivityLog> {
    const result = await query<ActivityLog>(
      `INSERT INTO activity_logs (user_id, action, note_id, metadata)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        userId,
        action,
        noteId || null,
        metadata ? JSON.stringify(metadata) : null,
      ]
    );
    return result.rows[0];
  }

  /**
   * Get activity logs for a specific user
   */
  async getUserActivityLogs(
    userId: string,
    page?: number,
    limit?: number
  ): Promise<PaginatedResponse<ActivityLogWithDetails>> {
    const {
      page: parsedPage,
      limit: parsedLimit,
      offset,
    } = parsePagination(page, limit);

    const countResult = await query<{ total: string }>(
      "SELECT COUNT(*) as total FROM activity_logs WHERE user_id = $1",
      [userId]
    );

    const result = await query<ActivityLogWithDetails>(
      `SELECT al.*, u.name as user_name, u.email as user_email, n.title as note_title
       FROM activity_logs al
       JOIN users u ON al.user_id = u.id
       LEFT JOIN notes n ON al.note_id = n.id
       WHERE al.user_id = $1
       ORDER BY al.created_at DESC
       LIMIT $2 OFFSET $3`,
      [userId, parsedLimit, offset]
    );

    const total = parseInt(countResult.rows[0].total, 10);

    return {
      data: result.rows,
      total,
      page: parsedPage,
      limit: parsedLimit,
      totalPages: Math.ceil(total / parsedLimit),
    };
  }

  /**
   * Get activity logs for a specific note
   */
  async getNoteActivityLogs(
    noteId: string,
    page?: number,
    limit?: number
  ): Promise<PaginatedResponse<ActivityLogWithDetails>> {
    const {
      page: parsedPage,
      limit: parsedLimit,
      offset,
    } = parsePagination(page, limit);

    const countResult = await query<{ total: string }>(
      "SELECT COUNT(*) as total FROM activity_logs WHERE note_id = $1",
      [noteId]
    );

    const result = await query<ActivityLogWithDetails>(
      `SELECT al.*, u.name as user_name, u.email as user_email, n.title as note_title
       FROM activity_logs al
       JOIN users u ON al.user_id = u.id
       LEFT JOIN notes n ON al.note_id = n.id
       WHERE al.note_id = $1
       ORDER BY al.created_at DESC
       LIMIT $2 OFFSET $3`,
      [noteId, parsedLimit, offset]
    );

    const total = parseInt(countResult.rows[0].total, 10);

    return {
      data: result.rows,
      total,
      page: parsedPage,
      limit: parsedLimit,
      totalPages: Math.ceil(total / parsedLimit),
    };
  }

  /**
   * Get all activity logs (admin only)
   */
  async getAllActivityLogs(
    page?: number,
    limit?: number
  ): Promise<PaginatedResponse<ActivityLogWithDetails>> {
    const {
      page: parsedPage,
      limit: parsedLimit,
      offset,
    } = parsePagination(page, limit);

    const countResult = await query<{ total: string }>(
      "SELECT COUNT(*) as total FROM activity_logs"
    );

    const result = await query<ActivityLogWithDetails>(
      `SELECT al.*, u.name as user_name, u.email as user_email, n.title as note_title
       FROM activity_logs al
       JOIN users u ON al.user_id = u.id
       LEFT JOIN notes n ON al.note_id = n.id
       ORDER BY al.created_at DESC
       LIMIT $1 OFFSET $2`,
      [parsedLimit, offset]
    );

    const total = parseInt(countResult.rows[0].total, 10);

    return {
      data: result.rows,
      total,
      page: parsedPage,
      limit: parsedLimit,
      totalPages: Math.ceil(total / parsedLimit),
    };
  }

  /**
   * Get recent activities for a user's dashboard
   * Includes activities on notes the user owns or collaborates on
   */
  async getRecentActivities(
    userId: string,
    limit: number = 10
  ): Promise<ActivityLogWithDetails[]> {
    const result = await query<ActivityLogWithDetails>(
      `SELECT DISTINCT al.*, u.name as user_name, u.email as user_email, n.title as note_title
       FROM activity_logs al
       JOIN users u ON al.user_id = u.id
       LEFT JOIN notes n ON al.note_id = n.id
       WHERE al.user_id = $1 
         OR al.note_id IN (
           SELECT id FROM notes WHERE owner_id = $1
           UNION
           SELECT note_id FROM collaborators WHERE user_id = $1
         )
       ORDER BY al.created_at DESC
       LIMIT $2`,
      [userId, limit]
    );
    return result.rows;
  }

  /**
   * Get activity count by action type for a user
   */
  async getUserActivityStats(userId: string): Promise<Record<string, number>> {
    const result = await query<{ action: string; count: string }>(
      `SELECT action, COUNT(*) as count
       FROM activity_logs
       WHERE user_id = $1
       GROUP BY action`,
      [userId]
    );

    const stats: Record<string, number> = {};
    result.rows.forEach((row: { action: string; count: string }) => {
      stats[row.action] = parseInt(row.count, 10);
    });

    return stats;
  }

  /**
   * Delete old activity logs (cleanup task)
   */
  async deleteOldLogs(daysOld: number = 90): Promise<number> {
    const result = await query<{ id: string }>(
      `DELETE FROM activity_logs 
       WHERE created_at < NOW() - INTERVAL '1 day' * $1
       RETURNING id`,
      [daysOld]
    );
    return result.rows.length;
  }

  /**
   * Get activity log by ID
   */
  async getActivityById(
    activityId: string
  ): Promise<ActivityLogWithDetails | null> {
    const result = await query<ActivityLogWithDetails>(
      `SELECT al.*, u.name as user_name, u.email as user_email, n.title as note_title
       FROM activity_logs al
       JOIN users u ON al.user_id = u.id
       LEFT JOIN notes n ON al.note_id = n.id
       WHERE al.id = $1`,
      [activityId]
    );
    return result.rows[0] || null;
  }
}

export const activityService = new ActivityService();
