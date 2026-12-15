import { z } from "zod";
import { requireUser } from "@/lib/api/auth";
import { ok } from "@/lib/api/response";
import { withErrorHandling } from "@/lib/api/handler";
import { STEP_COLUMNS, addDays, summarizeDay } from "@/lib/dayProgress";

const querySchema = z.object({
  month: z
    .string({ message: "month is required (YYYY-MM)" })
    .regex(/^\d{4}-(0[1-9]|1[0-2])$/, "month must be YYYY-MM"),
});

// One entry per day of the month, future days included:
// [{ date, tasks_total, tasks_done, checkin_mood, checkin_energy }]
// Needs ?month=YYYY-MM
export const GET = withErrorHandling(async (req) => {
  const { supabase } = await requireUser(req);

  const params = new URL(req.url).searchParams;
  const { month } = querySchema.parse({
    month: params.get("month") ?? undefined,
  });

  const dates = [];
  for (let d = `${month}-01`; d.startsWith(month); d = addDays(d, 1)) {
    dates.push(d);
  }
  const first = dates[0];
  const last = dates[dates.length - 1];

  // RLS limits all three tables to my rows
  const { data: instructions, error: instructionsError } = await supabase
    .from("instructions")
    .select(STEP_COLUMNS)
    .eq("instructions_type", "schedule");
  if (instructionsError) throw instructionsError;

  const { data: completions, error: completionsError } = await supabase
    .from("task_completions")
    .select("instruction_id, task_date, status")
    .gte("task_date", first)
    .lte("task_date", last);
  if (completionsError) throw completionsError;

  const { data: checkins, error: checkinsError } = await supabase
    .from("daily_checkins")
    .select("checkin_date, mood_level, energy_level")
    .gte("checkin_date", first)
    .lte("checkin_date", last);
  if (checkinsError) throw checkinsError;

  const checkinByDate = new Map(checkins.map((c) => [c.checkin_date, c]));

  return ok(
    dates.map((date) => {
      const { tasks_total, tasks_done } = summarizeDay(
        date,
        instructions,
        completions
      );
      const checkin = checkinByDate.get(date);

      return {
        date,
        tasks_total,
        tasks_done,
        checkin_mood: checkin?.mood_level ?? null,
        checkin_energy: checkin?.energy_level ?? null,
      };
    })
  );
});