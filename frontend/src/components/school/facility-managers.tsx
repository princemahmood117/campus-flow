"use client";

import { Badge } from "@/components/ui/badge";
import { gradesApi, periodsApi, roomsApi } from "@/lib/school-api";
import { ROOM_TYPES } from "@/lib/school-options";
import { gradeSchema, periodSchema, roomSchema } from "@/lib/school-schemas";
import { humanize } from "@/lib/format";
import type { Grade, Period, Room } from "@/types/school";
import { ResourceManager } from "./resource-manager";

export function RoomsManager() {
  return (
    <ResourceManager<Room>
      title="Rooms"
      description="Classrooms, labs and other spaces."
      singular="room"
      queryKey="rooms"
      api={roomsApi}
      schema={roomSchema}
      columns={[
        { header: "Name", cell: (r) => <span className="font-medium">{r.name}</span> },
        { header: "Building", cell: (r) => r.building ?? "—", className: "hidden sm:table-cell" },
        { header: "Type", cell: (r) => <Badge variant="secondary">{humanize(r.type)}</Badge> },
        { header: "Capacity", cell: (r) => r.capacity },
      ]}
      fields={[
        { name: "name", label: "Room name", type: "text", required: true, placeholder: "Room 101" },
        { name: "building", label: "Building", type: "text", nullable: true, placeholder: "Main building" },
        { name: "type", label: "Type", type: "select", required: true, options: ROOM_TYPES, defaultValue: "CLASSROOM" },
        { name: "capacity", label: "Capacity", type: "number", defaultValue: 40 },
      ]}
    />
  );
}

export function PeriodsManager() {
  return (
    <ResourceManager<Period>
      title="School timings"
      description="Define the periods and breaks of a school day."
      singular="period"
      queryKey="periods"
      api={periodsApi}
      schema={periodSchema}
      searchable={false}
      columns={[
        { header: "Order", cell: (p) => p.sortOrder },
        { header: "Name", cell: (p) => <span className="font-medium">{p.name}</span> },
        { header: "Time", cell: (p) => `${p.startTime} – ${p.endTime}` },
        { header: "Break", cell: (p) => (p.isBreak ? <Badge variant="outline">Break</Badge> : "—") },
      ]}
      fields={[
        { name: "name", label: "Name", type: "text", required: true, placeholder: "Period 1" },
        { name: "sortOrder", label: "Order", type: "number", defaultValue: 1 },
        { name: "startTime", label: "Start time", type: "time", required: true },
        { name: "endTime", label: "End time", type: "time", required: true },
        { name: "isBreak", label: "This is a break (no class)", type: "checkbox" },
      ]}
    />
  );
}

export function GradesManager() {
  return (
    <ResourceManager<Grade>
      title="Grading scale"
      description="Percentage ranges mapped to letter grades and GPA. Ranges cannot overlap."
      singular="grade"
      queryKey="grades"
      api={gradesApi}
      schema={gradeSchema}
      searchable={false}
      columns={[
        { header: "Grade", cell: (g) => <Badge>{g.grade}</Badge> },
        { header: "Range (%)", cell: (g) => `${g.minMarks} – ${g.maxMarks}` },
        { header: "GPA", cell: (g) => g.gradePoint.toFixed(2) },
        { header: "Remark", cell: (g) => g.remark ?? "—", className: "hidden sm:table-cell" },
      ]}
      fields={[
        { name: "grade", label: "Grade", type: "text", required: true, placeholder: "A+" },
        { name: "gradePoint", label: "Grade point (GPA)", type: "number", step: "0.01", required: true },
        { name: "minMarks", label: "Minimum %", type: "number", required: true },
        { name: "maxMarks", label: "Maximum %", type: "number", required: true },
        { name: "remark", label: "Remark", type: "text", nullable: true, placeholder: "Outstanding" },
      ]}
    />
  );
}