import { requireUser } from "@/lib/api/auth";
import { ok } from "@/lib/api/response";
import { withErrorHandling } from "@/lib/api/handler";
import { throwAdminError } from "@/lib/api/admin";

// Totals and the most common conditions (counts only). Admins only.
export const GET = withErrorHandling(async (req) => {
  const { supabase } = await requireUser(req);
  const { data, error } = await supabase.rpc("admin_overview");
  throwAdminError(error);
  return ok(data);
});