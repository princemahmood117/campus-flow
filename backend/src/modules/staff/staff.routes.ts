import { Router } from "express";
import { PERMISSIONS } from "../../config/permissions.js";
import { authenticate, authorize } from "../../middlewares/auth.js";
import { validate } from "../../middlewares/validate.js";
import { accountSchema, idParamSchema, statusSchema } from "../../utils/common-schemas.js";
import { StaffController } from "./staff.controller.js";
import { createStaffSchema, listStaffSchema, updateStaffSchema } from "./staff.validation.js";

const router = Router();
const { STAFF_READ, STAFF_MANAGE, RECORDS_DELETE } = PERMISSIONS;

router.use(authenticate);

router.get("/", authorize(STAFF_READ), validate(listStaffSchema), StaffController.list);


router.post("/", authorize(STAFF_MANAGE), validate(createStaffSchema), StaffController.create);


router.get("/:id", authorize(STAFF_READ), validate(idParamSchema), StaffController.getById);


router.patch("/:id", authorize(STAFF_MANAGE), validate(updateStaffSchema), StaffController.update);


router.delete("/:id", authorize(RECORDS_DELETE), validate(idParamSchema), StaffController.remove);


router.patch("/:id/status", authorize(STAFF_MANAGE), validate(statusSchema), StaffController.setStatus);


router.post("/:id/account", authorize(STAFF_MANAGE), validate(accountSchema), StaffController.createAccount);


export default router;