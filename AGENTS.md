# Reglas del proyecto — mincv

CV/portfolio personal de Santiago Goncalvez. Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 3, componentes shadcn/Radix y Biome. La versión de producción está desplegada en Vercel: `https://mincv.santiagogoncalvez.com`.

## Rama y producción (obligatorio)

- La rama de trabajo es `development`. Todo cambio, prueba y commit va ahí.
- `main` es producción. No se toca por cuenta propia: solo cuando Santiago diga explícitamente que pasamos a producción.
- Para pasar a producción: merge de `development` → `main`, push y volver a `development`.
- Los commits los ejecuta Santiago con la skill `super-commit` (Conventional Commits). El agente prepara y propone, no commitea ni pushea solo.

## Qué es el proyecto

- `src/data/resume-data.tsx` es la fuente del contenido del CV (template fullstack activo). `src/data/resume-data-2.tsx` es el template frontend.
- `src/app/page.tsx` arma la metadata y renderiza `ResumeApp`.
- `src/app/components/resume-app.tsx` es la vista cliente: estado del CV, botón Editar y secciones.
- `src/app/components/edit-panel.tsx` permite cargar JSON, elegir plantilla y subir foto.
- `src/lib/resume-schema.ts` valida el JSON con Zod; `src/lib/types.ts` define `ResumeData`.
- `src/app/globals.css` y `tailwind.config.js` concentran los estilos. El PDF se resuelve con clases `print:`.
- El backlog y las notas vivas están en `NOTAS.md`.

## Comandos

```bash
pnpm install
pnpm dev
pnpm build
pnpm check
pnpm check:fix
```

- En PowerShell, si `pnpm` falla por la policy de ejecución, usar `pnpm.cmd`.
- Antes de commitear: `pnpm check:fix` y `pnpm build`.

## Criterios de trabajo

- Minimalista y simple: si no ayuda a entender, sentir o mantener el interés, no se agrega.
- No sumar dependencias ni complejidad (GraphQL, tests E2E, capas extra) sin necesidad real y aprobación.
- Los datos del CV van en `resume-data.tsx`, no hardcodeados en componentes.
- Textos visibles en español; nombres de código en inglés.
- Toda sección nueva debe verse bien en pantalla, mobile y PDF/print.
- Documentación y planes dentro del repo.

## Skills globales que aplican

- `frontend-design` / `responsive-design` para UI.
- `vercel-react-best-practices` para React/Next.
- `security-and-hardening` si se toca entrada de datos, auth o dependencias.
- `web-design-guidelines` para auditar accesibilidad y diseño.
- `super-commit` para commits.

No copiar skills al repo: se usan desde la configuración global.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
