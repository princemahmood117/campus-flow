import { z } from "zod";
import { HolidayType } from "../../generated/prisma/client.js";
import { crudSchemas, dateField, idParamSchema, nullableText } from "../../utils/common-schemas.js";

export const yearSchemas = crudSchemas({
  name: z.string().trim().min(1).max(50),
  startDate: dateField,
  endDate: dateField,
});

export const sessionSchemas = crudSchemas(
  {
    name: z.string().trim().min(1).max(50),
    academicYearId: z.string().min(1),
    startDate: dateField,
    endDate: dateField,
  },
  { academicYearId: z.string().optional() }
);

export const holidaySchemas = crudSchemas(
  {
    title: z.string().trim().min(1).max(150),
    startDate: dateField,
    endDate: dateField,
    type: z.enum(HolidayType).optional(),
    description: nullableText(500),
  },
  { type: z.enum(HolidayType).optional() }
);

export const setCurrentSchema = idParamSchema;