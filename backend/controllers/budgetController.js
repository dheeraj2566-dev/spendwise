import mongoose from "mongoose";
import Budget from "../models/Budget.js";
import Transaction from "../models/Transaction.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { getMonthRange } from "../utils/dateRanges.js";

export const BUDGET_CATEGORIES = [
  "Food",
  "Shopping",
  "Transportation",
  "Education",
  "Entertainment",
  "Healthcare",
  "Bills",
  "Others",
];

const transactionCategory = {
  Food: "Food",
  Shopping: "Shopping",
  Transport: "Transportation",
  Education: "Education",
  Entertainment: "Entertainment",
  Health: "Healthcare",
  Bills: "Bills",
  Other: "Others",
};

function parsePeriod(req) {
  const month = Number.parseInt(req.query.month ?? req.body?.month, 10);
  const year = Number.parseInt(req.query.year ?? req.body?.year, 10);
  if (!Number.isInteger(month) || month < 1 || month > 12 || !Number.isInteger(year) || year < 2000 || year > 9999) {
    const error = new Error("A valid month (1-12) and year are required.");
    error.status = 400;
    throw error;
  }
  return { month, year };
}

function validateBudgetFields(body = {}, { requireLimit = false } = {}) {
  const errors = [];
  const monthlyLimit = body.monthlyLimit ?? body.amount;
  if ((requireLimit || monthlyLimit !== undefined) && (!Number.isFinite(Number(monthlyLimit)) || Number(monthlyLimit) <= 0)) {
    errors.push("Monthly spending limit must be greater than zero.");
  }
  if (body.monthlyIncome !== undefined && (!Number.isFinite(Number(body.monthlyIncome)) || Number(body.monthlyIncome) < 0)) {
    errors.push("Monthly income must be zero or greater.");
  }
  if (body.categoryLimits !== undefined) {
    if (!body.categoryLimits || typeof body.categoryLimits !== "object" || Array.isArray(body.categoryLimits)) {
      errors.push("Category limits must be an object.");
    } else {
      for (const [category, amount] of Object.entries(body.categoryLimits)) {
        if (!BUDGET_CATEGORIES.includes(category) || !Number.isFinite(Number(amount)) || Number(amount) < 0) {
          errors.push(`Invalid category limit for ${category}.`);
        }
      }
    }
  }
  if (errors.length) {
    const error = new Error(errors.join(" "));
    error.status = 400;
    throw error;
  }
  return {
    ...(monthlyLimit !== undefined && { monthlyLimit: Number(monthlyLimit) }),
    ...(body.monthlyIncome !== undefined && { monthlyIncome: Number(body.monthlyIncome) }),
    ...(body.categoryLimits !== undefined && { categoryLimits: body.categoryLimits }),
  };
}

function rejectUnknownFields(body, allowedFields) {
  const unknown = Object.keys(body || {}).filter((field) => !allowedFields.includes(field));
  if (unknown.length) {
    const error = new Error(`Unsupported budget field: ${unknown.join(", ")}.`);
    error.status = 400;
    throw error;
  }
}

async function spendingForPeriod(userId, year, month) {
  const expenses = await Transaction.aggregate([
    { $match: { userId, type: "expense", date: getMonthRange(year, month) } },
    {
      $group: {
        _id: "$category",
        total: { $sum: "$amount" },
      },
    },
  ]);
  const byCategory = Object.fromEntries(BUDGET_CATEGORIES.map((category) => [category, 0]));
  for (const item of expenses) {
    const category = transactionCategory[item._id] || "Others";
    byCategory[category] += item.total;
  }
  return {
    byCategory,
    total: Object.values(byCategory).reduce((sum, amount) => sum + amount, 0),
  };
}

function toBudgetResponse(budget, spending, month, year) {
  const budgetAmount = budget?.monthlyLimit || 0;
  const spent = Math.round(spending.total * 100) / 100;
  const utilization = budgetAmount ? (spent / budgetAmount) * 100 : 0;
  const categoryLimits = budget?.categoryLimits instanceof Map
    ? Object.fromEntries(budget.categoryLimits)
    : budget?.categoryLimits || {};
  const categoryExpenses = BUDGET_CATEGORIES.map((name) => {
    const amount = Math.round(spending.byCategory[name] * 100) / 100;
    const limit = categoryLimits[name] || 0;
    return {
      name,
      spent: amount,
      limit,
      remaining: Math.round((limit - amount) * 100) / 100,
      utilization: limit ? Math.round((amount / limit) * 10000) / 100 : 0,
      exceeded: limit > 0 && amount > limit,
    };
  });
  return {
    ...(budget?._id && { _id: budget._id }),
    month,
    year,
    budget: budgetAmount,
    monthlyLimit: budgetAmount,
    monthlyIncome: budget?.monthlyIncome || 0,
    categoryLimits,
    spent,
    remaining: Math.round((budgetAmount - spent) * 100) / 100,
    savings: Math.round(((budget?.monthlyIncome || 0) - spent) * 100) / 100,
    utilization: Math.round(utilization * 100) / 100,
    alertLevel: utilization >= 100 ? "exceeded" : utilization >= 90 ? "critical" : utilization >= 75 ? "warning" : "normal",
    warning: budgetAmount > 0 && utilization >= 75 && utilization < 100,
    exceeded: budgetAmount > 0 && utilization >= 100,
    categoryExpenses,
  };
}

