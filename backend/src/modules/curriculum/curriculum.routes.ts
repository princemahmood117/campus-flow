import { Router } from "express";
import { authenticate } from "../../middlewares/auth.js";
import { mountCrud } from "../common/crud.routes.js";
import { DepartmentController, SubjectController } from "./curriculum.controller.js";
import { departmentSchemas, subjectSchemas } from "./curriculum.validation.js";

const router = Router();

router.use(authenticate);

mountCrud(router, "/departments", DepartmentController, departmentSchemas);
mountCrud(router, "/subjects", SubjectController, subjectSchemas);

export default router;