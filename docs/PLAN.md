# Plan

> **Estado al 2026-12-03.** Lo construido vive en `specs/` y manda sobre este documento:
> - **001 Traceability Dashboard:** terminada. Ejes de constitución, especificación y tareas; treemap; dependencias; evidencia; brechas; matriz; deploy en Pages.
> - **002 AI-Inferred Links:** retirada. Todo el análisis corre en el navegador, sin IA (constitución 1.1.0).
> - **003 Feature Overlap:** terminada.
> - **004 Specification Evolution:** terminada.
> - **005 Better Inferred Links Without AI:** terminada. Métodos HTTP en las llamadas y contexto de la historia; metas bajadas a lo medido (0.64 / 0.78).
> - **006 Source Viewer:** terminada. Visor de código con colores, desde todas las vistas.
> - **007 Feature Scorecards**, **008 Requirement Verification**, **009 File Impact**, **010 Confidence Explorer**, **011 Specification Flow**, **012 Specification Vocabulary** y **013 Task Progress:** terminadas. Son las siete visualizaciones propuestas el 2026-12-02, hechas una a una.
> - **014 Collapsible Axes** y **015 Constitution Exceptions:** terminadas.
> - **016 Backlog Projects:** terminada (fase 1). Proyectos cuya especificación es un backlog de issues de GitHub con ADRs, como aau-cph-sw5/case-b-manning-patrol. Fase 2 pendiente: los pull requests que cierran un ítem como enlaces derivados al código (requiere token o un tope de llamadas).
> - **017 Changes and Their Impact:** terminada. Cambios declarados con una sección `## Amendments` (MODIFIES, REMOVES, WITHDRAWS), su impacto estimado (Bohner y Arnold) y, en la otra dirección, los cambios de código entre dos commits llevados de vuelta a la especificación como un borrador de enmiendas. En la 016: precisión 1.00, cobertura 0.62.
> - **018 User Intent:** terminada. Las instrucciones del usuario quedan aparte, en `intent.md` por feature y `.specify/memory/intent.md`, por paso de SDD, con los elementos que motivaron; sin ese archivo se lee la línea `**Input**` de Spec Kit. Pestaña Intent (intención → especificación → código) y la intención en Changes. En Spectra, 44% de los elementos viene de la intención. El modelo formal está en `docs/CHANGE-MODEL.md`.
> - **019 Change Timeline:** especificada. Carriles por capa (intención, constitución, spec, plan, tareas, código, tests) a lo largo de las features, con huecos de propagación y la clase de cada cambio (conservador, elaborativo, intencional).
>
> La arquitectura real difiere de la de abajo:
> - no hay CLI;
> - la web es Svelte 5 (no React);
> - el grafo se calcula en el navegador con `packages/core`, que también corre en Node para los tests;
> - el contrato es `specs/001-traceability-matrix/contracts/graph.schema.json` (2.4.0).
>
> Las fases de abajo quedan como contexto histórico.

> **2026-12-02:** Spectra se construye con SDD, siguiendo las plantillas de Spec Kit v1.4.6 en `.specify/`, escritas a mano. Los artifacts van en inglés y la constitución está en `.specify/memory/constitution.md`. El trabajo se corta en features verticales en `specs/NNN-*/`, en este orden: 001 trazabilidad explícita de punta a punta (escaneo + visor mínimo), 002 enlaces al código por nombres, 003 sistema en ejecución, 004 enlaces inferidos con IA. Las fases de abajo quedan como contexto.

Cada fase termina en algo que se puede usar o medir. Se marca terminada cuando cumple su criterio con **ambos fixtures**.

## Arquitectura

```
packages/core   modelo, parsers y analizadores → graph.json (TypeScript puro, sin DOM)
packages/cli    `spectra scan <repo> -o graph.json`, `spectra serve`
apps/web        visor (Vite + React), consume graph.json o la API local
```

- Monorepo con npm workspaces, TypeScript y Node 26.
- La frontera entre capas es `graph.json`, con esquema versionado. Cualquier otro cliente (XR, extensión de IDE) consume lo mismo.
- El repositorio analizado se lee y no se modifica. Lo que Spectra agrega, como enlaces aceptados o rechazados, vive en el workspace de Spectra.

## Fixtures

`fixtures/fetch.sh` clona los ejemplos en commits fijos (`fixtures/repos/`, ignorado por git). No los copiamos al repo porque no tienen licencia.

