"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { FormField } from "@/components/common/form-field";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { getErrorMessage } from "@/lib/api";
import { schoolApi } from "@/lib/school-api";
import { WEEK_DAYS } from "@/lib/school-options";
import { schoolProfileSchema, type SchoolProfileFormValues } from "@/lib/school-schemas";
import type { SchoolProfile } from "@/types/school";

const orNull = (v?: string) => (v && v.trim() ? v.trim() : null);

function ProfileFormInner({ profile }: { profile: SchoolProfile }) {
  const queryClient = useQueryClient();
  const [workingDays, setWorkingDays] = useState<number[]>(profile.workingDays);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<SchoolProfileFormValues>({
    resolver: zodResolver(schoolProfileSchema),
    defaultValues: {
      name: profile.name,
      motto: profile.motto ?? "",
      logoUrl: profile.logoUrl ?? "",
      address: profile.address ?? "",
      city: profile.city ?? "",
      country: profile.country ?? "",
      phone: profile.phone ?? "",
      email: profile.email ?? "",
      website: profile.website ?? "",
      establishedYear: profile.establishedYear ?? undefined,
    },
  });

  const logoUrl = watch("logoUrl");

  const save = useMutation({
    mutationFn: (v: SchoolProfileFormValues) => {
      if (workingDays.length === 0) throw new Error("Select at least one working day");
      return schoolApi.updateProfile({
        name: v.name.trim(),
        motto: orNull(v.motto),
        logoUrl: orNull(v.logoUrl),
        address: orNull(v.address),
        city: orNull(v.city),
        country: orNull(v.country),
        phone: orNull(v.phone),
        email: orNull(v.email),
        website: orNull(v.website),
        establishedYear: v.establishedYear ?? null,
        workingDays,
      });
    },
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ["school", "profile"] });
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  const toggleDay = (day: number, checked: boolean) =>
    setWorkingDays((d) => (checked ? [...d, day].sort((a, b) => a - b) : d.filter((x) => x !== day)));

  return (
    <form onSubmit={handleSubmit((v) => save.mutate(v))} className="space-y-6" noValidate>
      <Card>
        <CardHeader>
          <CardTitle>School information</CardTitle>
          <CardDescription>Shown on report cards, receipts and notices.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <FormField label="School name *" htmlFor="name" error={errors.name?.message}>
            <Input id="name" {...register("name")} />
          </FormField>
          <FormField label="Motto" htmlFor="motto" error={errors.motto?.message}>
            <Input id="motto" {...register("motto")} />
          </FormField>
          <FormField label="Established year" htmlFor="establishedYear" error={errors.establishedYear?.message}>
            <Input
              id="establishedYear"
              type="number"
              {...register("establishedYear", {
                setValueAs: (v) => (v === "" || v === null || v === undefined ? undefined : Number(v)),
              })}
            />
          </FormField>
          <FormField label="Logo URL" htmlFor="logoUrl" error={errors.logoUrl?.message}>
            <div className="flex items-center gap-3">
              <Input id="logoUrl" placeholder="https://..." {...register("logoUrl")} />
              {logoUrl && !errors.logoUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={logoUrl} alt="Logo preview" className="size-10 rounded border object-contain" />
              )}
            </div>
          </FormField>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Contact</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <FormField label="Address" htmlFor="address" error={errors.address?.message}>
              <Textarea id="address" rows={2} {...register("address")} />
            </FormField>
          </div>
          <FormField label="City" htmlFor="city" error={errors.city?.message}>
            <Input id="city" {...register("city")} />
          </FormField>
          <FormField label="Country" htmlFor="country" error={errors.country?.message}>
            <Input id="country" {...register("country")} />
          </FormField>
          <FormField label="Phone" htmlFor="phone" error={errors.phone?.message}>
            <Input id="phone" type="tel" {...register("phone")} />
          </FormField>
          <FormField label="Email" htmlFor="email" error={errors.email?.message}>
            <Input id="email" type="email" {...register("email")} />
          </FormField>
          <div className="sm:col-span-2">
            <FormField label="Website" htmlFor="website" error={errors.website?.message}>
              <Input id="website" placeholder="https://..." {...register("website")} />
            </FormField>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Working days</CardTitle>
          <CardDescription>Used later by the timetable and attendance.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-4">
          {WEEK_DAYS.map((d) => (
            <label key={d.value} className="flex items-center gap-2 text-sm font-medium">
              <Checkbox
                checked={workingDays.includes(d.value)}
                onCheckedChange={(c) => toggleDay(d.value, c === true)}
              />
              {d.label}
            </label>
          ))}
        </CardContent>
      </Card>

      <Button type="submit" disabled={save.isPending}>
        {save.isPending && <Loader2 className="animate-spin" />}
        Save profile
      </Button>
    </form>
  );
}

export function SchoolProfileForm() {
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["school", "profile"],
    queryFn: () => schoolApi.getProfile(),
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-48 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="flex flex-col items-center gap-3 py-12 text-center">
        <p className="text-sm text-destructive">Failed to load the school profile.</p>
        <Button variant="outline" onClick={() => refetch()}>
          Retry
        </Button>
      </div>
    );
  }

  return <ProfileFormInner profile={data.data} />;
}