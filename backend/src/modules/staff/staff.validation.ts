import { z } from "zod";
import { Gender, StaffDesignation } from "../../generated/prisma/client.js";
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

const staffShape = {
  designation: z.enum(StaffDesignation),
  firstName: z.string().trim().min(1).max(50),
  lastName: z.string().trim().min(1).max(50),
  gender: z.enum(Gender),
  dateOfBirth: nullableDate,
  email: optionalEmail,
  phone: z.string().trim().min(6).max(20),
  address: nullableText(300),
  joiningDate: dateField,
  departmentId: z.string().min(1).nullable().optional(),
  basicSalary: z.number().min(0).max(100_000_000).nullable().optional(),
  photoUrl: optionalUrl,
};

export const listStaffSchema = z.object({
  query: listQuery.extend({
    designation: z.enum(StaffDesignation).optional(),
    departmentId: z.string().optional(),
    isActive: isActiveQuery,
  }),
});

export const createStaffSchema = z.object({
  body: z.object({ ...staffShape, account: z.object({ password: passwordField }).optional() }),
});

export const updateStaffSchema = z.object({
  params: idParam,
  body: z
    .object(staffShape)
    .partial()
    .refine((v) => Object.keys(v).length > 0, "Provide at least one field"),
});

export type ListStaffQuery = z.infer<typeof listStaffSchema>["query"];

export type CreateStaffInput = z.infer<typeof createStaffSchema>["body"];

export type UpdateStaffInput = z.infer<typeof updateStaffSchema>["body"];