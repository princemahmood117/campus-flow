"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BookOpen, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { getErrorMessage } from "@/lib/api";
import { classesApi, classSubjectsApi, roomsApi, sectionsApi, subjectsApi } from "@/lib/school-api";
import { classSchema, sectionSchema } from "@/lib/school-schemas";
import type { ClassSubject, SchoolClass, Section, Subject } from "@/types/school";
import { ResourceManager } from "./resource-manager";
import { teachersApi } from "@/lib/people-api";


interface Row {
  selected: boolean;
  fullMarks: number;
  passMarks: number;
  isOptional: boolean;
}

function ClassSubjectsForm({
  cls,
  subjects,
  assigned,
  onDone,
}: {
  cls: SchoolClass;
  subjects: Subject[];
  assigned: ClassSubject[];
  onDone: () => void;
}) {
  const queryClient = useQueryClient();

  const [rows, setRows] = useState<Record<string, Row>>(() =>
    Object.fromEntries(
      subjects.map((s) => {
        const a = assigned.find((x) => x.subjectId === s.id);
        return [
          s.id,
          {
            selected: !!a,
            fullMarks: a?.fullMarks ?? 100,
            passMarks: a?.passMarks ?? 33,
            isOptional: a?.isOptional ?? false,
          },
        ];
      })
    )
  );

  const patch = (id: string, p: Partial<Row>) => setRows((r) => ({ ...r, [id]: { ...r[id], ...p } }));

  const save = useMutation({
    mutationFn: () => {
      const items = subjects
        .filter((s) => rows[s.id].selected)
        .map((s) => ({
          subjectId: s.id,
          fullMarks: rows[s.id].fullMarks,
          passMarks: rows[s.id].passMarks,
          isOptional: rows[s.id].isOptional,
        }));
      if (items.some((i) => !i.fullMarks || i.passMarks > i.fullMarks)) {
        throw new Error("Check marks: pass marks cannot exceed full marks");
      }
      return classSubjectsApi.replace(cls.id, items);
    },
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ["school"] });
      onDone();
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  if (subjects.length === 0) {
    return <p className="py-6 text-center text-sm text-muted-foreground">Create subjects first (School Setup → Subjects).</p>;
  }

  return (
    <>
      <div className="max-h-[55vh] space-y-2 overflow-y-auto pr-1">
        {subjects.map((s) => {
          const row = rows[s.id];
          return (
            <div key={s.id} className="flex flex-wrap items-center gap-3 rounded-lg border p-3">
              <label className="flex min-w-40 flex-1 items-center gap-2 text-sm font-medium">
                <Checkbox checked={row.selected} onCheckedChange={(c) => patch(s.id, { selected: c === true })} />
                {s.name} <span className="text-xs text-muted-foreground">({s.code})</span>
              </label>
              {row.selected && (
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <label className="flex items-center gap-1">
                    Full
                    <Input
                      type="number"
                      className="h-8 w-20"
                      value={row.fullMarks}
                      onChange={(e) => patch(s.id, { fullMarks: Number(e.target.value) })}
                    />
                  </label>
                  <label className="flex items-center gap-1">
                    Pass
                    <Input
                      type="number"
                      className="h-8 w-20"
                      value={row.passMarks}
                      onChange={(e) => patch(s.id, { passMarks: Number(e.target.value) })}
                    />
                  </label>
                  <label className="flex items-center gap-1">
                    <Checkbox checked={row.isOptional} onCheckedChange={(c) => patch(s.id, { isOptional: c === true })} />
                    Optional
                  </label>
                </div>
              )}
            </div>
          );
        })}
      </div>
      <DialogFooter>
        <Button variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button onClick={() => save.mutate()} disabled={save.isPending}>
          {save.isPending && <Loader2 className="animate-spin" />}
          Save subjects
        </Button>
      </DialogFooter>
    </>
  );
}

