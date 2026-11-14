"use client";

import { useQuery } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { humanize } from "@/lib/format";
import { departmentsApi, subjectsApi } from "@/lib/school-api";
import { SUBJECT_TYPES } from "@/lib/school-options";
import { departmentSchema, subjectSchema } from "@/lib/school-schemas";
import type { Department, Subject } from "@/types/school";
import { ResourceManager } from "./resource-manager";

export function DepartmentsManager() {
  return (
    <ResourceManager<Department>
      title="Departments"
      description="Group subjects by department."
      singular="department"
      queryKey="departments"
      api={departmentsApi}
      schema={departmentSchema}
      columns={[
        { header: "Name", cell: (d) => <span className="font-medium">{d.name}</span> },
        { header: "Subjects", cell: (d) => d._count?.subjects ?? 0 },
        { header: "Description", cell: (d) => d.description ?? "—", className: "hidden md:table-cell" },
      ]}
      fields={[
        { name: "name", label: "Name", type: "text", required: true, placeholder: "Science" },
        { name: "description", label: "Description", type: "textarea", nullable: true },
      ]}
    />
  );
}

export function SubjectsManager() {
  const { data } = useQuery({
    queryKey: ["school", "departments-options"],
    queryFn: () => departmentsApi.list({ all: true }),
  });
  const departmentOptions = (data?.data ?? []).map((d) => ({ value: d.id, label: d.name }));

  return (
    <ResourceManager<Subject>
      title="Subjects"
      description="All subjects taught at the school. Assign them to classes on the Classes page."
      singular="subject"
      queryKey="subjects"
      api={subjectsApi}
      schema={subjectSchema}
      columns={[
        { header: "Code", cell: (s) => <Badge variant="outline">{s.code}</Badge> },
        { header: "Name", cell: (s) => <span className="font-medium">{s.name}</span> },
        { header: "Type", cell: (s) => humanize(s.type), className: "hidden sm:table-cell" },
        { header: "Department", cell: (s) => s.department?.name ?? "—", className: "hidden md:table-cell" },
      ]}
      fields={[
        { name: "name", label: "Name", type: "text", required: true, placeholder: "Mathematics" },
        { name: "code", label: "Code", type: "text", required: true, placeholder: "MATH" },
        { name: "type", label: "Type", type: "select", required: true, options: SUBJECT_TYPES, defaultValue: "THEORY" },
        {
          name: "departmentId",
          label: "Department",
          type: "select",
          nullable: true,
          options: departmentOptions,
        },
        { name: "description", label: "Description", type: "textarea", nullable: true },
      ]}
    />
  );
}