# Metamodelo (borrador)

> **Implementado al 2026-12-03 (contrato 2.4.0):**
> - nodos `principle`, `story`, `scenario`, `requirement`, `criterion`, `task` y `file`;
> - enlaces `implements` y `touches` (explícitos), `complies` (explícito, desde la Constitution Check de cada plan), `imports` (derivado, desde el código) y `refines` y `traces` (inferidos por nombres);
> - el vocabulario de términos de la especificación y del código (feature 012), guardado aparte de los enlaces;
> - proyectos de backlog (feature 016, `source.format: backlog`): épica → feature, ítem → `story`, criterio de aceptación → `requirement` (con `refines` explícito), issue de trabajo → `task`, ADR → `principle` con `complies` desde las épicas de sus ítems;
> - cambios (feature 017): enlace `amends` explícito desde una feature a lo que enmienda, con `change` (modifies, removes, withdraws) y `reason`; `status` opcional en cada feature (Withdrawn = retiro);
> - intención del usuario (feature 018): nodo `intent` (paso, fecha, texto) y enlace `motivates` explícito hacia lo que motivó; el modelo de cambios en `docs/CHANGE-MODEL.md`.
>
> El resto de esta tabla es la visión: entidades, endpoints, commits, tests y la capa Sistema.

Se valida en la fase 1 contra los fixtures. Los identificadores siguen las convenciones de Spec Kit cuando existen.

## Nodos

| Capa | Tipo | Fuente en Spec Kit | Id ejemplo |
|---|---|---|---|
| Especificación | `principle` | `.specify/memory/constitution.md` (`### I. …`) | `P-I` |
| | `feature` | `specs/NNN-nombre/` | `F-001` |
| | `story` | `spec.md` (`### User Story 1 - … (Priority: P1)`) | `F-001/US1` |
| | `scenario` | `spec.md`, escenarios Given/When/Then numerados | `F-001/US1/AS1` |
| | `requirement` | `spec.md` (`**FR-001**`) | `F-001/FR-001` |
| | `criterion` | `spec.md` (`**SC-001**`) | `F-001/SC-001` |
| | `entity` | `spec.md` *Key Entities*, `data-model.md` | `F-001/E/Paper` |
| | `endpoint` | `contracts/*.yaml` (OpenAPI) | `F-001/GET /papers` |
| | `decision` | `research.md` (`Decision:`) | `F-001/D1` |
| | `task` | `tasks.md` (`- [X] T018 [P] [US1] …`) | `F-001/T018` |
| | `check` | `checklists/*.md` (`CHK001`) | `F-001/CHK001` |
| Código | `file` | árbol del repo | `backend/src/services/storage.js` |
| | `symbol` | función, clase o handler (fase 2+) | `storage.js#search` |
| | `route` | registro de rutas (Express, Go, …) | `route:GET /api/papers` |
| | `test` | archivos y casos de test | `tests/…#caso` |
| | `commit` | historial git | `2d98074` |
| Sistema | `probe` | respuesta de un endpoint en ejecución | `probe:GET /api/papers` |
| | `testrun` | resultado de una ejecución de tests | `run:…#caso` |

## Enlaces

| Relación | De → a | Procedencia típica |
|---|---|---|
| `contains` | feature → story/requirement/task/… | explícita (estructura) |
| `details` | story → scenario | explícita |
| `implements` | task → story | explícita (`[US1]`) |
| `touches` | task → file | explícita (ruta en el texto de la tarea) |
| `depends_on` | task → task / fase → fase | explícita (fases, `[P]`) |
| `realizes` | commit → task | derivada (`T0xx` en el mensaje) |
| `changes` | commit → file | derivada (diff) |
| `specifies` | endpoint → route | derivada (método y ruta coinciden) |
| `defines` | route → symbol/file | derivada (análisis de código) |
| `models` | entity → symbol/file | inferida (nombres) |
| `refines` | requirement → story | inferida (Spec Kit no lo escribe) |
| `verifies` | test → scenario/requirement | inferida o anotada |
| `covers` | testrun → symbol/file | derivada (cobertura en ejecución) |
| `observes` | probe → endpoint | derivada |
| `constrains` | principle → * | inferida |

Cada enlace guarda `{kind, from, to, provenance: explicit|derived|inferred, evidence: [{file, line, text}], confidence}`.
