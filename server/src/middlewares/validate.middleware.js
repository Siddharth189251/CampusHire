/**
 * Recursively detects MongoDB operator injection attempts (keys starting with '$').
 */
function hasDollarOperatorKey(value) {
  if (Array.isArray(value)) {
    return value.some((item) => hasDollarOperatorKey(item));
  }

  if (value !== null && typeof value === 'object') {
    for (const [key, nested] of Object.entries(value)) {
      if (key.startsWith('$') || hasDollarOperatorKey(nested)) {
        return true;
      }
    }
  }

  return false;
}

/**
 * Reusable Zod validation middleware for req.body or req.query.
 * Blocks '$' operator injection and returns HTTP 400 with field-level errors.
 */
export function validate(schema, source = 'body') {
  return (req, res, next) => {
    const rawPayload = source === 'query' ? req.query : req.body;

    if (hasDollarOperatorKey(rawPayload)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid request payload: prohibited operator syntax detected.',
      });
    }

    const result = schema.safeParse(rawPayload ?? {});

    if (!result.success) {
      const errors = result.error.issues.map((issue) => ({
        field: issue.path.join('.') || source,
        message: issue.message,
      }));

      return res.status(400).json({
        success: false,
        message: errors[0]?.message || 'Validation failed',
        errors,
      });
    }

    if (source === 'query') {
      // Express 5 defines req.query as a read-only getter; attach parsed query safely.
      req.validatedQuery = result.data;
    } else {
      req.body = result.data;
    }

    return next();
  };
}

export default validate;
