import { Router } from "express";
import { PERMISSIONS } from "../../config/permissions.js";
import { authenticate, authorize } from "../../middlewares/auth.js";
import { validate } from "../../middlewares/validate.js";
import { mountCrud } from "../common/crud.routes.js";
import { GradeController, PeriodController, RoomController, SchoolProfileController } from "./school.controller.js";
import { gradeSchemas, periodSchemas, profileSchema, roomSchemas } from "./school.validation.js";

const router = Router();

router.use(authenticate);

router.get("/profile", authorize(PERMISSIONS.SCHOOL_READ), SchoolProfileController.get);
router.put("/profile", authorize(PERMISSIONS.SCHOOL_MANAGE), validate(profileSchema), SchoolProfileController.update);

mountCrud(router, "/periods", PeriodController, periodSchemas);
mountCrud(router, "/rooms", RoomController, roomSchemas);
mountCrud(router, "/grades", GradeController, gradeSchemas);

export default router;