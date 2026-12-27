# mincv

CV y portfolio personal de Santiago Goncalvez.

- Producción: https://mincv.santiagogoncalvez.com
- Stack: Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 3, shadcn/Radix y Biome.
- Basado en Minimalist CV de Bartosz Jarocki: https://github.com/BartoszJarocki/cv

## Desarrollo

```bash
pnpm install
pnpm dev
pnpm check
pnpm build
```

El contenido del CV vive en `src/data/resume-data.tsx`.

## Flujo

Se trabaja en `development`. `main` es producción y sólo se actualiza cuando Santiago lo pide.

- Reglas del proyecto: `AGENTS.md`
- Flujo de ramas: `FLUJO-TRABAJO.md`
- Backlog y contexto: `NOTAS.md`
- Estado del upgrade: `PLAN-UPGRADE-NEXT.md`
- Docs: `docs/` (cuenta Supabase retirada y documentada en `docs/registro-usuario-supabase.md`)
