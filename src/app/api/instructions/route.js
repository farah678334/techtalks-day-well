import { z } from "zod";
import { requireUser } from "@/lib/api/auth";
import { ok } from "@/lib/api/response";
import { withErrorHandling } from "@/lib/api/handler";

const timeRegex = /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/;

const repeatDaysSchema = z
  .array(z.number().int().min(0).max(6))
  .min(1, "Pick at least one day")
  .refine((d) => new Set(d).size === d.length, "Days must not repeat");
const dateSchema = z.iso.date("Use YYYY-MM-DD format");


const createSchema = z.object({
  title: z.string().trim().min(1, "Title is required"),
  description: z.string().trim().optional(),
  instructions_type: z.enum(["schedule", "tracker"]),
  scheduled_time: z.string().regex(timeRegex, "Use HH:MM format").optional(),
  daily_target: z.number().positive().optional(),
  target_unit: z.string().trim().optional(),
  is_essential: z.boolean().optional(),
  category: z.enum(["Nutrition", "Movement", "Rest", "Personal"]).optional(),
    repeat_days: repeatDaysSchema.optional(),
  scheduled_date: dateSchema.nullable().optional(),
});

// View my instructions (RLS limits the rows to the owner)
export const GET = withErrorHandling(async (req) => {
  const { supabase } = await requireUser(req);

  const { data, error } = await supabase
    .from("instructions")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) throw error;
  return ok(data);
});

// Add an instruction
export const POST = withErrorHandling(async (req) => {
  const { supabase, user } = await requireUser(req);
  const body = createSchema.parse(await req.json());

  const { data, error } = await supabase
    .from("instructions")
    .insert({ ...body, user_id: user.id })
    .select()
    .single();

  if (error) throw error;
  return ok(data, 201);
});