import mongoose from "mongoose";
import GovernmentScheme, { SCHEME_CATEGORIES } from "../models/GovernmentScheme.js";
import SavedScheme from "../models/SavedScheme.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const editableFields = [
  "name",
  "description",
  "benefits",
  "eligibility",
  "requiredDocuments",
  "category",
  "applicationUrl",
  "sourceUrl",
];

function validateScheme(payload = {}) {
  const errors = [];
  for (const field of ["name", "description"]) {
    if (typeof payload[field] !== "string" || !payload[field].trim()) errors.push(`${field} is required.`);
  }
  for (const field of ["benefits", "eligibility", "requiredDocuments"]) {
    if (!Array.isArray(payload[field]) || payload[field].length === 0 || payload[field].some((item) => typeof item !== "string" || !item.trim())) {
      errors.push(`${field} must contain at least one non-empty item.`);
    }
  }
  if (!SCHEME_CATEGORIES.includes(payload.category)) errors.push("Select a valid scheme category.");
  for (const field of ["applicationUrl", "sourceUrl"]) {
    try {
      const url = new URL(payload[field]);
      if (url.protocol !== "https:") errors.push(`${field} must use HTTPS.`);
    } catch {
      errors.push(`${field} must be a valid HTTPS URL.`);
    }
  }
  if (errors.length) {
    const error = new Error(errors.join(" "));
    error.status = 400;
    throw error;
  }
}

export const listSchemes = asyncHandler(async (req, res) => {
  const filter = {};
  const { q, category } = req.query;
  if (category && category !== "all") {
    if (!SCHEME_CATEGORIES.includes(category)) return res.status(400).json({ message: "Invalid scheme category." });
    filter.category = category;
  }
  if (q) {
    const escaped = String(q).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filter.$or = [
      { name: { $regex: escaped, $options: "i" } },
      { description: { $regex: escaped, $options: "i" } },
      { category: { $regex: escaped, $options: "i" } },
    ];
  }
  const data = await GovernmentScheme.find(filter).sort({ category: 1, name: 1 }).lean();
  res.json({ data });
});

export const listSavedSchemes = asyncHandler(async (req, res) => {
  const data = await SavedScheme.find({ userId: req.user._id }).populate("schemeId").sort({ createdAt: -1 }).lean();
  res.json({ data: data.filter((item) => item.schemeId).map((item) => item.schemeId) });
});

export const getScheme = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Invalid scheme ID." });
  const scheme = await GovernmentScheme.findById(req.params.id).lean();
  if (!scheme) return res.status(404).json({ message: "Scheme not found." });
  res.json({ data: scheme });
});

export const saveScheme = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Invalid scheme ID." });
  const scheme = await GovernmentScheme.findById(req.params.id).lean();
  if (!scheme) return res.status(404).json({ message: "Scheme not found." });
  try {
    await SavedScheme.create({ userId: req.user._id, schemeId: scheme._id });
  } catch (error) {
    if (error.code !== 11000) throw error;
  }
  res.status(201).json({ data: { schemeId: scheme._id, saved: true } });
});

export const unsaveScheme = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Invalid scheme ID." });
  await SavedScheme.findOneAndDelete({ userId: req.user._id, schemeId: req.params.id });
  res.json({ data: { schemeId: req.params.id, saved: false } });
});

export const createScheme = asyncHandler(async (req, res) => {
  const body = req.body || {};
  validateScheme(body);
  const data = Object.fromEntries(editableFields.map((field) => [field, body[field]]));
  const scheme = await GovernmentScheme.create({ ...data, createdBy: req.user._id });
  res.status(201).json({ data: scheme });
});

export const updateScheme = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Invalid scheme ID." });
  const body = req.body || {};
  const updates = Object.fromEntries(Object.entries(body).filter(([field]) => editableFields.includes(field)));
  if (!Object.keys(updates).length || Object.keys(updates).length !== Object.keys(body).length) {
    return res.status(400).json({ message: "Provide supported scheme fields to update." });
  }
  const existing = await GovernmentScheme.findById(req.params.id).lean();
  if (!existing) return res.status(404).json({ message: "Scheme not found." });
  validateScheme({ ...existing, ...updates });
  const scheme = await GovernmentScheme.findByIdAndUpdate(req.params.id, { $set: updates }, { new: true, runValidators: true });
  res.json({ data: scheme });
});

export const deleteScheme = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Invalid scheme ID." });
  const scheme = await GovernmentScheme.findByIdAndDelete(req.params.id);
  if (!scheme) return res.status(404).json({ message: "Scheme not found." });
  await SavedScheme.deleteMany({ schemeId: scheme._id });
  res.json({ message: "Scheme deleted." });
});
