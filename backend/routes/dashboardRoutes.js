import { Router } from "express";
import { getAnalytics, getDashboard } from "../controllers/dashboardController.js";

const router = Router();

router.get("/", getDashboard);
router.get("/analytics", getAnalytics);

export default router;
