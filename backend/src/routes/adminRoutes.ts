import { Router } from "express";
import { adminController } from "../controllers/adminController";
import { authenticate, requireAdmin } from "../middleware/auth";
import {
  validateUUIDParam,
  validateRoleUpdate,
} from "../middleware/validation";

const router = Router();

// All routes require authentication and admin role
router.use(authenticate);
router.use(requireAdmin);

/**
 * @route   GET /api/admin/users
 * @desc    Get all users
 * @access  Private (Admin)
 */
router.get("/users", (req, res) => adminController.getAllUsers(req, res));

/**
 * @route   GET /api/admin/users/:userId
 * @desc    Get user by ID
 * @access  Private (Admin)
 */
router.get("/users/:userId", validateUUIDParam("userId"), (req, res) =>
  adminController.getUserById(req, res)
);

/**
 * @route   PUT /api/admin/users/:userId/role
 * @desc    Update user role
 * @access  Private (Admin)
 */
router.put(
  "/users/:userId/role",
  validateUUIDParam("userId"),
  validateRoleUpdate,
  (req, res) => adminController.updateUserRole(req, res)
);

/**
 * @route   DELETE /api/admin/users/:userId
 * @desc    Delete user
 * @access  Private (Admin)
 */
router.delete("/users/:userId", validateUUIDParam("userId"), (req, res) =>
  adminController.deleteUser(req, res)
);

/**
 * @route   GET /api/admin/stats
 * @desc    Get system statistics
 * @access  Private (Admin)
 */
router.get("/stats", (req, res) => adminController.getStats(req, res));

export default router;
