"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getErrorMessage } from "@/lib/api";
import { formatDay, humanize } from "@/lib/format";
import { holidaysApi, sessionsApi, yearsApi } from "@/lib/school-api";
import { HOLIDAY_TYPES } from "@/lib/school-options";
import { holidaySchema, sessionSchema, yearSchema } from "@/lib/school-schemas";
import type { AcademicSession, AcademicYear, Holiday } from "@/types/school";
import { ResourceManager } from "./resource-manager";

function SetCurrentButton({ year }: { year: AcademicYear }) {
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: () => yearsApi.setCurrent(year.id),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ["school"] });
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  if (year.isCurrent) return null;
  return (
    <Button variant="outline" size="sm" disabled={mutation.isPending} onClick={() => mutation.mutate()}>
      <CheckCircle2 className="size-4" /> Set current
    </Button>
  );
}

export function YearsManager() {
  return (
    <ResourceManager<AcademicYear>
      title="Academic years"
      description="Exactly one year is marked as current."
      singular="academic year"
      queryKey="years"
      api={yearsApi}
      schema={yearSchema}
      searchable={false}
      extraActions={(y) => <SetCurrentButton year={y} />}
      columns={[
        { header: "Year", cell: (y) => <span className="font-medium">{y.name}</span> },
        { header: "Starts", cell: (y) => formatDay(y.startDate) },
        { header: "Ends", cell: (y) => formatDay(y.endDate) },
        { header: "Sessions", cell: (y) => y._count?.sessions ?? 0, className: "hidden sm:table-cell" },
        { header: "Status", cell: (y) => (y.isCurrent ? <Badge>Current</Badge> : <Badge variant="outline">Past / future</Badge>) },
      ]}
      fields={[
        { name: "name", label: "Name", type: "text", required: true, placeholder: "2026" },
        { name: "startDate", label: "Start date", type: "date", required: true },
        { name: "endDate", label: "End date", type: "date", required: true },
      ]}
    />
  );
}

export function SessionsManager() {
  const { data } = useQuery({ queryKey: ["school", "years-options"], queryFn: () => yearsApi.list({ all: true }) });
  const yearOptions = (data?.data ?? []).map((y) => ({ value: y.id, label: y.name }));

  return (
    <ResourceManager<AcademicSession>
      title="Sessions (terms)"
      description="Terms or semesters inside an academic year."
      singular="session"
      queryKey="sessions"
      api={sessionsApi}
      schema={sessionSchema}
      searchable={false}
      columns={[
        { header: "Name", cell: (s) => <span className="font-medium">{s.name}</span> },
        { header: "Academic year", cell: (s) => s.academicYear?.name ?? "—" },
        { header: "Starts", cell: (s) => formatDay(s.startDate) },
        { header: "Ends", cell: (s) => formatDay(s.endDate) },
      ]}
      fields={[
        { name: "name", label: "Name", type: "text", required: true, placeholder: "First term" },
        { name: "academicYearId", label: "Academic year", type: "select", required: true, options: yearOptions },
        { name: "startDate", label: "Start date", type: "date", required: true },
        { name: "endDate", label: "End date", type: "date", required: true },
      ]}
    />
  );
}

export function HolidaysManager() {
  return (
    <ResourceManager<Holiday>
      title="Holidays"
      description="Days the school is closed."
      singular="holiday"
      queryKey="holidays"
      api={holidaysApi}
      schema={holidaySchema}
      columns={[
        { header: "Title", cell: (h) => <span className="font-medium">{h.title}</span> },
        {
          header: "Dates",
          cell: (h) =>
            h.startDate === h.endDate ? formatDay(h.startDate) : `${formatDay(h.startDate)} – ${formatDay(h.endDate)}`,
        },
        { header: "Type", cell: (h) => <Badge variant="secondary">{humanize(h.type)}</Badge> },
      ]}
      fields={[
        { name: "title", label: "Title", type: "text", required: true, placeholder: "Victory Day" },
        { name: "type", label: "Type", type: "select", required: true, options: HOLIDAY_TYPES, defaultValue: "PUBLIC" },
        { name: "startDate", label: "Start date", type: "date", required: true },
        { name: "endDate", label: "End date", type: "date", required: true },
        { name: "description", label: "Description", type: "textarea", nullable: true },
      ]}
    />
  );
}