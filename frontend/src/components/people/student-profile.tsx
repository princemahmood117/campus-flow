
"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowRightLeft, GraduationCap, KeyRound, Loader2, LogOut, MoreHorizontal, Pencil, Power, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { CreateAccountDialog } from "@/components/common/create-account-dialog";
import { FormField } from "@/components/common/form-field";
import { SimpleSelect } from "@/components/common/simple-select";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { getErrorMessage } from "@/lib/api";
import { STUDENT_MANAGE_ROLES } from "@/lib/constants";
import { formatDateTime, formatDay, fullName, getInitials, humanize } from "@/lib/format";
import { studentsApi } from "@/lib/people-api";
import { bloodGroupLabel } from "@/lib/people-options";
import { classesApi, sectionsApi } from "@/lib/school-api";
import { useAuthStore } from "@/store/auth-store";
import type { StudentDetail } from "@/types/people";

type Dialogs = "transfer" | "leave" | "account" | "graduate" | "deactivate" | "reactivate" | "delete";

const Info = ({ label, value }: { label: string; value: React.ReactNode }) => (
  <div>
    <p className="text-xs text-muted-foreground">{label}</p>
    <p className="text-sm font-medium break-words">{value || "—"}</p>
  </div>
);

function TransferDialog({ student, onClose }: { student: StudentDetail; onClose: () => void }) {
  const queryClient = useQueryClient();
  const [classId, setClassId] = useState(student.schoolClass?.id ?? "");
  const [sectionId, setSectionId] = useState(student.section?.id ?? "");
  const [roll, setRoll] = useState("");

  const classesQ = useQuery({ queryKey: ["school", "classes-options"], queryFn: () => classesApi.list({ all: true }) });
  const sectionsQ = useQuery({
    queryKey: ["school", "sections-by-class", classId],
    queryFn: () => sectionsApi.list({ all: true, classId }),
    enabled: !!classId,
  });

  const mutation = useMutation({
    mutationFn: () =>
      studentsApi.transfer(student.id, { classId, sectionId, rollNumber: roll ? Number(roll) : undefined }),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ["students"] });
      onClose();
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Transfer {fullName(student)}</DialogTitle>
          <DialogDescription>Move the student to another class or section within the school.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <FormField label="Class" htmlFor="t-class">
            <SimpleSelect
              id="t-class"
              value={classId}
              onChange={(v) => {
                setClassId(v);
                setSectionId("");
              }}
              options={(classesQ.data?.data ?? []).map((c) => ({ value: c.id, label: c.name }))}
            />
          </FormField>
          <FormField label="Section" htmlFor="t-section">
            <SimpleSelect
              id="t-section"
              value={sectionId}
              onChange={setSectionId}
              disabled={!classId}
              options={(sectionsQ.data?.data ?? []).map((s) => ({ value: s.id, label: s.name }))}
            />
          </FormField>
          <FormField label="Roll number (auto if blank)" htmlFor="t-roll">
            <Input id="t-roll" type="number" value={roll} onChange={(e) => setRoll(e.target.value)} />
          </FormField>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button disabled={!classId || !sectionId || mutation.isPending} onClick={() => mutation.mutate()}>
            {mutation.isPending && <Loader2 className="animate-spin" />}
            Transfer
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function LeaveDialog({ student, onClose }: { student: StudentDetail; onClose: () => void }) {
  const queryClient = useQueryClient();
  const [reason, setReason] = useState("");

  const mutation = useMutation({
    mutationFn: () => studentsApi.leave(student.id, reason.trim() || undefined),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ["students"] });
      onClose();
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Mark {fullName(student)} as left school</DialogTitle>
          <DialogDescription>
            The student is removed from the section and any login is deactivated. History is kept.
          </DialogDescription>
        </DialogHeader>
        <FormField label="Reason (optional)" htmlFor="leave-reason">
          <Textarea id="leave-reason" rows={3} value={reason} onChange={(e) => setReason(e.target.value)} />
        </FormField>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="destructive" disabled={mutation.isPending} onClick={() => mutation.mutate()}>
            {mutation.isPending && <Loader2 className="animate-spin" />}
            Confirm
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function StudentProfile() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const role = useAuthStore((s) => s.user?.role);
  const canManage = !!role && STUDENT_MANAGE_ROLES.includes(role);
  const isSuperAdmin = role === "SUPER_ADMIN";

  const [dialog, setDialog] = useState<Dialogs | null>(null);
  const [guardianAccount, setGuardianAccount] = useState<{ id: string; name: string } | null>(null);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["students", "detail", id],
    queryFn: () => studentsApi.get(id),
  });

  const refresh = () => queryClient.invalidateQueries({ queryKey: ["students"] });
  const onError = (e: unknown) => toast.error(getErrorMessage(e));

  const statusMut = useMutation({
    mutationFn: (isActive: boolean) => studentsApi.setStatus(id, isActive),
    onSuccess: (res) => {
      toast.success(res.message);
      refresh();
    },
    onError,
  });
  const graduateMut = useMutation({
    mutationFn: () => studentsApi.graduate({ studentIds: [id] }),
    onSuccess: () => {
      toast.success("Student graduated");
      refresh();
    },
    onError,
  });
  const deleteMut = useMutation({
    mutationFn: () => studentsApi.remove(id),
    onSuccess: (res) => {
      toast.success(res.message);
      refresh();
      router.replace("/students");
    },
    onError,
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
        <p className="text-sm text-destructive">Failed to load the student.</p>
        <Button variant="outline" onClick={() => refetch()}>
          Retry
        </Button>
      </div>
    );
  }

  const s = data.data;
  const placement = s.schoolClass
    ? `${s.schoolClass.name}${s.section ? ` - ${s.section.name}` : ""}${s.rollNumber ? ` · Roll ${s.rollNumber}` : ""}`
    : "Not placed in a class";

  return (
    <div className="space-y-6">
      <Card>
        <CardContent className="flex flex-col gap-4 pt-6 sm:flex-row sm:items-center">
          <Avatar className="size-20">
            <AvatarImage src={s.photoUrl ?? undefined} alt={s.firstName} />
            <AvatarFallback className="text-xl">{getInitials(s.firstName, s.lastName)}</AvatarFallback>
          </Avatar>
          <div className="flex-1 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight">{fullName(s)}</h1>
              <Badge variant={s.status === "ACTIVE" ? "default" : "secondary"}>{humanize(s.status)}</Badge>
            </div>
            <p className="text-sm text-muted-foreground">
              {/* {s.studentId} · {placement} */}

              <p className="text-sm text-muted-foreground">
              {s.studentId} · {placement}
              {s.department ? ` · ${s.department.name}` : ""}
            </p>
            </p>
            {s.academicYear && <p className="text-xs text-muted-foreground">Academic year {s.academicYear.name}</p>}
          </div>

          {canManage && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline">
                  Actions <MoreHorizontal className="size-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuItem asChild>
                  <Link href={`/students/${s.id}/edit`}>
                    <Pencil className="size-4" /> Edit details
                  </Link>
                </DropdownMenuItem>
                {s.status === "ACTIVE" && (
                  <>
                    <DropdownMenuItem onSelect={() => setDialog("transfer")}>
                      <ArrowRightLeft className="size-4" /> Transfer class / section
                    </DropdownMenuItem>
                    <DropdownMenuItem onSelect={() => setDialog("graduate")}>
                      <GraduationCap className="size-4" /> Graduate
                    </DropdownMenuItem>
                    <DropdownMenuItem onSelect={() => setDialog("deactivate")}>
                      <Power className="size-4" /> Deactivate
                    </DropdownMenuItem>
                  </>
                )}
                {s.status === "INACTIVE" && (
                  <DropdownMenuItem onSelect={() => setDialog("reactivate")}>
                    <Power className="size-4" /> Reactivate
                  </DropdownMenuItem>
                )}
                {(s.status === "ACTIVE" || s.status === "INACTIVE") && (
                  <DropdownMenuItem onSelect={() => setDialog("leave")}>
                    <LogOut className="size-4" /> Mark as left school
                  </DropdownMenuItem>
                )}
                {!s.userId && s.email && (
                  <DropdownMenuItem onSelect={() => setDialog("account")}>
                    <KeyRound className="size-4" /> Create login
                  </DropdownMenuItem>
                )}
                {isSuperAdmin && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      className="text-destructive focus:text-destructive"
                      onSelect={() => setDialog("delete")}
                    >
                      <Trash2 className="size-4" /> Delete permanently
                    </DropdownMenuItem>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </CardContent>
      </Card>

      <Tabs defaultValue="overview">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="guardians">Guardians ({s.guardians.length})</TabsTrigger>
          <TabsTrigger value="history">History</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Personal information</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <Info label="Date of birth" value={formatDay(s.dateOfBirth)} />
              <Info label="Gender" value={humanize(s.gender)} />
              <Info label="Blood group" value={bloodGroupLabel(s.bloodGroup)} />
              <Info label="Department" value={s.department?.name} />
              <Info label="Admission date" value={formatDay(s.admissionDate)} />
              <Info label="Phone" value={s.phone} />
              <Info label="Email" value={s.email} />
              <Info label="Address" value={s.address} />
              <Info label="Login account" value={s.userId ? "Yes" : "No"} />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Attendance, marks and fees</CardTitle>
              <CardDescription>
                These summaries appear here once the attendance, exam and fees modules are released.
              </CardDescription>
            </CardHeader>
          </Card>
        </TabsContent>

        <TabsContent value="guardians" className="grid gap-4 md:grid-cols-2">
          {s.guardians.map((l) => (
            <Card key={l.id}>
              <CardHeader className="flex flex-row items-start justify-between space-y-0">
                <div>
                  <CardTitle className="text-base">{fullName(l.guardian)}</CardTitle>
                  <CardDescription>{humanize(l.relation)}</CardDescription>
                </div>
                {l.isPrimary && <Badge>Primary</Badge>}
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <Info label="Phone" value={l.guardian.phone} />
                  <Info label="Email" value={l.guardian.email} />
                  <Info label="Occupation" value={l.guardian.occupation} />
                  <Info label="Login account" value={l.guardian.userId ? "Yes" : "No"} />
                </div>
                {canManage && !l.guardian.userId && l.guardian.email && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setGuardianAccount({ id: l.guardianId, name: fullName(l.guardian) })}
                  >
                    <KeyRound className="size-4" /> Create login
                  </Button>
                )}
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        <TabsContent value="history">
          <Card>
            <CardContent className="pt-6">
              {s.history.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">No history yet.</p>
              ) : (
                <ol className="space-y-4 border-l pl-6">
                  {s.history.map((h) => (
                    <li key={h.id} className="relative">
                      <span className="absolute top-1.5 -left-[1.9rem] size-2.5 rounded-full bg-primary" />
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="secondary">{humanize(h.type)}</Badge>
                        <span className="text-xs text-muted-foreground">{formatDateTime(h.createdAt)}</span>
                        {h.academicYearName && <span className="text-xs text-muted-foreground">· {h.academicYearName}</span>}
                      </div>
                      {(h.fromLabel || h.toLabel) && (
                        <p className="mt-1 text-sm">
                          {h.fromLabel ?? "—"} <span className="text-muted-foreground">→</span> {h.toLabel ?? "—"}
                        </p>
                      )}
                      {h.note && <p className="text-sm text-muted-foreground">{h.note}</p>}
                    </li>
                  ))}
                </ol>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {dialog === "transfer" && <TransferDialog student={s} onClose={() => setDialog(null)} />}
      {dialog === "leave" && <LeaveDialog student={s} onClose={() => setDialog(null)} />}
      {dialog === "account" && (
        <CreateAccountDialog
          title="Create student login"
          description={`The student will sign in with ${s.email}.`}
          onSubmit={(pw) => studentsApi.createAccount(id, pw)}
          onClose={() => setDialog(null)}
        />
      )}
      {guardianAccount && (
        <CreateAccountDialog
          title={`Create login for ${guardianAccount.name}`}
          description="The guardian signs in with the email on their record and sees their children's information."
          onSubmit={(pw) => studentsApi.createGuardianAccount(guardianAccount.id, pw)}
          onClose={() => setGuardianAccount(null)}
        />
      )}
      {dialog === "graduate" && (
        <ConfirmDialog
          title="Graduate this student?"
          description="The student is removed from the section and any login is deactivated."
          confirmLabel="Graduate"
          onConfirm={() => graduateMut.mutate()}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog === "deactivate" && (
        <ConfirmDialog
          title="Deactivate this student?"
          description="The student keeps their class and roll but cannot sign in. You can reactivate later."
          confirmLabel="Deactivate"
          onConfirm={() => statusMut.mutate(false)}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog === "reactivate" && (
        <ConfirmDialog
          title="Reactivate this student?"
          description="The student becomes active again."
          confirmLabel="Reactivate"
          onConfirm={() => statusMut.mutate(true)}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog === "delete" && (
        <ConfirmDialog
          title="Delete this student permanently?"
          description="This removes the student, their login and all linked records. This cannot be undone. Prefer Deactivate."
          confirmLabel="Delete"
          destructive
          onConfirm={() => deleteMut.mutate()}
          onClose={() => setDialog(null)}
        />
      )}
    </div>
  );
}