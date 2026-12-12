import { z } from "zod";
import { BloodGroup, Gender, GuardianRelation, StudentStatus } from "../../generated/prisma/client.js";
import {
  dateField,
  idParam,
  listQuery,
  nullableText,
  optionalEmail,
  optionalUrl,
  passwordField,
} from "../../utils/common-schemas.js";

const name = z.string().trim().min(1).max(50);

const guardianItem = z.object({
  id: z.string().min(1).optional(), // existing guardian being edited
  relation: z.enum(GuardianRelation),
  firstName: name,
  lastName: name,
  phone: z.string().trim().min(6).max(20),
  email: optionalEmail,
  occupation: nullableText(100),
  address: nullableText(300),
  isPrimary: z.boolean().optional(),
});

const studentShape = {
  firstName: name,
  lastName: name,
  dateOfBirth: dateField,
  gender: z.enum(Gender),
  bloodGroup: z.enum(BloodGroup).nullable().optional(),
  address: nullableText(300),
  phone: nullableText(20),
  email: optionalEmail,
  photoUrl: optionalUrl,
  admissionDate: dateField,
  departmentId: z.string().min(1, "Department is required"),
};


const guardians = z.array(guardianItem).min(1, "At least one guardian is required").max(4);
const studentIds = z.array(z.string().min(1)).min(1).max(300);
const nonEmpty = (v: object) => Object.keys(v).length > 0;


// export const listStudentsSchema = z.object({
//   query: listQuery.extend({
//     classId: z.string().optional(),
//     sectionId: z.string().optional(),
//     status: z.enum(StudentStatus).optional(),
//     academicYearId: z.string().optional(),
//   }),
// });


export const listStudentsSchema = z.object({
  query: listQuery.extend({
    classId: z.string().optional(),
    sectionId: z.string().optional(),
    sectionName: z.string().trim().optional(), // e.g. "A", matches that section in every class
    departmentId: z.string().optional(),
    status: z.enum(StudentStatus).optional(),
    academicYearId: z.string().optional(),
  }),
});


export const createStudentSchema = z.object({
  body: z.object({
    ...studentShape,
    classId: z.string().min(1),
    sectionId: z.string().min(1),
    rollNumber: z.number().int().min(1).max(9999).optional(),
    guardians,
    account: z.object({ password: passwordField }).optional(),
  }),
});

export const updateStudentSchema = z.object({
  params: idParam,
  body: z
    .object({ ...studentShape, guardians })
    .partial()
    .refine(nonEmpty, "Provide at least one field"),
});

export const transferSchema = z.object({
  params: idParam,
  body: z.object({
    classId: z.string().min(1),
    sectionId: z.string().min(1),
    rollNumber: z.number().int().min(1).max(9999).optional(),
    note: nullableText(300),
  }),
});

export const leaveSchema = z.object({ params: idParam, body: z.object({ reason: nullableText(300) }) });

export const promoteSchema = z.object({
  body: z.object({
    studentIds,
    toClassId: z.string().min(1),
    toSectionId: z.string().min(1),
    academicYearId: z.string().min(1),
  }),
});

export const graduateSchema = z.object({ body: z.object({ studentIds, note: nullableText(300) }) });

export const guardianAccountSchema = z.object({
  params: z.object({ guardianId: z.string().min(1) }),
  body: z.object({ password: passwordField }),
});



export type ListStudentsQuery = z.infer<typeof listStudentsSchema>["query"];

export type CreateStudentInput = z.infer<typeof createStudentSchema>["body"];

export type UpdateStudentInput = z.infer<typeof updateStudentSchema>["body"];

export type GuardianItem = z.infer<typeof guardianItem>;

export type TransferInput = z.infer<typeof transferSchema>["body"];

export type PromoteInput = z.infer<typeof promoteSchema>["body"];

export type GraduateInput = z.infer<typeof graduateSchema>["body"];