import { z } from "zod";

const email = z.string().trim().toLowerCase().pipe(z.email("Invalid email address"));

const password = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(72, "Password must be at most 72 characters")
  .regex(/[a-z]/, "Password needs a lowercase letter")
  .regex(/[A-Z]/, "Password needs an uppercase letter")
  .regex(/[0-9]/, "Password needs a number");

const name = z.string().trim().min(1, "Required").max(50);

export const registerSchema = z.object({
  body: z.object({
    email,
    password,
    firstName: name,
    lastName: name,
    phone: z.string().trim().min(6).max(20).optional(),
    // Public registration is limited to these roles
    role: z.enum(["STUDENT", "PARENT"]),
  }),
});

export const loginSchema = z.object({
  body: z.object({ email, password: z.string().min(1, "Password is required") }),
});

export const forgotPasswordSchema = z.object({ body: z.object({ email }) });

export const resetPasswordSchema = z.object({
  body: z.object({ token: z.string().min(10), password }),
});

export const changePasswordSchema = z.object({
  body: z.object({ currentPassword: z.string().min(1), newPassword: password }),
});

export type RegisterInput = z.infer<typeof registerSchema>["body"];