import type { Request, Response } from "express";
import { getActor } from "../../utils/requestMeta.js";
import { sendSuccess } from "../../utils/response.js";
import { StudentService } from "./student.service.js";
import type { ListStudentsQuery } from "./student.validation.js";

const id = (req: Request) => req.params.id as string;

export const StudentController = {
  async list(req: Request, res: Response) {
    const { items, meta } = await StudentService.list(req.query as unknown as ListStudentsQuery);
    sendSuccess(res, items, "Students fetched", 200, meta);
  },

  async getById(req: Request, res: Response) {
    sendSuccess(res, await StudentService.getById(id(req)), "Student fetched");
  },

  async create(req: Request, res: Response) {
    sendSuccess(res, await StudentService.create(req.body, getActor(req)), "Student admitted", 201);
  },

  async update(req: Request, res: Response) {
    sendSuccess(res, await StudentService.update(id(req), req.body, getActor(req)), "Student updated");
  },

  async remove(req: Request, res: Response) {
    await StudentService.remove(id(req), getActor(req));
    sendSuccess(res, null, "Student deleted");
  },

  async transfer(req: Request, res: Response) {
    sendSuccess(res, await StudentService.transfer(id(req), req.body, getActor(req)), "Student transferred");
  },

  async promote(req: Request, res: Response) {
    const result = await StudentService.promote(req.body, getActor(req));
    sendSuccess(res, result, `${result.count} student(s) promoted`);
  },

  async graduate(req: Request, res: Response) {
    const result = await StudentService.graduate(req.body, getActor(req));
    sendSuccess(res, result, `${result.count} student(s) graduated`);
  },

  async leave(req: Request, res: Response) {
    sendSuccess(res, await StudentService.leave(id(req), req.body.reason, getActor(req)), "Student marked as left");
  },

  async setStatus(req: Request, res: Response) {
    const student = await StudentService.setStatus(id(req), req.body.isActive, getActor(req));
    sendSuccess(res, student, req.body.isActive ? "Student reactivated" : "Student deactivated");
  },

  async createAccount(req: Request, res: Response) {
    sendSuccess(res, await StudentService.createAccount(id(req), req.body.password, getActor(req)), "Login account created", 201);
  },

  async createGuardianAccount(req: Request, res: Response) {
    await StudentService.createGuardianAccount(req.params.guardianId as string, req.body.password, getActor(req));
    sendSuccess(res, null, "Guardian login account created", 201);
  },
};