import { ApiError } from "./errors";

// Turns an error from an admin SQL function into the right API error.
export function throwAdminError(error) {
  if (!error) return;
  if (error.code === "42501") throw new ApiError("Forbidden", 403);
  if (error.code === "22023") throw new ApiError(error.message, 400);
  if (error.code === "P0002") throw new ApiError(error.message, 404);
  throw error;
}