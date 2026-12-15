import test from "node:test";
import assert from "node:assert/strict";
import { getFinancialGoalInsights, getFinancialGoalMetrics } from "../utils/financialGoalMetrics.js";

const now = new Date("2025-01-01T12:00:00.000Z");

function makeGoal(overrides = {}) {
  return {
    _id: "goal-id",
    goalName: "Marriage",
    targetAmount: 1000000,
    savedAmount: 100000,
    initialSavedAmount: 100000,
    startDate: new Date("2025-01-01T00:00:00.000Z"),
    targetDate: new Date("2030-01-01T00:00:00.000Z"),
    priority: "High",
    contributions: [],
    ...overrides,
  };
}

test("calculates the expected monthly savings requirement over five years", () => {
  const metrics = getFinancialGoalMetrics(makeGoal(), now);

  assert.equal(metrics.remainingAmount, 900000);
  assert.equal(metrics.remainingMonths, 60);
  assert.equal(metrics.monthlySavingsRequired, 15000);
});

test("marks a fully funded goal complete with no additional monthly savings required", () => {
  const metrics = getFinancialGoalMetrics(makeGoal({
    savedAmount: 1000000,
    targetDate: new Date("2024-12-31T00:00:00.000Z"),
  }), now);

  assert.equal(metrics.status, "complete");
  assert.equal(metrics.remainingAmount, 0);
  assert.equal(metrics.monthlySavingsRequired, 0);
});

test("does not produce a monthly requirement for an overdue goal", () => {
  const metrics = getFinancialGoalMetrics(makeGoal({
    targetDate: new Date("2024-12-31T00:00:00.000Z"),
  }), now);

  assert.equal(metrics.status, "overdue");
  assert.equal(metrics.remainingMonths, 0);
  assert.equal(metrics.monthlySavingsRequired, null);
});

test("aggregates open-goal requirements and prioritizes the highest priority goal", () => {
  const firstGoal = makeGoal();
  const secondGoal = makeGoal({
    _id: "second-goal",
    goalName: "Emergency fund",
    targetAmount: 12000,
    savedAmount: 0,
    initialSavedAmount: 0,
    targetDate: new Date("2025-07-01T00:00:00.000Z"),
    priority: "Medium",
  });
  const insights = getFinancialGoalInsights([firstGoal, secondGoal], now);

  assert.equal(insights.totalSaved, 100000);
  assert.equal(insights.totalMonthlySavingsRequirement, 17000);
  assert.equal(insights.highestPriorityGoal.goalName, "Marriage");
});
