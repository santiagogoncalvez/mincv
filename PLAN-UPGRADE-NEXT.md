# Plan de upgrade de Next.js

Estado: **completado** el 2026-12-23, en `development`.

## Resultado

- `next 16.5.3`
- `react 19.3.1` + `react-dom 19.3.1`
- Radix UI, Lucide, Vercel Analytics y Zod en sus últimas versiones compatibles.
- `@biomejs/biome 2.6.12`
- `typescript 5.9.3`
- `postcss 8.5.35` + `autoprefixer 10.7.1`
- `pnpm audit --prod`: **sin vulnerabilidades conocidas**.

## Decisiones

- **Tailwind 3.4.17 se mantiene.** Migrar a Tailwind 4 exige cambiar el CSS, el pipeline de PostCSS y revisar visualmente todo el CV y el PDF. No es parte de una estabilización sin cambio visual.
- **`tailwind-merge` 2.6.0 se mantiene** porque la versión 3 está pensada para Tailwind 4.
- **TypeScript 5.9.3** es el último de la línea 5. TypeScript 7 es un salto mayor que no aporta nada a este proyecto hoy.
- **`@types/node` 24** coincide con el Node 24 que usa el proyecto. No se instala el 26.
- **`pnpm-workspace.yaml`** es ahora el lugar de los overrides de pnpm 11 (`source-map-js` forzado a 1.3.0).

## Pendiente consciente

- El audit completo (incluyendo devDependencies) todavía muestra avisos transitivos de Tailwind 3. No afectan al runtime desplegado.
- Si en el futuro se migra Tailwind 4, hacerlo en un cambio aparte, con revisión visual, print/PDF y del panel de edición.

## Verificación

```bash
pnpm.cmd check
pnpm.cmd build
pnpm.cmd audit --prod
```
