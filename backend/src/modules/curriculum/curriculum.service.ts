import { prisma } from "../../config/prisma.js";
import { createCrudService, type Delegate } from "../common/crud.service.js";

export const DepartmentService = createCrudService({
  entity: "Department",
  delegate: prisma.department as unknown as Delegate,
  searchFields: ["name"],
  orderBy: { name: "asc" },
  include: { _count: { select: { subjects: true } } },
});

export const SubjectService = createCrudService({
  entity: "Subject",
  delegate: prisma.subject as unknown as Delegate,
  searchFields: ["name", "code"],
  filterFields: ["departmentId", "type"],
  orderBy: { name: "asc" },
  include: { department: { select: { id: true, name: true } } },
});