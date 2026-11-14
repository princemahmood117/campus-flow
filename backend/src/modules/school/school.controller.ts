import type { Request, Response } from "express";
import { getActor } from "../../utils/requestMeta.js";
import { sendSuccess } from "../../utils/response.js";
import { createCrudController } from "../common/crud.controller.js";
import { GradeService, PeriodService, RoomService, SchoolProfileService } from "./school.service.js";

export const SchoolProfileController = {
  async get(_req: Request, res: Response) {
    sendSuccess(res, await SchoolProfileService.get(), "School profile fetched");
  },
  async update(req: Request, res: Response) {
    sendSuccess(res, await SchoolProfileService.update(req.body, getActor(req)), "School profile updated");
  },
};

export const PeriodController = createCrudController(PeriodService, "Period");
export const RoomController = createCrudController(RoomService, "Room");
export const GradeController = createCrudController(GradeService, "Grade");