import { Response } from "express";
import { activityService } from "../services/activityService";
import { noteService } from "../services/noteService";
import { sendSuccess, sendError } from "../utils/helpers";
import { AuthRequest, UserRole } from "../types";

/**
 * Activity controller for activity log operations
 */
export class ActivityController {
  /**
   * Get current user's activity logs
   * GET /api/activities
   */
  async getUserActivities(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        sendError(res, "Authentication required.", 401);
        return;
      }

      const { page, limit } = req.query;

      const activities = await activityService.getUserActivityLogs(
        req.user.userId,
        page ? parseInt(page as string, 10) : undefined,
        limit ? parseInt(limit as string, 10) : undefined
      );

      sendSuccess(res, activities);
    } catch (error) {
      console.error("[ActivityController] Get user activities error:", error);
      sendError(res, "Failed to retrieve activity logs.");
    }
  }

  /**
   * Get activity logs for a specific note
   * GET /api/activities/note/:noteId
   */
  async getNoteActivities(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        sendError(res, "Authentication required.", 401);
        return;
      }

      const { noteId } = req.params;
      const { page, limit } = req.query;

      // Check access to note
      const { canAccess } = await noteService.checkNoteAccess(
        noteId,
        req.user.userId
      );

      if (!canAccess && req.user.role !== UserRole.ADMIN) {
        sendError(res, "Note not found or access denied.", 404);
        return;
      }

      const activities = await activityService.getNoteActivityLogs(
        noteId,
        page ? parseInt(page as string, 10) : undefined,
        limit ? parseInt(limit as string, 10) : undefined
      );

      sendSuccess(res, activities);
    } catch (error) {
      console.error("[ActivityController] Get note activities error:", error);
      sendError(res, "Failed to retrieve activity logs.");
    }
  }

  /**
   * Get all activity logs (admin only)
   * GET /api/activities/all
   */
  async getAllActivities(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        sendError(res, "Authentication required.", 401);
        return;
      }

      if (req.user.role !== UserRole.ADMIN) {
        sendError(res, "Administrator access required.", 403);
        return;
      }

      const { page, limit } = req.query;

      const activities = await activityService.getAllActivityLogs(
        page ? parseInt(page as string, 10) : undefined,
        limit ? parseInt(limit as string, 10) : undefined
      );

      sendSuccess(res, activities);
    } catch (error) {
      console.error("[ActivityController] Get all activities error:", error);
      sendError(res, "Failed to retrieve activity logs.");
    }
  }

  /**
   * Get recent activities for dashboard
   * GET /api/activities/recent
   */
  async getRecentActivities(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        sendError(res, "Authentication required.", 401);
        return;
      }

      const { limit } = req.query;

      const activities = await activityService.getRecentActivities(
        req.user.userId,
        limit ? parseInt(limit as string, 10) : 10
      );

      sendSuccess(res, activities);
    } catch (error) {
      console.error("[ActivityController] Get recent activities error:", error);
      sendError(res, "Failed to retrieve recent activities.");
    }
  }

  /**
   * Get activity statistics for current user
   * GET /api/activities/stats
   */
  async getActivityStats(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        sendError(res, "Authentication required.", 401);
        return;
      }

      const stats = await activityService.getUserActivityStats(req.user.userId);

      sendSuccess(res, stats);
    } catch (error) {
      console.error("[ActivityController] Get activity stats error:", error);
      sendError(res, "Failed to retrieve activity statistics.");
    }
  }
}

export const activityController = new ActivityController();
