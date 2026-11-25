import { z } from "zod";
import { crudSchemas, idParam, nullableText } from "../../utils/common-schemas.js";

export const classSchemas = crudSchemas({
  name: z.string().trim().min(1).max(50),
  level: z.number().int().min(0).max(30),
  description: nullableText(300),
});

export const sectionSchemas = crudSchemas(
  {
    name: z.string().trim().min(1).max(20),
    classId: z.string().min(1),
    capacity: z.number().int().min(1).max(500).optional(),
    roomId: z.string().min(1).nullable().optional(),
    classTeacherId: z.string().min(1).nullable().optional(),
  },
  { classId: z.string().optional() }
);

const classSubjectItem = z
  .object({
    subjectId: z.string().min(1),
    fullMarks: z.number().int().min(1).max(1000),
    passMarks: z.number().int().min(0).max(1000),
    isOptional: z.boolean(),
  })
  .refine((i) => i.passMarks <= i.fullMarks, "Pass marks cannot exceed full marks");

export const classSubjectsSchema = z.object({
  params: idParam,
  body: z.object({ items: z.array(classSubjectItem).max(60) }),
});

export type ClassSubjectItem = z.infer<typeof classSubjectItem>;