"use client";

import { useState, type ReactNode } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Inbox, Loader2, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { Controller, useForm, type FieldValues, type Resolver } from "react-hook-form";
import { toast } from "sonner";
import type { ZodType } from "zod";
import { FormField } from "@/components/common/form-field";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { useDebounce } from "@/hooks/use-debounce";
import { getErrorMessage } from "@/lib/api";
import type { CrudApi } from "@/lib/school-api";
import { cn } from "@/lib/utils";

const NONE = "__none__";

export interface FieldDef {
  name: string;
  label: string;
  type: "text" | "number" | "textarea" | "select" | "date" | "time" | "checkbox" | "password";
  required?: boolean;
  nullable?: boolean; // blank is sent as null (so a value can be cleared)
  createOnly?: boolean; // only shown when creating
  group?: string; // nests the value under this key in the payload, e.g. account.password
  placeholder?: string;
  step?: string;
  options?: { value: string; label: string }[];
  defaultValue?: unknown;
}

export interface ColumnDef<T> {
  header: string;
  cell: (row: T) => ReactNode;
  className?: string;
}

interface Props<T extends { id: string }> {
  title: string;
  description?: string;
  singular: string;
  queryKey: string;
  api: CrudApi<T>;
  columns: ColumnDef<T>[];
  fields: FieldDef[];
  schema: ZodType;
  listParams?: object;
  searchable?: boolean;
  extraActions?: (row: T) => ReactNode;

  canDelete?: boolean;
}

function toDefaults(fields: FieldDef[], row?: object | null) {
  const source = (row ?? {}) as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const f of fields) {
    const v = source[f.name] ?? f.defaultValue;
    if (f.type === "checkbox") out[f.name] = Boolean(v);
    else if (f.type === "number") out[f.name] = v ?? undefined;
    else if (f.type === "date") out[f.name] = typeof v === "string" ? v.slice(0, 10) : "";
    else out[f.name] = v ?? "";
  }
  return out;
}

// function buildPayload(values: FieldValues, fields: FieldDef[]) {
//   const payload: Record<string, unknown> = {};
//   for (const f of fields) {
//     const v = values[f.name];
//     if (f.type === "checkbox") {
//       payload[f.name] = Boolean(v);
//     } else if (v === "" || v === undefined || v === null || (typeof v === "number" && Number.isNaN(v))) {
//       if (f.nullable) payload[f.name] = null;
//     } else {
//       payload[f.name] = typeof v === "string" ? v.trim() : v;
//     }
//   }
//   return payload;
// }

function buildPayload(values: FieldValues, fields: FieldDef[]) {
  const payload: Record<string, unknown> = {};
  for (const f of fields) {
    const v = values[f.name];
    const empty = v === "" || v === undefined || v === null || (typeof v === "number" && Number.isNaN(v));

    if (f.group) {
      if (!empty) payload[f.group] = { ...(payload[f.group] as object | undefined), [f.name]: v };
      continue;
    }
    if (f.type === "checkbox") {
      payload[f.name] = Boolean(v);
    } else if (empty) {
      if (f.nullable) payload[f.name] = null;
    } else {
      payload[f.name] = typeof v === "string" ? v.trim() : v;
    }
  }
  return payload;
}


