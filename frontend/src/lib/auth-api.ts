import { apiRequest } from "./api";
import type { User } from "@/store/auth-store";

export const authApi = {
  login: (body: { email: string; password: string }) =>
    apiRequest<{ user: User; accessToken: string }>("/auth/login", { method: "POST", body, auth: false }),

  register: (body: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    phone?: string;
    role: "STUDENT" | "PARENT";
  }) => apiRequest<User>("/auth/register", { method: "POST", body, auth: false }),

  logout: () => apiRequest<null>("/auth/logout", { method: "POST", auth: false }),

  forgotPassword: (email: string) =>
    apiRequest<null>("/auth/forgot-password", { method: "POST", body: { email }, auth: false }),

  resetPassword: (body: { token: string; password: string }) =>
    apiRequest<null>("/auth/reset-password", { method: "POST", body, auth: false }),

  changePassword: (body: { currentPassword: string; newPassword: string }) =>
    apiRequest<null>("/auth/change-password", { method: "POST", body }),

  me: () => apiRequest<User>("/auth/me"),
};