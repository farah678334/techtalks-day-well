import { ZodError } from "zod";
import { ApiError } from "./errors";
import { fail } from "./response";

// Postgres error codes that Supabase returns in error.code
const PG_FORBIDDEN = "42501"; // permission denied / blocked by RLS
const PG_CHECK_VIOLATION = "23514"; // a CHECK rule failed (e.g. negative amount)

export function withErrorHandling(handler) {
  return async (...args) => {
    try {
      return await handler(...args);
    } catch (e) {
      if (e instanceof ApiError) return fail(e.message, e.status);
      if (e instanceof ZodError) return fail(e.issues[0].message, 400);

      // Database errors thrown as `throw error` from Supabase queries
      if (e?.code === PG_FORBIDDEN) {
        return fail("You do not have permission to do this", 403);
      }
      if (e?.code === PG_CHECK_VIOLATION) {
        return fail("One of the values is not allowed", 400);
      }

      console.error(e);
      return fail("Internal server error", 500);
    }
  };
}