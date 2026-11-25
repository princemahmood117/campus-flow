import { Router } from "express";
import { PERMISSIONS } from "../../config/permissions.js";
import { authenticate, authorize } from "../../middlewares/auth.js";
import { validate } from "../../middlewares/validate.js";
import { accountSchema, idParamSchema, statusSchema } from "../../utils/common-schemas.js";
import { TeacherController } from "./teacher.controller.js";
import {
  assignmentsSchema,
  createTeacherSchema,
  listTeachersSchema,
  updateTeacherSchema,
} from "./teacher.validation.js";


const router = Router();

const { TEACHERS_READ, TEACHERS_MANAGE, RECORDS_DELETE } = PERMISSIONS;

router.use(authenticate);

router.get("/", authorize(TEACHERS_READ), validate(listTeachersSchema), TeacherController.list);

router.post("/", authorize(TEACHERS_MANAGE), validate(createTeacherSchema), TeacherController.create);

router.get("/:id", authorize(TEACHERS_READ), validate(idParamSchema), TeacherController.getById);

router.patch("/:id", authorize(TEACHERS_MANAGE), validate(updateTeacherSchema), TeacherController.update);

router.delete("/:id", authorize(RECORDS_DELETE), validate(idParamSchema), TeacherController.remove);

router.patch("/:id/status", authorize(TEACHERS_MANAGE), validate(statusSchema), TeacherController.setStatus);

router.post("/:id/account", authorize(TEACHERS_MANAGE), validate(accountSchema), TeacherController.createAccount);

router.put("/:id/assignments", authorize(TEACHERS_MANAGE), validate(assignmentsSchema), TeacherController.replaceAssignments);

export default router;