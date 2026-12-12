


// import { Router } from "express";
// import academicRoutes from "../modules/academic/academic.routes.js";
// import auditRoutes from "../modules/audit/audit.routes.js";
// import authRoutes from "../modules/auth/auth.routes.js";
// import curriculumRoutes from "../modules/curriculum/curriculum.routes.js";
// import schoolRoutes from "../modules/school/school.routes.js";
// import staffRoutes from "../modules/staff/staff.routes.js";
// import structureRoutes from "../modules/structure/structure.routes.js";
// import studentRoutes from "../modules/student/student.routes.js";
// import teacherRoutes from "../modules/teacher/teacher.routes.js";
// import userRoutes from "../modules/user/user.routes.js";

// const router = Router();

// router.use("/auth", authRoutes);
// router.use("/users", userRoutes);
// router.use("/audit-logs", auditRoutes);
// router.use("/school", schoolRoutes); // profile, periods, rooms, grades
// router.use("/academic", academicRoutes); // years, sessions, holidays
// router.use("/curriculum", curriculumRoutes); // subjects, departments
// router.use("/structure", structureRoutes); // classes, sections, class subjects
// router.use("/students", studentRoutes);
// router.use("/teachers", teacherRoutes);
// router.use("/staff", staffRoutes);

// export default router;


import { Router } from "express";
import academicRoutes from "../modules/academic/academic.routes.js";
import auditRoutes from "../modules/audit/audit.routes.js";
import authRoutes from "../modules/auth/auth.routes.js";
import curriculumRoutes from "../modules/curriculum/curriculum.routes.js";
import schoolRoutes from "../modules/school/school.routes.js";
import staffRoutes from "../modules/staff/staff.routes.js";
import structureRoutes from "../modules/structure/structure.routes.js";
import studentRoutes from "../modules/student/student.routes.js";
import teacherRoutes from "../modules/teacher/teacher.routes.js";
import timetableRoutes from "../modules/timetable/timetable.routes.js";
import userRoutes from "../modules/user/user.routes.js";

const router = Router();

router.use("/auth", authRoutes);
router.use("/users", userRoutes);
router.use("/audit-logs", auditRoutes);
router.use("/school", schoolRoutes); // profile, periods, rooms, grades
router.use("/academic", academicRoutes); // years, sessions, holidays
router.use("/curriculum", curriculumRoutes); // subjects, departments
router.use("/structure", structureRoutes); // classes, sections, class subjects
router.use("/students", studentRoutes);
router.use("/teachers", teacherRoutes);
router.use("/staff", staffRoutes);
router.use("/timetable", timetableRoutes);

export default router;