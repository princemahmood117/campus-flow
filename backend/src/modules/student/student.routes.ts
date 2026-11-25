import { Router } from "express";
import { PERMISSIONS } from "../../config/permissions.js";
import { authenticate, authorize } from "../../middlewares/auth.js";
import { validate } from "../../middlewares/validate.js";
import { accountSchema, idParamSchema, statusSchema } from "../../utils/common-schemas.js";
import { StudentController } from "./student.controller.js";
import {
  createStudentSchema,
  graduateSchema,
  guardianAccountSchema,
  leaveSchema,
  listStudentsSchema,
  promoteSchema,
  transferSchema,
  updateStudentSchema,
} from "./student.validation.js";



const router = Router();
const { STUDENTS_READ, STUDENTS_MANAGE, RECORDS_DELETE } = PERMISSIONS;

router.use(authenticate);

router.get("/", authorize(STUDENTS_READ), validate(listStudentsSchema), StudentController.list);


router.post("/", authorize(STUDENTS_MANAGE), validate(createStudentSchema), StudentController.create);

// Static paths first
router.post("/promote", authorize(STUDENTS_MANAGE), validate(promoteSchema), StudentController.promote);


router.post("/graduate", authorize(STUDENTS_MANAGE), validate(graduateSchema), StudentController.graduate);


router.post(
  "/guardians/:guardianId/account",
  authorize(STUDENTS_MANAGE),
  validate(guardianAccountSchema),
  StudentController.createGuardianAccount
);


router.get("/:id", authorize(STUDENTS_READ), validate(idParamSchema), StudentController.getById);


router.patch("/:id", authorize(STUDENTS_MANAGE), validate(updateStudentSchema), StudentController.update);


router.delete("/:id", authorize(RECORDS_DELETE), validate(idParamSchema), StudentController.remove);


router.post("/:id/transfer", authorize(STUDENTS_MANAGE), validate(transferSchema), StudentController.transfer);


router.post("/:id/leave", authorize(STUDENTS_MANAGE), validate(leaveSchema), StudentController.leave);


router.patch("/:id/status", authorize(STUDENTS_MANAGE), validate(statusSchema), StudentController.setStatus);


router.post("/:id/account", authorize(STUDENTS_MANAGE), validate(accountSchema), StudentController.createAccount);

export default router;