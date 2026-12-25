import { z } from "zod";
import type { ResumeData } from "@/lib/types";

/**
 * Esquema único de datos del CV. Se usa en el formulario, en el guardado a
 * Supabase y como contrato de salida de la IA. Todo campo es texto plano para
 * que el dato sea portable (JSON, Postgres, PDF, IA).
 */

const MAX_TEXT = 2000;
const MAX_AVATAR = 2_000_000; // data URL de una imagen chica

const text = (max = MAX_TEXT) =>
  z.string().max(max, `Máximo ${max} caracteres`).default("");

const optionalUrl = z
  .string()
  .trim()
  .max(500, "La dirección es demasiado larga")
  .refine(
    (value) => value === "" || /^https?:\/\/\S+/i.test(value),
    "Escribí una dirección que empiece con https://"
  );

const optionalEmail = z
  .string()
  .trim()
  .max(200, "El correo es demasiado largo")
  .refine(
    (value) => value === "" || z.email().safeParse(value).success,
    "Revisá el formato del correo (ej: nombre@correo.com)"
  );

const linkGeneralSchema = z.object({
  name: text(100),
  url: optionalUrl,
  label: text(150),
});

const iconTypeSchema = z.enum([
  "github",
  "linkedin",
  "x",
  "globe",
  "mail",
  "phone",
]);

const avatarSchema = z
  .string()
  .max(MAX_AVATAR, "La imagen es demasiado grande (máximo ~1,5 MB)")
  .refine(
    (value) =>
      value === "" ||
      /^https?:\/\/\S+/i.test(value) ||
      /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(
        value
      ),
    "La foto debe ser una imagen (PNG, JPG, WebP o GIF)"
  );

export const resumeSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Escribí tu nombre (al menos 2 caracteres)")
    .max(100, "Máximo 100 caracteres"),
  initials: text(4),
  location: text(150),
  locationLink: optionalUrl,
  about: text(200),
  summary: text(4000),
  avatarUrl: avatarSchema.default(""),
  personalWebsiteUrl: linkGeneralSchema.nullable().default(null),
  contact: z
    .object({
      email: optionalEmail,
      tel: text(50),
      social: z
        .array(
          linkGeneralSchema.extend({
            icon: iconTypeSchema.optional(),
          })
        )
        .max(10, "Máximo 10 enlaces")
        .default([]),
    })
    .default({ email: "", tel: "", social: [] }),
  education: z
    .array(
      z.object({
        school: text(150),
        degree: text(1000),
        start: text(50),
        end: text(50),
      })
    )
    .max(20)
    .default([]),
  courses: z
    .array(
      z.object({
        name: text(200),
        start: text(50),
        end: text(50),
      })
    )
    .max(30)
    .default([]),
  languages: z
    .array(
      z.object({
        name: text(80),
        level: text(80),
      })
    )
    .max(15)
    .default([]),
  work: z
    .array(
      z.object({
        company: text(150),
        link: optionalUrl,
        badges: z.array(text(60)).max(12).default([]),
        title: text(150),
        start: text(50),
        end: z.string().max(50).nullable().default(null),
        description: text(4000),
        highlights: z.array(text(1000)).max(12).optional(),
      })
    )
    .max(20)
    .default([]),
  skills: z.array(text(60)).max(60).default([]),
  projects: z
    .array(
      z.object({
        title: text(150),
        techStack: z.array(text(60)).max(20).default([]),
        description: text(2000),
        link: z
          .object({
            label: text(150),
            href: optionalUrl,
          })
          .optional(),
      })
    )
    .max(20)
    .default([]),
});

/**
 * Esquema simple para la IA (sin refinements/max complejos) para evitar
 * errores de "schema too complex" en structured output.
 */
const looseText = z.string().optional().default("");
const looseUrl = z.string().optional().default("");
const looseLink = z.object({
  name: looseText,
  url: looseUrl,
  label: looseText,
});

