import { Router } from "express";
import {
  createBudget,
  deleteBudget,
  getBudget,
  getBudgetHistory,
  saveBudget,
  updateBudget,
} from "../controllers/budgetController.js";

const router = Router();

router.get("/history", getBudgetHistory);
router.get("/", getBudget);
router.post("/", createBudget);
router.put("/", saveBudget);
router.put("/:id", updateBudget);
router.delete("/:id", deleteBudget);

export default router;
