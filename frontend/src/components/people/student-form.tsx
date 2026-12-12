
"use client";

import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { Controller, useFieldArray, useForm, type Resolver } from "react-hook-form";
import { toast } from "sonner";
import { FormField } from "@/components/common/form-field";
import { FormSelect } from "@/components/common/form-select";
import { PasswordInput } from "@/components/common/password-input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { getErrorMessage } from "@/lib/api";
import { BLOOD_GROUPS, GENDERS, GUARDIAN_RELATIONS } from "@/lib/people-options";
import { studentsApi } from "@/lib/people-api";
import { studentCreateSchema, studentEditSchema, type StudentFormValues } from "@/lib/people-schemas";
import { classesApi, sectionsApi, departmentsApi } from "@/lib/school-api";
import type { StudentDetail } from "@/types/people";



const emptyGuardian = (isPrimary: boolean): StudentFormValues["guardians"][number] => ({
  id: undefined,
  relation: "FATHER",
  firstName: "",
  lastName: "",
  phone: "",
  email: "",
  occupation: "",
  address: "",
  isPrimary,
});

const emptyValues: StudentFormValues = {
  firstName: "",
  lastName: "",
  dateOfBirth: "",
  gender: "",
  bloodGroup: "",
  address: "",
  phone: "",
  email: "",
  photoUrl: "",
  admissionDate: new Date().toISOString().slice(0, 10),
  classId: "",
  sectionId: "",
  rollNumber: undefined,
  guardians: [emptyGuardian(true)],
  password: "",
  departmentId: "",
};

const toFormValues = (s: StudentDetail): StudentFormValues => ({
  firstName: s.firstName,
  lastName: s.lastName,
  dateOfBirth: s.dateOfBirth.slice(0, 10),
  gender: s.gender,
  bloodGroup: s.bloodGroup ?? "",
  address: s.address ?? "",
  phone: s.phone ?? "",
  email: s.email ?? "",
  photoUrl: s.photoUrl ?? "",
  admissionDate: s.admissionDate.slice(0, 10),
  classId: s.schoolClass?.id ?? "",
  sectionId: s.section?.id ?? "",
  rollNumber: s.rollNumber ?? undefined,
  guardians: s.guardians.map((l) => ({
    id: l.guardianId,
    relation: l.relation,
    firstName: l.guardian.firstName,
    lastName: l.guardian.lastName,
    phone: l.guardian.phone,
    email: l.guardian.email ?? "",
    occupation: l.guardian.occupation ?? "",
    address: l.guardian.address ?? "",
    isPrimary: l.isPrimary,
  })),
  password: "",
  departmentId: s.department?.id ?? "",
});

const nul = (v?: string) => (v && v.trim() ? v.trim() : null);

function buildPayload(v: StudentFormValues, isEdit: boolean) {
  const base = {
    firstName: v.firstName.trim(),
    lastName: v.lastName.trim(),
    dateOfBirth: v.dateOfBirth,
    gender: v.gender,
    bloodGroup: nul(v.bloodGroup),
    address: nul(v.address),
    phone: nul(v.phone),
    email: nul(v.email),
    photoUrl: nul(v.photoUrl),
    admissionDate: v.admissionDate,
    departmentId: v.departmentId,
    guardians: v.guardians.map((g) => ({
      id: g.id || undefined,
      relation: g.relation,
      firstName: g.firstName.trim(),
      lastName: g.lastName.trim(),
      phone: g.phone.trim(),
      email: nul(g.email),
      occupation: nul(g.occupation),
      address: nul(g.address),
      isPrimary: g.isPrimary,
    })),
  };
  if (isEdit) return base;
  return {
    ...base,
    classId: v.classId,
    sectionId: v.sectionId,
    rollNumber: v.rollNumber,
    ...(v.password ? { account: { password: v.password } } : {}),
  };
}

