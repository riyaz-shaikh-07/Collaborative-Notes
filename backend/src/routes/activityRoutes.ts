import { Router } from "express";
import { activityController } from "../controllers/activityController";
import { authenticate } from "../middleware/auth";
import { validateUUIDParam } from "../middleware/validation";

const router = Router();

// All routes require authentication
router.use(authenticate);

/**
 * @route   GET /api/activities
 * @desc    Get current user's activity logs
 * @access  Private
 */
router.get("/", (req, res) => activityController.getUserActivities(req, res));

/**
 * @route   GET /api/activities/recent
 * @desc    Get recent activities for dashboard
 * @access  Private
 */
router.get("/recent", (req, res) =>
  activityController.getRecentActivities(req, res)
);

/**
 * @route   GET /api/activities/stats
 * @desc    Get activity statistics for current user
 * @access  Private
 */
router.get("/stats", (req, res) =>
  activityController.getActivityStats(req, res)
);

/**
 * @route   GET /api/activities/all
 * @desc    Get all activity logs (admin only)
 * @access  Private (Admin)
 */
router.get("/all", (req, res) => activityController.getAllActivities(req, res));

/**
 * @route   GET /api/activities/note/:noteId
 * @desc    Get activity logs for a specific note
 * @access  Private (Owner, Collaborator, Admin)
 */
router.get("/note/:noteId", validateUUIDParam("noteId"), (req, res) =>
  activityController.getNoteActivities(req, res)
);

export default router;
