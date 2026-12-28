"use client";

import {
  Check,
  Copy,
  Download,
  Eye,
  FileDown,
  FolderOpen,
  MoreHorizontal,
  Pencil,
  Plus,
  Trash2,
  Upload,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { ImportPanel } from "@/components/form/import-panel";
import { ResumeForm } from "@/components/form/resume-form";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Menu, MenuItem } from "@/components/ui/menu";
import { RESUME_DATA as FULLSTACK_TEMPLATE } from "@/data/resume-data";
import { RESUME_DATA as FRONTEND_TEMPLATE } from "@/data/resume-data-2";
import { resumeSchema, resumeToText } from "@/lib/resume-schema";
import type { ResumeData } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Courses } from "./Courses";
import { Education } from "./Education";
import { Header } from "./Header";
import { Languages } from "./Languages";
import { Projects } from "./Projects";
import { Skills } from "./Skills";
import { Summary } from "./Summary";
import { WorkExperience } from "./WorkExperience";

const DRAFT_KEY = "mincv:draft";
const LOCAL_VERSIONS_KEY = "mincv:versions";

/** Alto de columna con scroll propio en desktop: viewport menos header y padding. */
const COL_HEIGHT = "lg:h-[calc(100vh_-_var(--header-h)_-_3rem)]";

/**
 * Acciones secundarias (importar CV, plantillas, extras): ocultas en la
 * primera versión a producción. Para reactivarlas, cambiar a `true`.
 */
const SHOW_ADVANCED_ACTIONS = false;

interface LocalVersion {
  id: string;
  title: string;
  data: ResumeData;
  isActive: boolean;
  updatedAt: string;
}

interface EditorClientProps {
  initialData: ResumeData;
}

