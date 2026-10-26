import type { NextFunction, Request, Response } from "express";
import type { ZodType } from "zod";

// Schema shape: z.object({ body?, query?, params? })
export const validate =
  (schema: ZodType) => (req: Request, _res: Response, next: NextFunction) => {
    const parsed = schema.parse({ body: req.body, query: req.query, params: req.params }) as {
      body?: unknown;
      query?: unknown;
      params?: Record<string, string>;
    };

    if (parsed.body !== undefined) req.body = parsed.body;
    if (parsed.params !== undefined) req.params = parsed.params as Request["params"];
    // Express 5: req.query is a getter, so redefine it
    if (parsed.query !== undefined) {
      Object.defineProperty(req, "query", { value: parsed.query, writable: true, configurable: true });
    }
    next();
  };