export const getBudget = asyncHandler(async (req, res) => {
  const { month, year } = parsePeriod(req);
  const userId = req.user._id;
  const [budget, spending] = await Promise.all([
    Budget.findOne({ userId, month, year }).lean(),
    spendingForPeriod(userId, year, month),
  ]);
  res.json({ data: toBudgetResponse(budget, spending, month, year) });
});

export const saveBudget = asyncHandler(async (req, res) => {
  rejectUnknownFields(req.body, ["month", "year", "amount", "monthlyIncome", "monthlyLimit", "categoryLimits"]);
  const { month, year } = parsePeriod(req);
  const fields = validateBudgetFields(req.body, { requireLimit: true });
  const budget = await Budget.findOneAndUpdate(
    { userId: req.user._id, month, year },
    { $set: fields, $setOnInsert: { userId: req.user._id, month, year } },
    { new: true, upsert: true, runValidators: true },
  );
  res.json({ data: budget });
});

export const createBudget = asyncHandler(async (req, res) => {
  rejectUnknownFields(req.body, ["month", "year", "amount", "monthlyIncome", "monthlyLimit", "categoryLimits"]);
  const { month, year } = parsePeriod(req);
  const fields = validateBudgetFields(req.body, { requireLimit: true });
  const budget = await Budget.create({ ...fields, userId: req.user._id, month, year });
  res.status(201).json({ data: budget });
});

export const updateBudget = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Invalid budget ID." });
  rejectUnknownFields(req.body, ["month", "year", "amount", "monthlyIncome", "monthlyLimit", "categoryLimits"]);
  const updates = validateBudgetFields(req.body);
  if (!Object.keys(updates).length && req.body.month === undefined && req.body.year === undefined) {
    return res.status(400).json({ message: "Provide at least one budget field to update." });
  }
  const existing = await Budget.findOne({ _id: req.params.id, userId: req.user._id }).select("month year").lean();
  if (!existing) return res.status(404).json({ message: "Budget not found." });
  if (req.body.month !== undefined || req.body.year !== undefined) {
    const month = Number(req.body.month ?? existing.month);
    const year = Number(req.body.year ?? existing.year);
    if (!Number.isInteger(month) || month < 1 || month > 12 || !Number.isInteger(year) || year < 2000 || year > 9999) {
      return res.status(400).json({ message: "A valid month (1-12) and year are required." });
    }
    updates.month = month;
    updates.year = year;
  }
  const budget = await Budget.findOneAndUpdate(
    { _id: req.params.id, userId: req.user._id },
    { $set: updates },
    { new: true, runValidators: true },
  );
  if (!budget) return res.status(404).json({ message: "Budget not found." });
  res.json({ data: budget });
});

export const deleteBudget = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Invalid budget ID." });
  const budget = await Budget.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
  if (!budget) return res.status(404).json({ message: "Budget not found." });
  res.json({ message: "Budget deleted." });
});

export const getBudgetHistory = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const budgets = await Budget.find({ userId }).sort({ year: -1, month: -1 }).limit(12).lean();
  if (!budgets.length) return res.json({ data: [] });
  const oldest = budgets[budgets.length - 1];
  const newest = budgets[0];
  const range = {
    $gte: getMonthRange(oldest.year, oldest.month).$gte,
    $lt: getMonthRange(newest.year, newest.month).$lt,
  };
  const expenses = await Transaction.aggregate([
    { $match: { userId, type: "expense", date: range } },
    {
      $group: {
        _id: { year: { $year: "$date" }, month: { $month: "$date" }, category: "$category" },
        total: { $sum: "$amount" },
      },
    },
  ]);
  const monthlyTotals = new Map();
  for (const expense of expenses) {
    const key = `${expense._id.year}-${expense._id.month}`;
    const item = monthlyTotals.get(key) || { spent: 0, categories: {} };
    const category = transactionCategory[expense._id.category] || "Others";
    item.spent += expense.total;
    item.categories[category] = (item.categories[category] || 0) + expense.total;
    monthlyTotals.set(key, item);
  }
  res.json({
    data: budgets.map((budget) => {
      const monthData = monthlyTotals.get(`${budget.year}-${budget.month}`) || { spent: 0, categories: {} };
      const highest = Object.entries(monthData.categories).sort((a, b) => b[1] - a[1])[0];
      return {
        _id: budget._id,
        month: budget.month,
        year: budget.year,
        monthlyIncome: budget.monthlyIncome || 0,
        monthlyLimit: budget.monthlyLimit,
        spent: Math.round(monthData.spent * 100) / 100,
        savings: Math.round(((budget.monthlyIncome || 0) - monthData.spent) * 100) / 100,
        highestSpendingCategory: highest ? { name: highest[0], amount: Math.round(highest[1] * 100) / 100 } : null,
      };
    }),
  });
});
