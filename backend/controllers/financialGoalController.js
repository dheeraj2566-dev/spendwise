import mongoose from "mongoose";
import FinancialGoal, {
  FINANCIAL_GOAL_CATEGORIES,
  FINANCIAL_GOAL_PRIORITIES,
} from "../models/FinancialGoal.js";
import { getFinancialGoalInsights, getFinancialGoalMetrics } from "../utils/financialGoalMetrics.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const goalFields = [
  "goalName",
  "category",
  "targetAmount",
  "savedAmount",
  "startDate",
  "targetDate",
  "priority",
  "description",
];
const contributionFields = ["amount", "date", "description"];

function parseDate(value, label) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw Object.assign(new Error(`${label} must be a valid date.`), { status: 400 });
  }
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    throw Object.assign(new Error(`${label} must be a valid date.`), { status: 400 });
  }
  return date;
}

function checkDuration(startDate, targetDate) {
  if (targetDate <= startDate) {
    throw Object.assign(new Error("Target date must be after the starting date."), { status: 400 });
  }
  const latestYear = startDate.getUTCFullYear() + 10;
  const month = startDate.getUTCMonth();
  const day = startDate.getUTCDate();
  const lastDay = new Date(Date.UTC(latestYear, month + 1, 0)).getUTCDate();
  const latestDate = new Date(Date.UTC(latestYear, month, Math.min(day, lastDay)));
  if (targetDate > latestDate) {
    throw Object.assign(new Error("Financial goals can be planned for up to 10 years."), { status: 400 });
  }
}

function validateGoal(payload, { partial = false } = {}) {
  const errors = [];
  const required = ["goalName", "category", "targetAmount", "startDate", "targetDate"];
  for (const field of required) {
    if (!partial && (payload[field] === undefined || payload[field] === "")) errors.push(`${field} is required.`);
  }
  if (payload.goalName !== undefined && (typeof payload.goalName !== "string" || !payload.goalName.trim() || payload.goalName.trim().length > 100)) {
    errors.push("Goal name must be between 1 and 100 characters.");
  }
  if (payload.category !== undefined && !FINANCIAL_GOAL_CATEGORIES.includes(payload.category)) errors.push("Select a valid goal category.");
  if (payload.priority !== undefined && !FINANCIAL_GOAL_PRIORITIES.includes(payload.priority)) errors.push("Priority must be High, Medium, or Low.");
  for (const field of ["targetAmount", "savedAmount"]) {
    if (payload[field] !== undefined && (!Number.isFinite(Number(payload[field])) || Number(payload[field]) < (field === "targetAmount" ? 0.01 : 0))) {
      errors.push(`${field === "targetAmount" ? "Target amount" : "Already saved amount"} is invalid.`);
    }
  }
  if (payload.targetAmount !== undefined && payload.savedAmount !== undefined
    && Number(payload.savedAmount) > Number(payload.targetAmount)) {
    errors.push("Already saved amount cannot exceed the target amount.");
  }
  if (payload.description !== undefined && (typeof payload.description !== "string" || payload.description.length > 1000)) {
    errors.push("Description must be 1,000 characters or fewer.");
  }
  if (errors.length) throw Object.assign(new Error(errors.join(" ")), { status: 400 });
  const result = { ...payload };
  if (payload.goalName !== undefined) result.goalName = payload.goalName.trim();
  for (const field of ["targetAmount", "savedAmount"]) {
    if (payload[field] !== undefined) result[field] = Number(payload[field]);
  }
  for (const field of ["startDate", "targetDate"]) {
    if (payload[field] !== undefined) result[field] = parseDate(payload[field], field === "startDate" ? "Starting date" : "Target date");
  }
  if (payload.startDate !== undefined && payload.targetDate !== undefined) checkDuration(result.startDate, result.targetDate);
  return result;
}

function rejectUnknownFields(body, allowedFields) {
  const unknown = Object.keys(body || {}).filter((field) => !allowedFields.includes(field));
  if (unknown.length) throw Object.assign(new Error(`Unsupported goal field: ${unknown.join(", ")}.`), { status: 400 });
}

function toResponse(goal) {
  const item = goal.toObject ? goal.toObject() : goal;
  return { ...item, ...getFinancialGoalMetrics(item) };
}