function ClassSubjectsDialog({ cls, onClose }: { cls: SchoolClass | null; onClose: () => void }) {
  const subjectsQ = useQuery({
    queryKey: ["school", "subjects-all"],
    queryFn: () => subjectsApi.list({ all: true }),
    enabled: !!cls,
  });
  const assignedQ = useQuery({
    queryKey: ["school", "class-subjects", cls?.id],
    queryFn: () => classSubjectsApi.get(cls!.id),
    enabled: !!cls,
  });

  const ready = subjectsQ.data && assignedQ.data;

  return (
    <Dialog open={!!cls} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Subjects for {cls?.name}</DialogTitle>
          <DialogDescription>Choose the subjects taught in this class and set their marks.</DialogDescription>
        </DialogHeader>
        {!cls ? null : !ready ? (
          <div className="space-y-2">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ) : (
          <ClassSubjectsForm
            key={cls.id}
            cls={cls}
            subjects={subjectsQ.data!.data}
            assigned={assignedQ.data!.data}
            onDone={onClose}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

export function ClassesManager() {
  const [subjectsFor, setSubjectsFor] = useState<SchoolClass | null>(null);

  return (
    <>
      <ResourceManager<SchoolClass>
        title="Classes"
        description="Grade levels. Use the book icon to assign subjects."
        singular="class"
        queryKey="classes"
        api={classesApi}
        schema={classSchema}
        extraActions={(c) => (
          <Button variant="ghost" size="icon" onClick={() => setSubjectsFor(c)} aria-label="Assign subjects">
            <BookOpen className="size-4" />
          </Button>
        )}
        columns={[
          { header: "Level", cell: (c) => c.level },
          { header: "Class", cell: (c) => <span className="font-medium">{c.name}</span> },
          {
            header: "Sections",
            cell: (c) =>
              c.sections && c.sections.length > 0 ? (
                <div className="flex flex-wrap gap-1">
                  {c.sections.map((s) => (
                    <Badge key={s.id} variant="secondary">
                      {s.name}
                    </Badge>
                  ))}
                </div>
              ) : (
                "—"
              ),
          },
          { header: "Subjects", cell: (c) => c._count?.subjects ?? 0, className: "hidden sm:table-cell" },
        ]}
        fields={[
          { name: "name", label: "Class name", type: "text", required: true, placeholder: "Class 10" },
          { name: "level", label: "Level (for ordering)", type: "number", required: true, placeholder: "10" },
          { name: "description", label: "Description", type: "textarea", nullable: true },
        ]}
      />
      <ClassSubjectsDialog cls={subjectsFor} onClose={() => setSubjectsFor(null)} />
    </>
  );
}

// export function SectionsManager() {
//   const classesQ = useQuery({ queryKey: ["school", "classes-options"], queryFn: () => classesApi.list({ all: true }) });
//   const roomsQ = useQuery({ queryKey: ["school", "rooms-options"], queryFn: () => roomsApi.list({ all: true }) });

//   const classOptions = (classesQ.data?.data ?? []).map((c) => ({ value: c.id, label: c.name }));
//   const roomOptions = (roomsQ.data?.data ?? []).map((r) => ({ value: r.id, label: r.name }));

//   return (
//     <ResourceManager<Section>
//       title="Sections"
//       description="Sections inside each class, with an optional home room."
//       singular="section"
//       queryKey="sections"
//       api={sectionsApi}
//       schema={sectionSchema}
//       searchable={false}
//       columns={[
//         { header: "Class", cell: (s) => s.schoolClass?.name ?? "—" },
//         { header: "Section", cell: (s) => <Badge variant="secondary">{s.name}</Badge> },
//         { header: "Capacity", cell: (s) => s.capacity },
//         { header: "Room", cell: (s) => s.room?.name ?? "—", className: "hidden sm:table-cell" },
//       ]}
//       fields={[
//         { name: "classId", label: "Class", type: "select", required: true, options: classOptions },
//         { name: "name", label: "Section name", type: "text", required: true, placeholder: "A" },
//         { name: "capacity", label: "Capacity", type: "number", defaultValue: 40 },
//         { name: "roomId", label: "Room", type: "select", nullable: true, options: roomOptions },
//       ]}
//     />
//   );
// }


export function SectionsManager() {
  const classesQ = useQuery({ queryKey: ["school", "classes-options"], queryFn: () => classesApi.list({ all: true }) });
  const roomsQ = useQuery({ queryKey: ["school", "rooms-options"], queryFn: () => roomsApi.list({ all: true }) });
  const teachersQ = useQuery({
    queryKey: ["school", "teachers-options"],
    queryFn: () => teachersApi.list({ all: true, isActive: true }),
  });

  const classOptions = (classesQ.data?.data ?? []).map((c) => ({ value: c.id, label: c.name }));
  const roomOptions = (roomsQ.data?.data ?? []).map((r) => ({ value: r.id, label: r.name }));
  const teacherOptions = (teachersQ.data?.data ?? []).map((t) => ({
    value: t.id,
    label: `${t.firstName} ${t.lastName} (${t.employeeId})`,
  }));

  return (
    <ResourceManager<Section>
      title="Sections"
      description="Sections inside each class, with an optional home room and class teacher."
      singular="section"
      queryKey="sections"
      api={sectionsApi}
      schema={sectionSchema}
      searchable={false}
      columns={[
        { header: "Class", cell: (s) => s.schoolClass?.name ?? "—" },
        { header: "Section", cell: (s) => <Badge variant="secondary">{s.name}</Badge> },
        { header: "Capacity", cell: (s) => s.capacity },
        { header: "Room", cell: (s) => s.room?.name ?? "—", className: "hidden sm:table-cell" },
        {
          header: "Class teacher",
          cell: (s) => (s.classTeacher ? `${s.classTeacher.firstName} ${s.classTeacher.lastName}` : "—"),
          className: "hidden md:table-cell",
        },
      ]}
      fields={[
        { name: "classId", label: "Class", type: "select", required: true, options: classOptions },
        { name: "name", label: "Section name", type: "text", required: true, placeholder: "A" },
        { name: "capacity", label: "Capacity", type: "number", defaultValue: 40 },
        { name: "roomId", label: "Room", type: "select", nullable: true, options: roomOptions },
        { name: "classTeacherId", label: "Class teacher", type: "select", nullable: true, options: teacherOptions },
      ]}
    />
  );
}