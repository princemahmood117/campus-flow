import { z } from "zod";
import { SubjectType } from "../../generated/prisma/client.js";
import { crudSchemas, nullableText } from "../../utils/common-schemas.js";

export const departmentSchemas = crudSchemas({
  name: z.string().trim().min(2).max(100),
  description: nullableText(300),
});

export const subjectSchemas = crudSchemas(
  {
    name: z.string().trim().min(1).max(100),
    code: z
      .string()
      .trim()
      .min(1)
      .max(20)
      .transform((v) => v.toUpperCase()),
    type: z.enum(SubjectType).optional(),
    description: nullableText(300),
    departmentId: z.string().min(1).nullable().optional(),
  },
  { departmentId: z.string().optional(), type: z.enum(SubjectType).optional() }
);