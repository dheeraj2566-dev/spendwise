import mongoose from "mongoose";

const { ObjectId } = mongoose.Schema.Types;

const budgetSchema = new mongoose.Schema(
  {
    userId: { type: ObjectId, ref: "User", required: true },
    month: { type: Number, required: true, min: 1, max: 12 },
    year: { type: Number, required: true, min: 2000, max: 9999 },
    monthlyIncome: { type: Number, required: true, min: 0, default: 0 },
    monthlyLimit: { type: Number, required: true, min: 0.01 },
    categoryLimits: {
      type: Map,
      of: { type: Number, min: 0 },
      default: {},
    },
  },
  { timestamps: true },
);

budgetSchema.index({ userId: 1, year: 1, month: 1 }, { unique: true });

export default mongoose.model("Budget", budgetSchema);
