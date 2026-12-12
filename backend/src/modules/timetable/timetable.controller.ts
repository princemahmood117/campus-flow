import type { Request, Response } from "express";
import { getActor } from "../../utils/requestMeta.js";
import { sendSuccess } from "../../utils/response.js";
import { TimetableService } from "./timetable.service.js";

export const TimetableController = {

    
  async getBySection(req: Request, res: Response) {
    sendSuccess(res, await TimetableService.getBySection(req.query.sectionId as string), "Timetable fetched");
  },


  async getMine(req: Request, res: Response) {
    sendSuccess(res, await TimetableService.getMine(req.user!.id, req.user!.role), "Timetable fetched");
  },


  async saveSlot(req: Request, res: Response) {
    sendSuccess(res, await TimetableService.saveSlot(req.body, getActor(req)), "Period saved");
  },


  async remove(req: Request, res: Response) {
    await TimetableService.remove(req.params.id as string, getActor(req));
    sendSuccess(res, null, "Period cleared");
  },
};