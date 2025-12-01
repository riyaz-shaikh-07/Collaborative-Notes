import { Request, Response, NextFunction } from "express";
import { config } from "../config/env";

/**
 * Custom application error class
 */
export class AppError extends Error {
  public statusCode: number;
  public isOperational: boolean;

  constructor(message: string, statusCode: number = 500) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;

    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * Not found error handler
 */
export function notFoundHandler(
  req: Request,
  res: Response,
  _next: NextFunction
): void {
  res.status(404).json({
    success: false,
    error: `Route ${req.method} ${req.path} not found.`,
  });
}

/**
 * Global error handler
 */
export function errorHandler(
  err: Error | AppError,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  console.error("[Error]", err);

  // Handle known operational errors
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      success: false,
      error: err.message,
    });
    return;
  }

  // Handle Postgres unique constraint violations
  if ((err as NodeJS.ErrnoException).code === "23505") {
    res.status(409).json({
      success: false,
      error: "A record with this value already exists.",
    });
    return;
  }

  // Handle Postgres foreign key violations
  if ((err as NodeJS.ErrnoException).code === "23503") {
    res.status(400).json({
      success: false,
      error: "Referenced record does not exist.",
    });
    return;
  }

  // Default error response
  const statusCode = 500;
  const message = config.server.isProduction
    ? "An unexpected error occurred. Please try again later."
    : err.message;

  res.status(statusCode).json({
    success: false,
    error: message,
    ...(config.server.isProduction ? {} : { stack: err.stack }),
  });
}

/**
 * Async handler wrapper to catch async errors
 */
export function asyncHandler<T>(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<T>
) {
  return (req: Request, res: Response, next: NextFunction): void => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}
