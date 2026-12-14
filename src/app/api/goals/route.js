import { z } from "zod";
import { requireUser } from "@/lib/api/auth";
import { ApiError } from "@/lib/api/errors";
import { ok } from "@/lib/api/response";
import { withErrorHandling } from "@/lib/api/handler";

const columns = "id, title, target, end_date, status, created_at";
const STATUSES = ["Active", "Done"];

// Rejects dates like 2026-02-31 that match the pattern but do not exist
function isRealDate(value) {
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "end_date must be YYYY-MM-DD")
  .refine(isRealDate, "end_date must be a real date");

const createSchema = z.object({
  title: z
    .string({ message: "title is required" })
    .trim()
    .min(1, "title is required")
    .max(200, "title is too long"),
  target: z
    .string()
    .trim()
    .max(500, "target is too long")
    .transform((v) => (v === "" ? null : v))
    .nullable()
    .optional(),
  end_date: dateSchema.nullable().optional(),
  status: z.enum(STATUSES, { message: "status must be Active or Done" }).optional(),
});

const querySchema = z.object({
  status: z.enum(STATUSES, { message: "status must be Active or Done" }).optional(),
});

async function readJson(req) {
  try {
    return await req.json();
  } catch {
    throw new ApiError("Invalid JSON body", 400);
  }
}

// View my goals (RLS limits the rows to the owner). Optional filter: ?status=Active or ?status=Done
export const GET = withErrorHandling(async (req) => {
  const { supabase } = await requireUser(req);

  const params = new URL(req.url).searchParams;
  const { status } = querySchema.parse({
    status: params.get("status") ?? undefined,
  });

  let query = supabase
    .from("goals")
    .select(columns)
    .order("created_at", { ascending: false });

  if (status) query = query.eq("status", status);

  const { data, error } = await query;
  if (error) throw error;
  return ok(data);
});

// Add a goal
export const POST = withErrorHandling(async (req) => {
  const { supabase, user } = await requireUser(req);
  const body = createSchema.parse(await readJson(req));

  const { data, error } = await supabase
    .from("goals")
    .insert({ ...body, user_id: user.id })
    .select(columns)
    .single();

  // 23503 = my profile row does not exist
  if (error?.code === "23503") throw new ApiError("Profile not found", 404);
  if (error) throw error;
  return ok(data, 201);
});