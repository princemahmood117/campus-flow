"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { PageHeader } from "@/components/common/page-header";
import { SimpleSelect } from "@/components/common/simple-select";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getErrorMessage } from "@/lib/api";
import { ADMIN_ROLES } from "@/lib/constants";
import { roomsApi, sectionsApi } from "@/lib/school-api";
import { timetableApi } from "@/lib/timetable-api";
import { useAuthStore } from "@/store/auth-store";

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const DEFAULT_ROOM = "DEFAULT";

interface Cell {
  day: number;
  periodId: string;
  id?: string;
  subjectId: string;
  roomId: string;
}

export function TimetableView() {
  const user = useAuthStore((s) => s.user);
  const isAdmin = !!user && ADMIN_ROLES.includes(user.role);
  const qc = useQueryClient();
  const [sectionId, setSectionId] = useState("");
  const [cell, setCell] = useState<Cell | null>(null);

  const sections = useQuery({
    queryKey: ["school", "sections-options"],
    queryFn: async () => (await sectionsApi.list({ all: true })).data,
    enabled: isAdmin,
  });
  const rooms = useQuery({
    queryKey: ["school", "rooms-options"],
    queryFn: async () => (await roomsApi.list({ all: true })).data,
    enabled: isAdmin,
  });
  const table = useQuery({
    queryKey: ["timetable", user?.id, isAdmin ? sectionId : "me"],
    queryFn: async () => (await (isAdmin ? timetableApi.bySection(sectionId) : timetableApi.mine())).data,
    enabled: !!user && (!isAdmin || !!sectionId),
  });

  const change = useMutation({
    mutationFn: (action: "save" | "clear") =>
      action === "clear"
        ? timetableApi.remove(cell!.id!)
        : timetableApi.saveSlot({
            sectionId,
            day: cell!.day,
            periodId: cell!.periodId,
            subjectId: cell!.subjectId,
            roomId: cell!.roomId === DEFAULT_ROOM ? null : cell!.roomId,
          }),
    onSuccess: (res) => {
      toast.success(res.message);
      setCell(null);
      qc.invalidateQueries({ queryKey: ["timetable"] });
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  const data = table.data;

  return (
    <div className="space-y-6">
      <PageHeader
        title={isAdmin ? "Timetable" : "My timetable"}
        description={data ? `Academic year ${data.year}` : "Weekly class routine"}
        actions={
          isAdmin && (
            <SimpleSelect
              className="w-full sm:w-60"
              value={sectionId}
              onChange={setSectionId}
              placeholder="Choose a section"
              options={(sections.data ?? []).map((s) => ({ value: s.id, label: `${s.schoolClass?.name} - ${s.name}` }))}
            />
          )
        }
      />

      {isAdmin && !sectionId ? (
        <p className="py-16 text-center text-muted-foreground">Choose a section to view or edit its timetable.</p>
      ) : table.isLoading ? (
        <Skeleton className="h-72 w-full" />
      ) : table.isError ? (
        <p className="py-16 text-center text-destructive">{getErrorMessage(table.error)}</p>
      ) : !data || !data.periods.length ? (
        <p className="py-16 text-center text-muted-foreground">No periods yet. Add them under School Setup, Timings.</p>
      ) : !isAdmin && !data.entries.length ? (
        <p className="py-16 text-center text-muted-foreground">No classes are scheduled for you yet.</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Period</TableHead>
                {data.workingDays.map((d) => (
                  <TableHead key={d} className="min-w-36">{DAYS[d]}</TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.periods.map((p) => (
                <TableRow key={p.id}>
                  <TableCell>
                    <div className="font-medium">{p.name}</div>
                    <div className="text-xs text-muted-foreground">{p.startTime} to {p.endTime}</div>
                  </TableCell>
                  {p.isBreak ? (
                    <TableCell colSpan={data.workingDays.length} className="bg-muted/50 text-center text-muted-foreground">
                      Break
                    </TableCell>
                  ) : (
                    data.workingDays.map((d) => {
                      // a teacher may have legacy overlaps, so show every match
                      const slots = data.entries.filter((e) => e.day === d && e.periodId === p.id);
                      const content = slots.length ? (
                        slots.map((s) => (
                          <span key={s.id} className="block">
                            <span className="block font-medium">{s.subject.name}</span>
                            <span className="block text-xs text-muted-foreground">
                              {isAdmin ? (s.teacherName ?? "No active teacher") : user?.role === "TEACHER" ? s.sectionLabel : s.teacherName}
                            </span>
                            {s.roomName && <span className="block text-xs text-muted-foreground">{s.roomName}</span>}
                          </span>
                        ))
                      ) : (
                        <span className="text-muted-foreground">{isAdmin ? "Add" : "Free"}</span>
                      );
                      return (
                        <TableCell key={d}>
                          {isAdmin ? (
                            <button
                              type="button"
                              className="w-full rounded-md p-2 text-left hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
                              aria-label={`Edit ${DAYS[d]}, ${p.name}`}
                              onClick={() =>
                                setCell({ day: d, periodId: p.id, id: slots[0]?.id, subjectId: slots[0]?.subject.id ?? "", roomId: slots[0]?.roomId ?? DEFAULT_ROOM })
                              }
                            >
                              {content}
                            </button>
                          ) : (
                            content
                          )}
                        </TableCell>
                      );
                    })
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {cell && data && (
        <Dialog open onOpenChange={(open) => !open && setCell(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{DAYS[cell.day]}, {data.periods.find((p) => p.id === cell.periodId)?.name}</DialogTitle>
            </DialogHeader>
            {data.options.length ? (
              <>
                <SimpleSelect
                  value={cell.subjectId}
                  onChange={(subjectId) => setCell({ ...cell, subjectId })}
                  placeholder="Choose a subject"
                  options={data.options.map((o) => ({ value: o.subjectId, label: o.label }))}
                />
                <SimpleSelect
                  value={cell.roomId}
                  onChange={(roomId) => setCell({ ...cell, roomId })}
                  options={[{ value: DEFAULT_ROOM, label: "Section's own room" }, ...(rooms.data ?? []).map((r) => ({ value: r.id, label: r.name }))]}
                />
              </>
            ) : (
              <p className="text-sm text-muted-foreground">No teachers are assigned to this section. Assign them from a teacher&apos;s profile first.</p>
            )}
            <div className="flex justify-end gap-2">
              {cell.id && (
                <Button variant="outline" disabled={change.isPending} onClick={() => change.mutate("clear")}>
                  Clear period
                </Button>
              )}
              <Button disabled={change.isPending || !data.options.some((o) => o.subjectId === cell.subjectId)} onClick={() => change.mutate("save")}>
                Save period
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}