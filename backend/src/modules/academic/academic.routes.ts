import { Router } from "express";
import { PERMISSIONS } from "../../config/permissions.js";
import { authenticate, authorize } from "../../middlewares/auth.js";
import { validate } from "../../middlewares/validate.js";
import { mountCrud } from "../common/crud.routes.js";
import { AcademicYearController, HolidayController, SessionController } from "./academic.controller.js";
import { holidaySchemas, sessionSchemas, setCurrentSchema, yearSchemas } from "./academic.validation.js";

const router = Router();

router.use(authenticate);

router.post(
  "/years/:id/set-current",
  authorize(PERMISSIONS.SCHOOL_MANAGE),
  validate(setCurrentSchema),
  AcademicYearController.setCurrent
);

mountCrud(router, "/years", AcademicYearController, yearSchemas);
mountCrud(router, "/sessions", SessionController, sessionSchemas);
mountCrud(router, "/holidays", HolidayController, holidaySchemas);

export default router;