import { z } from "zod";
import { requireUser } from "@/lib/api/auth";
import { ApiError } from "@/lib/api/errors";
import { ok } from "@/lib/api/response";
import { withErrorHandling } from "@/lib/api/handler";

const bodySchema = z.object({
  confirm: z.literal("DELETE", {
    message: 'Send { "confirm": "DELETE" } to delete your account',
  }),
});

async function readJson(req) {
  try {
    return await req.json();
  } catch {
    throw new ApiError("Invalid JSON body", 400);
  }
}

// Delete my own account and all my data.
// The user id comes from the login (inside the SQL function), never from the body.
export const DELETE = withErrorHandling(async (req) => {
  const { supabase } = await requireUser(req);
  bodySchema.parse(await readJson(req));

  const { error } = await supabase.rpc("delete_my_account");
  if (error) throw error;

  // The account no longer exists, so clear the login cookies. Ignore any error here.
  try {
    await supabase.auth.signOut();
  } catch {}

  return ok({ deleted: true });
});