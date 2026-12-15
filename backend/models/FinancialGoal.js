import mongoose from "mongoose";

export const FINANCIAL_GOAL_CATEGORIES = [
  "Marriage",
  "Buying a House",
  "Buying a Car",
  "Higher Education",
  "Foreign Trip",
  "Business / Startup",
  "Emergency Fund",
  "Retirement Planning",
  "Other Personal Goals",
];
export const FINANCIAL_GOAL_PRIORITIES = ["High", "Medium", "Low"];

const contributionSchema = new mongoose.Schema(
  {
    amount: { type: Number, required: true, min: 0.01 },
    date: { type: Date, required: true },
    description: { type: String, trim: true, maxlength: 300, default: "" },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

const financialGoalSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    goalName: { type: String, required: true, trim: true, maxlength: 100 },
    category: { type: String, enum: FINANCIAL_GOAL_CATEGORIES, required: true },
    targetAmount: { type: Number, required: true, min: 0.01 },
    savedAmount: { type: Number, required: true, min: 0, default: 0 },
    initialSavedAmount: { type: Number, required: true, min: 0, default: 0 },
    startDate: { type: Date, required: true },
    targetDate: { type: Date, required: true },
    priority: { type: String, enum: FINANCIAL_GOAL_PRIORITIES, required: true, default: "Medium" },
    description: { type: String, trim: true, maxlength: 1000, default: "" },
    contributions: { type: [contributionSchema], default: [] },
  },
  { timestamps: true },
);

financialGoalSchema.index({ user: 1, createdAt: -1 });

export default mongoose.model("FinancialGoal", financialGoalSchema);
