import type { Request, Response } from "express";
import { getActor } from "../../utils/requestMeta.js";
import { sendSuccess } from "../../utils/response.js";
import { createCrudController } from "../common/crud.controller.js";
import { ClassService, ClassSubjectService, SectionService } from "./structure.service.js";

export const ClassController = createCrudController(ClassService, "Class");
export const SectionController = createCrudController(SectionService, "Section");

export const ClassSubjectController = {
  async list(req: Request, res: Response) {
    sendSuccess(res, await ClassSubjectService.list(req.params.id as string), "Class subjects fetched");
  },
  async replace(req: Request, res: Response) {
    const data = await ClassSubjectService.replace(req.params.id as string, req.body.items, getActor(req));
    sendSuccess(res, data, "Class subjects updated");
  },
};