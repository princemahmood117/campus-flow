import type { Request, Response } from "express";
import { getActor } from "../../utils/requestMeta.js";
import { sendSuccess } from "../../utils/response.js";
import { createCrudController } from "../common/crud.controller.js";
import { AcademicYearService, HolidayService, SessionService } from "./academic.service.js";

export const AcademicYearController = {
  ...createCrudController(AcademicYearService, "Academic year"),

  async setCurrent(req: Request, res: Response) {
    const year = await AcademicYearService.setCurrent(req.params.id as string, getActor(req));
    sendSuccess(res, year, "Current academic year updated");
  },
};

export const SessionController = createCrudController(SessionService, "Session");
export const HolidayController = createCrudController(HolidayService, "Holiday");