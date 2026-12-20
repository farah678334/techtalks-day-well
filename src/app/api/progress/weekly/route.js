import { z } from "zod";
import { requireUser } from "@/lib/api/auth";
import { ok } from "@/lib/api/response";
import { withErrorHandling } from "@/lib/api/handler";
import {
  STEP_COLUMNS,
  addDays,
  isRealDate,
  summarizeDay,
  weekdayOf,
} from "@/lib/dayProgress";

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

// end_date is the last day of the week (the app sends the user's local date).
// If it is missing, today (UTC) is used.
const querySchema = z.object({
  end_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "end_date must be YYYY-MM-DD")
    .refine(isRealDate, "end_date is not a real date")
    .optional(),
});

// progress comes from the shared rule in src/lib/dayProgress.js
function buildWeek(endDate, instructions, completions) {
  const week = [];

  for (let i = 6; i >= 0; i--) {
    const date = addDays(endDate, -i);
    week.push({
      date,
      day: DAY_NAMES[weekdayOf(date)],
      progress: summarizeDay(date, instructions, completions).progress,
    });
  }

  return week;
}

// Weekly progress for the last 7 days: [{ date, day, progress }]
// Optional: ?end_date=YYYY-MM-DD
export const GET = withErrorHandling(async (req) => {
  const { supabase } = await requireUser(req);

  const params = new URL(req.url).searchParams;
  const filters = querySchema.parse({
    end_date: params.get("end_date") ?? undefined,
  });

  const endDate = filters.end_date ?? new Date().toISOString().slice(0, 10);
  const startDate = addDays(endDate, -6);

  // RLS limits both tables to my rows
  const { data: instructions, error: instructionsError } = await supabase
    .from("instructions")
    .select(STEP_COLUMNS)
    .eq("instructions_type", "schedule");
  if (instructionsError) throw instructionsError;

  // Done and Skipped both matter now (skipped steps leave the total)
  const { data: completions, error: completionsError } = await supabase
    .from("task_completions")
    .select("instruction_id, task_date, status")
    .gte("task_date", startDate)
    .lte("task_date", endDate);
  if (completionsError) throw completionsError;

  return ok(buildWeek(endDate, instructions, completions));
});