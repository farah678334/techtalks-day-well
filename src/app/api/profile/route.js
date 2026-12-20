import { z } from "zod";
import { requireUser } from "@/lib/api/auth";
import { ApiError } from "@/lib/api/errors";
import { ok } from "@/lib/api/response";
import { withErrorHandling } from "@/lib/api/handler";

const columns = "id, first_name, last_name, age, gender, theme, created_at";

const updateSchema = z
  .object({
    first_name: z.string().trim().min(1, "First name is required").max(50).optional(),
    last_name: z.string().trim().min(1, "Last name is required").max(50).optional(),
    age: z
      .number()
      .int("Age must be a whole number")
      .min(1, "Age must be from 1 to 120")
      .max(120, "Age must be from 1 to 120")
      .nullable()
      .optional(),
    gender: z
      .enum(["female", "male", "other", "prefer_not_to_say"])
      .nullable()
      .optional(),
    theme: z.enum(["light", "dark"]).optional(),
  })
  .refine((v) => Object.keys(v).length > 0, {
    message: "Send at least one field to update",
  });

// View my profile
export const GET = withErrorHandling(async (req) => {
  const { supabase, user } = await requireUser(req);

  const { data, error } = await supabase
    .from("profiles")
    .select(columns)
    .eq("id", user.id)
    .maybeSingle();

  if (error) throw error;
  if (!data) throw new ApiError("Profile not found", 404);
  return ok({ ...data, email: user.email });
});

// Edit my profile
export const PATCH = withErrorHandling(async (req) => {
  const { supabase, user } = await requireUser(req);
  const body = updateSchema.parse(await req.json());

  const { data, error } = await supabase
    .from("profiles")
    .update(body)
    .eq("id", user.id)
    .select(columns)
    .maybeSingle();

  if (error) throw error;
  if (!data) throw new ApiError("Profile not found", 404);
  return ok({ ...data, email: user.email });
});