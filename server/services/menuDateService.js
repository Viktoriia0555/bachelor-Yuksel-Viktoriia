// Provides shared date helpers so all weekly-menu operations use the same week boundaries.
function getStartOfWeek(inputDate = new Date()) {
  const date = new Date(inputDate);
  date.setHours(0, 0, 0, 0);

  const jsDay = date.getDay();
  const offsetToMonday = jsDay === 0 ? -6 : 1 - jsDay;
  date.setDate(date.getDate() + offsetToMonday);

  return date;
}

// Normalizes any incoming date-like value into a week start date used by the persistence layer.
function normalizeWeekStart(inputDate) {
  return getStartOfWeek(inputDate ? new Date(inputDate) : new Date());
}

module.exports = {
  getStartOfWeek,
  normalizeWeekStart
};
