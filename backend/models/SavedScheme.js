import mongoose from "mongoose";

const savedSchemeSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    schemeId: { type: mongoose.Schema.Types.ObjectId, ref: "GovernmentScheme", required: true },
  },
  { timestamps: true },
);

savedSchemeSchema.index({ userId: 1, schemeId: 1 }, { unique: true });

export default mongoose.model("SavedScheme", savedSchemeSchema);
