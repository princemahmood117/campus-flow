"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { FormField } from "@/components/common/form-field";
import { PasswordInput } from "@/components/common/password-input";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { getErrorMessage } from "@/lib/api";
import { PASSWORD_HINT, PASSWORD_RE } from "@/lib/people-schemas";

interface Props {
  title: string;
  description: string;
  onSubmit: (password: string) => Promise<{ message: string }>;
  onClose: () => void;
}

// Render only when needed: {open && <CreateAccountDialog ... />}
export function CreateAccountDialog({ title, description, onSubmit, onClose }: Props) {
  const queryClient = useQueryClient();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  const submit = async () => {
    if (!PASSWORD_RE.test(password)) {
      setError(PASSWORD_HINT);
      return;
    }
    setError("");
    setPending(true);
    try {
      const res = await onSubmit(password);
      toast.success(res.message);
      queryClient.invalidateQueries();
      onClose();
    } catch (e) {
      toast.error(getErrorMessage(e));
      setPending(false);
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
          className="space-y-4"
        >
          <FormField label="Initial password" htmlFor="account-password" error={error}>
            <PasswordInput
              id="account-password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </FormField>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending && <Loader2 className="animate-spin" />}
              Create login
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

