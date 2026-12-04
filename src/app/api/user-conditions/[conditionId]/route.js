import { z } from "zod";
import { requireUser } from "@/lib/api/auth";
import { ApiError } from "@/lib/api/errors";
import { ok } from "@/lib/api/response";
import { withErrorHandling } from "@/lib/api/handler";

const idSchema = z.string().uuid("Invalid condition id");

// Remove a condition from my list
export const DELETE = withErrorHandling(async (req, { params }) => {
  const { supabase } = await requireUser(req);
  const conditionId = idSchema.parse((await params).conditionId);

  const { data, error } = await supabase
    .from("user_conditions")
    .delete()
    .eq("condition_id", conditionId)
    .select("id");

  if (error) throw error;
  if (!data || data.length === 0) {
    throw new ApiError("Condition not found in your list", 404);
  }
  return ok({ condition_id: conditionId });
});