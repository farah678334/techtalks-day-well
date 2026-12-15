import { z } from "zod";
import { requireUser } from "@/lib/api/auth";
import { ApiError } from "@/lib/api/errors";
import { ok } from "@/lib/api/response";
import { withErrorHandling } from "@/lib/api/handler";

const columns = "id, type, name, note, created_at";
const TYPES = ["medication", "allergy", "vaccination"];
const typeMessage = "type must be medication, allergy or vaccination";

const nameSchema = z
  .string({ message: "name is required" })
  .trim()
  .min(1, "name must be 1 to 100 characters")
  .max(100, "name must be 1 to 100 characters");

// An empty note is saved as null
const noteSchema = z
  .string({ message: "note must be text" })
  .trim()
  .max(300, "note must be at most 300 characters")
  .transform((v) => (v === "" ? null : v))
  .nullable()
  .optional();

const createSchema = z.object({
  type: z.enum(TYPES, { message: typeMessage }),
  name: nameSchema,
  note: noteSchema,
});

const querySchema = z.object({
  type: z.enum(TYPES, { message: typeMessage }).optional(),
});

async function readJson(req) {
  try {
    return await req.json();
  } catch {
    throw new ApiError("Invalid JSON body", 400);
  }
}

// View my health records, newest first (RLS limits the rows to the owner)
// Optional filter: ?type=medication, ?type=allergy or ?type=vaccination
export const GET = withErrorHandling(async (req) => {
  const { supabase } = await requireUser(req);

  const params = new URL(req.url).searchParams;
  const { type } = querySchema.parse({
    type: params.get("type") ?? undefined,
  });

  let query = supabase
    .from("health_records")
    .select(columns)
    .order("created_at", { ascending: false });

  if (type) query = query.eq("type", type);

  const { data, error } = await query;
  if (error) throw error;
  return ok(data);
});

// Add a health record (the user id comes from the login, never from the body)
export const POST = withErrorHandling(async (req) => {
  const { supabase, user } = await requireUser(req);
  const body = createSchema.parse(await readJson(req));

  const { data, error } = await supabase
    .from("health_records")
    .insert({ ...body, user_id: user.id })
    .select(columns)
    .single();

  if (error) throw error;
  return ok(data, 201);
});