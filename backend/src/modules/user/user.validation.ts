import { z } from "zod";
import { Role } from "../../generated/prisma/client.js";

const email = z.string().trim().toLowerCase().pipe(z.email("Invalid email address"));
const name = z.string().trim().min(1).max(50);
const password = z
  .string()
  .min(8)
  .max(72)
  .regex(/[a-z]/, "Needs a lowercase letter")
  .regex(/[A-Z]/, "Needs an uppercase letter")
  .regex(/[0-9]/, "Needs a number");

export const listUsersSchema = z.object({
  query: z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(10),
    search: z.string().trim().optional(),
    role: z.enum(Role).optional(),
    isActive: z
      .enum(["true", "false"])
      .optional()
      .transform((v) => (v === undefined ? undefined : v === "true")),
  }),
});

export const idParamSchema = z.object({ params: z.object({ id: z.string().min(1) }) });

export const createUserSchema = z.object({
  body: z.object({
    email,
    password,
    firstName: name,
    lastName: name,
    phone: z.string().trim().min(6).max(20).optional(),
    role: z.enum(Role),
  }),
});

export const updateUserSchema = z.object({
  params: z.object({ id: z.string().min(1) }),
  body: z
    .object({
      firstName: name,
      lastName: name,
      phone: z.string().trim().min(6).max(20).nullable(),
      role: z.enum(Role),
    })
    .partial()
    .refine((v) => Object.keys(v).length > 0, "Provide at least one field"),
});

export const setStatusSchema = z.object({
  params: z.object({ id: z.string().min(1) }),
  body: z.object({ isActive: z.boolean() }),
});

export const updateProfileSchema = z.object({
  body: z
    .object({
      firstName: name,
      lastName: name,
      phone: z.string().trim().min(6).max(20).nullable(),
      avatarUrl: z.url().nullable(),
    })
    .partial()
    .refine((v) => Object.keys(v).length > 0, "Provide at least one field"),
});

export type ListUsersQuery = z.infer<typeof listUsersSchema>["query"];
export type CreateUserInput = z.infer<typeof createUserSchema>["body"];
export type UpdateUserInput = z.infer<typeof updateUserSchema>["body"];
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>["body"];