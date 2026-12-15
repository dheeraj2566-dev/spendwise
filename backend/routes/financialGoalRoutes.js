import { Router } from "express";
import {
  addGoalContribution,
  createFinancialGoal,
  deleteFinancialGoal,
  getFinancialGoal,
  getFinancialGoals,
  updateFinancialGoal,
} from "../controllers/financialGoalController.js";

const router = Router();

router.route("/").get(getFinancialGoals).post(createFinancialGoal);
router.post("/:id/contributions", addGoalContribution);
router.route("/:id").get(getFinancialGoal).put(updateFinancialGoal).delete(deleteFinancialGoal);

export default router;
