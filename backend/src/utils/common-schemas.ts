import { z } from "zod";

export const idParam = z.object({ id: z.string().min(1) });
export const idParamSchema = z.object({ params: idParam });

export const listQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().optional(),
  // all=true returns every row without pagination (used by dropdowns and small tables)
  all: z
    .enum(["true", "false"])
    .optional()
    .transform((v) => v === "true"),
});

const nonEmpty = (v: object) => Object.keys(v).length > 0;

// NOTE: never use .default() inside `shape`. Defaults live in the Prisma schema,
// otherwise a PATCH request would overwrite fields with default values.
export const crudSchemas = <T extends z.ZodRawShape>(shape: T, filters: z.ZodRawShape = {}) => ({
  list: z.object({ query: listQuery.extend(filters) }),
  id: idParamSchema,
  create: z.object({ body: z.object(shape) }),
  update: z.object({
    params: idParam,
    body: z.object(shape).partial().refine(nonEmpty, "Provide at least one field"),
  }),
});

export const dateField = z.coerce.date();

// Text that may be cleared: "" becomes null
export const nullableText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => (v === "" ? null : v))
    .nullable()
    .optional();