function uid() {
  return `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function loadLocalVersions(): LocalVersion[] {
  try {
    const raw = localStorage.getItem(LOCAL_VERSIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as LocalVersion[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLocalVersions(versions: LocalVersion[]) {
  localStorage.setItem(LOCAL_VERSIONS_KEY, JSON.stringify(versions));
}

/** Renderiza el CV a ancho real y lo escala para que la preview no se comprima. */
function ScaledPreview({ data }: { data: ResumeData }) {
  const outerRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [height, setHeight] = useState<number>();

  useEffect(() => {
    const outer = outerRef.current;
    const inner = innerRef.current;
    if (!outer || !inner) return;

    const update = () => {
      const available = outer.clientWidth;
      const realWidth = 794;
      // Sin tope: la hoja siempre llena el ancho disponible (evita el
      // sobrante a la derecha cuando el contenedor es más ancho que 794px).
      const nextScale = available / realWidth;
      setScale(nextScale);
      setHeight(inner.scrollHeight * nextScale);
    };

    update();
    const ro = new ResizeObserver(update);
    ro.observe(outer);
    ro.observe(inner);
    return () => ro.disconnect();
  }, []);

  return (
    <div
      ref={outerRef}
      className="w-full overflow-hidden rounded-lg border border-input print:overflow-visible print:border-0"
    >
      <div
        style={{
          width: 794,
          transform: `scale(${scale})`,
          transformOrigin: "top left",
          height,
        }}
        className="print:!h-auto print:!w-full print:!transform-none"
      >
        <div
          ref={innerRef}
          className="w-[794px] bg-white p-8 print:w-full print:p-0"
        >
          <div className="space-y-8 print:space-y-6">
            <Header data={data} />
            <div className="space-y-8 print:space-y-6">
              <Summary summary={data.summary} />
              <WorkExperience work={data.work} />
              <Education education={data.education} />
              <Projects projects={data.projects} />
              <Skills skills={data.skills} />
              <Courses courses={data.courses} />
              <Languages languages={data.languages} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function EditorClient({ initialData }: EditorClientProps) {
  const [data, setData] = useState<ResumeData>(initialData);
  const [title, setTitle] = useState("Mi currículum");
  const [activeId, setActiveId] = useState<string | undefined>();
  const [localVersions, setLocalVersions] = useState<LocalVersion[]>([]);
  const [view, setView] = useState<"edit" | "preview">("preview");
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [templatesOpen, setTemplatesOpen] = useState(false);

  useEffect(() => {
    const locals = loadLocalVersions();
    setLocalVersions(locals);

    try {
      const draft = localStorage.getItem(DRAFT_KEY);
      if (draft) {
        const parsed = resumeSchema.safeParse(JSON.parse(draft));
        if (parsed.success) {
          setData(parsed.data as ResumeData);
          return;
        }
      }
    } catch {
      localStorage.removeItem(DRAFT_KEY);
    }

    if (locals.length > 0) {
      const active = locals.find((v) => v.isActive) ?? locals[0];
      setData(active.data);
      setTitle(active.title);
      setActiveId(active.id);
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(data));
    } catch {
      // almacenamiento lleno: ignorar
    }
  }, [data]);

  function persistLocalVersions(next: LocalVersion[]) {
    setLocalVersions(next);
    saveLocalVersions(next);
  }

  function handleSave(readyData: ResumeData) {
    setData(readyData);

    const id = activeId?.startsWith("local-") ? activeId : uid();
    const next: LocalVersion = {
      id,
      title: title.trim() || "Mi currículum",
      data: readyData,
      isActive: true,
      updatedAt: new Date().toISOString(),
    };
    const existing = loadLocalVersions();
    const others = existing.map((v) => ({ ...v, isActive: false }));
    const found = others.find((v) => v.id === id);
    const merged = found
      ? others.map((v) => (v.id === id ? next : v))
      : [next, ...others];
    persistLocalVersions(merged);
    setActiveId(id);
    localStorage.removeItem(DRAFT_KEY);
    toast.success("CV guardado en este dispositivo.");
    return Promise.resolve();
  }

  function newVersion() {
    const nextTitle = `Plantilla ${localVersions.length + 1}`;
    const version: LocalVersion = {
      id: uid(),
      title: nextTitle,
      data,
      isActive: false,
      updatedAt: new Date().toISOString(),
    };
    persistLocalVersions([version, ...localVersions]);
    setActiveId(version.id);
    setTitle(version.title);
    toast.info("Nueva plantilla creada.");
  }

  function loadVersion(version: LocalVersion) {
    setData(version.data);
    setTitle(version.title);
    setActiveId(version.id);
    setTemplatesOpen(false);
    toast.success(`Cargaste «${version.title}».`);
  }

  function activateVersion(version: LocalVersion) {
    const next = localVersions.map((v) => ({
      ...v,
      isActive: v.id === version.id,
    }));
    persistLocalVersions(next);
    loadVersion({ ...version, isActive: true });
  }

  function deleteVersion(version: LocalVersion) {
    const next = localVersions.filter((v) => v.id !== version.id);
    persistLocalVersions(next);
    setConfirmDelete(null);
    if (activeId === version.id) setActiveId(undefined);
    toast.success("Plantilla eliminada.");
  }

  async function copyPlainText() {
    try {
      await navigator.clipboard.writeText(resumeToText(data));
      toast.success("Texto copiado.");
    } catch {
      toast.error("No se pudo copiar. Probá descargar el JSON.");
    }
  }

  function downloadJson() {
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "curriculum.json";
    link.click();
    URL.revokeObjectURL(url);
  }

  function handleDownloadPdf() {
    const prev = view;
    setView("preview");
    setTimeout(() => {
      window.print();
      setView(prev);
    }, 250);
  }

  const versions = localVersions;

  return (
    <div className="min-h-screen bg-background print:bg-white">
      <header className="sticky top-0 z-20 bg-background print:hidden">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 lg:h-[var(--header-h)]">
          <Link
            href="/"
            onClick={(e) => {
              // Sin rutas: el logo resetea la vista al inicio (PDF), como
              // si volviéramos a la home.
              e.preventDefault();
              setView("preview");
            }}
            className="text-lg font-medium"
          >
            mincv
          </Link>

          <div className="flex flex-wrap items-center gap-2">
            {/* Vista: navegación a la otra vista (la actual ya es evidente
                por el contenido). */}
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setView(view === "edit" ? "preview" : "edit")}
              title={view === "edit" ? "Ver vista previa" : "Editar CV"}
              aria-label={view === "edit" ? "Ver vista previa" : "Editar CV"}
              className="px-2.5"
            >
              {view === "edit" ? (
                <Eye className="size-4" aria-hidden="true" />
              ) : (
                <Pencil className="size-4" aria-hidden="true" />
              )}
              {/* En celular solo icono para que el encabezado siempre sea
                  una sola fila; el texto vuelve en desktop (sm+). */}
              <span className="hidden sm:inline">
                {view === "edit" ? "Vista previa" : "Editar"}
              </span>
            </Button>

            <Button
              type="button"
              size="sm"
              onClick={handleDownloadPdf}
              title="Descargar PDF"
              aria-label="Descargar PDF"
            >
              <FileDown className="size-4" aria-hidden="true" />
              Descargar
            </Button>
            {SHOW_ADVANCED_ACTIONS && (
              <>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setImportOpen(true)}
                >
                  <Upload className="size-4" aria-hidden="true" />
                  Importar CV
                </Button>
                <Menu
                  trigger={(props) => (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      aria-label="Más opciones"
                      {...props}
                    >
                      <MoreHorizontal className="size-4" aria-hidden="true" />
                    </Button>
                  )}
                >
                  <MenuItem onClick={() => setTemplatesOpen(true)}>
                    <FolderOpen
                      className="size-4 shrink-0"
                      aria-hidden="true"
                    />
                    Plantillas
                  </MenuItem>
                  <MenuItem onClick={copyPlainText}>
                    <Copy className="size-4 shrink-0" aria-hidden="true" />
                    Copiar texto
                  </MenuItem>
                  <MenuItem onClick={downloadJson}>
                    <Download className="size-4 shrink-0" aria-hidden="true" />
                    Descargar JSON
                  </MenuItem>
                </Menu>
              </>
            )}
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-4 py-6 print:max-w-none print:p-0">
        <div
          className={cn(
            "grid gap-6 print:block",
            view === "preview" ? "grid-cols-1" : "lg:grid-cols-2"
          )}
        >
          <div
            id="col-form"
            className={cn(
              view === "edit"
                ? `scroll-thin space-y-4 ${COL_HEIGHT} lg:overflow-y-auto`
                : "hidden print:hidden",
              // min-w-0: sin esto el grid item se estira a su min-content
              // en mobile y desborda el viewport (scroll horizontal de página).
              "min-w-0"
            )}
          >
            <ResumeForm data={data} onChange={setData} onSave={handleSave} />
          </div>

          <div
            className={cn(
              view === "preview"
                ? `scroll-thin flex items-start justify-center ${COL_HEIGHT} lg:overflow-y-auto`
                : `scroll-thin hidden lg:block print:block ${COL_HEIGHT} lg:overflow-y-auto`,
              "min-w-0"
            )}
          >
            <div
              className={cn(
                "print:static",
                view === "preview" ? "w-full max-w-[820px]" : ""
              )}
            >
              <ScaledPreview data={data} />
            </div>
          </div>
        </div>
      </div>

      <Dialog open={importOpen} onOpenChange={setImportOpen}>
        <DialogContent className="max-w-2xl">
          <ImportPanel
            onApply={(partial) => {
              setData((prev) => ({
                ...prev,
                ...partial,
                contact: { ...prev.contact, ...partial.contact },
                avatarUrl: partial.avatarUrl || prev.avatarUrl,
              }));
              setView("edit");
              setImportOpen(false);
            }}
          />
        </DialogContent>
      </Dialog>

      <Dialog open={templatesOpen} onOpenChange={setTemplatesOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Plantillas</DialogTitle>
            <DialogDescription>
              Usá una base o guardá tus propias versiones del CV.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-5">
            <Field>
              <FieldLabel htmlFor="template-title">
                Nombre de la plantilla actual
              </FieldLabel>
              <Input
                id="template-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ej: Mi currículum"
                maxLength={80}
              />
            </Field>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-medium">Mis plantillas</p>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={newVersion}
                >
                  <Plus className="size-4" aria-hidden="true" />
                  Nueva
                </Button>
              </div>

              {versions.length === 0 && (
                <p className="text-sm text-muted-foreground">
                  Todavía no guardaste plantillas. Al guardar tu CV se crea la
                  primera.
                </p>
              )}

              {versions.map((version) => (
                <div
                  key={version.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-background px-3 py-2 text-sm"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium">{version.title}</p>
                    <p className="text-sm text-muted-foreground">
                      {version.isActive ? "Activa" : "Guardada"}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => loadVersion(version)}
                    >
                      Usar
                    </Button>
                    {!version.isActive && (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => activateVersion(version)}
                      >
                        <Check className="size-3.5" aria-hidden="true" />
                        Activa
                      </Button>
                    )}
                    {confirmDelete === version.id ? (
                      <>
                        <Button
                          type="button"
                          size="sm"
                          variant="destructive"
                          onClick={() => deleteVersion(version)}
                        >
                          Borrar
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => setConfirmDelete(null)}
                        >
                          Cancelar
                        </Button>
                      </>
                    ) : (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => setConfirmDelete(version.id)}
                        aria-label={`Eliminar ${version.title}`}
                      >
                        <Trash2
                          className="size-4 text-destructive"
                          aria-hidden="true"
                        />
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-2 border-t pt-4">
              <p className="text-sm font-medium">Plantillas base</p>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setData(FULLSTACK_TEMPLATE);
                    setTemplatesOpen(false);
                    toast.info("Plantilla Fullstack cargada.");
                  }}
                >
                  Fullstack
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setData(FRONTEND_TEMPLATE);
                    setTemplatesOpen(false);
                    toast.info("Plantilla Frontend cargada.");
                  }}
                >
                  Frontend
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setData(initialData);
                    localStorage.removeItem(DRAFT_KEY);
                    setTemplatesOpen(false);
                    toast.info("Volviste al CV original.");
                  }}
                >
                  Original
                </Button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
