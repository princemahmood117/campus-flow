
"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { KeyRound, Loader2, Plus, Power, X } from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { CreateAccountDialog } from "@/components/common/create-account-dialog";
import { SimpleSelect } from "@/components/common/simple-select";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getErrorMessage } from "@/lib/api";
import { formatDay, formatMoney, fullName, getInitials, humanize } from "@/lib/format";
import { teachersApi } from "@/lib/people-api";
import { classSubjectsApi, sectionsApi } from "@/lib/school-api";
import type { TeacherDetail } from "@/types/people";

const Info = ({ label, value }: { label: string; value: React.ReactNode }) => (
  <div>
    <p className="text-xs text-muted-foreground">{label}</p>
    <p className="text-sm font-medium break-words">{value || "—"}</p>
  </div>
);

interface Item {
  sectionId: string;
  subjectId: string;
  sectionLabel: string;
  subjectLabel: string;
}

function AssignmentsEditor({ teacher }: { teacher: TeacherDetail }) {
  const queryClient = useQueryClient();
  const [items, setItems] = useState<Item[]>(() =>
    teacher.assignments
      .map((a) => ({
        sectionId: a.sectionId,
        subjectId: a.subjectId,
        sectionLabel: `${a.section.schoolClass.name} - ${a.section.name}`,
        subjectLabel: a.subject.name,
      }))
      .sort((a, b) => a.sectionLabel.localeCompare(b.sectionLabel) || a.subjectLabel.localeCompare(b.subjectLabel))
  );
  const [sectionId, setSectionId] = useState("");
  const [subjectId, setSubjectId] = useState("");

  const sectionsQ = useQuery({ queryKey: ["school", "sections-options"], queryFn: () => sectionsApi.list({ all: true }) });
  const sections = sectionsQ.data?.data ?? [];
  const selectedSection = sections.find((s) => s.id === sectionId);

  const subjectsQ = useQuery({
    queryKey: ["school", "class-subjects", selectedSection?.classId],
    queryFn: () => classSubjectsApi.get(selectedSection!.classId),
    enabled: !!selectedSection,
  });

  const sectionOptions = sections.map((s) => ({ value: s.id, label: `${s.schoolClass?.name ?? ""} - ${s.name}` }));
  const subjectOptions = (subjectsQ.data?.data ?? [])
    .filter((cs) => !items.some((i) => i.sectionId === sectionId && i.subjectId === cs.subjectId))
    .map((cs) => ({ value: cs.subjectId, label: `${cs.subject.name} (${cs.subject.code})` }));

  const add = () => {
    const section = sectionOptions.find((o) => o.value === sectionId);
    const subject = (subjectsQ.data?.data ?? []).find((cs) => cs.subjectId === subjectId);
    if (!section || !subject) return;
    setItems((cur) => [
      ...cur,
      { sectionId, subjectId, sectionLabel: section.label, subjectLabel: subject.subject.name },
    ]);
    setSubjectId("");
  };

  const save = useMutation({
    mutationFn: () => teachersApi.replaceAssignments(teacher.id, items.map((i) => ({ sectionId: i.sectionId, subjectId: i.subjectId }))),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ["teachers"] });
      queryClient.invalidateQueries({ queryKey: ["school"] });
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Teaching assignments</CardTitle>
        <CardDescription>
          Which subject this teacher teaches in which section. Each subject has one teacher per section.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <p className="mb-1 text-xs text-muted-foreground">Section</p>
            <SimpleSelect
              value={sectionId}
              onChange={(v) => {
                setSectionId(v);
                setSubjectId("");
              }}
              options={sectionOptions}
              placeholder="Select section..."
            />
          </div>
          <div className="flex-1">
            <p className="mb-1 text-xs text-muted-foreground">Subject</p>
            <SimpleSelect
              value={subjectId}
              onChange={setSubjectId}
              options={subjectOptions}
              disabled={!sectionId}
              placeholder={sectionId ? "Select subject..." : "Select a section first"}
            />
          </div>
          <Button type="button" variant="outline" disabled={!sectionId || !subjectId} onClick={add}>
            <Plus className="size-4" /> Add
          </Button>
        </div>

        {sectionId && subjectsQ.data && subjectsQ.data.data.length === 0 && (
          <p className="text-sm text-muted-foreground">
            This class has no subjects yet. Add them on{" "}
            <Link href="/school/classes" className="text-primary underline">
              Classes &amp; Sections
            </Link>{" "}
            (book icon).
          </p>
        )}

        {items.length === 0 ? (
          <p className="rounded-lg border border-dashed py-8 text-center text-sm text-muted-foreground">
            No assignments yet.
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {items.map((i) => (
              <Badge key={`${i.sectionId}:${i.subjectId}`} variant="secondary" className="gap-2 py-1.5 pr-1 pl-3 text-sm">
                {i.sectionLabel} · {i.subjectLabel}
                <button
                  type="button"
                  className="rounded-full p-0.5 hover:bg-background"
                  aria-label="Remove assignment"
                  onClick={() => setItems((cur) => cur.filter((x) => !(x.sectionId === i.sectionId && x.subjectId === i.subjectId)))}
                >
                  <X className="size-3.5" />
                </button>
              </Badge>
            ))}
          </div>
        )}

        <Button onClick={() => save.mutate()} disabled={save.isPending}>
          {save.isPending && <Loader2 className="animate-spin" />}
          Save assignments
        </Button>
      </CardContent>
    </Card>
  );
}

