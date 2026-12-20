import { z } from "zod";
import { requireUser } from "@/lib/api/auth";
import { ApiError } from "@/lib/api/errors";
import { ok } from "@/lib/api/response";
import { withErrorHandling } from "@/lib/api/handler";

const createSchema = z.object({
  condition_id: z.string().uuid("Invalid condition id"),
});

const columns = "id, condition_id, condition:conditions(id, name, description)";

// View the conditions I picked
export const GET = withErrorHandling(async (req) => {
  const { supabase } = await requireUser(req);

  const { data, error } = await supabase
    .from("user_conditions")
    .select(columns);

  if (error) throw error;
  return ok(data);
});

// Add a condition to my list
export const POST = withErrorHandling(async (req) => {
  const { supabase, user } = await requireUser(req);
  const { condition_id } = createSchema.parse(await req.json());

  // If I already picked it, return the existing row (no duplicate)
  const { data: existing, error: findError } = await supabase
    .from("user_conditions")
    .select(columns)
    .eq("condition_id", condition_id)
    .limit(1)
    .maybeSingle();

  if (findError) throw findError;
  if (existing) return ok(existing);

  const { data, error } = await supabase
    .from("user_conditions")
    .insert({ condition_id, user_id: user.id })
    .select(columns)
    .single();

  // 23503 = the condition id does not exist
  if (error?.code === "23503") throw new ApiError("Condition not found", 404);
  if (error) throw error;
  return ok(data, 201);
});