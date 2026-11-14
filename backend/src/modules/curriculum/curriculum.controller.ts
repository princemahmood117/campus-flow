import { createCrudController } from "../common/crud.controller.js";
import { DepartmentService, SubjectService } from "./curriculum.service.js";

export const DepartmentController = createCrudController(DepartmentService, "Department");
export const SubjectController = createCrudController(SubjectService, "Subject");