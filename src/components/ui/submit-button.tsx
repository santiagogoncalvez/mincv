"use client";

import { Loader2 } from "lucide-react";
import { Button, type ButtonProps } from "@/components/ui/button";

interface SubmitButtonProps extends ButtonProps {
  loading: boolean;
  text: string;
  loadingText: string;
}

export function SubmitButton({
  loading,
  text,
  loadingText,
  disabled,
  ...props
}: SubmitButtonProps) {
  return (
    <Button type="submit" disabled={loading || disabled} {...props}>
      {loading && (
        <Loader2 className="mr-2 size-4 animate-spin" aria-hidden="true" />
      )}
      {loading ? loadingText : text}
    </Button>
  );
}
