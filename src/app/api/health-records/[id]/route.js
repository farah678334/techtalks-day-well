import { z } from "zod";
import { requireUser } from "@/lib/api/auth";
import { ApiError } from "@/lib/api/errors";
import { ok } from "@/lib/api/response";
import { withErrorHandling } from "@/lib/api/handler";

const columns = "id, type, name, note, created_at";
const idSchema = z.string().uuid("Invalid health record id");

// Only name and note can change. The type stays as it was created.
const updateSchema = z
  .object({
    name: z
      .string({ message: "name must be 1 to 100 characters" })
      .trim()
      .min(1, "name must be 1 to 100 characters")
      .max(100, "name must be 1 to 100 characters")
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

// Edit a health record (another user's record is hidden by RLS, so it returns 404)
export const PATCH = withErrorHandling(async (req, { params }) => {
  const { supabase } = await requireUser(req);
  const id = idSchema.parse((await params).id);
  const body = updateSchema.parse(await readJson(req));

  const { data, error } = await supabase
    .from("health_records")
    .update(body)
    .eq("id", id)
    .select(columns)
    .maybeSingle();

  if (error) throw error;
  if (!data) throw new ApiError("Health record not found", 404);
  return ok(data);
});

// Delete a health record
export const DELETE = withErrorHandling(async (req, { params }) => {
  const { supabase } = await requireUser(req);
  const id = idSchema.parse((await params).id);

  const { data, error } = await supabase
    .from("health_records")
    .delete()
    .eq("id", id)
    .select("id")
    .maybeSingle();

  if (error) throw error;
  if (!data) throw new ApiError("Health record not found", 404);
  return ok({ id });
});