export function TeacherProfile() {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const [dialog, setDialog] = useState<"account" | "status" | null>(null);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["teachers", "detail", id],
    queryFn: () => teachersApi.get(id),
  });

  const statusMut = useMutation({
    mutationFn: (isActive: boolean) => teachersApi.setStatus(id, isActive),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ["teachers"] });
      queryClient.invalidateQueries({ queryKey: ["school"] });
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }
  if (isError || !data) {
    return (
      <div className="flex flex-col items-center gap-3 py-12 text-center">
        <p className="text-sm text-destructive">Failed to load the teacher.</p>
        <Button variant="outline" onClick={() => refetch()}>
          Retry
        </Button>
      </div>
    );
  }

  const t = data.data;

  return (
    <div className="space-y-6">
      <Card>
        <CardContent className="flex flex-col gap-4 pt-6 sm:flex-row sm:items-center">
          <Avatar className="size-20">
            <AvatarImage src={t.photoUrl ?? undefined} alt={t.firstName} />
            <AvatarFallback className="text-xl">{getInitials(t.firstName, t.lastName)}</AvatarFallback>
          </Avatar>
          <div className="flex-1 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight">{fullName(t)}</h1>
              <Badge variant={t.isActive ? "default" : "outline"}>{t.isActive ? "Active" : "Inactive"}</Badge>
            </div>
            <p className="text-sm text-muted-foreground">
              {t.employeeId} · {t.department?.name ?? "No department"}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {!t.userId && t.email && (
              <Button variant="outline" onClick={() => setDialog("account")}>
                <KeyRound className="size-4" /> Create login
              </Button>
            )}
            <Button variant="outline" onClick={() => setDialog("status")}>
              <Power className="size-4" /> {t.isActive ? "Deactivate" : "Activate"}
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Details</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Info label="Gender" value={humanize(t.gender)} />
          <Info label="Date of birth" value={t.dateOfBirth ? formatDay(t.dateOfBirth) : null} />
          <Info label="Joining date" value={formatDay(t.joiningDate)} />
          <Info label="Phone" value={t.phone} />
          <Info label="Email" value={t.email} />
          <Info label="Login account" value={t.userId ? "Yes" : "No"} />
          <Info label="Qualification" value={t.qualification} />
          <Info label="Specialization" value={t.specialization} />
          <Info label="Basic salary" value={formatMoney(t.basicSalary)} />
          <Info label="Address" value={t.address} />
          <Info
            label="Class teacher of"
            value={
              t.classSections.length > 0
                ? t.classSections.map((s) => `${s.schoolClass.name} - ${s.name}`).join(", ")
                : null
            }
          />
        </CardContent>
      </Card>

      <AssignmentsEditor teacher={t} />

      {dialog === "account" && (
        <CreateAccountDialog
          title="Create teacher login"
          description={`The teacher will sign in with ${t.email}.`}
          onSubmit={(pw) => teachersApi.createAccount(id, pw)}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog === "status" && (
        <ConfirmDialog
          title={t.isActive ? "Deactivate this teacher?" : "Activate this teacher?"}
          description={t.isActive ? "Their login (if any) will be disabled." : "Their login (if any) will be enabled again."}
          confirmLabel={t.isActive ? "Deactivate" : "Activate"}
          onConfirm={() => statusMut.mutate(!t.isActive)}
          onClose={() => setDialog(null)}
        />
      )}
    </div>
  );
}