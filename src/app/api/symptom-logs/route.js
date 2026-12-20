import { z } from "zod";
import { requireUser } from "@/lib/api/auth";
import { ApiError } from "@/lib/api/errors";
import { ok } from "@/lib/api/response";
import { withErrorHandling } from "@/lib/api/handler";

const bodySchema = z.object({
  checkin_id: z
    .string({ message: "checkin_id is required" })
    .uuid("Invalid check-in id"),
  symptom_id: z
    .string({ message: "symptom_id is required" })
    .uuid("Invalid symptom id"),
});

const querySchema = z.object({
  checkin_id: z.string().uuid("Invalid check-in id").optional(),
});

const columns = "id, checkin_id, symptom_id, symptom:symptoms(id, name)";

// View my symptom logs (RLS limits them to my check-ins)
// Optional filter: ?checkin_id=...
export const GET = withErrorHandling(async (req) => {
  const { supabase } = await requireUser(req);

  const params = new URL(req.url).searchParams;
  const filters = querySchema.parse({
    checkin_id: params.get("checkin_id") ?? undefined,
  });

  let query = supabase.from("symptom_logs").select(columns);
  if (filters.checkin_id) query = query.eq("checkin_id", filters.checkin_id);

  const { data, error } = await query;
  if (error) throw error;

  // Sort by symptom name so the list is stable
  data.sort((a, b) =>
    (a.symptom?.name ?? "").localeCompare(b.symptom?.name ?? "")
  );
  return ok(data);
});

// Add a symptom to a check-in (if it is already there, return the same row)
export const POST = withErrorHandling(async (req) => {
  const { supabase } = await requireUser(req);
  const body = bodySchema.parse(await req.json());

  // The check-in must exist and be mine (RLS hides other people's)
  const { data: checkin, error: checkinError } = await supabase
    .from("daily_checkins")
    .select("id")
    .eq("id", body.checkin_id)
    .maybeSingle();

  if (checkinError) throw checkinError;
  if (!checkin) throw new ApiError("Check-in not found", 404);

  // The symptom must exist in the list
  const { data: symptom, error: symptomError } = await supabase
    .from("symptoms")
    .select("id")
    .eq("id", body.symptom_id)
    .maybeSingle();

  if (symptomError) throw symptomError;
  if (!symptom) throw new ApiError("Symptom not found", 404);

  // One log per symptom per check-in: matches unique_checkin_symptom
  const { data, error } = await supabase
    .from("symptom_logs")
    .upsert(body, { onConflict: "checkin_id,symptom_id" })
    .select(columns)
    .single();

  if (error) throw error;
  return ok(data);
});