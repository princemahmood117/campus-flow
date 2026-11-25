
"use client";

import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { StudentForm } from "@/components/people/student-form";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { studentsApi } from "@/lib/people-api";

export function StudentEdit() {
  const { id } = useParams<{ id: string }>();
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["students", "detail", id],
    queryFn: () => studentsApi.get(id),
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-56 w-full" />
        <Skeleton className="h-40 w-full" />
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
  return <StudentForm student={data.data} />;
}

