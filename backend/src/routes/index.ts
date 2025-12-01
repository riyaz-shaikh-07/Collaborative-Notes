import { Router } from "express";
import authRoutes from "./authRoutes";
import noteRoutes from "./noteRoutes";
import activityRoutes from "./activityRoutes";
import adminRoutes from "./adminRoutes";

const router = Router();

// Mount route modules
router.use("/auth", authRoutes);
router.use("/notes", noteRoutes);
router.use("/activities", activityRoutes);
router.use("/admin", adminRoutes);

export default router;
