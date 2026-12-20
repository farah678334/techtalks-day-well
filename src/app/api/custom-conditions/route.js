import { z } from "zod";
import { requireUser } from "@/lib/api/auth";
import { ApiError } from "@/lib/api/errors";
import { ok } from "@/lib/api/response";
import { withErrorHandling } from "@/lib/api/handler";

const createSchema = z.object({
  condition_name: z
    .string()
    .trim()
    .min(1, "Condition name is required")
    .max(100, "Condition name is too long"),
});

const columns = "id, condition_name, created_at";

// View my custom conditions (RLS limits the rows to the owner)
export const GET = withErrorHandling(async (req) => {
  const { supabase } = await requireUser(req);

  const { data, error } = await supabase
    .from("custom_conditions")
    .select(columns)
    .order("condition_name", { ascending: true });

  if (error) throw error;
  return ok(data);
});

// Add a custom condition
export const POST = withErrorHandling(async (req) => {
  const { supabase, user } = await requireUser(req);
  const { condition_name } = createSchema.parse(await req.json());

  // If I already added this exact name, return the existing row (no duplicate)
  const { data: existing, error: findError } = await supabase
    .from("custom_conditions")
    .select(columns)
    .eq("condition_name", condition_name)
    .limit(1)
    .maybeSingle();

  if (findError) throw findError;
  if (existing) return ok(existing);

  const { data, error } = await supabase
    .from("custom_conditions")
    .insert({ condition_name, user_id: user.id })
    .select(columns)
    .single();

  // 23503 = my profile row does not exist, 23505 = duplicate
  if (error?.code === "23503") throw new ApiError("Profile not found", 404);
  if (error?.code === "23505") throw new ApiError("Condition already added", 409);
  if (error) throw error;
  return ok(data, 201);
});