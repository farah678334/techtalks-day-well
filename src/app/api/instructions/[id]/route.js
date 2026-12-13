import { z } from "zod";
import { requireUser } from "@/lib/api/auth";
import { ApiError } from "@/lib/api/errors";
import { ok } from "@/lib/api/response";
import { withErrorHandling } from "@/lib/api/handler";

const timeRegex = /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/;
const repeatDaysSchema = z
  .array(z.number().int().min(0).max(6))
  .min(1, "Pick at least one day")
  .refine((d) => new Set(d).size === d.length, "Days must not repeat");
const dateSchema = z.iso.date("Use YYYY-MM-DD format");
const idSchema = z.string().uuid("Invalid instruction id");

const updateSchema = z
  .object({
    title: z.string().trim().min(1).optional(),
    description: z.string().trim().nullable().optional(),
    instructions_type: z.enum(["schedule", "tracker"]).optional(),
    scheduled_time: z.string().regex(timeRegex, "Use HH:MM format").nullable().optional(),
    daily_target: z.number().positive().nullable().optional(),
    target_unit: z.string().trim().nullable().optional(),
    is_essential: z.boolean().optional(),
    category: z.enum(["Nutrition", "Movement", "Rest", "Personal"]).optional(),
    repeat_days: repeatDaysSchema.optional(),
    scheduled_date: dateSchema.nullable().optional(),
  })
  .refine((v) => Object.keys(v).length > 0, {
    message: "Send at least one field to update",
  });

// View one instruction
export const GET = withErrorHandling(async (req, { params }) => {
  const { supabase } = await requireUser(req);
  const id = idSchema.parse((await params).id);

  const { data, error } = await supabase
    .from("instructions")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) throw error;
  if (!data) throw new ApiError("Instruction not found", 404);
  return ok(data);
});

// Edit an instruction
export const PATCH = withErrorHandling(async (req, { params }) => {
  const { supabase } = await requireUser(req);
  const id = idSchema.parse((await params).id);
  const body = updateSchema.parse(await req.json());

  const { data, error } = await supabase
    .from("instructions")
    .update(body)
    .eq("id", id)
    .select()
    .maybeSingle();

  if (error) throw error;
  if (!data) throw new ApiError("Instruction not found", 404);
  return ok(data);
});

// Delete an instruction
export const DELETE = withErrorHandling(async (req, { params }) => {
  const { supabase } = await requireUser(req);
  const id = idSchema.parse((await params).id);

  const { data, error } = await supabase
    .from("instructions")
    .delete()
    .eq("id", id)
    .select()
    .maybeSingle();

  if (error) throw error;
  if (!data) throw new ApiError("Instruction not found", 404);
  return ok({ id });
});