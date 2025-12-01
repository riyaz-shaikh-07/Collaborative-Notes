import { Router } from "express";
import { authController } from "../controllers/authController";
import { authenticate } from "../middleware/auth";
import {
  validateRegistration,
  validateLogin,
  validatePasswordChange,
} from "../middleware/validation";

const router = Router();

/**
 * @route   POST /api/auth/register
 * @desc    Register a new user
 * @access  Public
 */
router.post("/register", validateRegistration, (req, res) =>
  authController.register(req, res)
);

/**
 * @route   POST /api/auth/login
 * @desc    Login user and get token
 * @access  Public
 */
router.post("/login", validateLogin, (req, res) =>
  authController.login(req, res)
);

/**
 * @route   GET /api/auth/profile
 * @desc    Get current user profile
 * @access  Private
 */
router.get("/profile", authenticate, (req, res) =>
  authController.getProfile(req, res)
);

/**
 * @route   PUT /api/auth/profile
 * @desc    Update user profile
 * @access  Private
 */
router.put("/profile", authenticate, (req, res) =>
  authController.updateProfile(req, res)
);

/**
 * @route   PUT /api/auth/change-password
 * @desc    Change user password
 * @access  Private
 */
router.put(
  "/change-password",
  authenticate,
  validatePasswordChange,
  (req, res) => authController.changePassword(req, res)
);

export default router;
