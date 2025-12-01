import express, { Request, Response } from "express";
import cors from "cors";
import helmet from "helmet";
import compression from "compression";
import morgan from "morgan";
import rateLimit from "express-rate-limit";
import http from "http";

import { config, validateConfig } from "./config/env";
import { testConnection } from "./config/database";
import routes from "./routes";
import { initializeSocketServer } from "./socket";
import { notFoundHandler, errorHandler } from "./middleware/errorHandler";

// Validate configuration
validateConfig();

// Create Express application
const app = express();
const server = http.createServer(app);

// Security middleware
app.use(
  helmet({
    contentSecurityPolicy: config.server.isProduction ? undefined : false,
  })
);

// CORS configuration
app.use(
  cors({
    origin: config.cors.frontendUrl,
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

// Compression middleware
app.use(compression());

// Body parsing middleware
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// Request logging
if (!config.server.isProduction) {
  app.use(morgan("dev"));
} else {
  app.use(morgan("combined"));
}

// Rate limiting
const limiter = rateLimit({
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.maxRequests,
  message: {
    success: false,
    error: "Too many requests. Please try again later.",
  },
  standardHeaders: true,
  legacyHeaders: false,
});
app.use("/api", limiter);

// API routes
app.use("/api", routes);

// Root route
app.get("/", (_req: Request, res: Response) => {
  res.json({
    success: true,
    message: "Collaborative Notes API",
    version: "1.0.0",
    documentation: "/api/health",
  });
});

// Error handling
app.use(notFoundHandler);
app.use(errorHandler);
app.use(cors({
  origin: config.cors.frontendUrl,
  credentials: true,
  allowedHeaders: ["Content-Type", "Authorization"],
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
}));

// Initialize Socket.io
initializeSocketServer(server);

// Start server
async function startServer(): Promise<void> {
  try {
    // Test database connection
    const dbConnected = await testConnection();
    if (!dbConnected) {
      console.error("[Server] Failed to connect to database. Exiting...");
      process.exit(1);
    }

    // Start listening
    server.listen(config.server.port, () => {
      console.log("");
      console.log("========================================");
      console.log("  Collaborative Notes API Server");
      console.log("========================================");
      console.log("");
      console.log(`  Server:      http://localhost:${config.server.port}`);
      console.log(`  Environment: ${config.server.nodeEnv}`);
      console.log("");
      console.log("  API Endpoints:");
      console.log("  --------------");
      console.log("  POST /api/auth/register    - Register user");
      console.log("  POST /api/auth/login       - Login user");
      console.log("  GET  /api/auth/profile     - Get profile");
      console.log("  GET  /api/notes            - Get user notes");
      console.log("  POST /api/notes            - Create note");
      console.log("  GET  /api/notes/:id        - Get note");
      console.log("  PUT  /api/notes/:id        - Update note");
      console.log("  DELETE /api/notes/:id      - Delete note");
      console.log("  GET  /api/notes/search     - Search notes");
      console.log("  GET  /api/activities       - Get activities");
      console.log("  GET  /api/admin/users      - List users (admin)");
      console.log("");
      console.log("========================================");
      console.log("");
    });
  } catch (error) {
    console.error("[Server] Failed to start server:", error);
    process.exit(1);
  }
}

// Graceful shutdown
function gracefulShutdown(signal: string): void {
  console.log(`\n[Server] ${signal} received. Shutting down gracefully...`);

  server.close(() => {
    console.log("[Server] HTTP server closed");
    process.exit(0);
  });

  // Force close after 10 seconds
  setTimeout(() => {
    console.error("[Server] Forcing shutdown...");
    process.exit(1);
  }, 10000);
}

process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
process.on("SIGINT", () => gracefulShutdown("SIGINT"));

// Handle uncaught exceptions
process.on("uncaughtException", (error: Error) => {
  console.error("[Server] Uncaught Exception:", error);
  process.exit(1);
});

process.on("unhandledRejection", (reason: unknown) => {
  console.error("[Server] Unhandled Rejection:", reason);
  process.exit(1);
});

// Start the server
startServer();

export default app;
