import { z } from "zod";
import { requireUser } from "@/lib/api/auth";
import { ApiError } from "@/lib/api/errors";
import { ok } from "@/lib/api/response";
import { withErrorHandling } from "@/lib/api/handler";

const columns = "id, checkin_date, energy_level, mood_level, mood_tags, notes, created_at";
const idSchema = z.string().uuid("Invalid check-in id");

// Matches the database rule daily_checkins_energy_level_check (1 to 3)
const MAX_ENERGY = 3;

const moodSchema = z
  .number({ message: "mood_level must be a number from 1 to 5" })
  .int("mood_level must be a whole number from 1 to 5")
  .min(1, "mood_level must be from 1 to 5")
  .max(5, "mood_level must be from 1 to 5");

const moodTagsSchema = z
  .array(z.string().trim().min(1, "A mood tag cannot be empty").max(30, "A mood tag is too long"))
  .max(10, "Choose up to 10 mood tags")
  .refine((tags) => new Set(tags).size === tags.length, "Mood tags must not repeat");

const updateSchema = z
  .object({
    energy_level: z
      .number({ message: `energy_level must be a number from 1 to ${MAX_ENERGY}` })
      .int(`energy_level must be a whole number from 1 to ${MAX_ENERGY}`)
      .min(1, `energy_level must be from 1 to ${MAX_ENERGY}`)
      .max(MAX_ENERGY, `energy_level must be from 1 to ${MAX_ENERGY}`)
      .nullable()
      .optional(),
    notes: z.string().trim().max(1000, "notes is too long").nullable().optional(),
        mood_level: moodSchema.nullable().optional(),
    mood_tags: moodTagsSchema.optional(),
  })
  .refine((v) => Object.keys(v).length > 0, {
    message: "Send at least one field to update",
  });

// View one check-in
export const GET = withErrorHandling(async (req, { params }) => {
  const { supabase } = await requireUser(req);
  const id = idSchema.parse((await params).id);

  const { data, error } = await supabase
    .from("daily_checkins")
    .select(columns)
    .eq("id", id)
    .maybeSingle();

  if (error) throw error;
  if (!data) throw new ApiError("Check-in not found", 404);
  return ok(data);
});

// Edit a check-in (energy level and notes)
export const PATCH = withErrorHandling(async (req, { params }) => {
  const { supabase } = await requireUser(req);
  const id = idSchema.parse((await params).id);
  const body = updateSchema.parse(await req.json());

  const { data, error } = await supabase
    .from("daily_checkins")
    .update(body)
    .eq("id", id)
    .select(columns)
    .maybeSingle();

  if (error) throw error;
  if (!data) throw new ApiError("Check-in not found", 404);
  return ok(data);
});

// Delete a check-in
export const DELETE = withErrorHandling(async (req, { params }) => {
  const { supabase } = await requireUser(req);
  const id = idSchema.parse((await params).id);

  const { data, error } = await supabase
    .from("daily_checkins")
    .delete()
    .eq("id", id)
    .select("id");

  // 23503 = symptom logs still point to this check-in (no cascade)
  if (error?.code === "23503") {
    throw new ApiError("Remove the symptoms from this check-in first", 409);
  }
  if (error) throw error;
  if (!data || data.length === 0) throw new ApiError("Check-in not found", 404);
  return ok({ id });
});