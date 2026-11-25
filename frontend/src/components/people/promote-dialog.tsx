
"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { FormField } from "@/components/common/form-field";
import { SimpleSelect } from "@/components/common/simple-select";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { getErrorMessage } from "@/lib/api";
import { studentsApi } from "@/lib/people-api";
import { classesApi, sectionsApi, yearsApi } from "@/lib/school-api";

interface Props {
  studentIds: string[];
  onClose: () => void;
  onDone: () => void;
}

// Render only when needed: {open && <PromoteDialog ... />}
export function PromoteDialog({ studentIds, onClose, onDone }: Props) {
  const queryClient = useQueryClient();
  const [yearId, setYearId] = useState("");
  const [classId, setClassId] = useState("");
  const [sectionId, setSectionId] = useState("");

  const yearsQ = useQuery({ queryKey: ["school", "years-options"], queryFn: () => yearsApi.list({ all: true }) });
  const classesQ = useQuery({ queryKey: ["school", "classes-options"], queryFn: () => classesApi.list({ all: true }) });
  const sectionsQ = useQuery({
    queryKey: ["school", "sections-by-class", classId],
    queryFn: () => sectionsApi.list({ all: true, classId }),
    enabled: !!classId,
  });

  const mutation = useMutation({
    mutationFn: () =>
      studentsApi.promote({ studentIds, toClassId: classId, toSectionId: sectionId, academicYearId: yearId }),
    onSuccess: (res) => {
      toast.success(`${res.data.count} student(s) promoted`);
      queryClient.invalidateQueries({ queryKey: ["students"] });
      onDone();
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  const yearOptions = (yearsQ.data?.data ?? []).map((y) => ({
    value: y.id,
    label: y.isCurrent ? `${y.name} (current)` : y.name,
  }));
  const classOptions = (classesQ.data?.data ?? []).map((c) => ({ value: c.id, label: c.name }));
  const sectionOptions = (sectionsQ.data?.data ?? []).map((s) => ({ value: s.id, label: s.name }));

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Promote {studentIds.length} student(s)</DialogTitle>
          <DialogDescription>
            Roll numbers are assigned automatically in the new section. Promote the highest class first, so its
            section has room.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <FormField label="Academic year" htmlFor="promote-year">
            <SimpleSelect id="promote-year" value={yearId} onChange={setYearId} options={yearOptions} placeholder="Select year..." />
          </FormField>
          <FormField label="New class" htmlFor="promote-class">
            <SimpleSelect
              id="promote-class"
              value={classId}
              onChange={(v) => {
                setClassId(v);
                setSectionId("");
              }}
              options={classOptions}
              placeholder="Select class..."
            />
          </FormField>
          <FormField label="New section" htmlFor="promote-section">
            <SimpleSelect
              id="promote-section"
              value={sectionId}
              onChange={setSectionId}
              options={sectionOptions}
              disabled={!classId}
              placeholder={classId ? "Select section..." : "Select a class first"}
            />
          </FormField>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button disabled={!yearId || !classId || !sectionId || mutation.isPending} onClick={() => mutation.mutate()}>
            {mutation.isPending && <Loader2 className="animate-spin" />}
            Promote
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}