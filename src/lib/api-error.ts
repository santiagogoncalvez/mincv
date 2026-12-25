/** Traduce errores de red, Supabase y IA a mensajes claros en español. */
export const NETWORK_ERROR_MESSAGE =
  "No se pudo conectar. Revisá tu conexión e intentá de nuevo.";

export function friendlyError(error: unknown): string {
  if (error instanceof Error) {
    const message = error.message;

    if (/invalid login credentials|invalid email or password/i.test(message)) {
      return "El correo o la contraseña son incorrectos.";
    }
    if (/email not confirmed/i.test(message)) {
      return "Confirmá tu correo antes de ingresar.";
    }
    if (/user already registered|already registered/i.test(message)) {
      return "Ya existe una cuenta con ese correo. Probá ingresar.";
    }
    if (/password should be at least|weak password/i.test(message)) {
      return "La contraseña debe tener al menos 6 caracteres.";
    }
    if (
      /resource_exhausted|quota exceeded|too many requests|429|rate limit/i.test(
        message
      )
    ) {
      return "Se alcanzó el límite de uso de la IA por ahora. Probá de nuevo en unos minutos.";
    }
    if (/payload too large|body too large|413/i.test(message)) {
      return "El archivo es demasiado grande. Probá con uno más chico.";
    }
    if (/fetch failed|network|Failed to fetch/i.test(message)) {
      return NETWORK_ERROR_MESSAGE;
    }
    if (/api key|no está configurada|not configured|GOOGLE/i.test(message)) {
      return "La importación con IA todavía no está configurada en el servidor.";
    }
  }

  return "Algo salió mal. Intentá de nuevo en unos segundos.";
}

/** Nunca devuelve stack traces ni mensajes internos al cliente. */
export function logServerError(context: string, error: unknown): void {
  console.error(`[${context}]`, error instanceof Error ? error.message : error);
}