export function StudentForm({ student }: { student?: StudentDetail }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const isEdit = !!student;

  const {
    register,
    control,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<StudentFormValues>({
    resolver: zodResolver(isEdit ? studentEditSchema : studentCreateSchema) as unknown as Resolver<StudentFormValues>,
    defaultValues: student ? toFormValues(student) : emptyValues,
  });

  const { fields, append, remove } = useFieldArray({ control, name: "guardians" });
  const classId = watch("classId");

  const classesQ = useQuery({
    queryKey: ["school", "classes-options"],
    queryFn: () => classesApi.list({ all: true }),
    enabled: !isEdit,
  });
  const sectionsQ = useQuery({
    queryKey: ["school", "sections-by-class", classId],
    queryFn: () => sectionsApi.list({ all: true, classId }),
    enabled: !isEdit && !!classId,
  });

  const departmentsQ = useQuery({
    queryKey: ["school", "departments-options"],
    queryFn: () => departmentsApi.list({ all: true }),
  });

  const departmentOptions = (departmentsQ.data?.data ?? []).map((d) => ({ value: d.id, label: d.name }));

  const classOptions = (classesQ.data?.data ?? []).map((c) => ({ value: c.id, label: c.name }));
  const sectionOptions = (sectionsQ.data?.data ?? []).map((s) => ({ value: s.id, label: s.name }));

  const save = useMutation({
    mutationFn: (v: StudentFormValues) => {
      const payload = buildPayload(v, isEdit);
      return isEdit ? studentsApi.update(student.id, payload) : studentsApi.create(payload);
    },
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ["students"] });
      router.push(`/students/${res.data.id}`);
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  return (
    <form onSubmit={handleSubmit((v) => save.mutate(v))} className="space-y-6" noValidate>
      <Card>
        <CardHeader>
          <CardTitle>Personal information</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <FormField label="First name *" htmlFor="firstName" error={errors.firstName?.message}>
            <Input id="firstName" {...register("firstName")} />
          </FormField>
          <FormField label="Last name *" htmlFor="lastName" error={errors.lastName?.message}>
            <Input id="lastName" {...register("lastName")} />
          </FormField>
          <FormField label="Date of birth *" htmlFor="dateOfBirth" error={errors.dateOfBirth?.message}>
            <Input id="dateOfBirth" type="date" {...register("dateOfBirth")} />
          </FormField>
          <FormField label="Gender *" htmlFor="gender" error={errors.gender?.message}>
            <FormSelect control={control} name="gender" id="gender" options={GENDERS} />
          </FormField>
          <FormField label="Blood group" htmlFor="bloodGroup" error={errors.bloodGroup?.message}>
            <FormSelect control={control} name="bloodGroup" id="bloodGroup" options={BLOOD_GROUPS} allowNone />
          </FormField>
          <FormField label="Phone" htmlFor="phone" error={errors.phone?.message}>
            <Input id="phone" type="tel" {...register("phone")} />
          </FormField>
          <FormField label="Email" htmlFor="email" error={errors.email?.message}>
            <Input id="email" type="email" {...register("email")} />
          </FormField>
          <FormField label="Photo URL" htmlFor="photoUrl" error={errors.photoUrl?.message}>
            <Input id="photoUrl" placeholder="https://..." {...register("photoUrl")} />
          </FormField>
          <div className="sm:col-span-2">
            <FormField label="Address" htmlFor="address" error={errors.address?.message}>
              <Input id="address" {...register("address")} />
            </FormField>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Admission</CardTitle>
          {isEdit && (
            <CardDescription>
              To change the class, section or roll number, use <strong>Transfer</strong> on the student profile.
            </CardDescription>
          )}
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <FormField label="Admission date *" htmlFor="admissionDate" error={errors.admissionDate?.message}>
            <Input id="admissionDate" type="date" {...register("admissionDate")} />
          </FormField>

            <FormField label="Department *" htmlFor="departmentId" error={errors.departmentId?.message}>
            <FormSelect
              control={control}
              name="departmentId"
              id="departmentId"
              options={departmentOptions}
              placeholder={departmentOptions.length ? "Select department..." : "No departments yet"}
            />
            {departmentsQ.isSuccess && departmentOptions.length === 0 && (
              <p className="text-xs text-muted-foreground">
                Create departments first under Subjects → Departments.
              </p>
            )}
          </FormField>


          {!isEdit && (
            <>
              <FormField label="Class *" htmlFor="classId" error={errors.classId?.message}>
                <FormSelect
                  control={control}
                  name="classId"
                  id="classId"
                  options={classOptions}
                  onChange={() => setValue("sectionId", "")}
                />
              </FormField>
              <FormField label="Section *" htmlFor="sectionId" error={errors.sectionId?.message}>
                <FormSelect
                  control={control}
                  name="sectionId"
                  id="sectionId"
                  options={sectionOptions}
                  disabled={!classId}
                  placeholder={classId ? "Select section..." : "Select a class first"}
                />
              </FormField>
              <FormField label="Roll number (auto if blank)" htmlFor="rollNumber" error={errors.rollNumber?.message}>
                <Input
                  id="rollNumber"
                  type="number"
                  {...register("rollNumber", {
                    setValueAs: (v) => (v === "" || v === null || v === undefined ? undefined : Number(v)),
                  })}
                />
              </FormField>
            </>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-start justify-between space-y-0">
          <div className="space-y-1.5">
            <CardTitle>Guardians</CardTitle>
            <CardDescription>
              Siblings share a guardian automatically when the same guardian email is used.
            </CardDescription>
          </div>
          {fields.length < 4 && (
            <Button type="button" variant="outline" size="sm" onClick={() => append(emptyGuardian(false))}>
              <Plus className="size-4" /> Add guardian
            </Button>
          )}
        </CardHeader>
        <CardContent className="space-y-4">
          {typeof errors.guardians?.message === "string" && (
            <p className="text-sm text-destructive">{errors.guardians.message}</p>
          )}
          {fields.map((field, i) => {
            const e = errors.guardians?.[i];
            return (
              <div key={field.id} className="space-y-4 rounded-lg border p-4">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium">Guardian {i + 1}</p>
                  <div className="flex items-center gap-3">
                    <Controller
                      control={control}
                      name={`guardians.${i}.isPrimary`}
                      render={({ field: f }) => (
                        <label className="flex items-center gap-2 text-sm">
                          <Checkbox
                            checked={!!f.value}
                            onCheckedChange={(c) => {
                              if (c === true) fields.forEach((_, j) => setValue(`guardians.${j}.isPrimary`, j === i));
                              else f.onChange(false);
                            }}
                          />
                          Primary contact
                        </label>
                      )}
                    />
                    {fields.length > 1 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="text-destructive hover:text-destructive"
                        onClick={() => remove(i)}
                        aria-label="Remove guardian"
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    )}
                  </div>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField label="Relation *" htmlFor={`g-rel-${i}`} error={e?.relation?.message}>
                    <FormSelect control={control} name={`guardians.${i}.relation`} id={`g-rel-${i}`} options={GUARDIAN_RELATIONS} />
                  </FormField>
                  <FormField label="Phone *" htmlFor={`g-phone-${i}`} error={e?.phone?.message}>
                    <Input id={`g-phone-${i}`} type="tel" {...register(`guardians.${i}.phone`)} />
                  </FormField>
                  <FormField label="First name *" htmlFor={`g-first-${i}`} error={e?.firstName?.message}>
                    <Input id={`g-first-${i}`} {...register(`guardians.${i}.firstName`)} />
                  </FormField>
                  <FormField label="Last name *" htmlFor={`g-last-${i}`} error={e?.lastName?.message}>
                    <Input id={`g-last-${i}`} {...register(`guardians.${i}.lastName`)} />
                  </FormField>
                  <FormField label="Email" htmlFor={`g-email-${i}`} error={e?.email?.message}>
                    <Input id={`g-email-${i}`} type="email" {...register(`guardians.${i}.email`)} />
                  </FormField>
                  <FormField label="Occupation" htmlFor={`g-occ-${i}`} error={e?.occupation?.message}>
                    <Input id={`g-occ-${i}`} {...register(`guardians.${i}.occupation`)} />
                  </FormField>
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>

      {!isEdit && (
        <Card>
          <CardHeader>
            <CardTitle>Login account (optional)</CardTitle>
            <CardDescription>
              Set a password to let the student sign in. Requires the student&apos;s email. Leave blank to skip.
            </CardDescription>
          </CardHeader>
          <CardContent className="max-w-sm">
            <FormField label="Initial password" htmlFor="password" error={errors.password?.message}>
              <PasswordInput id="password" autoComplete="new-password" {...register("password")} />
            </FormField>
          </CardContent>
        </Card>
      )}

      <div className="flex gap-3">
        <Button type="submit" disabled={save.isPending}>
          {save.isPending && <Loader2 className="animate-spin" />}
          {isEdit ? "Save changes" : "Admit student"}
        </Button>
        <Button type="button" variant="outline" onClick={() => router.back()}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

