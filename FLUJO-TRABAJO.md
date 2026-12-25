# Flujo de trabajo — mincv

Referencia corta de ramas, commits y producción.

## Ramas

| Rama | Qué es | Dónde vive |
|:--|:--|:--|
| `development` | Trabajo diario: cambios, pruebas, fixes. | Local + GitHub |
| `main` | Producción. Solo se actualiza cuando todo está probado. | Local + GitHub |

**Regla:** siempre se trabaja en `development`, salvo que Santiago diga explícitamente lo contrario.

## Ciclo normal

```
Cambio en development
      │
      ▼
pnpm check:fix && pnpm build
      │
      ▼
Commit con super-commit
      │
      ▼
Push a origin/development (cuando Santiago lo pida)
      │
      ▼
Probar el deploy/preview
      │
      ▼
"Pasamos a producción"
      │
      ▼
merge development → main + push
      │
      ▼
Volver a development
```

## Reglas

- `main` no se toca por cuenta propia.
- El agente prepara los cambios y propone el commit; Santiago decide cuándo commitear y pushear.
- Los mensajes siguen Conventional Commits: `feat(cv): ...`, `fix(print): ...`, `docs(flujo): ...`.
- Un cambio a la vez: si algo no está probado, no pasa a producción.
- Después de cada pasada a producción, volver a `development`.

## Comandos

```bash
pnpm.cmd install
pnpm.cmd dev
pnpm.cmd check
pnpm.cmd check:fix
pnpm.cmd build
```

## Archivos de control

| Archivo | Qué contiene |
|:--|:--|
| `AGENTS.md` | Reglas del proyecto para agentes. |
| `FLUJO-TRABAJO.md` | Este archivo. |
| `NOTAS.md` | Pendientes y contexto del proyecto. |
| `PLAN-UPGRADE-NEXT.md` | Estado del upgrade de dependencias y decisiones de stack. |

## Resumen en una línea

> Se trabaja en `development`, se prueba, y solo cuando Santiago lo dice se mergea a `main` para producción.
