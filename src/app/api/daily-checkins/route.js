import { z } from "zod";
import { requireUser } from "@/lib/api/auth";
import { ok } from "@/lib/api/response";
import { withErrorHandling } from "@/lib/api/handler";

const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
const columns = "id, checkin_date, energy_level, mood_level, mood_tags, notes, created_at";

// Matches the database rule daily_checkins_energy_level_check (1 to 3)
const MAX_ENERGY = 3;

const energySchema = z
  .number({ message: `energy_level must be a number from 1 to ${MAX_ENERGY}` })
  .int(`energy_level must be a whole number from 1 to ${MAX_ENERGY}`)
  .min(1, `energy_level must be from 1 to ${MAX_ENERGY}`)
  .max(MAX_ENERGY, `energy_level must be from 1 to ${MAX_ENERGY}`);

const moodSchema = z
  .number({ message: "mood_level must be a number from 1 to 5" })
  .int("mood_level must be a whole number from 1 to 5")
  .min(1, "mood_level must be from 1 to 5")
  .max(5, "mood_level must be from 1 to 5");

const moodTagsSchema = z
  .array(z.string().trim().min(1, "A mood tag cannot be empty").max(30, "A mood tag is too long"))
  .max(10, "Choose up to 10 mood tags")
  .refine((tags) => new Set(tags).size === tags.length, "Mood tags must not repeat");

const bodySchema = z.object({
  checkin_date: z
    .string({ message: "checkin_date is required" })
    .regex(dateRegex, "checkin_date must be YYYY-MM-DD"),
  energy_level: energySchema.nullable().optional(),
  notes: z.string().trim().max(1000, "notes is too long").nullable().optional(),
  mood_level: moodSchema.nullable().optional(),
  mood_tags: moodTagsSchema.optional(),
});

const querySchema = z.object({
  date: z.string().regex(dateRegex, "date must be YYYY-MM-DD").optional(),
  from: z.string().regex(dateRegex, "from must be YYYY-MM-DD").optional(),
  to: z.string().regex(dateRegex, "to must be YYYY-MM-DD").optional(),
});

// View my check-ins (RLS limits the rows to the owner)
// Optional filters: ?date=, ?from=, ?to= (all YYYY-MM-DD)
export const GET = withErrorHandling(async (req) => {
  const { supabase } = await requireUser(req);

  const params = new URL(req.url).searchParams;
  const f = querySchema.parse({
    date: params.get("date") ?? undefined,
    from: params.get("from") ?? undefined,
    to: params.get("to") ?? undefined,
  });

  let query = supabase
    .from("daily_checkins")
    .select(columns)
    .order("checkin_date", { ascending: false });

  if (f.date) query = query.eq("checkin_date", f.date);
  if (f.from) query = query.gte("checkin_date", f.from);
  if (f.to) query = query.lte("checkin_date", f.to);

  const { data, error } = await query;
  if (error) throw error;
  return ok(data);
});

// Save my check-in for a day (creates it, or updates it if it exists)
export const POST = withErrorHandling(async (req) => {
  const { supabase, user } = await requireUser(req);
  const body = bodySchema.parse(await req.json());

  // One check-in per day: matches unique_user_daily_checkin.
  // Fields that are not sent are left unchanged on update.
  const { data, error } = await supabase
    .from("daily_checkins")
    .upsert({ ...body, user_id: user.id }, { onConflict: "user_id,checkin_date" })
    .select(columns)
    .single();

  if (error) throw error;
  return ok(data);
});