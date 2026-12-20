import { z } from "zod";
import { requireUser } from "@/lib/api/auth";
import { ApiError } from "@/lib/api/errors";
import { ok } from "@/lib/api/response";
import { withErrorHandling } from "@/lib/api/handler";

const dateRegex = /^\d{4}-\d{2}-\d{2}$/;

// Accept done/Done/skipped/Skipped, store exactly "Done" or "Skipped"
const statusSchema = z
  .string()
  .transform((s) => s.trim().toLowerCase())
  .pipe(
    z.enum(["done", "skipped"], {
      message: "status must be Done or Skipped",
    })
  )
  .transform((s) => (s === "done" ? "Done" : "Skipped"));

const bodySchema = z.object({
  instruction_id: z.string().uuid("Invalid instruction id"),
  task_date: z.string().regex(dateRegex, "task_date must be YYYY-MM-DD"),
  status: statusSchema,
});

const querySchema = z.object({
  date: z.string().regex(dateRegex, "date must be YYYY-MM-DD").optional(),
  instruction_id: z.string().uuid("Invalid instruction id").optional(),
});

// View my task completions (RLS limits the rows to the owner)
export const GET = withErrorHandling(async (req) => {
  const { supabase } = await requireUser(req);

  const params = new URL(req.url).searchParams;
  const filters = querySchema.parse({
    date: params.get("date") ?? undefined,
    instruction_id: params.get("instruction_id") ?? undefined,
  });

  let query = supabase
    .from("task_completions")
    .select("*")
    .order("task_date", { ascending: false });

  if (filters.date) query = query.eq("task_date", filters.date);
  if (filters.instruction_id) {
    query = query.eq("instruction_id", filters.instruction_id);
  }

  const { data, error } = await query;
  if (error) throw error;
  return ok(data);
});

// Mark a task as Done or Skipped (creates it, or updates it if it exists)
export const POST = withErrorHandling(async (req) => {
  const { supabase } = await requireUser(req);
  const body = bodySchema.parse(await req.json());

  // The instruction must exist and be mine (RLS hides other people's)
  const { data: instruction, error: instructionError } = await supabase
    .from("instructions")
    .select("id")
    .eq("id", body.instruction_id)
    .maybeSingle();

  if (instructionError) throw instructionError;
  if (!instruction) throw new ApiError("Instruction not found", 404);

  const row = {
    ...body,
    completed_at: body.status === "Done" ? new Date().toISOString() : null,
  };

  // One record per task per day: the unique rule makes this an upsert
  const { data, error } = await supabase
    .from("task_completions")
    .upsert(row, { onConflict: "instruction_id,task_date" })
    .select()
    .single();

  if (error) throw error;
  return ok(data);
});

const deleteQuerySchema = z.object({
  instruction_id: z.string().uuid("Invalid instruction id"),
  task_date: z.string().regex(dateRegex, "task_date must be YYYY-MM-DD"),
});

// Reset a task for a day: removes its Done or Skipped record
export const DELETE = withErrorHandling(async (req) => {
  const { supabase } = await requireUser(req);
  const params = new URL(req.url).searchParams;
  const f = deleteQuerySchema.parse({
    instruction_id: params.get("instruction_id") ?? undefined,
    task_date: params.get("task_date") ?? undefined,
  });

  const { data, error } = await supabase
    .from("task_completions")
    .delete()
    .eq("instruction_id", f.instruction_id)
    .eq("task_date", f.task_date)
    .select("id");

  if (error) throw error;
  return ok({ deleted: data.length });
});