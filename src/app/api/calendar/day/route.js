import { z } from "zod";
import { requireUser } from "@/lib/api/auth";
import { ok } from "@/lib/api/response";
import { withErrorHandling } from "@/lib/api/handler";
import { STEP_COLUMNS, isRealDate, summarizeDay } from "@/lib/dayProgress";

const querySchema = z.object({
  date: z
    .string({ message: "date is required (YYYY-MM-DD)" })
    .regex(/^\d{4}-\d{2}-\d{2}$/, "date must be YYYY-MM-DD")
    .refine(isRealDate, "date is not a real date"),
});

// One day: the check-in summary and the steps planned for that day.
// Future days return all their steps as "pending". Needs ?date=YYYY-MM-DD
export const GET = withErrorHandling(async (req) => {
  const { supabase } = await requireUser(req);

  const params = new URL(req.url).searchParams;
  const { date } = querySchema.parse({
    date: params.get("date") ?? undefined,
  });

  // RLS limits all three tables to my rows
  const { data: instructions, error: instructionsError } = await supabase
    .from("instructions")
    .select(STEP_COLUMNS)
    .eq("instructions_type", "schedule");
  if (instructionsError) throw instructionsError;

  const { data: completions, error: completionsError } = await supabase
    .from("task_completions")
    .select("instruction_id, task_date, status")
    .eq("task_date", date);
  if (completionsError) throw completionsError;

  const { data: checkin, error: checkinError } = await supabase
    .from("daily_checkins")
    .select("mood_level, energy_level, mood_tags, notes")
    .eq("checkin_date", date)
    .maybeSingle();
  if (checkinError) throw checkinError;

  const day = summarizeDay(date, instructions, completions);

  return ok({
    date,
    checkin: {
      mood: checkin?.mood_level ?? null,
      energy: checkin?.energy_level ?? null,
      tags: checkin?.mood_tags ?? [],
      note: checkin?.notes ?? null,
    },
    tasks_total: day.tasks_total,
    tasks_done: day.tasks_done,
    steps: day.steps,
  });
});