function ResourceForm({
  fields,
  schema,
  defaults,
  isEdit,
  submitting,
  onSubmit,
  onCancel,
}: {
  fields: FieldDef[];
  schema: ZodType;
  defaults: Record<string, unknown>;
  isEdit: boolean;
  submitting: boolean;
  onSubmit: (payload: Record<string, unknown>) => void;
  onCancel: () => void;
}) {

    const visibleFields = fields.filter((f) => !(isEdit && f.createOnly));

    const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<FieldValues>({

    // resolver: zodResolver(schema) as unknown as Resolver<FieldValues>,

    resolver: zodResolver(schema as never) as unknown as Resolver<FieldValues>,
    
    defaultValues: defaults,
  });

  return (
    <form onSubmit={handleSubmit((values) => onSubmit(buildPayload(values, visibleFields)))} className="space-y-4" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        {visibleFields.map((f) => {
          const id = `field-${f.name}`;
          const error = errors[f.name]?.message as string | undefined;
          const wide = f.type === "textarea";

          if (f.type === "checkbox") {
            return (
              <div key={f.name} className="flex items-center sm:col-span-2">
                <Controller
                  name={f.name}
                  control={control}
                  render={({ field }) => (
                    <label className="flex items-center gap-2 text-sm font-medium">
                      <Checkbox checked={!!field.value} onCheckedChange={(c) => field.onChange(c === true)} />
                      {f.label}
                    </label>
                  )}
                />
              </div>
            );
          }

          return (
            <div key={f.name} className={cn(wide && "sm:col-span-2")}>
              <FormField label={f.required ? `${f.label} *` : f.label} htmlFor={id} error={error}>
                {f.type === "textarea" ? (
                  <Textarea id={id} rows={3} placeholder={f.placeholder} {...register(f.name)} />
                ) : f.type === "select" ? (
                  <Controller
                    name={f.name}
                    control={control}
                    render={({ field }) => (
                      <Select
                        value={field.value ? String(field.value) : f.required ? "" : NONE}
                        onValueChange={(v) => field.onChange(v === NONE ? "" : v)}
                      >
                        <SelectTrigger id={id} className="w-full">
                          <SelectValue placeholder={f.placeholder ?? "Select..."} />
                        </SelectTrigger>
                        <SelectContent>
                          {!f.required && <SelectItem value={NONE}>None</SelectItem>}
                          {f.options?.map((o) => (
                            <SelectItem key={o.value} value={o.value}>
                              {o.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                ) : f.type === "number" ? (
                  <Input
                    id={id}
                    type="number"
                    step={f.step}
                    placeholder={f.placeholder}
                    {...register(f.name, {
                      setValueAs: (v) => (v === "" || v === null || v === undefined ? undefined : Number(v)),
                    })}
                  />
                ) : (
                  <Input id={id} type={f.type} placeholder={f.placeholder} {...register(f.name)} />
                )}
              </FormField>
            </div>
          );
        })}
      </div>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={submitting}>
          {submitting && <Loader2 className="animate-spin" />}
          {isEdit ? "Save changes" : "Create"}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function ResourceManager<T extends { id: string }>({
  title,
  description,
  singular,
  queryKey,
  api,
  columns,
  fields,
  schema,
  listParams,
  searchable = true,
  extraActions,
  canDelete = true

}: Props<T>) {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search);
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<T | null>(null);
  const [deleting, setDeleting] = useState<T | null>(null);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["school", queryKey, listParams, debouncedSearch],
    queryFn: () => api.list({ ...listParams, search: debouncedSearch || undefined, all: true }),
  });
  const rows = data?.data ?? [];

  const closeDialog = () => {
    setCreating(false);
    setEditing(null);
  };

  const save = useMutation({
    mutationFn: ({ id, body }: { id?: string; body: object }) => (id ? api.update(id, body) : api.create(body)),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ["school"] });
      closeDialog();
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  const remove = useMutation({
    mutationFn: (id: string) => api.remove(id),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ["school"] });
      setDeleting(null);
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
      setDeleting(null);
    },
  });


  return (
    <Card>
      <CardContent className="space-y-4 pt-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold">{title}</h2>
            {description && <p className="text-sm text-muted-foreground">{description}</p>}
          </div>
          <Button onClick={() => setCreating(true)}>
            <Plus className="size-4" /> Add {singular}
          </Button>
        </div>

        {searchable && (
          <div className="relative max-w-sm">
            <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder={`Search ${title.toLowerCase()}...`}
              className="pl-9"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        )}

        {isError ? (
          <div className="flex flex-col items-center gap-3 py-12 text-center">
            <p className="text-sm text-destructive">Failed to load {title.toLowerCase()}.</p>
            <Button variant="outline" onClick={() => refetch()}>
              Retry
            </Button>
          </div>
        ) : (
          <div className="rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  {columns.map((c) => (
                    <TableHead key={c.header} className={c.className}>
                      {c.header}
                    </TableHead>
                  ))}
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  Array.from({ length: 4 }).map((_, i) => (
                    <TableRow key={i}>
                      {columns.map((c) => (
                        <TableCell key={c.header} className={c.className}>
                          <Skeleton className="h-5 w-24" />
                        </TableCell>
                      ))}
                      <TableCell>
                        <Skeleton className="ml-auto h-8 w-20" />
                      </TableCell>
                    </TableRow>
                  ))
                ) : rows.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={columns.length + 1}>
                      <div className="flex flex-col items-center gap-2 py-12 text-center text-muted-foreground">
                        <Inbox className="size-10" />
                        <p className="font-medium text-foreground">No {title.toLowerCase()} yet</p>
                        <p className="text-sm">Click &quot;Add {singular}&quot; to create the first one.</p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  rows.map((row) => (
                    <TableRow key={row.id}>
                      {columns.map((c) => (
                        <TableCell key={c.header} className={c.className}>
                          {c.cell(row)}
                        </TableCell>
                      ))}
                      <TableCell>
                        <div className="flex items-center justify-end gap-1">
                          {extraActions?.(row)}
                          <Button variant="ghost" size="icon" onClick={() => setEditing(row)} aria-label="Edit">
                            <Pencil className="size-4" />
                          </Button>
                          {/* <Button
                            variant="ghost"
                            size="icon"
                            className="text-destructive hover:text-destructive"
                            onClick={() => setDeleting(row)}
                            aria-label="Delete"
                          >
                            <Trash2 className="size-4" />
                          </Button> */}
                          {canDelete && (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="text-destructive hover:text-destructive"
                              onClick={() => setDeleting(row)}
                              aria-label="Delete"
                            >
                              <Trash2 className="size-4" />
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>

      <Dialog open={creating || !!editing} onOpenChange={(open) => !open && closeDialog()}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>{editing ? `Edit ${singular}` : `Add ${singular}`}</DialogTitle>
            <DialogDescription>Fields marked * are required.</DialogDescription>
          </DialogHeader>
          <ResourceForm
            key={editing?.id ?? "new"}
            fields={fields}
            schema={schema}
            defaults={toDefaults(fields, editing)}
            isEdit={!!editing}
            submitting={save.isPending}
            onSubmit={(body) => save.mutate({ id: editing?.id, body })}
            onCancel={closeDialog}
          />
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleting} onOpenChange={(open) => !open && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this {singular}?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. If it is used by other records, the delete will be blocked.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => deleting && remove.mutate(deleting.id)}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}