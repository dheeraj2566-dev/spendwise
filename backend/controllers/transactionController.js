import mongoose from "mongoose";
import Transaction, {
  PAYMENT_METHODS,
  TRANSACTION_CATEGORIES,
  TRANSACTION_TYPES,
} from "../models/Transaction.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const allowedFields = ["title", "amount", "type", "category", "date", "paymentMethod", "description"];

function validateTransaction(payload) {
  const errors = [];
  if (!payload.title || typeof payload.title !== "string" || !payload.title.trim()) errors.push("Title is required.");
  if (!Number.isFinite(Number(payload.amount)) || Number(payload.amount) <= 0) errors.push("Amount must be greater than zero.");
  if (!TRANSACTION_TYPES.includes(payload.type)) errors.push("Type must be income or expense.");
  if (payload.type === "expense" && !TRANSACTION_CATEGORIES.includes(payload.category)) errors.push("Select a valid category.");
  if (!payload.date || Number.isNaN(new Date(payload.date).getTime())) errors.push("A valid date is required.");
  if (payload.type === "expense" && !PAYMENT_METHODS.includes(payload.paymentMethod)) errors.push("Select a valid payment method.");
  if (payload.description != null && typeof payload.description !== "string") errors.push("Description must be text.");
  if (payload.title?.length > 100) errors.push("Title must be 100 characters or fewer.");
  if (payload.description?.length > 500) errors.push("Description must be 500 characters or fewer.");
  if (errors.length) {
    const error = new Error(errors.join(" "));
    error.status = 400;
    throw error;
  }
}

export const createTransaction = asyncHandler(async (req, res) => {
  const body = req.body || {};
  validateTransaction(body);
  const transactionData = { ...body, userId: req.user._id };
  if (transactionData.type === "income") {
    delete transactionData.category;
    delete transactionData.paymentMethod;
    delete transactionData.description;
  }
  const transaction = await Transaction.create(transactionData);
  res.status(201).json({ data: transaction });
});

export const getTransactions = asyncHandler(async (req, res) => {
  const { q, type, category, from, to, sort = "newest" } = req.query;
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 10));
  const filter = { userId: req.user._id };

  if (type && type !== "all") filter.type = type;
  if (category && category !== "all") filter.category = category;
  if (q) filter.title = { $regex: String(q).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
  if (from || to) {
    filter.date = {};
    if (from) {
      const start = new Date(from);
      if (Number.isNaN(start.getTime())) return res.status(400).json({ message: "Invalid start date." });
      start.setUTCHours(0, 0, 0, 0);
      filter.date.$gte = start;
    }
    if (to) {
      const end = new Date(to);
      if (Number.isNaN(end.getTime())) return res.status(400).json({ message: "Invalid end date." });
      end.setUTCHours(23, 59, 59, 999);
      filter.date.$lte = end;
    }
  }
  if (type && type !== "all" && !TRANSACTION_TYPES.includes(type)) {
    return res.status(400).json({ message: "Invalid transaction type." });
  }
  if (category && category !== "all" && !TRANSACTION_CATEGORIES.includes(category)) {
    return res.status(400).json({ message: "Invalid category." });
  }

  const sortOrder = sort === "oldest" ? 1 : -1;
  const [data, total] = await Promise.all([
    Transaction.find(filter).sort({ date: sortOrder, _id: sortOrder }).skip((page - 1) * limit).limit(limit).lean(),
    Transaction.countDocuments(filter),
  ]);
  res.json({ data, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
});

export const getTransactionById = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Invalid transaction ID." });
  const transaction = await Transaction.findOne({ _id: req.params.id, userId: req.user._id });
  if (!transaction) return res.status(404).json({ message: "Transaction not found." });
  res.json({ data: transaction });
});

export const updateTransaction = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Invalid transaction ID." });
  const body = req.body || {};
  const updates = Object.fromEntries(Object.entries(body).filter(([key]) => allowedFields.includes(key)));
  if (Object.keys(updates).length !== Object.keys(body).length || !Object.keys(updates).length) {
    return res.status(400).json({ message: "Request contains unsupported fields." });
  }
  const existing = await Transaction.findOne({ _id: req.params.id, userId: req.user._id });
  if (!existing) return res.status(404).json({ message: "Transaction not found." });
  validateTransaction({ ...existing.toObject(), ...updates });
  Object.assign(existing, updates);
  if (existing.type === "income") {
    existing.category = undefined;
    existing.paymentMethod = undefined;
    existing.description = undefined;
  }
  await existing.save();
  res.json({ data: existing });
});

export const deleteTransaction = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Invalid transaction ID." });
  const transaction = await Transaction.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
  if (!transaction) return res.status(404).json({ message: "Transaction not found." });
  res.json({ message: "Transaction deleted." });
});

function escapeCsv(value) {
  const text = value == null ? "" : value instanceof Date ? value.toISOString().slice(0, 10) : String(value);
  return `"${text.replace(/"/g, '""')}"`;
}

export const exportTransactions = asyncHandler(async (req, res) => {
  const transactions = await Transaction.find({ userId: req.user._id }).sort({ date: -1 }).lean();
  const rows = [
    ["Title", "Amount (INR)", "Type", "Category", "Date", "Payment Method", "Description"],
    ...transactions.map((item) => [item.title, item.amount, item.type, item.category, item.date, item.paymentMethod, item.description]),
  ];
  const csv = rows.map((row) => row.map(escapeCsv).join(",")).join("\r\n");
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", 'attachment; filename="spendwise-transactions.csv"');
  res.send(csv);
});
