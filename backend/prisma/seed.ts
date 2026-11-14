// import bcrypt from "bcryptjs";
// import { prisma } from "../src/config/prisma.js";
// import { env } from "../src/config/env.js";

// async function main() {
//   const email = env.SEED_ADMIN_EMAIL.toLowerCase();

//   await prisma.user.upsert({
//     where: { email },
//     update: {},
//     create: {
//       email,
//       passwordHash: await bcrypt.hash(env.SEED_ADMIN_PASSWORD, 12),
//       firstName: "Super",
//       lastName: "Admin",
//       role: "SUPER_ADMIN",
//     },
//   });

//   console.log(`✅ Super admin ready: ${email}`);
// }

// main()
//   .catch((e) => {
//     console.error(e);
//     process.exit(1);
//   })
//   .finally(() => prisma.$disconnect());


import bcrypt from "bcryptjs";
import { env } from "../src/config/env.js";
import { prisma } from "../src/config/prisma.js";


async function main() {
  // Super admin
  const email = env.SEED_ADMIN_EMAIL.toLowerCase();
  await prisma.user.upsert({
    where: { email },
    update: {},
    create: {
      email,
      passwordHash: await bcrypt.hash(env.SEED_ADMIN_PASSWORD, 12),
      firstName: "Super",
      lastName: "Admin",
      role: "SUPER_ADMIN",
    },
  });
  console.log(`✅ Super admin ready: ${email}`);

  // School profile
  await prisma.schoolProfile.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      name: "Green Valley School",
      motto: "Learn. Lead. Inspire.",
      city: "Dhaka",
      country: "Bangladesh",
      workingDays: [0, 1, 2, 3, 4],
    },
  });

  // Grading scale (percentage based)
  const grades = [
    ["A+", 80, 100, 5.0, "Outstanding"],
    ["A", 70, 79, 4.0, "Excellent"],
    ["A-", 60, 69, 3.5, "Very good"],
    ["B", 50, 59, 3.0, "Good"],
    ["C", 40, 49, 2.0, "Satisfactory"],
    ["D", 33, 39, 1.0, "Pass"],
    ["F", 0, 32, 0.0, "Fail"],
  ] as const;
  for (const [grade, minMarks, maxMarks, gradePoint, remark] of grades) {
    await prisma.grade.upsert({
      where: { grade },
      update: {},
      create: { grade, minMarks, maxMarks, gradePoint, remark },
    });
  }

  // Academic year
  await prisma.academicYear.upsert({
    where: { name: "2026" },
    update: {},
    create: {
      name: "2026",
      startDate: new Date("2026-01-01"),
      endDate: new Date("2026-12-31"),
      isCurrent: true,
    },
  });

  // Subjects
  const subjects = [
    ["Bangla", "BAN"],
    ["English", "ENG"],
    ["Mathematics", "MATH"],
    ["Physics", "PHY"],
    ["Chemistry", "CHE"],
    ["ICT", "ICT"],
  ];
  for (const [name, code] of subjects) {
    await prisma.subject.upsert({ where: { code }, update: {}, create: { name, code } });
  }

  // Classes with sections
  for (const level of [9, 10]) {
    const cls = await prisma.schoolClass.upsert({
      where: { name: `Class ${level}` },
      update: {},
      create: { name: `Class ${level}`, level },
    });
    for (const name of ["A", "B"]) {
      await prisma.section.upsert({
        where: { classId_name: { classId: cls.id, name } },
        update: {},
        create: { classId: cls.id, name },
      });
    }
  }

  console.log("✅ Sample school data ready");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());