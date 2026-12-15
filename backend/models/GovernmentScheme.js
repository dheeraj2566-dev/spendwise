import mongoose from "mongoose";

export const SCHEME_CATEGORIES = [
  "Student Scholarships",
  "Education Schemes",
  "Business & Startup Schemes",
  "Farmer Schemes",
  "Women Welfare Schemes",
  "Financial Assistance Schemes",
];

const governmentSchemeSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 160, unique: true },
    description: { type: String, required: true, trim: true, maxlength: 2000 },
    benefits: { type: [String], required: true, validate: (items) => items.length > 0 },
    eligibility: { type: [String], required: true, validate: (items) => items.length > 0 },
    requiredDocuments: { type: [String], required: true, validate: (items) => items.length > 0 },
    category: { type: String, enum: SCHEME_CATEGORIES, required: true },
    applicationUrl: { type: String, required: true, match: /^https:\/\/\S+$/ },
    sourceUrl: { type: String, required: true, match: /^https:\/\/\S+$/ },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true },
);

governmentSchemeSchema.index({ category: 1, name: 1 });

export default mongoose.model("GovernmentScheme", governmentSchemeSchema);
