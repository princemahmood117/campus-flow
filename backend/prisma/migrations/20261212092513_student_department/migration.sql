-- AlterTable
ALTER TABLE "students" ADD COLUMN     "departmentId" TEXT;

-- CreateIndex
CREATE INDEX "students_departmentId_idx" ON "students"("departmentId");

-- AddForeignKey
ALTER TABLE "students" ADD CONSTRAINT "students_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "departments"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
