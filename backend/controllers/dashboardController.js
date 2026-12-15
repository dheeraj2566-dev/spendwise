import Transaction from "../models/Transaction.js";
import Budget from "../models/Budget.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { getLastMonths, getMonthRange } from "../utils/dateRanges.js";

const round = (value) => Math.round((value + Number.EPSILON) * 100) / 100;

export const getDashboard = asyncHandler(async (req, res) => {
  const now = new Date();
  const userId = req.user._id;
  const thisMonth = getMonthRange(now.getUTCFullYear(), now.getUTCMonth() + 1);
  const [totals, monthTotals, recent, categories, monthly, budget] = await Promise.all([
    Transaction.aggregate([{ $match: { userId } }, { $group: { _id: "$type", total: { $sum: "$amount" } } }]),
    Transaction.aggregate([
      { $match: { userId, date: thisMonth } },
      { $group: { _id: "$type", total: { $sum: "$amount" } } },
    ]),
    Transaction.find({ userId }).sort({ date: -1, _id: -1 }).limit(5).lean(),
    Transaction.aggregate([
      { $match: { userId, type: "expense", date: thisMonth } },
      { $group: { _id: "$category", value: { $sum: "$amount" } } },
      { $sort: { value: -1 } },
    ]),
    Transaction.aggregate([
      { $match: { userId, date: { $gte: new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5, 1)) } } },
      {
        $group: {
          _id: { year: { $year: "$date" }, month: { $month: "$date" }, type: "$type" },
          total: { $sum: "$amount" },
        },
      },
    ]),
    Budget.findOne({ userId, month: now.getUTCMonth() + 1, year: now.getUTCFullYear() }).lean(),
  ]);

  const totalByType = Object.fromEntries(totals.map(({ _id, total }) => [_id, total]));
  const monthByType = Object.fromEntries(monthTotals.map(({ _id, total }) => [_id, total]));
  const monthlyMap = new Map(monthly.map((item) => [`${item._id.year}-${String(item._id.month).padStart(2, "0")}-${item._id.type}`, item.total]));

  res.json({
    data: {
      totalIncome: round(totalByType.income || 0),
      totalExpenses: round(totalByType.expense || 0),
      totalBalance: round((totalByType.income || 0) - (totalByType.expense || 0)),
      monthlyIncome: round(monthByType.income || 0),
      monthlyExpenses: round(monthByType.expense || 0),
      monthlySavings: round((monthByType.income || 0) - (monthByType.expense || 0)),
      monthlyBudget: budget?.monthlyLimit || 0,
      budgetUtilization: budget?.monthlyLimit
        ? round(((monthByType.expense || 0) / budget.monthlyLimit) * 100)
        : 0,
      recentTransactions: recent,
      categoryExpenses: categories.map((item) => ({ name: item._id, value: round(item.value) })),
      monthlyTrend: getLastMonths(6, now).map((month) => ({
        month: month.label,
        income: round(monthlyMap.get(`${month.key}-income`) || 0),
        expenses: round(monthlyMap.get(`${month.key}-expense`) || 0),
      })),
    },
  });
});

export const getAnalytics = asyncHandler(async (req, res) => {
  const year = Number.parseInt(req.query.year, 10) || new Date().getUTCFullYear();
  if (year < 2000 || year > 9999) return res.status(400).json({ message: "Invalid year." });
  const months = getLastMonths(12, new Date(Date.UTC(year, 11, 1)));
  const userId = req.user._id;
  const [monthlyData, categories] = await Promise.all([
    Transaction.aggregate([
      { $match: { userId, date: { $gte: new Date(Date.UTC(year, 0, 1)), $lt: new Date(Date.UTC(year + 1, 0, 1)) } } },
      {
        $group: {
          _id: { year: { $year: "$date" }, month: { $month: "$date" }, type: "$type" },
          total: { $sum: "$amount" },
        },
      },
    ]),
    Transaction.aggregate([
      { $match: { userId, type: "expense", date: { $gte: new Date(Date.UTC(year, 0, 1)), $lt: new Date(Date.UTC(year + 1, 0, 1)) } } },
      { $group: { _id: "$category", value: { $sum: "$amount" } } },
      { $sort: { value: -1 } },
    ]),
  ]);

  const monthlyMap = new Map(monthlyData.map((item) => [`${item._id.month}-${item._id.type}`, item.total]));
  const trend = months.map((month) => {
    const income = monthlyMap.get(`${month.month}-income`) || 0;
    const expenses = monthlyMap.get(`${month.month}-expense`) || 0;
    return { month: month.label, income: round(income), expenses: round(expenses), savings: round(income - expenses) };
  });
  const totalExpenses = trend.reduce((sum, item) => sum + item.expenses, 0);
  const activeExpenseMonths = trend.filter((item) => item.expenses > 0).length;

  res.json({
    data: {
      year,
      monthlyTrend: trend,
      categoryExpenses: categories.map((item) => ({ name: item._id, value: round(item.value) })),
      highestSpendingCategory: categories[0] ? { name: categories[0]._id, value: round(categories[0].value) } : null,
      averageMonthlyExpenses: round(activeExpenseMonths ? totalExpenses / activeExpenseMonths : 0),
    },
  });
});
