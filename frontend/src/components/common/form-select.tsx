"use client";

import { Controller, type Control, type FieldValues, type Path } from "react-hook-form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const NONE = "__none__";

interface Props<T extends FieldValues> {
  control: Control<T>;
  name: Path<T>;
  options: { value: string; label: string }[];
  placeholder?: string;
  allowNone?: boolean;
  id?: string;
  disabled?: boolean;
  onChange?: (value: string) => void;
}

export function FormSelect<T extends FieldValues>({
  control,
  name,
  options,
  placeholder = "Select...",
  allowNone,
  id,
  disabled,
  onChange,
}: Props<T>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field }) => (
        <Select
          value={field.value ? String(field.value) : allowNone ? NONE : ""}
          onValueChange={(v) => {
            const next = v === NONE ? "" : v;
            field.onChange(next);
            onChange?.(next);
          }}
          disabled={disabled}
        >
          <SelectTrigger id={id} className="w-full">
            <SelectValue placeholder={placeholder} />
          </SelectTrigger>
          <SelectContent>
            {allowNone && <SelectItem value={NONE}>None</SelectItem>}
            {options.map((o) => (
              <SelectItem key={o.value} value={o.value}>
                {o.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
    />
  );
}