"use client";

import { X } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

interface TagInputProps {
  id: string;
  value: string[];
  onChange: (next: string[]) => void;
  placeholder?: string;
  invalid?: boolean;
  max?: number;
}

/** Lista de textos cortos (habilidades, etiquetas, tecnologías). */
export function TagInput({
  id,
  value,
  onChange,
  placeholder = "Escribí y presioná Enter",
  invalid,
  max = 30,
}: TagInputProps) {
  const [draft, setDraft] = useState("");

  function add() {
    const clean = draft.trim();
    if (!clean || value.length >= max) return;
    if (value.some((item) => item.toLowerCase() === clean.toLowerCase())) {
      setDraft("");
      return;
    }
    onChange([...value, clean]);
    setDraft("");
  }

  function remove(index: number) {
    onChange(value.filter((_, i) => i !== index));
  }

  return (
    <div
      className={cn(
        "flex min-h-11 flex-wrap items-center gap-1.5 rounded-lg border border-input bg-background px-2 py-2 text-base focus-within:ring-2 focus-within:ring-ring",
        invalid && "border-destructive focus-within:ring-destructive"
      )}
    >
      {value.map((item, index) => (
        <span
          // biome-ignore lint/suspicious/noArrayIndexKey: etiquetas controladas y sin reordenamiento
          key={`${item}-${index}`}
          className="inline-flex items-center gap-1 rounded-md bg-secondary px-2 py-1 text-sm text-secondary-foreground"
        >
          {item}
          <button
            type="button"
            onClick={() => remove(index)}
            aria-label={`Quitar ${item}`}
            className="rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <X className="size-3" aria-hidden="true" />
          </button>
        </span>
      ))}
      <input
        id={id}
        type="text"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={add}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === ",") {
            e.preventDefault();
            add();
          } else if (e.key === "Backspace" && !draft && value.length > 0) {
            remove(value.length - 1);
          }
        }}
        placeholder={value.length === 0 ? placeholder : ""}
        aria-invalid={invalid || undefined}
        className="min-w-[8rem] flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground"
      />
    </div>
  );
}
