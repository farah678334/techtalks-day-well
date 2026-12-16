import { z } from "zod";
import { requireUser } from "@/lib/api/auth";
import { ApiError } from "@/lib/api/errors";
import { ok } from "@/lib/api/response";
import { withErrorHandling } from "@/lib/api/handler";

const columns = "id, type, value, unit, measured_on, note, created_at";
const TYPES = ["weight", "blood_sugar", "heart_rate", "height"];
const typeMessage = "type must be weight, blood_sugar, heart_rate or height";

// Rejects dates like 2026-02-31 that match the pattern but do not exist
function isRealDate(value) {
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

const dateSchema = (name) =>
  z
    .string({ message: `${name} is required (YYYY-MM-DD)` })
    .regex(/^\d{4}-\d{2}-\d{2}$/, `${name} must be YYYY-MM-DD`)
    .refine(isRealDate, `${name} must be a real date`);

const createSchema = z.object({
  type: z.enum(TYPES, { message: typeMessage }),
  value: z
    .number({ message: "value must be a number greater than 0" })
    .positive("value must be greater than 0"),
  unit: z
    .string({ message: "unit is required" })
    .trim()
    .min(1, "unit must be 1 to 20 characters")
    .max(20, "unit must be 1 to 20 characters"),
  measured_on: dateSchema("measured_on"),
  note: z
    .string({ message: "note must be text" })
    .trim()
    .max(300, "note must be at most 300 characters")
    .transform((v) => (v === "" ? null : v))
    .nullable()
    .optional(),
});

const querySchema = z
  .object({
    type: z.enum(TYPES, { message: typeMessage }).optional(),
    from: dateSchema("from").optional(),
    to: dateSchema("to").optional(),
  })
  .refine((q) => !q.from || !q.to || q.from <= q.to, {
    message: "from must not be after to",
  });

async function readJson(req) {
  try {
    return await req.json();
  } catch {
    throw new ApiError("Invalid JSON body", 400);
  }
}

// View my measurements, newest date first (RLS limits the rows to the owner)
// Optional filters: ?type=weight|blood_sugar|heart_rate, ?from=YYYY-MM-DD, ?to=YYYY-MM-DD
export const GET = withErrorHandling(async (req) => {
  const { supabase } = await requireUser(req);

  const params = new URL(req.url).searchParams;
  const { type, from, to } = querySchema.parse({
    type: params.get("type") ?? undefined,
    from: params.get("from") ?? undefined,
    to: params.get("to") ?? undefined,
  });

  let query = supabase
    .from("measurements")
    .select(columns)
    .order("measured_on", { ascending: false })
    .order("created_at", { ascending: false });

  if (type) query = query.eq("type", type);
  if (from) query = query.gte("measured_on", from);
  if (to) query = query.lte("measured_on", to);

  const { data, error } = await query;
  if (error) throw error;
  return ok(data);
});

// Add a measurement (the user id comes from the login, never from the body)
export const POST = withErrorHandling(async (req) => {
  const { supabase, user } = await requireUser(req);
  const body = createSchema.parse(await readJson(req));

  const { data, error } = await supabase
    .from("measurements")
    .insert({ ...body, user_id: user.id })
    .select(columns)
    .single();

  if (error) throw error;
  return ok(data, 201);
});