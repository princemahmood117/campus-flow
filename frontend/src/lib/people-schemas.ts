
import { z } from "zod";

const required = (label: string) => z.string().trim().min(1, `${label} is required`);
const optionalText = z.string().trim().optional();
const phone = z.string().trim().min(6, "Phone is required (at least 6 digits)").max(20, "Too long");

const optionalEmail = z
  .string()
  .trim()
  .optional()
  .refine((v) => !v || z.email().safeParse(v).success, "Enter a valid email address");

const optionalUrl = z
  .string()
  .trim()
  .optional()
  .refine((v) => !v || z.url().safeParse(v).success, "Enter a valid URL");

const wholeNumber = (min: number, max: number) =>
  z.number({ error: "Enter a number" }).int("Whole numbers only").min(min, `Minimum ${min}`).max(max, `Maximum ${max}`);

export const PASSWORD_RE = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,72}$/;
export const PASSWORD_HINT = "At least 8 characters with an uppercase letter, a lowercase letter and a number";

// Blank means "no login account"
const optionalPassword = z.string().optional().refine((v) => !v || PASSWORD_RE.test(v), PASSWORD_HINT);

export const guardianSchema = z.object({
  id: z.string().optional(),
  relation: required("Relation"),
  firstName: required("First name"),
  lastName: required("Last name"),
  phone,
  email: optionalEmail,
  occupation: optionalText,
  address: optionalText,
  isPrimary: z.boolean(),
});

export const studentCreateSchema = z.object({
  firstName: required("First name"),
  lastName: required("Last name"),
  dateOfBirth: required("Date of birth"),
  gender: required("Gender"),
  bloodGroup: optionalText,
  address: optionalText,
  phone: optionalText,
  email: optionalEmail,
  photoUrl: optionalUrl,
  admissionDate: required("Admission date"),
  departmentId: required("Department"),
  classId: required("Class"),
  sectionId: required("Section"),
  rollNumber: wholeNumber(1, 9999).optional(),
  guardians: z.array(guardianSchema).min(1, "Add at least one guardian").max(4),
  password: optionalPassword,
});

// Class, section and roll are changed with "Transfer", not by editing
export const studentEditSchema = studentCreateSchema.omit({
  classId: true,
  sectionId: true,
  rollNumber: true,
  password: true,
});

export type StudentFormValues = z.infer<typeof studentCreateSchema>;

export const teacherSchema = z.object({
  firstName: required("First name"),
  lastName: required("Last name"),
  gender: required("Gender"),
  dateOfBirth: optionalText,
  phone,
  email: optionalEmail,
  joiningDate: required("Joining date"),
  departmentId: optionalText,
  qualification: optionalText,
  specialization: optionalText,
  basicSalary: z.number({ error: "Enter a number" }).min(0, "Cannot be negative").optional(),
  photoUrl: optionalUrl,
  address: optionalText,
  password: optionalPassword,
});

export const staffSchema = z.object({
  designation: required("Designation"),
  firstName: required("First name"),
  lastName: required("Last name"),
  gender: required("Gender"),
  dateOfBirth: optionalText,
  phone,
  email: optionalEmail,
  joiningDate: required("Joining date"),
  departmentId: optionalText,
  basicSalary: z.number({ error: "Enter a number" }).min(0, "Cannot be negative").optional(),
  photoUrl: optionalUrl,
  address: optionalText,
  password: optionalPassword,
});

