function parseDate(value) {
  if (!value) return null;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function addYearsToDate(value, years) {
  const date = parseDate(value);
  if (!date) return "";
  const year = date.getUTCFullYear() + Number(years);
  const month = date.getUTCMonth();
  const day = date.getUTCDate();
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return new Date(Date.UTC(year, month, Math.min(day, lastDay))).toISOString().slice(0, 10);
}

export function getRemainingMonths(targetValue, now = new Date()) {
  const targetDate = parseDate(targetValue);
  if (!targetDate) return 0;
  const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  if (targetDate <= today) return 0;
  const monthDifference = (targetDate.getUTCFullYear() - today.getUTCFullYear()) * 12
    + targetDate.getUTCMonth() - today.getUTCMonth();
  return Math.max(1, monthDifference - (targetDate.getUTCDate() < today.getUTCDate() ? 1 : 0));
}

export function calculateGoalPlan(targetAmount, savedAmount, targetDate, now = new Date()) {
  const target = Number(targetAmount);
  const saved = Number(savedAmount);
  const valid = Number.isFinite(target) && target > 0
    && Number.isFinite(saved) && saved >= 0
    && saved <= target
    && Boolean(parseDate(targetDate));
  if (!valid) return null;
  const remainingAmount = Math.round((target - saved + Number.EPSILON) * 100) / 100;
  const remainingMonths = getRemainingMonths(targetDate, now);
  return {
    targetAmount: target,
    savedAmount: saved,
    remainingAmount,
    remainingMonths,
    monthlySavingsRequired: remainingAmount === 0
      ? 0
      : remainingMonths > 0
        ? Math.ceil((remainingAmount / remainingMonths) * 100) / 100
        : null,
    progressPercentage: Math.min(100, Math.round((saved / target) * 10000) / 100),
  };
}

export function goalDateLabel(value) {
  if (!value) return "Not available";
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(value));
}
