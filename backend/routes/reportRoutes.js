import { Router } from "express";
import { getMonthlyReport } from "../controllers/reportController.js";

const router = Router();

router.get("/", getMonthlyReport);

export default router;
