import { Request, Response, NextFunction } from "express";
import { sendError, isValidEmail, isValidUUID } from "../utils/helpers";
import { CollaboratorAccess, UserRole } from "../types";

/**
 * Validate user registration input
 */
export function validateRegistration(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const { email, password, name } = req.body;

  if (!email || !password || !name) {
    sendError(res, "Email, password, and name are required.", 400);
    return;
  }

  if (typeof email !== "string" || !isValidEmail(email)) {
    sendError(res, "Please provide a valid email address.", 400);
    return;
  }

  if (typeof password !== "string" || password.length < 6) {
    sendError(res, "Password must be at least 6 characters long.", 400);
    return;
  }

  if (typeof name !== "string" || name.trim().length < 2) {
    sendError(res, "Name must be at least 2 characters long.", 400);
    return;
  }

  if (name.length > 100) {
    sendError(res, "Name must be less than 100 characters.", 400);
    return;
  }

  next();
}

/**
 * Validate user login input
 */
export function validateLogin(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const { email, password } = req.body;

  if (!email || !password) {
    sendError(res, "Email and password are required.", 400);
    return;
  }

  if (typeof email !== "string" || !isValidEmail(email)) {
    sendError(res, "Please provide a valid email address.", 400);
    return;
  }

  if (typeof password !== "string") {
    sendError(res, "Password must be a string.", 400);
    return;
  }

  next();
}

/**
 * Validate note creation/update input
 */
export function validateNote(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const { title, content } = req.body;

  if (title !== undefined) {
    if (typeof title !== "string") {
      sendError(res, "Title must be a string.", 400);
      return;
    }
    if (title.length > 500) {
      sendError(res, "Title must be less than 500 characters.", 400);
      return;
    }
  }

  if (content !== undefined && typeof content !== "string") {
    sendError(res, "Content must be a string.", 400);
    return;
  }

  next();
}

/**
 * Validate collaborator addition input
 */
export function validateCollaborator(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const { email, access_level } = req.body;

  if (!email) {
    sendError(res, "Collaborator email is required.", 400);
    return;
  }

  if (typeof email !== "string" || !isValidEmail(email)) {
    sendError(res, "Please provide a valid email address.", 400);
    return;
  }

  if (access_level !== undefined) {
    if (!Object.values(CollaboratorAccess).includes(access_level)) {
      sendError(res, 'Access level must be "editor" or "viewer".', 400);
      return;
    }
  }

  next();
}

/**
 * Validate user role update input
 */
export function validateRoleUpdate(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const { role } = req.body;

  if (!role) {
    sendError(res, "Role is required.", 400);
    return;
  }

  if (!Object.values(UserRole).includes(role)) {
    sendError(res, 'Role must be "admin", "editor", or "viewer".', 400);
    return;
  }

  next();
}

/**
 * Validate UUID parameter
 */
export function validateUUIDParam(paramName: string) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const uuid = req.params[paramName];

    if (!uuid || !isValidUUID(uuid)) {
      sendError(
        res,
        `Invalid ${paramName} format. Expected a valid UUID.`,
        400
      );
      return;
    }

    next();
  };
}

/**
 * Validate search query input
 */
export function validateSearch(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const { query } = req.query;

  if (!query || typeof query !== "string" || query.trim().length === 0) {
    sendError(res, "Search query is required.", 400);
    return;
  }

  if (query.length > 200) {
    sendError(res, "Search query must be less than 200 characters.", 400);
    return;
  }

  next();
}

/**
 * Validate password change input
 */
export function validatePasswordChange(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword) {
    sendError(res, "Current password and new password are required.", 400);
    return;
  }

  if (typeof newPassword !== "string" || newPassword.length < 6) {
    sendError(res, "New password must be at least 6 characters long.", 400);
    return;
  }

  if (currentPassword === newPassword) {
    sendError(
      res,
      "New password must be different from current password.",
      400
    );
    return;
  }

  next();
}
