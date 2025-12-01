import { Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { AuthRequest, JWTPayload, UserRole } from "../types";
import { config } from "../config/env";
import { sendError } from "../utils/helpers";

/**
 * Verify JWT token and attach user to request
 */
export function authenticate(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      sendError(
        res,
        "Authentication required. Please provide a valid token.",
        401
      );
      return;
    }

    const token = authHeader.split(" ")[1];

    if (!token) {
      sendError(res, "Authentication token is missing.", 401);
      return;
    }

    const decoded = jwt.verify(token, config.jwt.secret) as JWTPayload;
    req.user = decoded;

    next();
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      sendError(
        res,
        "Authentication token has expired. Please log in again.",
        401
      );
      return;
    }
    if (error instanceof jwt.JsonWebTokenError) {
      sendError(res, "Invalid authentication token.", 401);
      return;
    }
    sendError(res, "Authentication failed.", 401);
  }
}

/**
 * Optional authentication - continues even without token
 */
export function optionalAuth(
  req: AuthRequest,
  _res: Response,
  next: NextFunction
): void {
  try {
    const authHeader = req.headers.authorization;

    if (authHeader && authHeader.startsWith("Bearer ")) {
      const token = authHeader.split(" ")[1];
      if (token) {
        const decoded = jwt.verify(token, config.jwt.secret) as JWTPayload;
        req.user = decoded;
      }
    }

    next();
  } catch {
    // Continue without authentication for optional routes
    next();
  }
}

/**
 * Authorize users with specific roles
 */
export function authorize(...allowedRoles: UserRole[]) {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      sendError(res, "Authentication required.", 401);
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      sendError(res, "You do not have permission to perform this action.", 403);
      return;
    }

    next();
  };
}

/**
 * Check if user is an admin
 */
export function requireAdmin(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): void {
  if (!req.user) {
    sendError(res, "Authentication required.", 401);
    return;
  }

  if (req.user.role !== UserRole.ADMIN) {
    sendError(res, "Administrator access required.", 403);
    return;
  }

  next();
}

/**
 * Check if user can edit (admin or editor role)
 */
export function requireEditor(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): void {
  if (!req.user) {
    sendError(res, "Authentication required.", 401);
    return;
  }

  if (req.user.role === UserRole.VIEWER) {
    sendError(res, "Editor or Administrator access required.", 403);
    return;
  }

  next();
}

/**
 * Generate JWT token for a user
 */
export function generateToken(payload: JWTPayload): string {
  return jwt.sign(payload, config.jwt.secret, {
    expiresIn: config.jwt.expiresIn as string,
  } as jwt.SignOptions);
}

/**
 * Verify and decode token without Express middleware
 */
export function verifyToken(token: string): JWTPayload | null {
  try {
    return jwt.verify(token, config.jwt.secret) as JWTPayload;
  } catch {
    return null;
  }
}
