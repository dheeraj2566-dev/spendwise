import { Router } from "express";
import {
  createTransaction,
  deleteTransaction,
  exportTransactions,
  getTransactionById,
  getTransactions,
  updateTransaction,
} from "../controllers/transactionController.js";

const router = Router();

router.get("/export", exportTransactions);
router.route("/").get(getTransactions).post(createTransaction);
router.route("/:id").get(getTransactionById).put(updateTransaction).delete(deleteTransaction);

export default router;
