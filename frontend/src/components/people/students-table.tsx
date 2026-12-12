
// "use client";

// import { useState } from "react";
// import Link from "next/link";
// import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
// import { ChevronLeft, ChevronRight, GraduationCap, Plus, Search, TrendingUp, UserX } from "lucide-react";
// import { toast } from "sonner";
// import { ConfirmDialog } from "@/components/common/confirm-dialog";
// import { PageHeader } from "@/components/common/page-header";
// import { ALL, SimpleSelect } from "@/components/common/simple-select";
// import { PromoteDialog } from "@/components/people/promote-dialog";
// import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
// import { Badge } from "@/components/ui/badge";
// import { Button } from "@/components/ui/button";
// import { Card, CardContent } from "@/components/ui/card";
// import { Checkbox } from "@/components/ui/checkbox";
// import { Input } from "@/components/ui/input";
// import { Skeleton } from "@/components/ui/skeleton";
// import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
// import { useDebounce } from "@/hooks/use-debounce";
// import { getErrorMessage } from "@/lib/api";
// import { STUDENT_MANAGE_ROLES } from "@/lib/constants";
// import { fullName, getInitials, humanize } from "@/lib/format";
// import { studentsApi, type ListStudentsParams } from "@/lib/people-api";
// import { STUDENT_STATUSES } from "@/lib/people-options";
// import { classesApi, sectionsApi } from "@/lib/school-api";
// import { useAuthStore } from "@/store/auth-store";
// import type { StudentStatus } from "@/types/people";

// const statusVariant = (s: StudentStatus) => (s === "ACTIVE" ? "default" : s === "INACTIVE" ? "outline" : "secondary");

// export function StudentsTable() {
//   const role = useAuthStore((s) => s.user?.role);
//   const canManage = !!role && STUDENT_MANAGE_ROLES.includes(role);
//   const queryClient = useQueryClient();

//   const [page, setPage] = useState(1);
//   const [search, setSearch] = useState("");
//   const [classId, setClassId] = useState(ALL);
//   const [sectionId, setSectionId] = useState(ALL);
//   const [status, setStatus] = useState("ACTIVE");
//   const [selected, setSelected] = useState<string[]>([]);
//   const [promoteOpen, setPromoteOpen] = useState(false);
//   const [graduateOpen, setGraduateOpen] = useState(false);
//   const debouncedSearch = useDebounce(search);

//   const classesQ = useQuery({ queryKey: ["school", "classes-options"], queryFn: () => classesApi.list({ all: true }) });
//   const sectionsQ = useQuery({
//     queryKey: ["school", "sections-by-class", classId],
//     queryFn: () => sectionsApi.list({ all: true, classId }),
//     enabled: classId !== ALL,
//   });

//   const params: ListStudentsParams = {
//     page,
//     limit: 10,
//     search: debouncedSearch || undefined,
//     classId: classId === ALL ? undefined : classId,
//     sectionId: sectionId === ALL ? undefined : sectionId,
//     status: status === ALL ? undefined : status,
//   };

//   const { data, isLoading, isError, refetch } = useQuery({
//     queryKey: ["students", "list", params],
//     queryFn: () => studentsApi.list(params),
//     placeholderData: keepPreviousData,
//   });

//   const graduate = useMutation({
//     mutationFn: () => studentsApi.graduate({ studentIds: selected }),
//     onSuccess: (res) => {
//       toast.success(`${res.data.count} student(s) graduated`);
//       setSelected([]);
//       queryClient.invalidateQueries({ queryKey: ["students"] });
//     },
//     onError: (e) => toast.error(getErrorMessage(e)),
//   });

//   const students = data?.data ?? [];
//   const meta = data?.meta;
//   const selectable = students.filter((s) => s.status === "ACTIVE");
//   const allSelected = selectable.length > 0 && selectable.every((s) => selected.includes(s.id));

//   const toggle = (id: string) => setSelected((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));
//   const toggleAll = () =>
//     setSelected((cur) =>
//       allSelected
//         ? cur.filter((id) => !selectable.some((s) => s.id === id))
//         : [...new Set([...cur, ...selectable.map((s) => s.id)])]
//     );

//   const classOptions = (classesQ.data?.data ?? []).map((c) => ({ value: c.id, label: c.name }));
//   const sectionOptions = (sectionsQ.data?.data ?? []).map((s) => ({ value: s.id, label: s.name }));
//   const colCount = canManage ? 6 : 5;

