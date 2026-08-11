// @ts-check
import { ZodError } from "zod";

/** Thrown when a Shopify API call fails after the one retry (design §4). */
export class ShopifyApiError extends Error {
  constructor(message = "We couldn't reach Shopify just now — please try again in a moment.") {
    super(message);
    this.name = "ShopifyApiError";
  }
}

/**
 * Wraps an async Express handler so rejected promises reach the central
 * error handler instead of crashing the process / hanging the request.
 * @param {(req: import("express").Request, res: import("express").Response, next: import("express").NextFunction) => Promise<unknown>} fn
 */
export function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

/**
 * Central Express error handler (design §4). Zod validation failures → 422
 * with field errors; Shopify API failures → 502 with a friendly message;
 * everything else → 500, logged server-side, generic message to the client.
 * @type {import("express").ErrorRequestHandler}
 */
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, _req, res, _next) {
  if (err instanceof ZodError) {
    // Per-field issues (e.g. a missing name) land in `fieldErrors`; whole-body
    // `.refine()` checks (e.g. "no duplicate spec fields") have no single
    // field to attach to and land in `formErrors` instead — surface that as
    // the headline message when present, so those checks aren't silently
    // dropped behind the generic copy.
    const { formErrors, fieldErrors } = err.flatten();
    return res.status(422).json({
      error: formErrors[0] || "Some fields need a second look.",
      fields: fieldErrors,
    });
  }
  if (err instanceof ShopifyApiError) {
    return res.status(502).json({ error: err.message });
  }
  console.error(err);
  return res.status(500).json({ error: "Something went wrong on our end. Please try again." });
}
