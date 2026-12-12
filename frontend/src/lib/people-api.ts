import { apiRequest } from "./api";
import { makeCrudApi } from "./school-api";
import type { Staff, Student, StudentDetail, Teacher, TeacherDetail } from "@/types/people";

// export interface ListStudentsParams {
//   page?: number;
//   limit?: number;
//   search?: string;
//   classId?: string;
//   sectionId?: string;
//   status?: string;
// }

export interface ListStudentsParams {
  page?: number;
  limit?: number;
  search?: string;
  classId?: string;
  sectionId?: string;
  sectionName?: string;
  departmentId?: string;
  status?: string;
}


export const studentsApi = {
  list: (params: ListStudentsParams) => apiRequest<Student[]>("/students", { query: params }),
  get: (id: string) => apiRequest<StudentDetail>(`/students/${id}`),
  create: (body: object) => apiRequest<StudentDetail>("/students", { method: "POST", body }),
  update: (id: string, body: object) => apiRequest<StudentDetail>(`/students/${id}`, { method: "PATCH", body }),
  remove: (id: string) => apiRequest<null>(`/students/${id}`, { method: "DELETE" }),
  transfer: (id: string, body: { classId: string; sectionId: string; rollNumber?: number; note?: string }) =>
    apiRequest<StudentDetail>(`/students/${id}/transfer`, { method: "POST", body }),
  leave: (id: string, reason?: string) =>
    apiRequest<StudentDetail>(`/students/${id}/leave`, { method: "POST", body: { reason } }),
  setStatus: (id: string, isActive: boolean) =>
    apiRequest<StudentDetail>(`/students/${id}/status`, { method: "PATCH", body: { isActive } }),
  promote: (body: { studentIds: string[]; toClassId: string; toSectionId: string; academicYearId: string }) =>
    apiRequest<{ count: number }>("/students/promote", { method: "POST", body }),
  graduate: (body: { studentIds: string[]; note?: string }) =>
    apiRequest<{ count: number }>("/students/graduate", { method: "POST", body }),
  createAccount: (id: string, password: string) =>
    apiRequest<StudentDetail>(`/students/${id}/account`, { method: "POST", body: { password } }),
  createGuardianAccount: (guardianId: string, password: string) =>
    apiRequest<null>(`/students/guardians/${guardianId}/account`, { method: "POST", body: { password } }),
};

export const teachersApi = {
  ...makeCrudApi<Teacher>("/teachers"),
  get: (id: string) => apiRequest<TeacherDetail>(`/teachers/${id}`),
  setStatus: (id: string, isActive: boolean) =>
    apiRequest<TeacherDetail>(`/teachers/${id}/status`, { method: "PATCH", body: { isActive } }),
  createAccount: (id: string, password: string) =>
    apiRequest<TeacherDetail>(`/teachers/${id}/account`, { method: "POST", body: { password } }),
  replaceAssignments: (id: string, items: { sectionId: string; subjectId: string }[]) =>
    apiRequest<TeacherDetail>(`/teachers/${id}/assignments`, { method: "PUT", body: { items } }),
};

export const staffApi = {
  ...makeCrudApi<Staff>("/staff"),
  setStatus: (id: string, isActive: boolean) =>
    apiRequest<Staff>(`/staff/${id}/status`, { method: "PATCH", body: { isActive } }),
  createAccount: (id: string, password: string) =>
    apiRequest<Staff>(`/staff/${id}/account`, { method: "POST", body: { password } }),
};