import dotenv from "dotenv";

dotenv.config();

/**
 * Application configuration loaded from environment variables
 */
export const config = {
  server: {
    port: parseInt(process.env.PORT || "5000", 10),
    nodeEnv: process.env.NODE_ENV || "development",
    isProduction: process.env.NODE_ENV === "production",
  },
  database: {
    host: process.env.DB_HOST || "localhost",
    port: parseInt(process.env.DB_PORT || "5432", 10),
    name: process.env.DB_NAME || "collaborative_notes",
    user: process.env.DB_USER || "postgres",
    password: process.env.DB_PASSWORD || "postgres",
  },
  jwt: {
    secret: process.env.JWT_SECRET || "default-secret-change-in-production",
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  },
  cors: {
    frontendUrl: process.env.FRONTEND_URL || "http://localhost:5173",
  },
  rateLimit: {
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || "900000", 10),
    maxRequests: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || "100", 10),
  },
} as const;

/**
 * Validate required configuration
 */
export function validateConfig(): void {
  const requiredEnvVars = ["JWT_SECRET"];

  const missing = requiredEnvVars.filter(
    (envVar) =>
      !process.env[envVar] ||
      process.env[envVar] === "default-secret-change-in-production"
  );

  if (missing.length > 0 && config.server.isProduction) {
    throw new Error(
      `Missing required environment variables: ${missing.join(", ")}`
    );
  }
}
