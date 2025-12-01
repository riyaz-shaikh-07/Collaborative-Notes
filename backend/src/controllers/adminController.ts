import { Response } from "express";
import { userService } from "../services/userService";
import { sendSuccess, sendError } from "../utils/helpers";
import { AuthRequest, UserRole } from "../types";

/**
 * Admin controller for user management
 */
export class AdminController {
  /**
   * Get all users
   * GET /api/admin/users
   */
  async getAllUsers(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        sendError(res, "Authentication required.", 401);
        return;
      }

      if (req.user.role !== UserRole.ADMIN) {
        sendError(res, "Administrator access required.", 403);
        return;
      }

      const users = await userService.getAllUsers();

      sendSuccess(res, users);
    } catch (error) {
      console.error("[AdminController] Get all users error:", error);
      sendError(res, "Failed to retrieve users.");
    }
  }

  /**
   * Get user by ID
   * GET /api/admin/users/:userId
   */
  async getUserById(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        sendError(res, "Authentication required.", 401);
        return;
      }

      if (req.user.role !== UserRole.ADMIN) {
        sendError(res, "Administrator access required.", 403);
        return;
      }

      const { userId } = req.params;

      const user = await userService.findById(userId);

      if (!user) {
        sendError(res, "User not found.", 404);
        return;
      }

      sendSuccess(res, user);
    } catch (error) {
      console.error("[AdminController] Get user by ID error:", error);
      sendError(res, "Failed to retrieve user.");
    }
  }

  /**
   * Update user role
   * PUT /api/admin/users/:userId/role
   */
  async updateUserRole(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        sendError(res, "Authentication required.", 401);
        return;
      }

      if (req.user.role !== UserRole.ADMIN) {
        sendError(res, "Administrator access required.", 403);
        return;
      }

      const { userId } = req.params;
      const { role } = req.body;

      // Prevent changing own role
      if (userId === req.user.userId) {
        sendError(res, "You cannot change your own role.", 400);
        return;
      }

      // Validate role
      if (!Object.values(UserRole).includes(role)) {
        sendError(res, "Invalid role. Must be admin, editor, or viewer.", 400);
        return;
      }

      const user = await userService.updateRole(userId, role);

      if (!user) {
        sendError(res, "User not found.", 404);
        return;
      }

      sendSuccess(res, user, "User role updated successfully.");
    } catch (error) {
      console.error("[AdminController] Update user role error:", error);
      sendError(res, "Failed to update user role.");
    }
  }

  /**
   * Delete user
   * DELETE /api/admin/users/:userId
   */
  async deleteUser(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        sendError(res, "Authentication required.", 401);
        return;
      }

      if (req.user.role !== UserRole.ADMIN) {
        sendError(res, "Administrator access required.", 403);
        return;
      }

      const { userId } = req.params;

      // Prevent deleting self
      if (userId === req.user.userId) {
        sendError(res, "You cannot delete your own account.", 400);
        return;
      }

      const deleted = await userService.deleteUser(userId);

      if (!deleted) {
        sendError(res, "User not found.", 404);
        return;
      }

      sendSuccess(res, null, "User deleted successfully.");
    } catch (error) {
      console.error("[AdminController] Delete user error:", error);
      sendError(res, "Failed to delete user.");
    }
  }

  /**
   * Get user statistics
   * GET /api/admin/stats
   */
  async getStats(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        sendError(res, "Authentication required.", 401);
        return;
      }

      if (req.user.role !== UserRole.ADMIN) {
        sendError(res, "Administrator access required.", 403);
        return;
      }

      const userCounts = await userService.getUserCountByRole();

      sendSuccess(res, {
        users: userCounts,
        totalUsers: Object.values(userCounts).reduce((a, b) => a + b, 0),
      });
    } catch (error) {
      console.error("[AdminController] Get stats error:", error);
      sendError(res, "Failed to retrieve statistics.");
    }
  }
}

export const adminController = new AdminController();