//   return (
//     <div className="space-y-6">
//       <PageHeader
//         title="Students"
//         description="Admissions, profiles and class placement."
//         actions={
//           canManage && (
//             <Button asChild>
//               <Link href="/students/new">
//                 <Plus className="size-4" /> Add student
//               </Link>
//             </Button>
//           )
//         }
//       />

//       <Card>
//         <CardContent className="space-y-4 pt-6">
//           <div className="flex flex-col gap-3 lg:flex-row">
//             <div className="relative flex-1">
//               <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
//               <Input
//                 placeholder="Search by name, ID or phone..."
//                 className="pl-9"
//                 value={search}
//                 onChange={(e) => {
//                   setSearch(e.target.value);
//                   setPage(1);
//                 }}
//               />
//             </div>
//             <SimpleSelect
//               className="w-full lg:w-44"
//               value={classId}
//               onChange={(v) => {
//                 setClassId(v);
//                 setSectionId(ALL);
//                 setPage(1);
//               }}
//               options={classOptions}
//               allLabel="All classes"
//             />
//             <SimpleSelect
//               className="w-full lg:w-40"
//               value={sectionId}
//               onChange={(v) => {
//                 setSectionId(v);
//                 setPage(1);
//               }}
//               options={sectionOptions}
//               allLabel="All sections"
//               disabled={classId === ALL}
//             />
//             <SimpleSelect
//               className="w-full lg:w-44"
//               value={status}
//               onChange={(v) => {
//                 setStatus(v);
//                 setPage(1);
//               }}
//               options={STUDENT_STATUSES}
//               allLabel="All statuses"
//             />
//           </div>

//           {canManage && selected.length > 0 && (
//             <div className="flex flex-wrap items-center gap-3 rounded-lg bg-muted px-4 py-2 text-sm">
//               <span className="font-medium">{selected.length} selected</span>
//               <Button size="sm" onClick={() => setPromoteOpen(true)}>
//                 <TrendingUp className="size-4" /> Promote
//               </Button>
//               <Button size="sm" variant="outline" onClick={() => setGraduateOpen(true)}>
//                 <GraduationCap className="size-4" /> Graduate
//               </Button>
//               <Button size="sm" variant="ghost" onClick={() => setSelected([])}>
//                 Clear
//               </Button>
//             </div>
//           )}

//           {isError ? (
//             <div className="flex flex-col items-center gap-3 py-12 text-center">
//               <p className="text-sm text-destructive">Failed to load students.</p>
//               <Button variant="outline" onClick={() => refetch()}>
//                 Retry
//               </Button>
//             </div>
//           ) : (
//             <div className="rounded-lg border">
//               <Table>
//                 <TableHeader>
//                   <TableRow>
//                     {canManage && (
//                       <TableHead className="w-10">
//                         <Checkbox checked={allSelected} onCheckedChange={toggleAll} aria-label="Select all" />
//                       </TableHead>
//                     )}
//                     <TableHead>Student</TableHead>
//                     <TableHead>Class</TableHead>
//                     <TableHead>Roll</TableHead>
//                     <TableHead className="hidden lg:table-cell">Primary guardian</TableHead>
//                     <TableHead>Status</TableHead>
//                   </TableRow>
//                 </TableHeader>
//                 <TableBody>
//                   {isLoading ? (
//                     Array.from({ length: 5 }).map((_, i) => (
//                       <TableRow key={i}>
//                         {Array.from({ length: colCount }).map((__, j) => (
//                           <TableCell key={j}>
//                             <Skeleton className="h-6 w-full max-w-32" />
//                           </TableCell>
//                         ))}
//                       </TableRow>
//                     ))
//                   ) : students.length === 0 ? (
//                     <TableRow>
//                       <TableCell colSpan={colCount}>
//                         <div className="flex flex-col items-center gap-2 py-12 text-center text-muted-foreground">
//                           <UserX className="size-10" />
//                           <p className="font-medium text-foreground">No students found</p>
//                           <p className="text-sm">Try changing your search or filters.</p>
//                         </div>
//                       </TableCell>
//                     </TableRow>
//                   ) : (
//                     students.map((s) => {
//                       const g = s.guardians?.[0]?.guardian;
//                       return (
//                         <TableRow key={s.id}>
//                           {canManage && (
//                             <TableCell>
//                               <Checkbox
//                                 checked={selected.includes(s.id)}
//                                 disabled={s.status !== "ACTIVE"}
//                                 onCheckedChange={() => toggle(s.id)}
//                                 aria-label={`Select ${fullName(s)}`}
//                               />
//                             </TableCell>
//                           )}
//                           <TableCell>
//                             <Link href={`/students/${s.id}`} className="flex items-center gap-3 hover:underline">
//                               <Avatar className="size-9">
//                                 <AvatarImage src={s.photoUrl ?? undefined} alt={s.firstName} />
//                                 <AvatarFallback>{getInitials(s.firstName, s.lastName)}</AvatarFallback>
//                               </Avatar>
//                               <div className="min-w-0">
//                                 <p className="truncate font-medium">{fullName(s)}</p>
//                                 <p className="text-xs text-muted-foreground">{s.studentId}</p>
//                               </div>
//                             </Link>
//                           </TableCell>
//                           <TableCell>
//                             {s.schoolClass ? `${s.schoolClass.name}${s.section ? ` - ${s.section.name}` : ""}` : "—"}
//                           </TableCell>
//                           <TableCell>{s.rollNumber ?? "—"}</TableCell>
//                           <TableCell className="hidden lg:table-cell">
//                             {g ? (
//                               <div>
//                                 <p className="text-sm">{fullName(g)}</p>
//                                 <p className="text-xs text-muted-foreground">{g.phone}</p>
//                               </div>
//                             ) : (
//                               "—"
//                             )}
//                           </TableCell>
//                           <TableCell>
//                             <Badge variant={statusVariant(s.status)}>{humanize(s.status)}</Badge>
//                           </TableCell>
//                         </TableRow>
//                       );
//                     })
//                   )}
//                 </TableBody>
//               </Table>
//             </div>
//           )}

