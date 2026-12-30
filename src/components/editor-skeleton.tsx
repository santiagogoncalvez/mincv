import { cn } from "@/lib/utils";

/**
 * Esqueleto de carga del editor: en desktop muestra las dos columnas
 * (formulario + vista previa del PDF) y en móvil solo la vista previa,
 * igual que la vista real. Se usa en `loading.tsx` y en `EditorClient`
 * mientras se determina la vista inicial, así no hay flash de pantalla
 * en blanco ni de vista previa general.
 */

/**
 * Esqueleto del contenido del CV (encabezado + secciones).
 * `framed` agrega la card con borde y fondo blanco: se usa en el layout
 * de la página (paso 1). Cuando `framed={false}` se inserta dentro de
 * un contenedor que ya tiene borde (paso 2, dentro del marco del PDF)
 * y solo muestra el contenido sin borde propio.
 */
export function PreviewSkeletonCard({ framed = true }: { framed?: boolean }) {
  return (
    <div
      className={cn(
        "space-y-4 bg-white p-4 sm:space-y-6 sm:p-8",
        framed && "rounded-lg border border-input"
      )}
    >
      {/* Encabezado del CV */}
      <div className="flex items-start justify-between gap-3 sm:gap-4">
        <div className="min-w-0 flex-1 space-y-2 sm:space-y-3">
          <div className="h-6 w-32 max-w-full animate-pulse rounded-md bg-gray-200 sm:h-8 sm:w-48" />
          <div className="h-3 w-48 max-w-full animate-pulse rounded-md bg-gray-200 sm:h-4 sm:w-64" />
          <div className="h-3 w-24 max-w-full animate-pulse rounded-md bg-gray-200 sm:h-4 sm:w-32" />
        </div>
        <div className="size-16 shrink-0 animate-pulse rounded-lg bg-gray-200 sm:size-20 sm:rounded-xl lg:size-28" />
      </div>

      {/* Secciones del CV */}
      {[...Array(5)].map((_, i) => (
        <div
          // biome-ignore lint/suspicious/noArrayIndexKey: contenido estático del esqueleto
          key={`sk-section-${i}`}
          className="space-y-2 sm:space-y-4"
        >
          <div className="h-4 w-28 max-w-full animate-pulse rounded-md bg-gray-200 sm:h-6 sm:w-36" />
          <div className="space-y-2 sm:space-y-3">
            <div className="h-3 w-full animate-pulse rounded-md bg-gray-200 sm:h-4" />
            <div className="h-3 w-4/5 animate-pulse rounded-md bg-gray-200 sm:h-4" />
            <div className="h-3 w-3/5 animate-pulse rounded-md bg-gray-200 sm:h-4" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function EditorSkeleton() {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* Columna del formulario: solo en desktop, en móvil está oculta. */}
      <div className="hidden lg:block lg:space-y-6">
        {[...Array(6)].map((_, i) => (
          <div
            // biome-ignore lint/suspicious/noArrayIndexKey: contenido estático del esqueleto
            key={`sk-field-${i}`}
            className="space-y-2"
          >
            <div className="h-4 w-28 animate-pulse rounded-md bg-muted" />
            <div className="h-10 w-full animate-pulse rounded-md bg-muted" />
          </div>
        ))}
      </div>

      {/* Columna de la vista previa: card con borde (paso 1, en el layout). */}
      <div className="min-w-0">
        <PreviewSkeletonCard />
      </div>
    </div>
  );
}
