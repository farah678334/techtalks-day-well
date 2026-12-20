import { requireUser } from "@/lib/api/auth";
import { ok } from "@/lib/api/response";
import { withErrorHandling } from "@/lib/api/handler";

// Is the logged-in user an admin? (used right after sign in)
export const GET = withErrorHandling(async (req) => {
  const { supabase } = await requireUser(req);
  const { data, error } = await supabase.rpc("is_admin");
  if (error) throw error;
  return ok({ is_admin: data === true });
});