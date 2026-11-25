import { z } from "zod";

const required = (label: string) => z.string().trim().min(1, `${label} is required`);
const optionalText = z.string().trim().optional();
const int = (min: number, max: number) =>
  z.number({ error: "Enter a number" }).int("Whole numbers only").min(min, `Minimum ${min}`).max(max, `Maximum ${max}`);

const dateRange = <T extends { startDate: string; endDate: string }>(d: T) => d.endDate >= d.startDate;
const rangeError = { message: "End date must not be before the start date", path: ["endDate"] };

export const yearSchema = z
  .object({ name: required("Name"), startDate: required("Start date"), endDate: required("End date") })
  .refine(dateRange, rangeError);

export const sessionSchema = z
  .object({
    name: required("Name"),
    academicYearId: required("Academic year"),
    startDate: required("Start date"),
    endDate: required("End date"),
  })
  .refine(dateRange, rangeError);

export const holidaySchema = z
  .object({
    title: required("Title"),
    type: required("Type"),
    startDate: required("Start date"),
    endDate: required("End date"),
    description: optionalText,
  })
  .refine(dateRange, rangeError);

export const departmentSchema = z.object({ name: required("Name"), description: optionalText });

export const subjectSchema = z.object({
  name: required("Name"),
  code: required("Code"),
  type: required("Type"),
  departmentId: optionalText,
  description: optionalText,
});

export const classSchema = z.object({
  name: required("Name"),
  level: int(0, 30),
  description: optionalText,
});

export const sectionSchema = z.object({
  name: required("Name"),
  classId: required("Class"),
  capacity: int(1, 500).optional(),
  roomId: optionalText,
  classTeacherId: optionalText,
});

export const roomSchema = z.object({
  name: required("Name"),
  building: optionalText,
  type: required("Type"),
  capacity: int(1, 5000).optional(),
});

const timeField = (label: string) => z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, `${label} is required`);

export const periodSchema = z
  .object({
    name: required("Name"),
    startTime: timeField("Start time"),
    endTime: timeField("End time"),
    sortOrder: int(0, 100).optional(),
    isBreak: z.boolean().optional(),
  })
  .refine((d) => d.endTime > d.startTime, { message: "End time must be after start time", path: ["endTime"] });

export const gradeSchema = z
  .object({
    grade: required("Grade"),
    minMarks: int(0, 100),
    maxMarks: int(0, 100),
    gradePoint: z.number({ error: "Enter a number" }).min(0).max(10),
    remark: optionalText,
  })
  .refine((d) => d.maxMarks >= d.minMarks, { message: "Max must be at least min", path: ["maxMarks"] });

export const schoolProfileSchema = z.object({
  name: z.string().trim().min(2, "School name is required").max(150),
  motto: optionalText,
  logoUrl: z.union([z.literal(""), z.url("Enter a valid URL")]).optional(),
  address: optionalText,
  city: optionalText,
  country: optionalText,
  phone: optionalText,
  email: z.union([z.literal(""), z.email("Enter a valid email")]).optional(),
  website: z.union([z.literal(""), z.url("Enter a valid URL")]).optional(),
  establishedYear: int(1800, 2100).optional(),
});

export type SchoolProfileFormValues = z.infer<typeof schoolProfileSchema>;