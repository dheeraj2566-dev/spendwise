import bcrypt from "bcryptjs";
import Budget from "../models/Budget.js";
import GovernmentScheme from "../models/GovernmentScheme.js";
import Transaction from "../models/Transaction.js";
import User from "../models/User.js";

const defaultSchemes = [
  {
    name: "Stand-Up India",
    category: "Business & Startup Schemes",
    description: "A Government of India scheme facilitating bank loans for eligible SC/ST and women entrepreneurs setting up a greenfield enterprise.",
    benefits: [
      "Composite bank loans from ₹10 lakh to ₹1 crore for eligible greenfield projects.",
      "Projects may be in manufacturing, services, agri-allied activities, or trading.",
    ],
    eligibility: [
      "SC/ST and/or women entrepreneurs above 18 years of age.",
      "The enterprise must be a greenfield (first-time) venture in an eligible sector.",
      "For non-individual enterprises, at least 51% of shareholding and controlling stake must be held by SC/ST and/or women entrepreneurs.",
      "The borrower must not be in default to a bank or financial institution.",
    ],
    requiredDocuments: [
      "The official portal and lending bank determine the current application checklist; confirm requirements directly before applying.",
    ],
    applicationUrl: "https://www.standupmitra.in/",
    sourceUrl: "https://www.standupmitra.in/Home/SUISchemes",
  },
  {
    name: "AICTE Pragati Scholarship Scheme for Girl Students (Technical Degree)",
    category: "Student Scholarships",
    description: "A scholarship listed by the National Scholarship Portal for girl students pursuing technical degree education. Amounts, conditions, and application windows are defined by the current official guidelines.",
    benefits: [
      "Scholarship support as defined in the current AICTE scheme guidelines.",
      "Check the official guidelines for the current award amount and disbursement terms.",
    ],
    eligibility: [
      "For girl students applying under the AICTE Pragati Technical Degree scheme.",
      "Detailed academic, income, and admission conditions are set out in the current official guidelines.",
    ],
    requiredDocuments: [
      "Use the current scheme guidelines and National Scholarship Portal checklist; required documents depend on the application year and applicant circumstances.",
    ],
    applicationUrl: "https://scholarships.gov.in/",
    sourceUrl: "https://scholarships.gov.in/All-Scholarships",
  },
];

async function migrateLegacyRecords(admin) {
  const ownerId = admin._id;
  await Transaction.collection.updateMany(
    { userId: { $exists: false } },
    { $set: { userId: ownerId } },
  );
  await Budget.collection.updateMany(
    { amount: { $exists: true }, monthlyLimit: { $exists: false } },
    { $rename: { amount: "monthlyLimit" }, $set: { userId: ownerId, monthlyIncome: 0 } },
  );
  await Budget.collection.updateMany(
    { userId: { $exists: false } },
    { $set: { userId: ownerId, monthlyIncome: 0, categoryLimits: {} } },
  );
}

export async function prepareDatabase() {
  try {
    await Budget.collection.dropIndex("year_1_month_1");
  } catch (error) {
    if (error.codeName !== "IndexNotFound" && error.codeName !== "NamespaceNotFound" && error.code !== 27 && error.code !== 26) {
      throw error;
    }
  }

  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD;
  if (Boolean(adminEmail) !== Boolean(adminPassword)) {
    throw new Error("Set both ADMIN_EMAIL and ADMIN_PASSWORD to bootstrap the scheme administrator.");
  }
  if (adminEmail) {
    const existing = await User.findOne({ email: adminEmail });
    const admin = existing
      ? await User.findByIdAndUpdate(existing._id, { role: "admin" }, { new: true })
      : await User.create({ email: adminEmail, passwordHash: await bcrypt.hash(adminPassword, 12), role: "admin" });
    await User.updateMany({ role: "admin", email: { $ne: adminEmail } }, { $set: { role: "user" } });
    await migrateLegacyRecords(admin);
  }

  await Promise.all(defaultSchemes.map((scheme) => GovernmentScheme.updateOne(
    { name: scheme.name },
    { $setOnInsert: scheme },
    { upsert: true },
  )));
}