//           {meta && meta.total > 0 && (
//             <div className="flex items-center justify-between">
//               <p className="text-sm text-muted-foreground">
//                 Page {meta.page} of {meta.totalPages} · {meta.total} students
//               </p>
//               <div className="flex gap-2">
//                 <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
//                   <ChevronLeft className="size-4" /> Prev
//                 </Button>
//                 <Button variant="outline" size="sm" disabled={page >= meta.totalPages} onClick={() => setPage((p) => p + 1)}>
//                   Next <ChevronRight className="size-4" />
//                 </Button>
//               </div>
//             </div>
//           )}
//         </CardContent>
//       </Card>

//       {promoteOpen && (
//         <PromoteDialog
//           studentIds={selected}
//           onClose={() => setPromoteOpen(false)}
//           onDone={() => {
//             setPromoteOpen(false);
//             setSelected([]);
//           }}
//         />
//       )}
//       {graduateOpen && (
//         <ConfirmDialog
//           title={`Graduate ${selected.length} student(s)?`}
//           description="They will be marked as graduated and removed from their sections. Their login accounts (if any) will be deactivated."
//           confirmLabel="Graduate"
//           onConfirm={() => graduate.mutate()}
//           onClose={() => setGraduateOpen(false)}
//         />
//       )}
//     </div>
//   );
// }












"use client";

import { useState } from "react";
import Link from "next/link";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, GraduationCap, Plus, Search, TrendingUp, UserX } from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { PageHeader } from "@/components/common/page-header";
import { ALL, SimpleSelect } from "@/components/common/simple-select";
import { PromoteDialog } from "@/components/people/promote-dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useDebounce } from "@/hooks/use-debounce";
import { getErrorMessage } from "@/lib/api";
import { STUDENT_MANAGE_ROLES } from "@/lib/constants";
import { fullName, getInitials, humanize } from "@/lib/format";
import { studentsApi, type ListStudentsParams } from "@/lib/people-api";
import { STUDENT_STATUSES } from "@/lib/people-options";
import { classesApi, departmentsApi, sectionsApi } from "@/lib/school-api";
import { useAuthStore } from "@/store/auth-store";
import type { StudentStatus } from "@/types/people";

const statusVariant = (s: StudentStatus) => (s === "ACTIVE" ? "default" : s === "INACTIVE" ? "outline" : "secondary");

