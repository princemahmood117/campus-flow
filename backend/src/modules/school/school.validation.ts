import { z } from "zod";
import { RoomType } from "../../generated/prisma/client.js";
import { crudSchemas, nullableText } from "../../utils/common-schemas.js";

const emailOrEmpty = z
  .string()
  .trim()
  .refine((v) => v === "" || z.email().safeParse(v).success, "Invalid email address")
  .transform((v) => (v === "" ? null : v))
  .nullable()
  .optional();

const urlOrEmpty = z
  .string()
  .trim()
  .refine((v) => v === "" || z.url().safeParse(v).success, "Invalid URL")
  .transform((v) => (v === "" ? null : v))
  .nullable()
  .optional();

export const profileSchema = z.object({
  body: z.object({
    name: z.string().trim().min(2).max(150),
    motto: nullableText(200),
    logoUrl: urlOrEmpty,
    address: nullableText(300),
    city: nullableText(100),
    country: nullableText(100),
    phone: nullableText(30),
    email: emailOrEmpty,
    website: urlOrEmpty,
    establishedYear: z.number().int().min(1800).max(2100).nullable().optional(),
    workingDays: z.array(z.number().int().min(0).max(6)).min(1).max(7),
  }),
});

export type ProfileInput = z.infer<typeof profileSchema>["body"];

const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use HH:mm format");

export const periodSchemas = crudSchemas({
  name: z.string().trim().min(1).max(50),
  startTime: time,
  endTime: time,
  isBreak: z.boolean().optional(),
  sortOrder: z.number().int().min(0).max(100).optional(),
});

export const roomSchemas = crudSchemas(
  {
    name: z.string().trim().min(1).max(100),
    building: nullableText(100),
    type: z.enum(RoomType).optional(),
    capacity: z.number().int().min(1).max(5000).optional(),
  },
  { type: z.enum(RoomType).optional() }
);

export const gradeSchemas = crudSchemas({
  grade: z.string().trim().min(1).max(5),
  minMarks: z.number().int().min(0).max(100),
  maxMarks: z.number().int().min(0).max(100),
  gradePoint: z.number().min(0).max(10),
  remark: nullableText(100),
});