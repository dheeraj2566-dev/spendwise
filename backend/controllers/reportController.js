import Transaction from "../models/Transaction.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { getMonthRange } from "../utils/dateRanges.js";

export const getMonthlyReport = asyncHandler(async (req, res) => {
  const month = Number.parseInt(req.query.month, 10);
  const year = Number.parseInt(req.query.year, 10);
  if (!Number.isInteger(month) || month < 1 || month > 12 || !Number.isInteger(year) || year < 2000 || year > 9999) {
    return res.status(400).json({ message: "A valid month (1-12) and year are required." });
  }

  const userId = req.user._id;
  const [totals, categories] = await Promise.all([
    Transaction.aggregate([
      { $match: { userId, date: getMonthRange(year, month) } },
      { $group: { _id: "$type", total: { $sum: "$amount" }, count: { $sum: 1 } } },
    ]),
    Transaction.aggregate([
      { $match: { userId, date: getMonthRange(year, month), type: "expense" } },
      { $group: { _id: "$category", total: { $sum: "$amount" }, count: { $sum: 1 } } },
      { $sort: { total: -1 } },
    ]),
  ]);
  const values = Object.fromEntries(totals.map(({ _id, total, count }) => [_id, { total, count }]));
  const income = values.income?.total || 0;
  const expenses = values.expense?.total || 0;
  res.json({
    data: {
      month,
      year,
      income: Math.round(income * 100) / 100,
      expenses: Math.round(expenses * 100) / 100,
      savings: Math.round((income - expenses) * 100) / 100,
      incomeCount: values.income?.count || 0,
      expenseCount: values.expense?.count || 0,
      categoryExpenses: categories.map((item) => ({
        name: item._id,
        value: Math.round(item.total * 100) / 100,
        count: item.count,
      })),
    },
  });
});