| Fixture | Por qué sirve |
|---|---|
| `emi-dm/SpecKit-Example` | Trae todos los artifacts de Spec Kit (constitución, research, data model, OpenAPI, checklists) y un backend Node con frontend. Su historial sigue el flujo. |
| `mfsimonbrz/spec-kit-example` | Tres features sucesivas, API en Go, tests de integración y un `feature_traceability.md` escrito a mano que nos sirve como referencia para comparar. |

## Fases

### Hallazgos de F0 (2026-12-02)
- **El grado de explicitud varía mucho entre fixtures.** En `paper-repo` las tareas traen etiqueta de historia (`[US1]` ×12, `[US2]` ×19, `[US3]` ×8 en 87 tareas) y casi todas incluyen la ruta del archivo. En `product-api` las 133 tareas son texto plano (`T025 Implement POST /categories`), solo 2 traen etiqueta y no nombran archivos.
- **El historial git no sirve como fuente principal.** `product-api` tiene 1 solo commit, y en `paper-repo` solo 1 de 9 commits menciona tareas. Las fuentes fuertes son el texto de las tareas, los contratos y el análisis de código. Git queda como señal adicional.
- **Hay que inferir desde el inicio.** En `product-api` el camino tarea → código pasa por nombres: endpoint, entidad y operación (`POST /categories` → handler → repositorio). La heurística por nombres entra en F2 y la IA en F5.
- **`product-api/tests/feature_traceability.md` sirve como respuesta esperada.** Es un mapa FR → test escrito a mano para 26 requisitos.

### F0 · Fundación ← actual
- [x] Repo, visión, plan y metamodelo en borrador.
- [x] Script de fixtures con commits fijos.
- [ ] Inventario a mano de los enlaces explícitos en ambos fixtures (`docs/INVENTARIO.md`). Es la respuesta esperada con la que se miden las fases 1 y 2.

### F1 · Modelo y parser de la especificación
- `core`: tipos del grafo y esquema JSON versionado.
- Parsers de Spec Kit: constitución, spec, plan, research, data model, OpenAPI, tasks y checklists (con mdast/remark y yaml).
- CLI `spectra scan` que escribe `graph.json`.
- **Criterio:** los conteos de nodos y enlaces explícitos coinciden con el inventario.

### F2 · Enlaces especificación → código
- Rutas mencionadas en las tareas (`touches`).
- Historial git: commits que mencionan tareas y los archivos que cambiaron (`realizes`, `changes`).
- Rutas HTTP en el código (Express, Go net/http o chi) contra los endpoints de OpenAPI (`specifies`).
- Tests como nodos, con un primer enlace por nombre a escenarios y requisitos.
- **Criterio:** se puede responder "qué archivos implementan US1" y "qué archivos no trazan a nada" para cada fixture.

### F3 · Visor web v1
- Vista por capas: constitución → historias y requisitos → tareas → código → sistema.
- Matriz de trazabilidad (especificación × archivos).
- Panel de detalle con el markdown de origen y el código, ubicados en la línea exacta.
- Vista de brechas: requisitos sin código, código sin especificación, tareas marcadas sin cambios.
- La procedencia se distingue visualmente (explícita, derivada o inferida).
- Librería de grafos a decidir al empezar (Cytoscape.js + ELK o React Flow + elkjs).

### F4 · Enlace con el sistema compilado
- Compilar y levantar el fixture con una receta por fixture: comando de build, arranque y puerto.
- Sondear los endpoints de OpenAPI contra el sistema en ejecución (`observes`).
- Correr los tests con cobertura (c8 en Node, `-coverprofile` en Go) para enlazar cada test con el código que ejercita (`covers`).
- **Criterio:** cada historia muestra su estado: especificada, implementada, testeada y observada.

### F5 · Enlaces inferidos con IA (retirada)
- Se construyó como feature 002 y se retiró el 2026-12-02: todo el análisis corre en el navegador, sin servicios externos aparte del host del repositorio (constitución 1.1.0).
- Mejorar la inferencia sin IA, con heurísticas medibles contra `feature_traceability.md`, queda como feature posible.

### F6 · Después
- Ver la construcción en vivo con los hooks del agente, como en Agent Atlas.
- Capturar y editar la especificación.
- Otros modos: XR (Vision Pro) e IDE.

## Decisiones abiertas
- Nombre definitivo.
- Librería de visualización (F3).
- Análisis de código: regex por lenguaje al inicio o tree-sitter desde F2.
