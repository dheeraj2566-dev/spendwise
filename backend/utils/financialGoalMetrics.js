const roundMoney = (value) => Math.round((value + Number.EPSILON) * 100) / 100;
const priorityRank = { High: 0, Medium: 1, Low: 2 };

function dayStart(date) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

function countRemainingMonths(from, to) {
  if (to <= from) return 0;
  const monthDifference = (to.getUTCFullYear() - from.getUTCFullYear()) * 12
    + to.getUTCMonth() - from.getUTCMonth();
  const wholeMonths = monthDifference - (to.getUTCDate() < from.getUTCDate() ? 1 : 0);
  return Math.max(1, wholeMonths);
}

function addMonths(date, amount) {
  const result = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + amount, 1));
  const lastDay = new Date(Date.UTC(result.getUTCFullYear(), result.getUTCMonth() + 1, 0)).getUTCDate();
  result.setUTCDate(Math.min(date.getUTCDate(), lastDay));
  return result;
}

function monthContributionTotal(contributions, date) {
  return contributions.reduce((sum, contribution) => {
    const contributionDate = new Date(contribution.date);
    return contributionDate.getUTCFullYear() === date.getUTCFullYear()
      && contributionDate.getUTCMonth() === date.getUTCMonth()
      ? sum + contribution.amount
      : sum;
  }, 0);
}

export function getFinancialGoalMetrics(goal, now = new Date()) {
  const today = dayStart(now);
  const startDate = dayStart(new Date(goal.startDate));
  const targetDate = dayStart(new Date(goal.targetDate));
  const savedAmount = roundMoney(goal.savedAmount);
  const targetAmount = roundMoney(goal.targetAmount);
  const remainingAmount = roundMoney(Math.max(0, targetAmount - savedAmount));
  const remainingMonths = countRemainingMonths(today, targetDate);
  const monthlySavingsRequired = remainingAmount === 0
    ? 0
    : remainingMonths > 0
      ? Math.ceil((remainingAmount / remainingMonths) * 100) / 100
      : null;
  const progressPercentage = targetAmount > 0
    ? Math.min(100, Math.round((savedAmount / targetAmount) * 10000) / 100)
    : 0;
  const daysUntilTarget = Math.ceil((targetDate.getTime() - today.getTime()) / 86400000);
  const isComplete = remainingAmount === 0;
  const contributionTotal = roundMoney(goal.contributions.reduce((sum, item) => sum + item.amount, 0));
  const elapsedDays = Math.max(0, Math.ceil((today.getTime() - startDate.getTime()) / 86400000));
  const durationDays = Math.max(1, Math.ceil((targetDate.getTime() - startDate.getTime()) / 86400000));
  const expectedSaved = (goal.initialSavedAmount || 0)
    + (targetAmount - (goal.initialSavedAmount || 0)) * Math.min(1, elapsedDays / durationDays);
  const started = today >= startDate;
  const status = isComplete
    ? "complete"
    : !started
      ? "not_started"
      : daysUntilTarget < 0
        ? "overdue"
        : savedAmount + 0.01 >= expectedSaved
          ? "on_track"
          : "behind";

  let estimatedCompletionDate = null;
  if (isComplete) {
    estimatedCompletionDate = today;
  } else if (contributionTotal > 0) {
    const firstContributionDate = goal.contributions.reduce(
      (earliest, contribution) => (contribution.date < earliest ? contribution.date : earliest),
      goal.contributions[0].date,
    );
    const elapsedMonths = Math.max(1, countRemainingMonths(dayStart(new Date(firstContributionDate)), today));
    const averageMonthlyContribution = contributionTotal / elapsedMonths;
    if (averageMonthlyContribution > 0) {
      estimatedCompletionDate = addMonths(today, Math.ceil(remainingAmount / averageMonthlyContribution));
    }
  }

  const currentMonthContributions = roundMoney(monthContributionTotal(goal.contributions, today));
  const monthlySavingsProgress = monthlySavingsRequired > 0
    ? Math.min(100, Math.round((currentMonthContributions / monthlySavingsRequired) * 10000) / 100)
    : isComplete
      ? 100
      : 0;

  return {
    targetAmount,
    savedAmount,
    remainingAmount,
    remainingMonths,
    monthlySavingsRequired,
    progressPercentage,
    status,
    daysUntilTarget,
    currentMonthContributions,
    monthlySavingsProgress,
    estimatedCompletionDate,
    contributionTotal,
  };
}

export function getFinancialGoalInsights(goals, now = new Date()) {
  const metrics = goals.map((goal) => ({ goal, ...getFinancialGoalMetrics(goal, now) }));
  const openGoals = metrics.filter(({ status }) => status !== "complete");
  const highestPriority = [...openGoals].sort((a, b) => (
    priorityRank[a.goal.priority] - priorityRank[b.goal.priority]
    || new Date(a.goal.targetDate) - new Date(b.goal.targetDate)
  ))[0];
  return {
    totalSaved: roundMoney(goals.reduce((sum, goal) => sum + goal.savedAmount, 0)),
    totalMonthlySavingsRequirement: roundMoney(metrics.reduce(
      (sum, item) => sum + (item.monthlySavingsRequired || 0),
      0,
    )),
    highestPriorityGoal: highestPriority
      ? { id: highestPriority.goal._id, goalName: highestPriority.goal.goalName, priority: highestPriority.goal.priority }
      : null,
    approachingDeadlines: metrics.filter(({ status, daysUntilTarget }) => (
      status !== "complete" && daysUntilTarget >= 0 && daysUntilTarget <= 90
    )).length,
    behindGoals: metrics.filter(({ status }) => status === "behind" || status === "overdue").length,
  };
}
