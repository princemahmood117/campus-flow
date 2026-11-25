import { z } from "zod";
import { Gender } from "../../generated/prisma/client.js";
import {
  dateField,
  idParam,
  isActiveQuery,
  listQuery,
  nullableDate,
  nullableText,
  optionalEmail,
  optionalUrl,
  passwordField,
} from "../../utils/common-schemas.js";

const teacherShape = {
  firstName: z.string().trim().min(1).max(50),
  lastName: z.string().trim().min(1).max(50),
  gender: z.enum(Gender),
  dateOfBirth: nullableDate,
  email: optionalEmail,
  phone: z.string().trim().min(6).max(20),
  address: nullableText(300),
  qualification: nullableText(200),
  specialization: nullableText(200),
  joiningDate: dateField,
  departmentId: z.string().min(1).nullable().optional(),
  basicSalary: z.number().min(0).max(100_000_000).nullable().optional(),
  photoUrl: optionalUrl,
};

export const listTeachersSchema = z.object({
  query: listQuery.extend({ departmentId: z.string().optional(), isActive: isActiveQuery }),
});

export const createTeacherSchema = z.object({
  body: z.object({ ...teacherShape, account: z.object({ password: passwordField }).optional() }),
});

export const updateTeacherSchema = z.object({
  params: idParam,
  body: z
    .object(teacherShape)
    .partial()
    .refine((v) => Object.keys(v).length > 0, "Provide at least one field"),
});

export const assignmentsSchema = z.object({
  params: idParam,
  body: z.object({
    items: z
      .array(z.object({ sectionId: z.string().min(1), subjectId: z.string().min(1) }))
      .max(100),
  }),
});



export type ListTeachersQuery = z.infer<typeof listTeachersSchema>["query"];

export type CreateTeacherInput = z.infer<typeof createTeacherSchema>["body"];

export type UpdateTeacherInput = z.infer<typeof updateTeacherSchema>["body"];

export type AssignmentItem = z.infer<typeof assignmentsSchema>["body"]["items"][number];