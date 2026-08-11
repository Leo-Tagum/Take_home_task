// @ts-check

/**
 * Parses `req.body` against a Zod schema, replacing it with the parsed
 * (typed, defaulted) value on success. On failure, forwards the `ZodError`
 * to the central error handler, which turns it into a 422.
 * @param {import("zod").ZodType} schema
 */
export function validateBody(schema) {
  return (req, _res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      next(result.error);
      return;
    }
    req.body = result.data;
    next();
  };
}
