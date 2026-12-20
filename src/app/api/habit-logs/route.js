import { z } from "zod";
import { requireUser } from "@/lib/api/auth";
import { ok } from "@/lib/api/response";
import { withErrorHandling } from "@/lib/api/handler";

const dateRegex = /^\d{4}-\d{2}-\d{2}$/;

const bodySchema = z.object({
  habit_name: z.string().trim().min(1, "habit_name is required").max(100),
  habit_date: z.string().regex(dateRegex, "habit_date must be YYYY-MM-DD"),
  is_completed: z.boolean({ message: "is_completed must be true or false" }),
});

const querySchema = z.object({
  date: z.string().regex(dateRegex, "date must be YYYY-MM-DD").optional(),
  habit_name: z.string().trim().min(1).optional(),
});

// View my habit logs (RLS limits the rows to the owner)
// Optional filters: ?date=YYYY-MM-DD and ?habit_name=...
export const GET = withErrorHandling(async (req) => {
  const { supabase } = await requireUser(req);

  const params = new URL(req.url).searchParams;
  const filters = querySchema.parse({
    date: params.get("date") ?? undefined,
    habit_name: params.get("habit_name") ?? undefined,
  });

  let query = supabase
    .from("habit_logs")
    .select("*")
    .order("habit_date", { ascending: false })
    .order("habit_name", { ascending: true });

  if (filters.date) query = query.eq("habit_date", filters.date);
  if (filters.habit_name) query = query.eq("habit_name", filters.habit_name);

  const { data, error } = await query;
  if (error) throw error;
  return ok(data);
});

// Log a habit for a day (creates it, or updates it if it already exists)
export const POST = withErrorHandling(async (req) => {
  const { supabase, user } = await requireUser(req);
  const body = bodySchema.parse(await req.json());

  // One log per habit per day: matches unique_user_habit_per_day
  const { data, error } = await supabase
    .from("habit_logs")
    .upsert(
      { ...body, user_id: user.id },
      { onConflict: "user_id,habit_name,habit_date" }
    )
    .select()
    .single();

  if (error) throw error;
  return ok(data);
});