export const createFinancialGoal = asyncHandler(async (req, res) => {
  const body = req.body || {};
  rejectUnknownFields(body, goalFields);
  const values = validateGoal(body);
  const savedAmount = values.savedAmount || 0;
  const goal = await FinancialGoal.create({
    ...values,
    savedAmount,
    initialSavedAmount: savedAmount,
    user: req.user.id,
  });
  res.status(201).json({ data: toResponse(goal) });
});

export const getFinancialGoals = asyncHandler(async (req, res) => {
  const goals = await FinancialGoal.find({ user: req.user.id }).sort({ createdAt: -1 }).lean();
  res.json({
    data: goals.map((goal) => ({ ...goal, ...getFinancialGoalMetrics(goal) })),
    insights: getFinancialGoalInsights(goals),
  });
});

export const getFinancialGoal = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Invalid financial goal ID." });
  const goal = await FinancialGoal.findOne({ _id: req.params.id, user: req.user.id });
  if (!goal) return res.status(404).json({ message: "Financial goal not found." });
  res.json({ data: toResponse(goal) });
});

export const updateFinancialGoal = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Invalid financial goal ID." });
  const body = req.body || {};
  rejectUnknownFields(body, goalFields);
  if (!Object.keys(body).length) return res.status(400).json({ message: "Provide at least one goal field to update." });
  const goal = await FinancialGoal.findOne({ _id: req.params.id, user: req.user.id });
  if (!goal) return res.status(404).json({ message: "Financial goal not found." });
  const current = goal.toObject();
  const updates = validateGoal(body, { partial: true });
  const merged = { ...current, ...updates };
  checkDuration(merged.startDate, merged.targetDate);
  const contributionTotal = goal.contributions.reduce((sum, item) => sum + item.amount, 0);
  const initialSavedAmount = updates.savedAmount === undefined
    ? (goal.initialSavedAmount ?? goal.savedAmount - contributionTotal)
    : updates.savedAmount;
  const savedAmount = Math.round((initialSavedAmount + contributionTotal + Number.EPSILON) * 100) / 100;
  if (savedAmount > merged.targetAmount) {
    return res.status(400).json({ message: "Target amount cannot be less than the saved amount and contributions." });
  }
  Object.assign(goal, updates, { initialSavedAmount, savedAmount });
  await goal.save();
  res.json({ data: toResponse(goal) });
});

export const deleteFinancialGoal = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Invalid financial goal ID." });
  const goal = await FinancialGoal.findOneAndDelete({ _id: req.params.id, user: req.user.id });
  if (!goal) return res.status(404).json({ message: "Financial goal not found." });
  res.json({ message: "Financial goal deleted." });
});

export const addGoalContribution = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Invalid financial goal ID." });
  const body = req.body || {};
  rejectUnknownFields(body, contributionFields);
  const amount = Number(body.amount);
  if (!Number.isFinite(amount) || amount <= 0) return res.status(400).json({ message: "Contribution amount must be greater than zero." });
  if (body.description !== undefined && (typeof body.description !== "string" || body.description.length > 300)) {
    return res.status(400).json({ message: "Contribution description must be 300 characters or fewer." });
  }
  const date = parseDate(body.date, "Contribution date");
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);

  const goal = await FinancialGoal.findOne({ _id: req.params.id, user: req.user.id });
  if (!goal) return res.status(404).json({ message: "Financial goal not found." });
  if (date < goal.startDate || date > today) {
    return res.status(400).json({ message: "Contribution date must be between the goal start date and today." });
  }
  if (goal.savedAmount >= goal.targetAmount) {
    return res.status(409).json({ message: "This goal is complete and no longer accepts contributions." });
  }
  const roundedAmount = Math.round((amount + Number.EPSILON) * 100) / 100;
  if (roundedAmount <= 0) return res.status(400).json({ message: "Contribution must be at least one paisa." });
  const updated = await FinancialGoal.findOneAndUpdate(
    {
      _id: goal._id,
      user: req.user.id,
      targetAmount: goal.targetAmount,
      savedAmount: { $lte: goal.targetAmount - roundedAmount },
    },
    {
      $inc: { savedAmount: roundedAmount },
      $push: { contributions: { amount: roundedAmount, date, description: (body.description || "").trim() } },
    },
    { new: true, runValidators: true },
  );
  if (!updated) return res.status(400).json({ message: "Contribution exceeds the remaining goal amount." });
  res.status(201).json({ data: toResponse(updated) });
});
