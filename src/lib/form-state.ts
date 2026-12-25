import type { z } from "zod";

/** Contrato único de respuesta para formularios (patrón de resu). */
export type FormState<T = Record<string, unknown>> = {
  success?: boolean;
  message?: string;
  fieldErrors?: Record<string, string>;
  data?: T;
  timestamp?: number;
};

export function fieldErrorsFromZod(error: z.ZodError): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".");
    if (key && !errors[key]) errors[key] = issue.message;
  }
  return errors;
}

export function errorMessageFromState(state: FormState): string | null {
  if (state.message) return state.message;
  const first = Object.values(state.fieldErrors ?? {})[0];
  return first ?? null;
}
