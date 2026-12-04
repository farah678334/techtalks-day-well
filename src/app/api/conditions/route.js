import { requireUser } from "@/lib/api/auth";
import { ok } from "@/lib/api/response";
import { withErrorHandling } from "@/lib/api/handler";

// View all available conditions
export const GET = withErrorHandling(async (req) => {
  const { supabase } = await requireUser(req);

  const { data, error } = await supabase
    .from("conditions")
    .select("id, name, description")
    .order("name", { ascending: true });

  if (error) throw error;
  return ok(data);
});