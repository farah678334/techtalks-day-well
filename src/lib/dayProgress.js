// One rule for "which steps are planned on a day and how many are done".
// /api/progress/weekly and /api/calendar both use it, so they always agree.

// Columns of an instruction that the rule needs
export const STEP_COLUMNS =
  "id, title, scheduled_time, category, is_essential, created_at, instructions_type, repeat_days, scheduled_date";

// instructions.repeat_days numbering (database/05_repeat_days.sql):
// 0 = Sunday, 1 = Monday ... 6 = Saturday (same as JavaScript's getUTCDay).
// If the dashboard uses another numbering, change ONLY this function.
export function weekdayOf(dateString) {
  return new Date(`${dateString}T00:00:00Z`).getUTCDay();
}

export function addDays(dateString, days) {
  const d = new Date(`${dateString}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

// true for real dates only (2026-02-31 and 2026-13-45 are not real)
export function isRealDate(value) {
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

// Is this schedule step planned on this day (YYYY-MM-DD)?
export function isScheduledOn(step, date) {
  if (step.instructions_type !== "schedule") return false;
  if (step.created_at.slice(0, 10) > date) return false;
  // A one-day step counts only on its own date
  if (step.scheduled_date) return step.scheduled_date === date;
  // Otherwise it repeats on the weekdays in repeat_days
  return (step.repeat_days ?? []).includes(weekdayOf(date));
}

// The steps planned on a day, each with its status: done, skipped or pending
export function stepsForDay(date, instructions, completions) {
  const recorded = new Map();
  for (const c of completions) {
    if (c.task_date === date) recorded.set(c.instruction_id, c.status);
  }

  return instructions
    .filter((step) => isScheduledOn(step, date))
    .map((step) => {
      const status = recorded.get(step.id);
      return {
        id: step.id,
        title: step.title,
        time: step.scheduled_time ?? null,
        category: step.category,
        is_essential: step.is_essential,
        status:
          status === "Done" ? "done" : status === "Skipped" ? "skipped" : "pending",
      };
    })
    .sort((a, b) => {
      if (a.time !== b.time) {
        if (a.time === null) return 1;
        if (b.time === null) return -1;
        return a.time < b.time ? -1 : 1;
      }
      return (a.title ?? "").localeCompare(b.title ?? "");
    });
}

// tasks_total = planned steps minus skipped ones, tasks_done = done steps.
// If tasks_total is 0 the progress is 0 (no division by zero).
export function summarizeDay(date, instructions, completions) {
  const steps = stepsForDay(date, instructions, completions);
  const skipped = steps.filter((s) => s.status === "skipped").length;
  const done = steps.filter((s) => s.status === "done").length;
  const tasks_total = steps.length - skipped;
  const progress =
    tasks_total === 0 ? 0 : Math.round((done / tasks_total) * 100);

  return { tasks_total, tasks_done: done, progress, steps };
}