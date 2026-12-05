import { z } from "zod";
import { requireUser } from "@/lib/api/auth";
import { ApiError } from "@/lib/api/errors";
import { ok } from "@/lib/api/response";
import { withErrorHandling } from "@/lib/api/handler";

const idSchema = z.string().uuid("Invalid custom condition id");

// Remove one of my custom conditions
export const DELETE = withErrorHandling(async (req, { params }) => {
  const { supabase } = await requireUser(req);
  const id = idSchema.parse((await params).id);

  const { data, error } = await supabase
    .from("custom_conditions")
    .delete()
    .eq("id", id)
    .select("id");

  if (error) throw error;
  if (!data || data.length === 0) {
    throw new ApiError("Custom condition not found", 404);
  }
  return ok({ id });
});