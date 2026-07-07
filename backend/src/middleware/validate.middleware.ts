import { NextFunction, Request, Response } from 'express';
import { AnyZodObject, ZodEffects } from 'zod';

export function validate(schema: AnyZodObject | ZodEffects<AnyZodObject>) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const result = schema.parse({
      body: req.body,
      query: req.query,
      params: req.params,
    }) as { body?: unknown; query?: unknown; params?: unknown };

    if (result.body) req.body = result.body;
    if (result.params) req.params = result.params as typeof req.params;
    next();
  };
}
