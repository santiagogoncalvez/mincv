"use client";

import {
  ArrowLeft,
  Braces,
  FileUp,
  Loader2,
  Sparkles,
  Type,
} from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { FieldError } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { parseResumeJson } from "@/lib/resume-schema";
import type { ResumeData } from "@/lib/types";

interface ImportPanelProps {
  onApply: (data: Partial<ResumeData>) => void;
}

type Mode = "file" | "text" | "json";

const MODE_HEADER: Record<Mode, { title: string; description: string }> = {
  file: {
    title: "Importar CV",
    description:
      "Cargá tu CV desde un archivo, texto o JSON. La IA solo rellena el formulario.",
  },
  text: {
    title: "Pegar texto",
    description: "La IA convierte tu texto en los datos del formulario.",
  },
  json: {
    title: "Cargar JSON",
    description: "Cargalo tal cual, sin IA.",
  },
};

export function ImportPanel({ onApply }: ImportPanelProps) {
  const [mode, setMode] = useState<Mode>("file");
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const jsonFileRef = useRef<HTMLInputElement>(null);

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

  function applyJson(raw: string) {
    setError(null);
    const result = parseResumeJson(raw);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    onApply(result.data);
    setText("");
    toast.success("JSON cargado en el formulario.");
  }

  function handleJsonPaste() {
    if (!text.trim()) {
      setError("Pegá un JSON primero.");
      return;
    }
    applyJson(text);
  }

  async function handleJsonFile(file: File | null) {
    if (!file) return;
    setError(null);
    try {
      const raw = await file.text();
      applyJson(raw);
    } catch {
      setError("No se pudo leer el archivo JSON.");
    } finally {
      if (jsonFileRef.current) jsonFileRef.current.value = "";
    }
  }

  function switchMode(next: Mode) {
    setMode(next);
    setText("");
    setError(null);
    setFileName(null);
  }

  const header = MODE_HEADER[mode];

  return (
    <div className="space-y-4">
      <DialogHeader>
        <div className="flex items-center gap-2 pr-8">
          {mode !== "file" && (
            <button
              type="button"
              onClick={() => switchMode("file")}
              disabled={loading}
              aria-label="Volver a subir archivo"
              className="-ml-1 rounded-sm p-1 text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
            </button>
          )}
          <DialogTitle>{header.title}</DialogTitle>
        </div>
        <DialogDescription>{header.description}</DialogDescription>
      </DialogHeader>

      {mode === "file" && (
        <div className="space-y-4">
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

          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">
              ¿No tenés archivo? Importá de otra forma:
            </p>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => switchMode("text")}
                disabled={loading}
              >
                <Type className="mr-2 size-4" aria-hidden="true" />
                Pegar texto
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => switchMode("json")}
                disabled={loading}
              >
                <Braces className="mr-2 size-4" aria-hidden="true" />
                Cargar JSON
              </Button>
            </div>
          </div>
        </div>
      )}

      {mode === "text" && (
        <div className="space-y-3">
          <Textarea
            id="import-text"
            aria-label="Texto del CV"
            rows={7}
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setError(null);
            }}
            placeholder="Pegá acá tu currículum…"
            disabled={loading}
          />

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
          </div>
        </div>
      )}

      {mode === "json" && (
        <div className="space-y-3">
          <input
            ref={jsonFileRef}
            id="import-json-file"
            type="file"
            accept=".json,application/json"
            className="sr-only"
            onChange={(e) => {
              const file = e.target.files?.[0] ?? null;
              void handleJsonFile(file);
            }}
            disabled={loading}
          />

          <Textarea
            id="import-json"
            aria-label="JSON exportado"
            rows={7}
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setError(null);
            }}
            placeholder='{ "name": "…", "work": [ … ] }'
            disabled={loading}
          />

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              onClick={handleJsonPaste}
              disabled={loading}
            >
              Cargar JSON
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => jsonFileRef.current?.click()}
              disabled={loading}
            >
              <FileUp className="mr-2 size-4" aria-hidden="true" />
              Elegir archivo .json
            </Button>
          </div>
        </div>
      )}

      <FieldError error={error} />
    </div>
  );
}
