"use client";

import {
  ArrowLeft,
  ArrowRight,
  Check,
  Plus,
  Trash2,
  Upload,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { fieldErrorsFromZod } from "@/lib/form-state";
import { normalizeResume, resumeSchema } from "@/lib/resume-schema";
import type { IconType, ResumeData } from "@/lib/types";
import { cn } from "@/lib/utils";
import { TagInput } from "./tag-input";

const SECTIONS = [
  {
    id: "perfil",
    label: "Datos personales",
    prefix: [
      "name",
      "initials",
      "about",
      "location",
      "locationLink",
      "avatarUrl",
    ],
  },
  { id: "contacto", label: "Contacto", prefix: ["contact."] },
  { id: "experiencia", label: "Experiencia", prefix: ["work"] },
  { id: "formacion", label: "Formación", prefix: ["education"] },
  { id: "proyectos", label: "Proyectos", prefix: ["projects"] },
  { id: "habilidades", label: "Habilidades", prefix: ["skills"] },
  { id: "cursos", label: "Cursos", prefix: ["courses"] },
  { id: "idiomas", label: "Idiomas", prefix: ["languages"] },
] as const;

/** Mapeo de secciones del formulario a los ids de las secciones del PDF. */
const PREVIEW_TARGET: Record<string, string> = {
  perfil: "resume-name",
  contacto: "resume-name",
  experiencia: "work-experience",
  formacion: "education-section",
  proyectos: "side-projects",
  habilidades: "skills-section",
  cursos: "courses-section",
  idiomas: "languages-section",
};

interface ResumeFormProps {
  data: ResumeData;
  onChange: (data: ResumeData) => void;
  onSave: (data: ResumeData) => Promise<void>;
}

function TextField({
  id,
  label,
  value,
  onChange,
  onBlur,
  error,
  type = "text",
  autoComplete,
  placeholder,
  optional,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  error?: string;
  type?: string;
  autoComplete?: string;
  placeholder?: string;
  optional?: boolean;
}) {
  const errorId = `${id}-error`;
  return (
    <Field>
      <FieldLabel htmlFor={id}>
        {label}
        {optional && (
          <span className="ml-1 font-normal text-muted-foreground">
            (opcional)
          </span>
        )}
      </FieldLabel>
      <Input
        id={id}
        name={id}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
        placeholder={placeholder}
        autoComplete={autoComplete}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
      />
      {error && <FieldError id={errorId} error={error} />}
    </Field>
  );
}

function LongTextField({
  id,
  label,
  value,
  onChange,
  onBlur,
  error,
  rows = 3,
  optional,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  error?: string;
  rows?: number;
  optional?: boolean;
}) {
  const errorId = `${id}-error`;
  return (
    <Field>
      <FieldLabel htmlFor={id}>
        {label}
        {optional && (
          <span className="ml-1 font-normal text-muted-foreground">
            (opcional)
          </span>
        )}
      </FieldLabel>
      <Textarea
        id={id}
        name={id}
        rows={rows}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
      />
      {error && <FieldError id={errorId} error={error} />}
    </Field>
  );
}

function ListCard({
  title,
  onRemove,
  children,
}: {
  title: string;
  onRemove: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-4 rounded-lg border border-border bg-secondary p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium">{title}</p>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          onClick={onRemove}
          aria-label={`Eliminar ${title}`}
          className="h-8 text-destructive hover:text-destructive"
        >
          <Trash2 className="size-4" aria-hidden="true" />
        </Button>
      </div>
      {children}
    </div>
  );
}

const ICON_OPTIONS: Array<{ value: IconType; label: string }> = [
  { value: "linkedin", label: "LinkedIn" },
  { value: "github", label: "GitHub" },
  { value: "x", label: "X" },
  { value: "globe", label: "Web" },
  { value: "mail", label: "Correo" },
  { value: "phone", label: "Teléfono" },
];

export function ResumeForm({ data, onChange, onSave }: ResumeFormProps) {
  const [step, setStep] = useState(0);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);
  const pillsRef = useRef<HTMLDivElement>(null);
  const [pillAtStart, setPillAtStart] = useState(true);
  const [pillAtEnd, setPillAtEnd] = useState(false);

  // Estado de los botones del carrusel: se actualiza al scrollear o
  // redimensionar (ResizeObserver cubre también mostrar/ocultar la columna).
  useEffect(() => {
    const el = pillsRef.current;
    if (!el) return;
    const update = () => {
      setPillAtStart(el.scrollLeft <= 1);
      setPillAtEnd(el.scrollLeft >= el.scrollWidth - el.clientWidth - 1);
    };
    update();
    el.addEventListener("scroll", update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => {
      el.removeEventListener("scroll", update);
      observer.disconnect();
    };
  }, []);

  const section = SECTIONS[step];
  const currentSection = section.id;

  const set = useCallback(
    <K extends keyof ResumeData>(key: K, value: ResumeData[K]) => {
      onChange({ ...data, [key]: value });
      setFieldErrors((prev) => {
        if (
          !Object.keys(prev).some((k) => k === key || k.startsWith(`${key}.`))
        ) {
          return prev;
        }
        const next = { ...prev };
        for (const k of Object.keys(next)) {
          if (k === key || k.startsWith(`${key}.`)) delete next[k];
        }
        return next;
      });
      setGeneralError(null);
    },
    [data, onChange]
  );

  const validate = useCallback(
    (onlySection: boolean): Record<string, string> => {
      const result = resumeSchema.safeParse(data);
      if (result.success) return {};
      const all = fieldErrorsFromZod(result.error);
      if (!onlySection) return all;
      return Object.fromEntries(
        Object.entries(all).filter(([key]) =>
          section.prefix.some((p) => key === p || key.startsWith(p))
        )
      );
    },
    [data, section.prefix]
  );

  function focusFirstError(
    errors: Record<string, string>,
    onlySection: boolean
  ) {
    const order = onlySection
      ? Object.keys(errors)
      : SECTIONS.flatMap((s) =>
          Object.keys(errors).filter((k) =>
            s.prefix.some((p) => k === p || k.startsWith(p))
          )
        );
    const first = order[0];
    if (first) {
      document.getElementById(first)?.focus();
      document.getElementById(first)?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }
  }

  function goTo(index: number) {
    setStep(index);
    setFieldErrors({});
    setGeneralError(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
    // En desktop la columna del formulario tiene scroll propio: volver al inicio.
    document.getElementById("col-form")?.scrollTo({ top: 0 });
    // El nav de secciones es una fila con scroll horizontal: mantener visible la pill activa.
    scrollPillIntoView(index);
    // Vincular con la vista previa: el PDF escrollea a su sección.
    const previewId = PREVIEW_TARGET[SECTIONS[index].id];
    if (previewId) {
      document
        .getElementById(previewId)
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  /** Centra la pill de la sección activa dentro del nav (scroll horizontal propio). */
  function scrollPillIntoView(index: number) {
    const container = pillsRef.current;
    const pill = container?.children[index];
    if (!container || !(pill instanceof HTMLElement)) return;
    const navBox = container.getBoundingClientRect();
    const pillBox = pill.getBoundingClientRect();
    // Centrar (con topes en los extremos): siempre que se pueda quedan pills
    // anteriores visibles a la izquierda, para volver con clics.
    const delta =
      pillBox.left - navBox.left - (navBox.width - pillBox.width) / 2;
    const maxScroll = container.scrollWidth - container.clientWidth;
    const target = Math.min(
      Math.max(container.scrollLeft + delta, 0),
      maxScroll
    );
    if (Math.abs(target - container.scrollLeft) > 1) {
      container.scrollTo({ left: target, behavior: "smooth" });
    }
  }

  /** Desplaza el carrusel de secciones un pantallazo hacia atrás o adelante. */
  function scrollPills(direction: -1 | 1) {
    const container = pillsRef.current;
    if (!container) return;
    container.scrollBy({
      left: direction * (container.clientWidth - 40),
      behavior: "smooth",
    });
  }

  function handleNext() {
    const errors = validate(true);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      focusFirstError(errors, true);
      return;
    }
    goTo(Math.min(step + 1, SECTIONS.length - 1));
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const errors = validate(false);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setGeneralError("Revisá los campos marcados antes de guardar.");
      focusFirstError(errors, false);
      return;
    }
    setFieldErrors({});
    setGeneralError(null);
    try {
      await onSave(normalizeResume(data));
    } catch (error) {
      setGeneralError(
        error instanceof Error ? error.message : "No se pudo guardar."
      );
    }
  }

  async function handlePhoto(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setPhotoError(null);

    if (!file.type.startsWith("image/")) {
      setPhotoError("Elegí un archivo de imagen (JPG, PNG o WebP).");
      return;
    }
    if (file.size > 5_000_000) {
      setPhotoError("La imagen es muy grande (máximo 5 MB).");
      return;
    }

    try {
      // Reducimos la foto a 400x400 para que no pesa en la base de datos.
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.src = url;
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error("No se pudo leer la imagen."));
      });
      const canvas = document.createElement("canvas");
      const size = 400;
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("No se pudo procesar la imagen.");
      const side = Math.min(img.width, img.height);
      ctx.drawImage(
        img,
        (img.width - side) / 2,
        (img.height - side) / 2,
        side,
        side,
        0,
        0,
        size,
        size
      );
      URL.revokeObjectURL(url);
      set("avatarUrl", canvas.toDataURL("image/jpeg", 0.82));
    } catch {
      setPhotoError("No se pudo leer la imagen. Probá con otro archivo.");
    } finally {
      if (photoInputRef.current) photoInputRef.current.value = "";
    }
  }

  function err(key: string) {
    return fieldErrors[key];
  }

  function renderSection() {
    switch (currentSection) {
      case "perfil":
        return (
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              id="name"
              label="Nombre y apellido"
              value={data.name}
              onChange={(v) => set("name", v)}
              error={err("name")}
              autoComplete="name"
              placeholder="Ej: Ana García"
            />
            <TextField
              id="initials"
              label="Iniciales"
              value={data.initials}
              onChange={(v) => set("initials", v)}
              error={err("initials")}
              placeholder="AG"
              optional={true}
            />
            <div className="sm:col-span-2">
              <TextField
                id="about"
                label="Título profesional"
                value={data.about}
                onChange={(v) => set("about", v)}
                error={err("about")}
                placeholder="Ej: Diseñadora gráfica · Atención al cliente"
              />
            </div>
            <TextField
              id="location"
              label="Ubicación"
              value={data.location}
              onChange={(v) => set("location", v)}
              error={err("location")}
              autoComplete="address-level2"
              placeholder="Ej: Córdoba, Argentina"
            />
            <TextField
              id="locationLink"
              label="Enlace de ubicación"
              value={data.locationLink}
              onChange={(v) => set("locationLink", v)}
              error={err("locationLink")}
              type="url"
              placeholder="https://maps.google.com/..."
              optional={true}
            />
            <div className="sm:col-span-2">
              <LongTextField
                id="summary"
                label="Sobre mí"
                value={data.summary}
                onChange={(v) => set("summary", v)}
                error={err("summary")}
                rows={4}
              />
            </div>
            <div className="space-y-2 sm:col-span-2">
              <FieldLabel htmlFor="avatarUrl">
                Foto de perfil
                <span className="ml-1 font-normal text-muted-foreground">
                  (opcional)
                </span>
              </FieldLabel>
              {/* relative: el input sr-only (absolute) debe tener su
                  contenedor acá y no el documento, o estira el scroll de
                  la página en pantallas bajas. */}
              <div className="relative flex flex-wrap items-center gap-3">
                {data.avatarUrl && (
                  // biome-ignore lint/performance/noImgElement: preview de avatar local o externo
                  <img
                    src={data.avatarUrl}
                    alt="Vista previa de tu foto"
                    className="size-14 rounded-xl object-cover"
                  />
                )}
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => photoInputRef.current?.click()}
                >
                  <Upload className="size-4" aria-hidden="true" />
                  {data.avatarUrl ? "Cambiar foto" : "Subir foto"}
                </Button>
                {data.avatarUrl && (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => set("avatarUrl", "")}
                  >
                    Quitar
                  </Button>
                )}
                <input
                  ref={photoInputRef}
                  id="avatarUrl"
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="sr-only"
                  onChange={handlePhoto}
                  aria-invalid={err("avatarUrl") ? true : undefined}
                />
              </div>
              <FieldError error={photoError ?? err("avatarUrl")} />
            </div>
          </div>
        );

      case "contacto":
        return (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField
                id="contact.email"
                label="Correo electrónico"
                value={data.contact.email}
                onChange={(v) => set("contact", { ...data.contact, email: v })}
                error={err("contact.email")}
                type="email"
                autoComplete="email"
                placeholder="tu@correo.com"
              />
              <TextField
                id="contact.tel"
                label="Teléfono"
                value={data.contact.tel}
                onChange={(v) => set("contact", { ...data.contact, tel: v })}
                error={err("contact.tel")}
                type="tel"
                autoComplete="tel"
                placeholder="+54 9 11 1234-5678"
                optional={true}
              />
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-medium">Enlaces y redes</p>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    set("contact", {
                      ...data.contact,
                      social: [
                        ...data.contact.social,
                        { name: "", url: "", label: "", icon: "globe" },
                      ],
                    })
                  }
                >
                  <Plus className="size-4" aria-hidden="true" />
                  Agregar
                </Button>
              </div>

              {data.contact.social.length === 0 && (
                <p className="rounded-lg bg-secondary p-4 text-sm text-muted-foreground">
                  Todavía no agregaste enlaces. Podés dejarlos para después.
                </p>
              )}

              {data.contact.social.map((social, index) => (
                <ListCard
                  // biome-ignore lint/suspicious/noArrayIndexKey: inputs controlados, sin reordenamiento
                  key={index}
                  title={`Enlace ${index + 1}`}
                  onRemove={() =>
                    set("contact", {
                      ...data.contact,
                      social: data.contact.social.filter((_, i) => i !== index),
                    })
                  }
                >
                  <div className="grid gap-3 sm:grid-cols-2">
                    <TextField
                      id={`contact.social.${index}.name`}
                      label="Nombre"
                      value={social.name}
                      onChange={(v) => {
                        const next = [...data.contact.social];
                        next[index] = { ...social, name: v };
                        set("contact", { ...data.contact, social: next });
                      }}
                      placeholder="LinkedIn"
                    />
                    <Field>
                      <FieldLabel htmlFor={`contact.social.${index}.icon`}>
                        Ícono
                      </FieldLabel>
                      <select
                        id={`contact.social.${index}.icon`}
                        value={social.icon ?? "globe"}
                        onChange={(e) => {
                          const next = [...data.contact.social];
                          next[index] = {
                            ...social,
                            icon: e.target.value as IconType,
                          };
                          set("contact", { ...data.contact, social: next });
                        }}
                        className="flex h-10 w-full rounded-lg border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        {ICON_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </Field>
                    <TextField
                      id={`contact.social.${index}.url`}
                      label="Dirección"
                      value={social.url}
                      onChange={(v) => {
                        const next = [...data.contact.social];
                        next[index] = { ...social, url: v };
                        set("contact", { ...data.contact, social: next });
                      }}
                      error={err(`contact.social.${index}.url`)}
                      type="url"
                      placeholder="https://linkedin.com/in/tu-perfil"
                    />
                    <TextField
                      id={`contact.social.${index}.label`}
                      label="Texto que se muestra"
                      value={social.label}
                      onChange={(v) => {
                        const next = [...data.contact.social];
                        next[index] = { ...social, label: v };
                        set("contact", { ...data.contact, social: next });
                      }}
                      placeholder="linkedin.com/in/tu-perfil"
                    />
                  </div>
                </ListCard>
              ))}

              <Field>
                <FieldLabel htmlFor="personalWebsiteUrl.url">
                  Sitio web propio
                  <span className="ml-1 font-normal text-muted-foreground">
                    (opcional)
                  </span>
                </FieldLabel>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Input
                    id="personalWebsiteUrl.url"
                    value={data.personalWebsiteUrl?.url ?? ""}
                    onChange={(e) =>
                      set("personalWebsiteUrl", {
                        name: data.personalWebsiteUrl?.name ?? "Sitio web",
                        label: data.personalWebsiteUrl?.label ?? "",
                        url: e.target.value,
                      })
                    }
                    placeholder="https://tusitio.com"
                    aria-invalid={
                      err("personalWebsiteUrl.url") ? true : undefined
                    }
                  />
                  <Input
                    id="personalWebsiteUrl.label"
                    value={data.personalWebsiteUrl?.label ?? ""}
                    onChange={(e) =>
                      set("personalWebsiteUrl", {
                        name: data.personalWebsiteUrl?.name ?? "Sitio web",
                        url: data.personalWebsiteUrl?.url ?? "",
                        label: e.target.value,
                      })
                    }
                    placeholder="tusitio.com"
                    aria-label="Texto del sitio web"
                  />
                </div>
                <FieldError error={err("personalWebsiteUrl.url")} />
              </Field>
            </div>
          </div>
        );

      case "experiencia":
        return (
          <div className="space-y-4">
            <div className="flex justify-end">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() =>
                  set("work", [
                    ...data.work,
                    {
                      company: "",
                      link: "",
                      badges: [],
                      title: "",
                      start: "",
                      end: null,
                      description: "",
                      highlights: [],
                    },
                  ])
                }
              >
                <Plus className="size-4" aria-hidden="true" />
                Agregar experiencia
              </Button>
            </div>
            {data.work.length === 0 && (
              <p className="rounded-lg bg-secondary p-4 text-sm text-muted-foreground">
                Sin experiencias cargadas todavía.
              </p>
            )}
            {data.work.map((job, index) => (
              <ListCard
                // biome-ignore lint/suspicious/noArrayIndexKey: inputs controlados, sin reordenamiento
                key={index}
                title={job.company || `Experiencia ${index + 1}`}
                onRemove={() =>
                  set(
                    "work",
                    data.work.filter((_, i) => i !== index)
                  )
                }
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  <TextField
                    id={`work.${index}.title`}
                    label="Puesto"
                    value={job.title}
                    onChange={(v) => {
                      const next = [...data.work];
                      next[index] = { ...job, title: v };
                      set("work", next);
                    }}
                    placeholder="Ej: Atención al cliente"
                  />
                  <TextField
                    id={`work.${index}.company`}
                    label="Empresa"
                    value={job.company}
                    onChange={(v) => {
                      const next = [...data.work];
                      next[index] = { ...job, company: v };
                      set("work", next);
                    }}
                    placeholder="Ej: Tienda Norte"
                  />
                  <TextField
                    id={`work.${index}.start`}
                    label="Desde"
                    value={job.start}
                    onChange={(v) => {
                      const next = [...data.work];
                      next[index] = { ...job, start: v };
                      set("work", next);
                    }}
                    placeholder="mar. 2024"
                  />
                  <TextField
                    id={`work.${index}.end`}
                    label="Hasta"
                    value={job.end ?? ""}
                    onChange={(v) => {
                      const next = [...data.work];
                      next[index] = { ...job, end: v };
                      set("work", next);
                    }}
                    placeholder="actualidad"
                  />
                  <div className="sm:col-span-2">
                    <TextField
                      id={`work.${index}.link`}
                      label="Enlace de la empresa"
                      value={job.link}
                      onChange={(v) => {
                        const next = [...data.work];
                        next[index] = { ...job, link: v };
                        set("work", next);
                      }}
                      error={err(`work.${index}.link`)}
                      type="url"
                      placeholder="https://empresa.com"
                      optional={true}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <LongTextField
                      id={`work.${index}.description`}
                      label="Descripción"
                      value={job.description}
                      onChange={(v) => {
                        const next = [...data.work];
                        next[index] = { ...job, description: v };
                        set("work", next);
                      }}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <FieldLabel htmlFor={`work.${index}.badges`}>
                      Herramientas o etiquetas
                    </FieldLabel>
                    <TagInput
                      id={`work.${index}.badges`}
                      value={job.badges}
                      onChange={(v) => {
                        const next = [...data.work];
                        next[index] = { ...job, badges: v };
                        set("work", next);
                      }}
                      placeholder="Ej: Excel, CRM, React"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <FieldLabel htmlFor={`work.${index}.highlights`}>
                      Logros
                      <span className="ml-1 font-normal text-muted-foreground">
                        (opcional)
                      </span>
                    </FieldLabel>
                    <TagInput
                      id={`work.${index}.highlights`}
                      value={[...(job.highlights ?? [])]}
                      onChange={(v) => {
                        const next = [...data.work];
                        next[index] = { ...job, highlights: v };
                        set("work", next);
                      }}
                      placeholder="Ej: Reduje los tiempos de respuesta un 30%"
                    />
                  </div>
                </div>
              </ListCard>
            ))}
          </div>
        );

      case "formacion":
        return (
          <div className="space-y-4">
            <div className="flex justify-end">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() =>
                  set("education", [
                    ...data.education,
                    { school: "", degree: "", start: "", end: "" },
                  ])
                }
              >
                <Plus className="size-4" aria-hidden="true" />
                Agregar formación
              </Button>
            </div>
            {data.education.map((item, index) => (
              <ListCard
                // biome-ignore lint/suspicious/noArrayIndexKey: inputs controlados, sin reordenamiento
                key={index}
                title={item.school || `Formación ${index + 1}`}
                onRemove={() =>
                  set(
                    "education",
                    data.education.filter((_, i) => i !== index)
                  )
                }
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  <TextField
                    id={`education.${index}.school`}
                    label="Institución"
                    value={item.school}
                    onChange={(v) => {
                      const next = [...data.education];
                      next[index] = { ...item, school: v };
                      set("education", next);
                    }}
                    placeholder="Ej: Universidad Nacional"
                  />
                  <TextField
                    id={`education.${index}.degree`}
                    label="Título o carrera"
                    value={item.degree}
                    onChange={(v) => {
                      const next = [...data.education];
                      next[index] = { ...item, degree: v };
                      set("education", next);
                    }}
                    placeholder="Ej: Administración"
                  />
                  <TextField
                    id={`education.${index}.start`}
                    label="Desde"
                    value={item.start}
                    onChange={(v) => {
                      const next = [...data.education];
                      next[index] = { ...item, start: v };
                      set("education", next);
                    }}
                    placeholder="mar. 2020"
                  />
                  <TextField
                    id={`education.${index}.end`}
                    label="Hasta"
                    value={item.end}
                    onChange={(v) => {
                      const next = [...data.education];
                      next[index] = { ...item, end: v };
                      set("education", next);
                    }}
                    placeholder="dic. 2024"
                  />
                </div>
              </ListCard>
            ))}
          </div>
        );

      case "proyectos":
        return (
          <div className="space-y-4">
            <div className="flex justify-end">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() =>
                  set("projects", [
                    ...data.projects,
                    {
                      title: "",
                      techStack: [],
                      description: "",
                      link: { label: "", href: "" },
                    },
                  ])
                }
              >
                <Plus className="size-4" aria-hidden="true" />
                Agregar proyecto
              </Button>
            </div>
            {data.projects.map((project, index) => (
              <ListCard
                // biome-ignore lint/suspicious/noArrayIndexKey: inputs controlados, sin reordenamiento
                key={index}
                title={project.title || `Proyecto ${index + 1}`}
                onRemove={() =>
                  set(
                    "projects",
                    data.projects.filter((_, i) => i !== index)
                  )
                }
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  <TextField
                    id={`projects.${index}.title`}
                    label="Nombre"
                    value={project.title}
                    onChange={(v) => {
                      const next = [...data.projects];
                      next[index] = { ...project, title: v };
                      set("projects", next);
                    }}
                    placeholder="Ej: Tienda online"
                  />
                  <TextField
                    id={`projects.${index}.link.href`}
                    label="Enlace"
                    value={project.link?.href ?? ""}
                    onChange={(v) => {
                      const next = [...data.projects];
                      next[index] = {
                        ...project,
                        link: { label: project.link?.label ?? "", href: v },
                      };
                      set("projects", next);
                    }}
                    error={err(`projects.${index}.link.href`)}
                    type="url"
                    placeholder="https://..."
                    optional={true}
                  />
                  <div className="sm:col-span-2">
                    <LongTextField
                      id={`projects.${index}.description`}
                      label="Descripción"
                      value={project.description}
                      onChange={(v) => {
                        const next = [...data.projects];
                        next[index] = { ...project, description: v };
                        set("projects", next);
                      }}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <FieldLabel htmlFor={`projects.${index}.techStack`}>
                      Tecnologías o herramientas
                    </FieldLabel>
                    <TagInput
                      id={`projects.${index}.techStack`}
                      value={project.techStack}
                      onChange={(v) => {
                        const next = [...data.projects];
                        next[index] = { ...project, techStack: v };
                        set("projects", next);
                      }}
                      placeholder="Ej: React, TypeScript"
                    />
                  </div>
                </div>
              </ListCard>
            ))}
          </div>
        );

      case "habilidades":
        return (
          <Field>
            <FieldLabel htmlFor="skills">Habilidades</FieldLabel>
            <TagInput
              id="skills"
              value={data.skills}
              onChange={(v) => set("skills", v)}
              invalid={Boolean(err("skills"))}
              placeholder="Escribí una habilidad y presioná Enter"
              max={60}
            />
            <FieldError error={err("skills")} />
          </Field>
        );

      case "cursos":
        return (
          <div className="space-y-4">
            <div className="flex justify-end">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() =>
                  set("courses", [
                    ...data.courses,
                    { name: "", start: "", end: "" },
                  ])
                }
              >
                <Plus className="size-4" aria-hidden="true" />
                Agregar curso
              </Button>
            </div>
            {data.courses.map((course, index) => (
              <ListCard
                // biome-ignore lint/suspicious/noArrayIndexKey: inputs controlados, sin reordenamiento
                key={index}
                title={course.name || `Curso ${index + 1}`}
                onRemove={() =>
                  set(
                    "courses",
                    data.courses.filter((_, i) => i !== index)
                  )
                }
              >
                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="sm:col-span-3">
                    <TextField
                      id={`courses.${index}.name`}
                      label="Nombre del curso"
                      value={course.name}
                      onChange={(v) => {
                        const next = [...data.courses];
                        next[index] = { ...course, name: v };
                        set("courses", next);
                      }}
                      placeholder="Ej: Curso de Excel avanzado"
                    />
                  </div>
                  <TextField
                    id={`courses.${index}.start`}
                    label="Desde"
                    value={course.start}
                    onChange={(v) => {
                      const next = [...data.courses];
                      next[index] = { ...course, start: v };
                      set("courses", next);
                    }}
                    placeholder="ene. 2025"
                  />
                  <TextField
                    id={`courses.${index}.end`}
                    label="Hasta"
                    value={course.end}
                    onChange={(v) => {
                      const next = [...data.courses];
                      next[index] = { ...course, end: v };
                      set("courses", next);
                    }}
                    placeholder="mar. 2025"
                  />
                </div>
              </ListCard>
            ))}
          </div>
        );

      case "idiomas":
        return (
          <div className="space-y-4">
            <div className="flex justify-end">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() =>
                  set("languages", [...data.languages, { name: "", level: "" }])
                }
              >
                <Plus className="size-4" aria-hidden="true" />
                Agregar idioma
              </Button>
            </div>
            {data.languages.map((language, index) => (
              <ListCard
                // biome-ignore lint/suspicious/noArrayIndexKey: inputs controlados, sin reordenamiento
                key={index}
                title={language.name || `Idioma ${index + 1}`}
                onRemove={() =>
                  set(
                    "languages",
                    data.languages.filter((_, i) => i !== index)
                  )
                }
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  <TextField
                    id={`languages.${index}.name`}
                    label="Idioma"
                    value={language.name}
                    onChange={(v) => {
                      const next = [...data.languages];
                      next[index] = { ...language, name: v };
                      set("languages", next);
                    }}
                    placeholder="Ej: Inglés"
                  />
                  <TextField
                    id={`languages.${index}.level`}
                    label="Nivel"
                    value={language.level}
                    onChange={(v) => {
                      const next = [...data.languages];
                      next[index] = { ...language, level: v };
                      set("languages", next);
                    }}
                    placeholder="Ej: Intermedio, B1, Nativo"
                  />
                </div>
              </ListCard>
            ))}
          </div>
        );
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate={true} className="space-y-6">
      {/* El contenedor define el límite del sticky: las pills dejan de quedar
          pegadas justo cuando llegan los botones Anterior/Siguiente. */}
      <div className="space-y-6">
        {/* Progreso por secciones: se puede volver sin validar y saltar a cualquier sección. */}
        <nav
          aria-label="Secciones del currículum"
          className="space-y-2 lg:sticky lg:top-0 lg:z-10 lg:bg-background lg:py-2"
        >
          {/* Carrusel de secciones: un pantallazo por clic, la pill activa
              se centra sola y la barra de scroll queda oculta. */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => scrollPills(-1)}
              disabled={pillAtStart}
              aria-label="Secciones anteriores"
              className="flex size-10 shrink-0 items-center justify-center rounded-full border border-border bg-background text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-40"
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
            </button>
            <div
              ref={pillsRef}
              className="scroll-none flex min-w-0 flex-1 gap-1.5 overflow-x-auto"
            >
              {SECTIONS.map((item, index) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => goTo(index)}
                  aria-current={index === step ? "step" : undefined}
                  className={cn(
                    "min-h-10 shrink-0 whitespace-nowrap rounded-full border px-3.5 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    index === step
                      ? "border-foreground/50 bg-background text-foreground"
                      : "border-border bg-background text-muted-foreground hover:bg-accent hover:text-foreground"
                  )}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => scrollPills(1)}
              disabled={pillAtEnd}
              aria-label="Secciones siguientes"
              className="flex size-10 shrink-0 items-center justify-center rounded-full border border-border bg-background text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-40"
            >
              <ArrowRight className="size-4" aria-hidden="true" />
            </button>
          </div>
        </nav>

        {renderSection()}

        {generalError && (
          <p role="alert" className="text-sm font-medium text-destructive">
            {generalError}
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
        <Button
          type="button"
          variant="outline"
          disabled={step === 0}
          onClick={() => goTo(step - 1)}
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Anterior
        </Button>

        {step < SECTIONS.length - 1 ? (
          <Button type="button" onClick={handleNext}>
            Siguiente
            <ArrowRight className="ml-2 size-4" aria-hidden="true" />
          </Button>
        ) : (
          <Button type="submit">
            <Check className="size-4" aria-hidden="true" />
            Guardar cambios
          </Button>
        )}
      </div>
    </form>
  );
}
