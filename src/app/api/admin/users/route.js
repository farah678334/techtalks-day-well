import { requireUser } from "@/lib/api/auth";
import { ok } from "@/lib/api/response";
import { withErrorHandling } from "@/lib/api/handler";
import { throwAdminError } from "@/lib/api/admin";

// The users list: email and dates only, no health data. Admins only.
export const GET = withErrorHandling(async (req) => {
  const { supabase } = await requireUser(req);
  const { data, error } = await supabase.rpc("admin_list_users");
  throwAdminError(error);

  return ok(
    (data ?? []).map((u) => ({
      id: u.user_id,
      email: u.email,
      created_at: u.created_at,
      status: u.status,
      deactivated_at: u.deactivated_at,
      deactivated_by: u.deactivated_by,
    }))
  );
});