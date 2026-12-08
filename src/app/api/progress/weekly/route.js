import { z } from "zod";
import { requireUser } from "@/lib/api/auth";
import { ok } from "@/lib/api/response";
import { withErrorHandling } from "@/lib/api/handler";

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

// end_date is the last day of the week (the app sends the user's local date).
// If it is missing, today (UTC) is used.
const querySchema = z.object({
  end_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "end_date must be YYYY-MM-DD")
    .refine(
      (v) => new Date(`${v}T00:00:00Z`).toISOString().slice(0, 10) === v,
      "end_date is not a real date"
    )
    .optional(),
});

function addDays(dateString, days) {
  const d = new Date(`${dateString}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

// progress = Done tasks / scheduled instructions that existed on that day
function buildWeek(endDate, instructions, completions) {
  const week = [];

  for (let i = 6; i >= 0; i--) {
    const date = addDays(endDate, -i);

    const existing = instructions.filter(
      (item) => item.created_at.slice(0, 10) <= date
    );
    const existingIds = new Set(existing.map((item) => item.id));

    const doneIds = new Set(
      completions
        .filter(
          (c) => c.task_date === date && existingIds.has(c.instruction_id)
        )
        .map((c) => c.instruction_id)
    );

    const total = existing.length;
    const progress =
      total === 0 ? 0 : Math.min(100, Math.round((doneIds.size / total) * 100));

    week.push({
      date,
      day: DAY_NAMES[new Date(`${date}T00:00:00Z`).getUTCDay()],
      progress,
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
    .select("id, created_at")
    .eq("instructions_type", "schedule");
  if (instructionsError) throw instructionsError;

  const { data: completions, error: completionsError } = await supabase
    .from("task_completions")
    .select("instruction_id, task_date")
    .eq("status", "Done")
    .gte("task_date", startDate)
    .lte("task_date", endDate);
  if (completionsError) throw completionsError;

  return ok(buildWeek(endDate, instructions, completions));
});