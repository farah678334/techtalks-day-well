import { z } from "zod";
import { requireUser } from "@/lib/api/auth";
import { ok } from "@/lib/api/response";
import { withErrorHandling } from "@/lib/api/handler";

const createSchema = z.object({
  instruction_id: z.string().uuid("Invalid instruction id"),
  log_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "log_date must be YYYY-MM-DD"),
  recorded_amount: z
    .number({ message: "recorded_amount must be a number" })
    .finite("recorded_amount must be a number")
    .nonnegative("recorded_amount cannot be negative"),
});

// View my tracker logs (RLS limits the rows to the owner)
export const GET = withErrorHandling(async (req) => {
  const { supabase } = await requireUser(req);

  const { data, error } = await supabase
    .from("tracker_logs")
    .select("*")
    .order("log_date", { ascending: false });

  if (error) throw error;
  return ok(data);
});

// Add a tracker log
export const POST = withErrorHandling(async (req) => {
  const { supabase } = await requireUser(req);
  const body = createSchema.parse(await req.json());

  const { data, error } = await supabase
    .from("tracker_logs")
    .insert(body)
    .select()
    .single();

  if (error) throw error;
  return ok(data, 201);
});