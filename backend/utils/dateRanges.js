export function getMonthRange(year, month) {
  return {
    $gte: new Date(Date.UTC(year, month - 1, 1)),
    $lt: new Date(Date.UTC(year, month, 1)),
  };
}

export function getLastMonths(count, from = new Date()) {
  return Array.from({ length: count }, (_, index) => {
    const date = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth() - (count - index - 1), 1));
    return {
      year: date.getUTCFullYear(),
      month: date.getUTCMonth() + 1,
      key: `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`,
      label: date.toLocaleString("en-US", { month: "short", timeZone: "UTC" }),
    };
  });
}
