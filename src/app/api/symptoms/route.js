import { requireUser } from "@/lib/api/auth";
import { ok } from "@/lib/api/response";
import { withErrorHandling } from "@/lib/api/handler";

// View the list of available symptoms (the same list for everyone)
export const GET = withErrorHandling(async (req) => {
  const { supabase } = await requireUser(req);

  const { data, error } = await supabase
    .from("symptoms")
    .select("id, name")
    .order("name", { ascending: true });

  if (error) throw error;
  return ok(data);
});