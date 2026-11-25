import type { Request, Response } from "express";
import { getActor } from "../../utils/requestMeta.js";
import { sendSuccess } from "../../utils/response.js";
import { TeacherService } from "./teacher.service.js";
import type { ListTeachersQuery } from "./teacher.validation.js";

const id = (req: Request) => req.params.id as string;

export const TeacherController = {
  async list(req: Request, res: Response) {
    const { items, meta } = await TeacherService.list(req.query as unknown as ListTeachersQuery);
    sendSuccess(res, items, "Teachers fetched", 200, meta);
  },

  async getById(req: Request, res: Response) {
    sendSuccess(res, await TeacherService.getById(id(req)), "Teacher fetched");
  },

  async create(req: Request, res: Response) {
    sendSuccess(res, await TeacherService.create(req.body, getActor(req)), "Teacher created", 201);
  },

  async update(req: Request, res: Response) {
    sendSuccess(res, await TeacherService.update(id(req), req.body, getActor(req)), "Teacher updated");
  },

  async remove(req: Request, res: Response) {
    await TeacherService.remove(id(req), getActor(req));
    sendSuccess(res, null, "Teacher deleted");
  },

  async setStatus(req: Request, res: Response) {
    const teacher = await TeacherService.setStatus(id(req), req.body.isActive, getActor(req));
    sendSuccess(res, teacher, req.body.isActive ? "Teacher activated" : "Teacher deactivated");
  },

  async createAccount(req: Request, res: Response) {
    sendSuccess(res, await TeacherService.createAccount(id(req), req.body.password, getActor(req)), "Login account created", 201);
  },

  async replaceAssignments(req: Request, res: Response) {
    sendSuccess(res, await TeacherService.replaceAssignments(id(req), req.body.items, getActor(req)), "Assignments updated");
  },
};