import { z } from "zod";
import { requireUser } from "@/lib/api/auth";
import { ApiError } from "@/lib/api/errors";
import { ok } from "@/lib/api/response";
import { withErrorHandling } from "@/lib/api/handler";

const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
const idSchema = z.string().uuid("Invalid habit log id");

const updateSchema = z
  .object({
    habit_name: z.string().trim().min(1).max(100).optional(),
    habit_date: z.string().regex(dateRegex, "habit_date must be YYYY-MM-DD").optional(),
    is_completed: z.boolean({ message: "is_completed must be true or false" }).optional(),
  })
  .refine((v) => Object.keys(v).length > 0, {
    message: "Send at least one field to update",
  });

// View one habit log
export const GET = withErrorHandling(async (req, { params }) => {
  const { supabase } = await requireUser(req);
  const id = idSchema.parse((await params).id);

  const { data, error } = await supabase
    .from("habit_logs")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) throw error;
  if (!data) throw new ApiError("Habit log not found", 404);
  return ok(data);
});

// Edit a habit log
export const PATCH = withErrorHandling(async (req, { params }) => {
  const { supabase } = await requireUser(req);
  const id = idSchema.parse((await params).id);
  const body = updateSchema.parse(await req.json());

  const { data, error } = await supabase
    .from("habit_logs")
    .update(body)
    .eq("id", id)
    .select()
    .maybeSingle();

  // 23505 = another log already has this habit name and date
  if (error?.code === "23505") {
    throw new ApiError("A log for this habit and date already exists", 409);
  }
  if (error) throw error;
  if (!data) throw new ApiError("Habit log not found", 404);
  return ok(data);
});

// Delete a habit log
export const DELETE = withErrorHandling(async (req, { params }) => {
  const { supabase } = await requireUser(req);
  const id = idSchema.parse((await params).id);

  const { data, error } = await supabase
    .from("habit_logs")
    .delete()
    .eq("id", id)
    .select("id")
    .maybeSingle();

  if (error) throw error;
  if (!data) throw new ApiError("Habit log not found", 404);
  return ok({ id });
});