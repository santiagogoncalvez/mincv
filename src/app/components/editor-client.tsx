"use client";

import {
  Check,
  Copy,
  Eye,
  FileDown,
  FolderOpen,
  Maximize2,
  Minus,
  MoreHorizontal,
  Pencil,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import {
  EditorSkeleton,
  PreviewSkeletonCard,
} from "@/components/editor-skeleton";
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
import {
  normalizeResume,
  resumeAiSchema,
  resumeSchema,
  resumeToText,
} from "@/lib/resume-schema";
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
// Plantilla sobre la que se está trabajando (vacío = sobre una base).
const ACTIVE_KEY = "mincv:active";

/** Alto de columna con scroll propio en desktop: viewport menos header y padding. */
const COL_HEIGHT = "lg:h-[calc(100vh_-_var(--header-h)_-_3rem)]";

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
  try {
    localStorage.setItem(LOCAL_VERSIONS_KEY, JSON.stringify(versions));
  } catch {
    // almacenamiento lleno: ignorar
  }
}

/** Medidas de una hoja A4 a 96 dpi (210 × 297 mm). */
const PAGE_W = 794;
const PAGE_H = 1123;

/** Zoom del visor sobre el ajuste automático (1 = ajustado al ancho). */
const ZOOM_MIN = 0.5;
const ZOOM_MAX = 3;
const ZOOM_STEP = 1.25;

/** Contenido del CV a ancho real de hoja, sin marco (el marco lo pone cada hoja). */
function SheetContent({ data }: { data: ResumeData }) {
  return (
    <div className="w-[794px] bg-white p-8 print:w-full">
      <div className="space-y-8">
        <Header data={data} />
        <div className="space-y-8">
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
  );
}

/**
 * Visor del CV: muestra el contenido partido en hojas A4 con los mismos
 * cortes que al imprimir. El zoom es multiplicativo sobre el ajuste
 * automático y también responde a Ctrl/⌘ + rueda sobre el visor.
 */
