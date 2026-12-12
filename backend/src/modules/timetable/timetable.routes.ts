import { Router } from "express";
import { PERMISSIONS } from "../../config/permissions.js";
import { authenticate, authorize } from "../../middlewares/auth.js";
import { validate } from "../../middlewares/validate.js";
import { idParamSchema } from "../../utils/common-schemas.js";
import { TimetableController } from "./timetable.controller.js";
import { saveSlotSchema, sectionTimetableSchema } from "./timetable.validation.js";

const router = Router();

const { TIMETABLE_READ, TIMETABLE_MANAGE } = PERMISSIONS;

router.use(authenticate);

router.get("/me", authorize(TIMETABLE_READ), TimetableController.getMine);

router.get("/", authorize(TIMETABLE_MANAGE), validate(sectionTimetableSchema), TimetableController.getBySection);

router.put("/slot", authorize(TIMETABLE_MANAGE), validate(saveSlotSchema), TimetableController.saveSlot);

router.delete("/:id", authorize(TIMETABLE_MANAGE), validate(idParamSchema), TimetableController.remove);


export default router;