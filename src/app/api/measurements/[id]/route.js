import { z } from "zod";
import { requireUser } from "@/lib/api/auth";
import { ApiError } from "@/lib/api/errors";
import { ok } from "@/lib/api/response";
import { withErrorHandling } from "@/lib/api/handler";

const columns = "id, type, value, unit, measured_on, note, created_at";
const idSchema = z.string().uuid("Invalid measurement id");

function isRealDate(value) {
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

// The type stays as it was created. Only these fields can change.
const updateSchema = z
  .object({
    value: z
      .number({ message: "value must be a number greater than 0" })
      .positive("value must be greater than 0")
      .optional(),
    unit: z
      .string({ message: "unit must be 1 to 20 characters" })
      .trim()
      .min(1, "unit must be 1 to 20 characters")
      .max(20, "unit must be 1 to 20 characters")
      .optional(),
    measured_on: z
      .string({ message: "measured_on must be YYYY-MM-DD" })
      .regex(/^\d{4}-\d{2}-\d{2}$/, "measured_on must be YYYY-MM-DD")
      .refine(isRealDate, "measured_on must be a real date")
      .optional(),
    note: z
      .string({ message: "note must be text" })
      .trim()
      .max(300, "note must be at most 300 characters")
      .transform((v) => (v === "" ? null : v))
      .nullable()
      .optional(),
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

// Edit a measurement (another user's row is hidden by RLS, so it returns 404)
export const PATCH = withErrorHandling(async (req, { params }) => {
  const { supabase } = await requireUser(req);
  const id = idSchema.parse((await params).id);
  const body = updateSchema.parse(await readJson(req));

  const { data, error } = await supabase
    .from("measurements")
    .update(body)
    .eq("id", id)
    .select(columns)
    .maybeSingle();

  if (error) throw error;
  if (!data) throw new ApiError("Measurement not found", 404);
  return ok(data);
});

// Delete a measurement
export const DELETE = withErrorHandling(async (req, { params }) => {
  const { supabase } = await requireUser(req);
  const id = idSchema.parse((await params).id);

  const { data, error } = await supabase
    .from("measurements")
    .delete()
    .eq("id", id)
    .select("id")
    .maybeSingle();

  if (error) throw error;
  if (!data) throw new ApiError("Measurement not found", 404);
  return ok({ id });
});