function ScaledPreview({ data }: { data: ResumeData }) {
  const widthRef = useRef<HTMLDivElement>(null);
  const outerRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [zoom, setZoom] = useState(1);
  const [pages, setPages] = useState(1);
  const [dragging, setDragging] = useState(false);
  // false = la escala aún no se calculó: se muestra un esqueleto en vez
  // del contenido a tamaño real para evitar el salto visual al ajustar.
  const [ready, setReady] = useState(false);
  const suppressClickUntil = useRef(0);

  // Escala = ajuste al ancho del marco × zoom del usuario, aplicada con la
  // propiedad CSS zoom (no transform): el ancho de layout coincide con el
  // visual, así no hay scroll fantasma a la derecha y el contenido se centra
  // con margen automático. La altura ya no se calcula: antes leer
  // inner.scrollHeight devolvía la propia altura escrita y entraba en bucle
  // (llegó a crear un scroll de cien millones de píxeles).
  useEffect(() => {
    const outer = outerRef.current;
    const measure = measureRef.current;
    if (!outer || !measure) return;

    const update = () => {
      const fit = outer.clientWidth / PAGE_W;
      const next = fit * zoom;
      setScale((current) =>
        Math.abs(current - next) > 0.0001 ? next : current
      );
      // scrollHeight redondea hacia arriba: si el contenido excede una
      // hoja, aparece la siguiente (igual que al imprimir).
      setPages((current) => {
        const nextPage = Math.max(1, Math.ceil(measure.scrollHeight / PAGE_H));
        return nextPage === current ? current : nextPage;
      });
      setReady(true);
    };

    update();
    const ro = new ResizeObserver(update);
    ro.observe(outer);
    ro.observe(measure);
    return () => ro.disconnect();
  }, [zoom]);

  // Centrar horizontalmente al cambiar la escala (como un visor de mapas).
  // biome-ignore lint/correctness/useExhaustiveDependencies: el efecto debe re-correr cuando cambia la escala, no lee el estado pero depende de él
  useEffect(() => {
    const outer = outerRef.current;
    if (!outer) return;
    outer.scrollLeft = Math.max(0, (outer.scrollWidth - outer.clientWidth) / 2);
  }, [scale]);

  // Ctrl/⌘ + rueda sobre el visor: zoom del PDF. preventDefault evita el
  // zoom de la página del navegador.
  useEffect(() => {
    const el = widthRef.current;
    if (!el) return;
    const onWheel = (event: WheelEvent) => {
      if (!event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      setZoom((current) =>
        Math.min(
          ZOOM_MAX,
          Math.max(
            ZOOM_MIN,
            current * (event.deltaY < 0 ? ZOOM_STEP : 1 / ZOOM_STEP)
          )
        )
      );
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  // Arrastre con clic izquierdo para desplazar el documento (tipo Maps).
  // El clic sin movimiento sigue siendo clic: los links y botones del CV
  // funcionan igual. En celular se ignora: el scroll táctil ya lo hace.
  useEffect(() => {
    const outer = outerRef.current;
    if (!outer) return;

    let drag: {
      pointerId: number;
      x: number;
      y: number;
      scrollLeft: number;
      scrollTop: number;
      moved: boolean;
    } | null = null;

    const onPointerDown = (event: PointerEvent) => {
      if (event.button !== 0 || event.pointerType === "touch") return;
      const target = event.target as Element | null;
      if (target?.closest("a, button, input, textarea, select, label")) return;
      const rect = outer.getBoundingClientRect();
      // Clic sobre la barra de scroll: la maneja el navegador.
      if (
        event.clientX >= rect.left + outer.clientWidth ||
        event.clientY >= rect.top + outer.clientHeight
      ) {
        return;
      }
      // Arrastrar = desplazar: sin selección de texto ni fantasma de imagen.
      outer.style.userSelect = "none";
      drag = {
        pointerId: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        scrollLeft: outer.scrollLeft,
        scrollTop: outer.scrollTop,
        moved: false,
      };
    };

    const onPointerMove = (event: PointerEvent) => {
      if (!drag || event.pointerId !== drag.pointerId) return;
      const dx = event.clientX - drag.x;
      const dy = event.clientY - drag.y;
      if (!drag.moved) {
        if (Math.hypot(dx, dy) < 4) return;
        drag.moved = true;
        outer.setPointerCapture(event.pointerId);
        setDragging(true);
      }
      outer.scrollLeft = drag.scrollLeft - dx;
      outer.scrollTop = drag.scrollTop - dy;
    };

    const onPointerEnd = (event: PointerEvent) => {
      if (!drag || event.pointerId !== drag.pointerId) return;
      if (drag.moved) suppressClickUntil.current = performance.now() + 350;
      drag = null;
      outer.style.userSelect = "";
      setDragging(false);
    };

    const onDragStart = (event: Event) => event.preventDefault();

    const onClickCapture = (event: MouseEvent) => {
      if (performance.now() >= suppressClickUntil.current) return;
      event.stopPropagation();
      event.preventDefault();
    };

    outer.addEventListener("pointerdown", onPointerDown);
    outer.addEventListener("pointermove", onPointerMove);
    outer.addEventListener("pointerup", onPointerEnd);
    outer.addEventListener("pointercancel", onPointerEnd);
    outer.addEventListener("dragstart", onDragStart);
    outer.addEventListener("click", onClickCapture, true);
    return () => {
      outer.removeEventListener("pointerdown", onPointerDown);
      outer.removeEventListener("pointermove", onPointerMove);
      outer.removeEventListener("pointerup", onPointerEnd);
      outer.removeEventListener("pointercancel", onPointerEnd);
      outer.removeEventListener("dragstart", onDragStart);
      outer.removeEventListener("click", onClickCapture, true);
    };
  }, []);

  return (
    <div
      ref={widthRef}
      className="relative w-full lg:h-full"
      data-pages={pages}
    >
      {/* Controles del visor: superpuestos sobre la esquina del marco en
          todos los tamaños. El contenedor sticky de alto 0 no ocupa fila:
          en celular la barra queda pegada bajo el encabezado al scrollear
          y en desktop se ancla a la esquina. items-start evita que la barra
          (flex item) se estire al alto 0 del contenedor y quede comprimida:
          así toma su alto natural. Más chica en celular. Fuera de la
          impresión. */}
      <div className="sticky top-[60px] z-10 flex h-0 items-start justify-end print:hidden lg:absolute lg:right-2 lg:top-2">
        <div className="mr-2 mt-2 flex items-center gap-0.5 rounded-lg border border-border bg-background/95 p-0.5 shadow-sm sm:gap-1 sm:p-1 lg:mr-0 lg:mt-0">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-8"
            onClick={() => setZoom((z) => Math.max(ZOOM_MIN, z / ZOOM_STEP))}
            disabled={zoom <= ZOOM_MIN}
            title="Alejar"
            aria-label="Alejar"
          >
            <Minus className="size-4" aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-8"
            onClick={() => setZoom(1)}
            disabled={zoom === 1}
            title="Ajustar a la pantalla"
            aria-label="Ajustar a la pantalla"
          >
            <Maximize2 className="size-4" aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-8"
            onClick={() => setZoom((z) => Math.min(ZOOM_MAX, z * ZOOM_STEP))}
            disabled={zoom >= ZOOM_MAX}
            title="Acercar"
            aria-label="Acercar"
          >
            <Plus className="size-4" aria-hidden="true" />
          </Button>
        </div>
      </div>

      <div
        className={cn(
          "relative w-full overflow-hidden rounded-lg border border-input",
          "lg:h-full",
          "print:overflow-visible print:border-0"
        )}
      >
        <div
          ref={outerRef}
          className={cn(
            "scroll-thin relative h-full w-full overflow-x-auto overflow-y-hidden",
            // En desktop el marco es el único contenedor de scroll: los dos
            // desplazadores quedan pegados a sus bordes, siempre visibles.
            "lg:overflow-auto",
            dragging && "cursor-all-scroll",
            "print:h-auto print:overflow-visible"
          )}
        >
          {/* Medidor: mide el contenido completo sin zoom; al imprimir es la
            vista del PDF. Ancho completo: así no agranda el área de
            scroll del marco. */}
          <div className="absolute h-0 w-full overflow-hidden invisible print:static print:h-auto print:w-full print:overflow-visible print:visible">
            <div ref={measureRef}>
              <SheetContent data={data} />
            </div>
          </div>

          {/* Contenido a ancho real de hoja, escalado con zoom y centrado
            cuando es más angosto que el marco. Oculto al imprimir.
            Mientras la escala no esté calculada se muestra un esqueleto
            para evitar el salto visual de tamaño real → ajustado. */}
          {ready ? (
            <div
              style={{ width: PAGE_W, zoom: scale }}
              className="mx-auto print:hidden"
            >
              {/* Hojas: cada una recorta una ventana de PAGE_H del contenido,
                con el mismo corte que haría el navegador al imprimir. Sin borde
                propio ni gap: un solo marco general y una línea divisoria marca
                el corte entre páginas. */}
              <div>
                {Array.from({ length: pages }, (_, index) => (
                  <div
                    // biome-ignore lint/suspicious/noArrayIndexKey: las hojas son posicionales y el orden es estable.
                    key={index}
                    className={`overflow-hidden ${
                      index < pages - 1 ? "border-b border-input" : ""
                    }`}
                  >
                    <div className="relative h-[1123px] overflow-hidden">
                      <div
                        style={{ top: -index * PAGE_H }}
                        className="absolute w-[794px]"
                      >
                        <SheetContent data={data} />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="print:hidden">
              <PreviewSkeletonCard framed={false} />
            </div>
          )}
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
  const [view, setView] = useState<"edit" | "preview" | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [savedFlash, setSavedFlash] = useState(false);
  // Último contenido guardado en el dispositivo: el guardado automático solo
  // escribe cuando el dato cambia respecto de esto.
  const lastWrittenRef = useRef<string | null>(null);

  // Carga: borrador local primero; si no hay o no parsea, la versión guardada.
  // `hydrated` recién se pone true al terminar, para que el guardado automático
  // no escriba los datos iniciales por encima del borrador (así se perdían
  // todos los cambios al recargar).
  useEffect(() => {
    const locals = loadLocalVersions();
    setLocalVersions(locals);

    // Migración: el guardado anterior pisaba el borrador con los datos base.
    // Solo aplica cuando no hay decisión explícita de plantilla (ACTIVE_KEY
    // nunca se guardó). Si el usuario eligió una base a propósito, el draft
    // base es válido aunque sea igual a initialData.
    const storedActiveRaw = localStorage.getItem(ACTIVE_KEY);
    const isLegacy = storedActiveRaw === null;

    let loaded: ResumeData | undefined;
    try {
      const draft = localStorage.getItem(DRAFT_KEY);
      if (draft) {
        const raw = JSON.parse(draft);
        const strict = resumeSchema.safeParse(raw);
        if (strict.success) {
          const clobbered = isLegacy && draft === JSON.stringify(initialData);
          if (!clobbered) loaded = strict.data as ResumeData;
        } else {
          // Borrador a medias (p. ej. nombre a medio escribir): recuperación
          // tolerante para no perder todo lo demás.
          const loose = resumeAiSchema.safeParse(raw);
          if (loose.success) {
            loaded = normalizeResume(loose.data as ResumeData);
          }
        }
      }
    } catch {
      localStorage.removeItem(DRAFT_KEY);
    }

    // ¿Sobre qué versión se está trabajando? null = nunca se eligió (migración),
    // "" = base elegida a propósito, "id" = versión propia.
    const matched =
      storedActiveRaw && storedActiveRaw !== ""
        ? locals.find((v) => v.id === storedActiveRaw)
        : undefined;

    if (matched) {
      // La versión activa explícita manda (el borrador es solo caché).
      loaded = matched.data;
      setTitle(matched.title);
      setActiveId(matched.id);
    } else if (isLegacy && !loaded && locals.length > 0) {
      const active = locals.find((v) => v.isActive) ?? locals[0];
      loaded = active.data;
      setTitle(active.title);
      setActiveId(active.id);
    }

    if (loaded) {
      lastWrittenRef.current = JSON.stringify(normalizeResume(loaded));
      setData(loaded);
    } else {
      lastWrittenRef.current = JSON.stringify(normalizeResume(initialData));
    }
    setHydrated(true);
  }, [initialData]);

  // Guardado automático: escribe en el dispositivo solo cuando hay cambios
  // reales y avisa de forma sutil, como las apps de notas. Los cambios
  // también viven en la plantilla activa: así siempre refleja lo que se
  // está viendo, y las demás quedan como snapshots.
  useEffect(() => {
    if (!hydrated) return;
    const normalized = normalizeResume(data);
    const serialized = JSON.stringify(normalized);
    if (serialized === lastWrittenRef.current) return;
    try {
      localStorage.setItem(DRAFT_KEY, serialized);
    } catch {
      // almacenamiento lleno: ignorar
    }
    lastWrittenRef.current = serialized;

    if (activeId) {
      const index = localVersions.findIndex((v) => v.id === activeId);
      if (index >= 0) {
        const next = [...localVersions];
        next[index] = {
          ...next[index],
          data: normalized,
          updatedAt: new Date().toISOString(),
        };
        setLocalVersions(next);
        saveLocalVersions(next);
      }
    }

    setSavedFlash(false);
    const show = setTimeout(() => setSavedFlash(true), 700);
    const hide = setTimeout(() => setSavedFlash(false), 3700);
    return () => {
      clearTimeout(show);
      clearTimeout(hide);
    };
  }, [data, hydrated, activeId, localVersions]);

  // La plantilla activa se persiste sola: al recargar se sabe sobre qué se
  // está trabajando (vacío = sobre una base).
  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(ACTIVE_KEY, activeId ?? "");
    } catch {
      // almacenamiento lleno: ignorar
    }
  }, [activeId, hydrated]);

  // En desktop no hay vista previa general: la preview vive al lado del
  // formulario. Se determina la vista inicial al montar (sin flash de
  // vista previa) y al cruzar el breakpoint; en celular se mantiene el
  // alternar con el botón.
  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 1024px)");
    const apply = () => {
      setView(desktop.matches ? "edit" : "preview");
    };
    apply();
    desktop.addEventListener("change", apply);
    return () => desktop.removeEventListener("change", apply);
  }, []);

  function persistLocalVersions(next: LocalVersion[]) {
    setLocalVersions(next);
    saveLocalVersions(next);
  }

  function newVersion() {
    const nextTitle = `Plantilla ${localVersions.length + 1}`;
    const version: LocalVersion = {
      id: uid(),
      title: nextTitle,
      data,
      isActive: true,
      updatedAt: new Date().toISOString(),
    };
    const others = localVersions.map((v) => ({ ...v, isActive: false }));
    persistLocalVersions([version, ...others]);
    setActiveId(version.id);
    setTitle(version.title);
    toast.info("Nueva plantilla creada.");
  }

  function loadVersion(version: LocalVersion) {
    const next = localVersions.map((v) => ({
      ...v,
      isActive: v.id === version.id,
    }));
    persistLocalVersions(next);
    setData(version.data);
    setTitle(version.title);
    setActiveId(version.id);
    setTemplatesOpen(false);
    toast.success(`Cargaste «${version.title}».`);
  }

  function deleteVersion(version: LocalVersion) {
    const next = localVersions.filter((v) => v.id !== version.id);
    persistLocalVersions(next);
    setConfirmDelete(null);
    if (activeId === version.id) setActiveId(undefined);
    toast.success("Plantilla eliminada.");
  }

  // Edición del formulario. Sobre una base (sin plantilla propia) el primer
  // cambio crea la versión del usuario: la base nunca se modifica.
  function handleFormChange(next: ResumeData) {
    setData(next);
    if (activeId) return;

    let nextTitle = "Mi plantilla";
    for (let n = 2; localVersions.some((v) => v.title === nextTitle); n++) {
      nextTitle = `Mi plantilla ${n}`;
    }
    const version: LocalVersion = {
      id: uid(),
      title: nextTitle,
      data: next,
      isActive: true,
      updatedAt: new Date().toISOString(),
    };
    const others = localVersions.map((v) => ({ ...v, isActive: false }));
    persistLocalVersions([version, ...others]);
    setActiveId(version.id);
    setTitle(version.title);
  }

  // Cargar una base: el área de trabajo pasa a esa base y la plantilla
  // propia anterior queda guardada donde estaba (no se pierde nada).
  function loadBase(next: ResumeData, message: string) {
    setData(next);
    setActiveId(undefined);
    if (localVersions.some((v) => v.isActive)) {
      persistLocalVersions(
        localVersions.map((v) => ({ ...v, isActive: false }))
      );
    }
    setTemplatesOpen(false);
    toast.info(message);
  }

  async function copyPlainText() {
    try {
      await navigator.clipboard.writeText(resumeToText(data));
      toast.success("Texto copiado.");
    } catch {
      toast.error("No se pudo copiar. Probá de nuevo.");
    }
  }

  function handleDownloadPdf() {
    if (view === null) return;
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
          <div className="flex items-center gap-2">
            <Link
              href="/"
              onClick={(e) => {
                // Sin rutas: el logo vuelve al inicio. En celular eso es la
                // vista previa; en desktop la vista de edición es la única,
                // así que solo vuelve arriba.
                e.preventDefault();
                if (window.matchMedia("(min-width: 1024px)").matches) {
                  document.getElementById("col-form")?.scrollTo({ top: 0 });
                  document.getElementById("col-preview")?.scrollTo({
                    top: 0,
                  });
                } else {
                  setView("preview");
                }
              }}
              className="text-lg font-medium"
            >
              mincv
            </Link>
            {/* Guardado automático: aviso de que los cambios quedaron en
                este dispositivo. Icono en celular para no desarmar el
                encabezado de una sola fila. */}
            <span
              role="status"
              aria-live="polite"
              className="flex items-center gap-1 text-xs text-muted-foreground"
            >
              {savedFlash && (
                <>
                  <Save className="size-3.5 sm:hidden" aria-hidden="true" />
                  <span className="hidden sm:inline">Guardado</span>
                </>
              )}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Vista: alterna editar ↔ PDF. Solo en celular — en desktop
                la preview ya vive al lado del formulario. La actual es
                evidente por el contenido. */}
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setView(view === "edit" ? "preview" : "edit")}
              title={view === "edit" ? "Ver vista previa" : "Editar CV"}
              aria-label={view === "edit" ? "Ver vista previa" : "Editar CV"}
              className="px-2.5 lg:hidden"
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
            <Menu
              trigger={(props) => (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="size-8"
                  aria-label="Más opciones"
                  {...props}
                >
                  <MoreHorizontal className="size-4" aria-hidden="true" />
                </Button>
              )}
            >
              <MenuItem onClick={() => setTemplatesOpen(true)}>
                <FolderOpen className="size-4 shrink-0" aria-hidden="true" />
                Plantillas
              </MenuItem>
              <MenuItem onClick={copyPlainText}>
                <Copy className="size-4 shrink-0" aria-hidden="true" />
                Copiar texto
              </MenuItem>
            </Menu>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-4 py-6 print:max-w-none print:p-0">
        {view === null ? (
          <EditorSkeleton />
        ) : (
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
                  ? `scroll-thin space-y-4 ${COL_HEIGHT} lg:overflow-y-auto print:hidden`
                  : "hidden print:hidden",
                // min-w-0: sin esto el grid item se estira a su min-content
                // en mobile y desborda el viewport (scroll horizontal de página).
                "min-w-0"
              )}
            >
              <ResumeForm data={data} onChange={handleFormChange} />
            </div>

            <div
              id="col-preview"
              className={cn(
                // print:!h-auto / !overflow-visible: en impresión no rigen
                // las clases lg: (el ancho de la ventana manda sobre el papel).
                view === "preview"
                  ? `scroll-thin flex items-start justify-center ${COL_HEIGHT} lg:overflow-y-auto print:!h-auto print:!overflow-visible`
                  : `scroll-thin hidden lg:block print:block ${COL_HEIGHT} lg:overflow-y-auto print:!h-auto print:!overflow-visible`,
                "min-w-0"
              )}
            >
              <div
                className={cn(
                  "print:static lg:h-full",
                  view === "preview" ? "w-full max-w-[820px]" : ""
                )}
              >
                <ScaledPreview data={data} />
              </div>
            </div>
          </div>
        )}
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
        <DialogContent className="max-w-[calc(100vw-2rem)] sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Plantillas</DialogTitle>
            <DialogDescription>
              Usá una base o guardá tus propias versiones del CV.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-5">
            {activeId ? (
              <Field>
                <FieldLabel htmlFor="template-title">
                  Nombre de la plantilla
                </FieldLabel>
                <Input
                  id="template-title"
                  value={title}
                  onChange={(e) => {
                    const value = e.target.value;
                    setTitle(value);
                    persistLocalVersions(
                      localVersions.map((v) =>
                        v.id === activeId ? { ...v, title: value } : v
                      )
                    );
                  }}
                  placeholder="Ej: Mi currículum"
                  maxLength={80}
                />
              </Field>
            ) : null}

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
                  Creá una con el botón Nueva, o tocá una base y modificá algo:
                  se crea sola.
                </p>
              )}

              {versions.map((version) => (
                <div
                  key={version.id}
                  className="flex items-center justify-between gap-2 rounded-lg border bg-background px-3 py-2 text-sm"
                >
                  <div className="flex items-center gap-3">
                    <p className="truncate font-medium">
                      {version.title || "Sin nombre"}
                    </p>
                    {activeId === version.id ? (
                      <span className="flex items-center gap-1">
                        <Check className="size-3" aria-hidden="true" /> Activa
                      </span>
                    ) : null}
                  </div>
                  <div className="flex items-center gap-1">
                    {activeId === version.id ? null : (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => loadVersion(version)}
                      >
                        Usar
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
                  onClick={() =>
                    loadBase(FULLSTACK_TEMPLATE, "Plantilla Fullstack cargada.")
                  }
                >
                  Fullstack
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    loadBase(FRONTEND_TEMPLATE, "Plantilla Frontend cargada.")
                  }
                >
                  Frontend
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() =>
                    loadBase(initialData, "Volviste al CV original.")
                  }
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
