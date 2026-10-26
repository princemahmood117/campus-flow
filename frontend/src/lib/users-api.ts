import { apiRequest } from "./api";
import type { Role, User } from "@/store/auth-store";

export interface ListUsersParams {
  page?: number;
  limit?: number;
  search?: string;
  role?: Role;
  isActive?: boolean;
}

export const usersApi = {
  list: (params: ListUsersParams) => apiRequest<User[]>("/users", { query: params }),

  setStatus: (id: string, isActive: boolean) =>
    apiRequest<User>(`/users/${id}/status`, { method: "PATCH", body: { isActive } }),

  updateProfile: (body: {
    firstName?: string;
    lastName?: string;
    phone?: string | null;
    avatarUrl?: string | null;
  }) => apiRequest<User>("/users/profile", { method: "PATCH", body }),
};