import { z } from "zod";
import { requireUser } from "@/lib/api/auth";
import { ApiError } from "@/lib/api/errors";
import { ok } from "@/lib/api/response";
import { withErrorHandling } from "@/lib/api/handler";

const columns = "id, title, target, end_date, status, created_at";
const idSchema = z.string().uuid("Invalid goal id");

function isRealDate(value) {
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "end_date must be YYYY-MM-DD")
  .refine(isRealDate, "end_date must be a real date");

const updateSchema = z
  .object({
    title: z.string().trim().min(1, "title cannot be empty").max(200, "title is too long").optional(),
    target: z
      .string()
      .trim()
      .max(500, "target is too long")
      .transform((v) => (v === "" ? null : v))
      .nullable()
      .optional(),
    end_date: dateSchema.nullable().optional(),
    status: z.enum(["Active", "Done"], { message: "status must be Active or Done" }).optional(),
  })
  .refine((v) => Object.keys(v).length > 0, {
    message: "Send at least one field to update",
  });

async function readJson(req) {
  try {
    return await req.json();
  } catch {
    throw new ApiError("Invalid JSON body", 400);
  }
}

// View one goal (another user's goal is hidden by RLS, so it returns 404)
export const GET = withErrorHandling(async (req, { params }) => {
  const { supabase } = await requireUser(req);
  const id = idSchema.parse((await params).id);

  const { data, error } = await supabase
    .from("goals")
    .select(columns)
    .eq("id", id)
    .maybeSingle();

  if (error) throw error;
  if (!data) throw new ApiError("Goal not found", 404);
  return ok(data);
});

// Edit a goal
export const PATCH = withErrorHandling(async (req, { params }) => {
  const { supabase } = await requireUser(req);
  const id = idSchema.parse((await params).id);
  const body = updateSchema.parse(await readJson(req));

  const { data, error } = await supabase
    .from("goals")
    .update(body)
    .eq("id", id)
    .select(columns)
    .maybeSingle();

  if (error) throw error;
  if (!data) throw new ApiError("Goal not found", 404);
  return ok(data);
});

// Delete a goal
export const DELETE = withErrorHandling(async (req, { params }) => {
  const { supabase } = await requireUser(req);
  const id = idSchema.parse((await params).id);

  const { data, error } = await supabase
    .from("goals")
    .delete()
    .eq("id", id)
    .select("id")
    .maybeSingle();

  if (error) throw error;
  if (!data) throw new ApiError("Goal not found", 404);
  return ok({ id });
});