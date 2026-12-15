import mongoose from "mongoose";

const { ObjectId } = mongoose.Schema.Types;

export const TRANSACTION_TYPES = ["income", "expense"];
export const TRANSACTION_CATEGORIES = [
  "Food",
  "Education",
  "Shopping",
  "Transport",
  "Entertainment",
  "Health",
  "Bills",
  "Other",
];
export const PAYMENT_METHODS = ["Cash", "Card", "Bank Transfer", "Digital Wallet", "Other"];

const transactionSchema = new mongoose.Schema(
  {
    userId: { type: ObjectId, ref: "User", required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 100 },
    amount: { type: Number, required: true, min: 0.01 },
    type: { type: String, required: true, enum: TRANSACTION_TYPES },
    category: {
      type: String,
      enum: TRANSACTION_CATEGORIES,
      required: function requireExpenseCategory() { return this.type === "expense"; },
    },
    date: { type: Date, required: true },
    paymentMethod: {
      type: String,
      enum: PAYMENT_METHODS,
      required: function requireExpensePaymentMethod() { return this.type === "expense"; },
    },
    description: { type: String, trim: true, maxlength: 500, default: "" },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

transactionSchema.index({ userId: 1, date: -1 });
transactionSchema.index({ userId: 1, type: 1, date: -1 });

export default mongoose.model("Transaction", transactionSchema);
