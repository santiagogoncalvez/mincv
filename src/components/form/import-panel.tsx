"use client";

import { FileUp, Loader2, Sparkles, Type } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { parseResumeJson } from "@/lib/resume-schema";
import type { ResumeData } from "@/lib/types";

interface ImportPanelProps {
  onApply: (data: Partial<ResumeData>) => void;
}

export function ImportPanel({ onApply }: ImportPanelProps) {
  const [mode, setMode] = useState<"file" | "text">("file");
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  async function runImport(payload: { text?: string; file?: File }) {
    setError(null);
    setLoading(true);
    try {
      const body = new FormData();
      if (payload.text?.trim()) body.set("text", payload.text.trim());
      if (payload.file) body.set("file", payload.file);

      const response = await fetch("/api/ai/importar", {
        method: "POST",
        body,
      });
      const json = (await response.json()) as {
        ok?: boolean;
        data?: Partial<ResumeData>;
        error?: string;
      };

      if (!response.ok || !json.ok || !json.data) {
        setError(json.error ?? "No se pudo importar el currículum.");
        return;
      }

      onApply(json.data);
      setText("");
      setFileName(null);
      if (fileRef.current) fileRef.current.value = "";
      toast.success("Datos cargados. Revisá cada sección antes de guardar.");
    } catch {
      setError("No se pudo conectar. Revisá tu conexión e intentá de nuevo.");
    } finally {
      setLoading(false);
    }
  }

  async function handleFileChange(file: File | null) {
    if (!file) return;
    setFileName(file.name);
    setError(null);
    await runImport({ file });
    if (fileRef.current) fileRef.current.value = "";
  }

  async function handleTextImport() {
    if (!text.trim()) {
      setError("Pegá el texto de tu currículum para continuar.");
      return;
    }
    await runImport({ text });
  }

  function handleJsonImport() {
    setError(null);
    if (!text.trim()) {
      setError("Pegá un JSON primero.");
      return;
    }
    const result = parseResumeJson(text);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    onApply(result.data);
    setText("");
    toast.success("JSON cargado en el formulario.");
  }

  return (
    <div className="space-y-4">
      {mode === "file" ? (
        <div className="space-y-3">
          <input
            ref={fileRef}
            id="import-file"
            type="file"
            accept=".txt,.md,.pdf,.docx,text/plain,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            className="sr-only"
            onChange={(e) => {
              const file = e.target.files?.[0] ?? null;
              void handleFileChange(file);
            }}
            disabled={loading}
          />

          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={loading}
            className="flex min-h-44 w-full flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-input bg-secondary/30 px-6 py-8 text-center transition-colors hover:bg-secondary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-70"
          >
            {loading ? (
              <Loader2
                className="size-8 animate-spin text-muted-foreground"
                aria-hidden="true"
              />
            ) : (
              <FileUp
                className="size-8 text-muted-foreground"
                aria-hidden="true"
              />
            )}
            <div className="space-y-1">
              <p className="text-base font-medium">
                {loading ? "Leyendo tu CV…" : "Subí tu archivo"}
              </p>
              <p className="text-sm text-muted-foreground">
                {loading
                  ? (fileName ?? "Estamos extrayendo los datos con IA.")
                  : "PDF, DOCX o TXT. Al subirlo se completa automáticamente."}
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setMode("text")}
            disabled={loading}
            className="inline-flex items-center gap-2 text-sm text-muted-foreground underline-offset-4 hover:underline disabled:opacity-50"
          >
            <Type className="size-4" aria-hidden="true" />
            Prefiero pegar el texto
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          <Field>
            <FieldLabel htmlFor="import-text">Texto del CV</FieldLabel>
            <FieldDescription>
              Pegá el texto de tu currículum. También podés pegar un JSON
              exportado.
            </FieldDescription>
            <Textarea
              id="import-text"
              rows={7}
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                setError(null);
              }}
              placeholder="Pegá acá tu currículum…"
              disabled={loading}
            />
          </Field>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              onClick={handleTextImport}
              disabled={loading}
            >
              {loading ? (
                <Loader2
                  className="mr-2 size-4 animate-spin"
                  aria-hidden="true"
                />
              ) : (
                <Sparkles className="mr-2 size-4" aria-hidden="true" />
              )}
              {loading ? "Leyendo tu CV…" : "Completar con IA"}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={handleJsonImport}
              disabled={loading}
            >
              Cargar JSON
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => setMode("file")}
              disabled={loading}
            >
              Volver a subir archivo
            </Button>
          </div>
        </div>
      )}

      <FieldError error={error} />
      <p className="text-sm text-muted-foreground">
        La IA solo rellena el formulario: siempre podés revisar y corregir cada
        dato antes de guardar.
      </p>
    </div>
  );
}