export const resumeAiSchema = z.object({
  name: looseText,
  initials: looseText,
  location: looseText,
  locationLink: looseUrl,
  about: looseText,
  summary: looseText,
  avatarUrl: looseText,
  personalWebsiteUrl: looseLink.nullable().optional().default(null),
  contact: z
    .object({
      email: looseText,
      tel: looseText,
      social: z
        .array(
          looseLink.extend({
            icon: z
              .enum(["github", "linkedin", "x", "globe", "mail", "phone"])
              .optional(),
          })
        )
        .optional()
        .default([]),
    })
    .optional()
    .default({ email: "", tel: "", social: [] }),
  education: z
    .array(
      z.object({
        school: looseText,
        degree: looseText,
        start: looseText,
        end: looseText,
      })
    )
    .optional()
    .default([]),
  courses: z
    .array(z.object({ name: looseText, start: looseText, end: looseText }))
    .optional()
    .default([]),
  languages: z
    .array(z.object({ name: looseText, level: looseText }))
    .optional()
    .default([]),
  work: z
    .array(
      z.object({
        company: looseText,
        link: looseUrl,
        badges: z.array(z.string()).optional().default([]),
        title: looseText,
        start: looseText,
        end: z.string().nullable().optional().default(null),
        description: looseText,
        highlights: z.array(z.string()).optional().default([]),
      })
    )
    .optional()
    .default([]),
  skills: z.array(z.string()).optional().default([]),
  projects: z
    .array(
      z.object({
        title: looseText,
        techStack: z.array(z.string()).optional().default([]),
        description: looseText,
        link: z.object({ label: looseText, href: looseUrl }).optional(),
      })
    )
    .optional()
    .default([]),
});

export type ResumeInput = z.infer<typeof resumeSchema>;

export type ParseResult =
  { ok: true; data: ResumeData } | { ok: false; error: string };

/** Parsea un JSON de CV con mensajes en español, nunca stack traces. */
export function parseResumeJson(text: string): ParseResult {
  let raw: unknown;

  try {
    raw = JSON.parse(text);
  } catch {
    return {
      ok: false,
      error:
        "El JSON no está bien formado. Revisá que no falte una llave «}», una coma o una comilla.",
    };
  }

  return validateResumeObject(raw);
}

export function validateResumeObject(raw: unknown): ParseResult {
  const result = resumeSchema.safeParse(raw);

  if (!result.success) {
    const issue = result.error.issues[0];
    const field = issue.path.length > 0 ? issue.path.join(".") : "inicio";
    return { ok: false, error: `Revisá «${field}»: ${issue.message}` };
  }

  return { ok: true, data: result.data as ResumeData };
}

/** Serializa el CV a JSON (para exportar o pasarlo a una IA). */
export function resumeToJson(data: ResumeData): string {
  return JSON.stringify(data, null, 2);
}

/** Texto legible del CV, útil para exportar o para una IA. */
export function resumeToText(data: ResumeData): string {
  const lines: string[] = [
    data.name,
    data.about,
    [data.location, data.contact.email, data.contact.tel]
      .filter(Boolean)
      .join(" | "),
    ...data.contact.social.map((s) => `${s.name}: ${s.url}`),
    "",
    "Sobre mí",
    data.summary,
    "",
    "Experiencia",
    ...data.work.flatMap((job) => [
      `${job.title} en ${job.company} (${job.start} - ${job.end ?? "actualidad"})`,
      job.description,
      ...(job.highlights ?? []),
    ]),
    "",
    "Formación",
    ...data.education.map(
      (e) => `${e.degree} - ${e.school} (${e.start} - ${e.end})`
    ),
    "",
    "Proyectos",
    ...data.projects.map((p) => `${p.title}: ${p.description}`),
    "",
    "Habilidades",
    data.skills.join(", "),
    "",
    "Cursos",
    ...data.courses.map((c) => `${c.name} (${c.start} - ${c.end})`),
    "",
    "Idiomas",
    ...data.languages.map((l) => `${l.name}: ${l.level}`),
  ];

  return lines
    .filter((line) => line !== undefined)
    .join("\n")
    .trim();
}

/** Completa campos derivados y limpia datos antes de guardar. */
export function normalizeResume(data: ResumeData): ResumeData {
  const name = data.name.trim();
  const initials =
    data.initials.trim() ||
    name
      .split(/\s+/)
      .slice(0, 2)
      .map((word) => word[0]?.toUpperCase() ?? "")
      .join("");

  return {
    ...data,
    name,
    initials,
    work: data.work.map((job) => ({
      ...job,
      end: job.end === "" ? null : job.end,
    })),
  };
}