export function StudentsTable() {
  const role = useAuthStore((s) => s.user?.role);
  const canManage = !!role && STUDENT_MANAGE_ROLES.includes(role);
  const queryClient = useQueryClient();

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [departmentId, setDepartmentId] = useState(ALL);
  const [classId, setClassId] = useState(ALL);
  const [sectionName, setSectionName] = useState(ALL);
  const [status, setStatus] = useState("ACTIVE");
  const [selected, setSelected] = useState<string[]>([]);
  const [promoteOpen, setPromoteOpen] = useState(false);
  const [graduateOpen, setGraduateOpen] = useState(false);
  const debouncedSearch = useDebounce(search);

  const deptQ = useQuery({
    queryKey: ["school", "departments-options"],
    queryFn: () => departmentsApi.list({ all: true }),
  });
  const classesQ = useQuery({ queryKey: ["school", "classes-options"], queryFn: () => classesApi.list({ all: true }) });
  const sectionsQ = useQuery({ queryKey: ["school", "sections-options"], queryFn: () => sectionsApi.list({ all: true }) });

  const params: ListStudentsParams = {
    page,
    limit: 10,
    search: debouncedSearch || undefined,
    departmentId: departmentId === ALL ? undefined : departmentId,
    classId: classId === ALL ? undefined : classId,
    sectionName: sectionName === ALL ? undefined : sectionName,
    status: status === ALL ? undefined : status,
  };

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["students", "list", params],
    queryFn: () => studentsApi.list(params),
    placeholderData: keepPreviousData,
  });

  const graduate = useMutation({
    mutationFn: () => studentsApi.graduate({ studentIds: selected }),
    onSuccess: (res) => {
      toast.success(`${res.data.count} student(s) graduated`);
      setSelected([]);
      queryClient.invalidateQueries({ queryKey: ["students"] });
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  const students = data?.data ?? [];
  const meta = data?.meta;
  const selectable = students.filter((s) => s.status === "ACTIVE");
  const allSelected = selectable.length > 0 && selectable.every((s) => selected.includes(s.id));

  const toggle = (id: string) => setSelected((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));
  const toggleAll = () =>
    setSelected((cur) =>
      allSelected
        ? cur.filter((id) => !selectable.some((s) => s.id === id))
        : [...new Set([...cur, ...selectable.map((s) => s.id)])]
    );

  const departmentOptions = (deptQ.data?.data ?? []).map((d) => ({ value: d.id, label: d.name }));
  const classOptions = (classesQ.data?.data ?? []).map((c) => ({ value: c.id, label: c.name }));

  // Distinct section names ("A", "B"...). Narrowed to the selected class when one is chosen.
  const sectionOptions = [
    ...new Set(
      (sectionsQ.data?.data ?? []).filter((s) => classId === ALL || s.classId === classId).map((s) => s.name)
    ),
  ]
    .sort((a, b) => a.localeCompare(b))
    .map((name) => ({ value: name, label: `Section ${name}` }));

  const colCount = canManage ? 7 : 6;

  const resetPage = () => setPage(1);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Students"
        description="Admissions, profiles and class placement."
        actions={
          canManage && (
            <Button asChild>
              <Link href="/students/new">
                <Plus className="size-4" /> Add student
              </Link>
            </Button>
          )
        }
      />

      <Card>
        <CardContent className="space-y-4 pt-6">
          <div className="relative">
            <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search by name, ID or phone..."
              className="pl-9"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                resetPage();
              }}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <SimpleSelect
              value={departmentId}
              onChange={(v) => {
                setDepartmentId(v);
                resetPage();
              }}
              options={departmentOptions}
              allLabel="All departments"
            />
            <SimpleSelect
              value={classId}
              onChange={(v) => {
                setClassId(v);
                setSectionName(ALL);
                resetPage();
              }}
              options={classOptions}
              allLabel="All classes"
            />
            <SimpleSelect
              value={sectionName}
              onChange={(v) => {
                setSectionName(v);
                resetPage();
              }}
              options={sectionOptions}
              allLabel="All sections"
            />
            <SimpleSelect
              value={status}
              onChange={(v) => {
                setStatus(v);
                resetPage();
              }}
              options={STUDENT_STATUSES}
              allLabel="All statuses"
            />
          </div>

          {canManage && selected.length > 0 && (
            <div className="flex flex-wrap items-center gap-3 rounded-lg bg-muted px-4 py-2 text-sm">
              <span className="font-medium">{selected.length} selected</span>
              <Button size="sm" onClick={() => setPromoteOpen(true)}>
                <TrendingUp className="size-4" /> Promote
              </Button>
              <Button size="sm" variant="outline" onClick={() => setGraduateOpen(true)}>
                <GraduationCap className="size-4" /> Graduate
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setSelected([])}>
                Clear
              </Button>
            </div>
          )}

          {isError ? (
            <div className="flex flex-col items-center gap-3 py-12 text-center">
              <p className="text-sm text-destructive">Failed to load students.</p>
              <Button variant="outline" onClick={() => refetch()}>
                Retry
              </Button>
            </div>
          ) : (
            <div className="rounded-lg border">
              <Table>
                <TableHeader>
                  <TableRow>
                    {canManage && (
                      <TableHead className="w-10">
                        <Checkbox checked={allSelected} onCheckedChange={toggleAll} aria-label="Select all" />
                      </TableHead>
                    )}
                    <TableHead>Student</TableHead>
                    <TableHead>Department</TableHead>
                    <TableHead>Class</TableHead>
                    <TableHead>Roll</TableHead>
                    <TableHead className="hidden lg:table-cell">Primary guardian</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading ? (
                    Array.from({ length: 5 }).map((_, i) => (
                      <TableRow key={i}>
                        {Array.from({ length: colCount }).map((__, j) => (
                          <TableCell key={j}>
                            <Skeleton className="h-6 w-full max-w-32" />
                          </TableCell>
                        ))}
                      </TableRow>
                    ))
                  ) : students.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={colCount}>
                        <div className="flex flex-col items-center gap-2 py-12 text-center text-muted-foreground">
                          <UserX className="size-10" />
                          <p className="font-medium text-foreground">No students found</p>
                          <p className="text-sm">Try changing your search or filters.</p>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : (
                    students.map((s) => {
                      const g = s.guardians?.[0]?.guardian;
                      return (
                        <TableRow key={s.id}>
                          {canManage && (
                            <TableCell>
                              <Checkbox
                                checked={selected.includes(s.id)}
                                disabled={s.status !== "ACTIVE"}
                                onCheckedChange={() => toggle(s.id)}
                                aria-label={`Select ${fullName(s)}`}
                              />
                            </TableCell>
                          )}
                          <TableCell>
                            <Link href={`/students/${s.id}`} className="flex items-center gap-3 hover:underline">
                              <Avatar className="size-9">
                                <AvatarImage src={s.photoUrl ?? undefined} alt={s.firstName} />
                                <AvatarFallback>{getInitials(s.firstName, s.lastName)}</AvatarFallback>
                              </Avatar>
                              <div className="min-w-0">
                                <p className="truncate font-medium">{fullName(s)}</p>
                                <p className="text-xs text-muted-foreground">{s.studentId}</p>
                              </div>
                            </Link>
                          </TableCell>
                          <TableCell>
                            {s.department ? <Badge variant="secondary">{s.department.name}</Badge> : "—"}
                          </TableCell>
                          <TableCell>
                            {s.schoolClass ? `${s.schoolClass.name}${s.section ? ` - ${s.section.name}` : ""}` : "—"}
                          </TableCell>
                          <TableCell>{s.rollNumber ?? "—"}</TableCell>
                          <TableCell className="hidden lg:table-cell">
                            {g ? (
                              <div>
                                <p className="text-sm">{fullName(g)}</p>
                                <p className="text-xs text-muted-foreground">{g.phone}</p>
                              </div>
                            ) : (
                              "—"
                            )}
                          </TableCell>
                          <TableCell>
                            <Badge variant={statusVariant(s.status)}>{humanize(s.status)}</Badge>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </div>
          )}

          {meta && meta.total > 0 && (
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">
                Page {meta.page} of {meta.totalPages} · {meta.total} students
              </p>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                  <ChevronLeft className="size-4" /> Prev
                </Button>
                <Button variant="outline" size="sm" disabled={page >= meta.totalPages} onClick={() => setPage((p) => p + 1)}>
                  Next <ChevronRight className="size-4" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {promoteOpen && (
        <PromoteDialog
          studentIds={selected}
          onClose={() => setPromoteOpen(false)}
          onDone={() => {
            setPromoteOpen(false);
            setSelected([]);
          }}
        />
      )}
      {graduateOpen && (
        <ConfirmDialog
          title={`Graduate ${selected.length} student(s)?`}
          description="They will be marked as graduated and removed from their sections. Their login accounts (if any) will be deactivated."
          confirmLabel="Graduate"
          onConfirm={() => graduate.mutate()}
          onClose={() => setGraduateOpen(false)}
        />
      )}
    </div>
  );
}



