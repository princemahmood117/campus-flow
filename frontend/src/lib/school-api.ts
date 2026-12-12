
import { apiRequest, type ApiResponse } from "./api";
import type {
  AcademicSession,
  AcademicYear,
  ClassSubject,
  Department,
  Grade,
  Holiday,
  Period,
  Room,
  SchoolClass,
  SchoolProfile,
  Section,
  Subject,
} from "@/types/school";

export interface CrudApi<T> {
  list(params?: object): Promise<ApiResponse<T[]>>;
  create(body: object): Promise<ApiResponse<T>>;
  update(id: string, body: object): Promise<ApiResponse<T>>;
  remove(id: string): Promise<ApiResponse<null>>;
}

export function makeCrudApi<T>(base: string): CrudApi<T> {
  return {
    list: (params = {}) => apiRequest<T[]>(base, { query: params }),
    create: (body) => apiRequest<T>(base, { method: "POST", body }),
    update: (id, body) => apiRequest<T>(`${base}/${id}`, { method: "PATCH", body }),
    remove: (id) => apiRequest<null>(`${base}/${id}`, { method: "DELETE" }),
  };
}

export const yearsApi = {
  ...makeCrudApi<AcademicYear>("/academic/years"),
  setCurrent: (id: string) => apiRequest<AcademicYear>(`/academic/years/${id}/set-current`, { method: "POST" }),
};
export const sessionsApi = makeCrudApi<AcademicSession>("/academic/sessions");
export const holidaysApi = makeCrudApi<Holiday>("/academic/holidays");
export const departmentsApi = makeCrudApi<Department>("/curriculum/departments");
export const subjectsApi = makeCrudApi<Subject>("/curriculum/subjects");
export const classesApi = makeCrudApi<SchoolClass>("/structure/classes");
export const sectionsApi = makeCrudApi<Section>("/structure/sections");
export const roomsApi = makeCrudApi<Room>("/school/rooms");
export const periodsApi = makeCrudApi<Period>("/school/periods");
export const gradesApi = makeCrudApi<Grade>("/school/grades");

export const classSubjectsApi = {
  get: (classId: string) => apiRequest<ClassSubject[]>(`/structure/classes/${classId}/subjects`),
  replace: (
    classId: string,
    items: { subjectId: string; fullMarks: number; passMarks: number; isOptional: boolean }[]
  ) => apiRequest<ClassSubject[]>(`/structure/classes/${classId}/subjects`, { method: "PUT", body: { items } }),
};

export const schoolApi = {
  getProfile: () => apiRequest<SchoolProfile>("/school/profile"),
  updateProfile: (body: object) => apiRequest<SchoolProfile>("/school/profile", { method: "PUT", body }),
};