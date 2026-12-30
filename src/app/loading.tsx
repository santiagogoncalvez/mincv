import { EditorSkeleton } from "@/components/editor-skeleton";

export default function Loading() {
  return (
    <div className="min-h-screen bg-background">
      {/* Encabezado del editor (placeholder) */}
      <header className="sticky top-0 z-20 bg-background">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 lg:h-[var(--header-h)]">
          <div className="flex items-center gap-2">
            <div className="text-lg font-medium">mincv</div>
          </div>
          <div className="flex items-center gap-2">
            <div className="h-8 w-20 animate-pulse rounded-md bg-muted" />
            <div className="h-8 w-8 animate-pulse rounded-md bg-muted" />
          </div>
        </div>
      </header>

      {/* Contenido: esqueleto responsivo (dos columnas en desktop). */}
      <div className="mx-auto max-w-6xl px-4 py-6">
        <EditorSkeleton />
      </div>
    </div>
  );
}
