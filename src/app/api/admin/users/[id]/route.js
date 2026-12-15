import { z } from "zod";
import { requireUser } from "@/lib/api/auth";
import { ok } from "@/lib/api/response";
import { withErrorHandling } from "@/lib/api/handler";
import { throwAdminError } from "@/lib/api/admin";

const idSchema = z.string().uuid("Invalid user id");

// Delete another user. Admins only. The SQL function refuses to delete
// yourself, another admin, or an account that is already deactivated.
export const DELETE = withErrorHandling(async (req, { params }) => {
  const { supabase } = await requireUser(req);
  const id = idSchema.parse((await params).id);

  const { error } = await supabase.rpc("delete_user_as_admin", { target: id });
  throwAdminError(error);

  return ok({ id, deleted: true });
});