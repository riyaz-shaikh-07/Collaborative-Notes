import { Request, Response } from "express";
import { userService } from "../services/userService";
import { sendSuccess, sendError } from "../utils/helpers";
import { AuthRequest } from "../types";

/**
 * Authentication controller
 */
export class AuthController {
  /**
   * Register a new user
   * POST /api/auth/register
   */
  async register(req: Request, res: Response): Promise<void> {
    try {
      const { email, password, name } = req.body;

      // Check if email already exists
      const emailExists = await userService.emailExists(email);
      if (emailExists) {
        sendError(res, "An account with this email already exists.", 409);
        return;
      }

      // Create user
      const user = await userService.createUser(email, password, name);

      // Auto-login after registration
      const authResult = await userService.authenticate(email, password);

      if (authResult) {
        sendSuccess(
          res,
          { user: authResult.user, token: authResult.token },
          "Registration successful.",
          201
        );
      } else {
        sendSuccess(res, { user }, "Registration successful.", 201);
      }
    } catch (error) {
      console.error("[AuthController] Registration error:", error);
      sendError(res, "Registration failed. Please try again.");
    }
  }

  /**
   * Login user
   * POST /api/auth/login
   */
  async login(req: Request, res: Response): Promise<void> {
    try {
      const { email, password } = req.body;

      const result = await userService.authenticate(email, password);

      if (!result) {
        sendError(res, "Invalid email or password.", 401);
        return;
      }

      sendSuccess(res, result, "Login successful.");
    } catch (error) {
      console.error("[AuthController] Login error:", error);
      sendError(res, "Login failed. Please try again.");
    }
  }

  /**
   * Get current user profile
   * GET /api/auth/profile
   */
  async getProfile(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        sendError(res, "Authentication required.", 401);
        return;
      }

      const user = await userService.findById(req.user.userId);

      if (!user) {
        sendError(res, "User not found.", 404);
        return;
      }

      sendSuccess(res, user);
    } catch (error) {
      console.error("[AuthController] Get profile error:", error);
      sendError(res, "Failed to retrieve profile.");
    }
  }

  /**
   * Update user profile
   * PUT /api/auth/profile
   */
  async updateProfile(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        sendError(res, "Authentication required.", 401);
        return;
      }

      const { name } = req.body;

      if (!name || typeof name !== "string" || name.trim().length < 2) {
        sendError(res, "Name must be at least 2 characters long.", 400);
        return;
      }

      const user = await userService.updateProfile(req.user.userId, name);

      if (!user) {
        sendError(res, "User not found.", 404);
        return;
      }

      sendSuccess(res, user, "Profile updated successfully.");
    } catch (error) {
      console.error("[AuthController] Update profile error:", error);
      sendError(res, "Failed to update profile.");
    }
  }

  /**
   * Change user password
   * PUT /api/auth/change-password
   */
  async changePassword(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        sendError(res, "Authentication required.", 401);
        return;
      }

      const { currentPassword, newPassword } = req.body;

      const success = await userService.changePassword(
        req.user.userId,
        currentPassword,
        newPassword
      );

      if (!success) {
        sendError(res, "Current password is incorrect.", 401);
        return;
      }

      sendSuccess(res, null, "Password changed successfully.");
    } catch (error) {
      console.error("[AuthController] Change password error:", error);
      sendError(res, "Failed to change password.");
    }
  }
}

export const authController = new AuthController();
