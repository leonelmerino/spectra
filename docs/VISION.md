# Visión

## Problema

En Spec-Driven Development (SDD) un agente de IA construye un sistema a partir de una especificación escrita en markdown: constitución, historias de usuario, requisitos, plan, modelo de datos, contratos y tareas. Una vez construido el sistema, la relación entre lo especificado, el código generado y lo que el sistema realmente hace queda implícita. Para recuperarla hay que leer muchos documentos y archivos a mano.

Las preguntas que hoy cuestan responder son estas:

- ¿Qué parte del código implementa esta historia de usuario o este requisito?
- ¿Qué requisitos no tienen código, tests ni comportamiento observable?
- ¿Qué código no responde a ninguna parte de la especificación?
- ¿El sistema que corre cumple los contratos y criterios de aceptación?
- ¿Se respetan los principios de la constitución?

## Propuesta

**Spectra** (nombre de trabajo) analiza un repositorio construido con SDD y arma un **grafo de trazabilidad** con tres capas:

1. **Especificación**: principios, historias, escenarios de aceptación, requisitos, criterios de éxito, entidades, endpoints, decisiones y tareas.
2. **Código**: archivos, símbolos, rutas, tests y commits.
3. **Sistema**: el sistema compilado y en ejecución, con endpoints que responden, tests que pasan y cobertura en tiempo de ejecución.

Después visualiza ese grafo para navegar la trazabilidad en ambas direcciones y ver las brechas.

## Alcance inicial

- La especificación ya existe y el sistema ya está construido. No capturamos la especificación ni vemos la construcción en vivo; eso viene después.
- El formato de referencia es GitHub Spec Kit.
- El usuario es un desarrollador que usa SDD (por ahora, Leonel).
- Es una app web que corre entera en el navegador, sin servidor ni servicios externos aparte del host del repositorio (GitHub o una carpeta local). La arquitectura permite llevarla a otros modos, como XR o un IDE.

## Principios

- **Toda relación dice de dónde viene.** Cada enlace lleva su procedencia: *explícita* (está escrita, como `T018 [US1] … storage.js`), *derivada* (se calcula, por ejemplo desde un commit que menciona una tarea y modifica archivos) o *inferida* (propuesta por una heurística, con confianza y evidencia). La visualización nunca mezcla certeza con suposición sin mostrarlo.
- **Solo lectura sobre el repo analizado.** Spectra no modifica el proyecto que analiza.
- **El modelo es el contrato.** El núcleo produce un grafo con esquema versionado (`graph.json`). La web es solo uno de sus consumidores.
- **Primero lo explícito.** Agotamos los enlaces que ya están escritos antes de inferir.

## Estado (2026-12-02)

- Construido: features 001 (dashboard de trazabilidad), 003 (solapamiento entre features), 004 (evolución de la especificación), 005 (mejor inferencia sin IA), 006 (visor de código) y 007–013 (fichas por feature, verificación con tests, impacto de un archivo, confianza de los enlaces, flujo constitución → código, vocabulario y avance por fase). Publicado en https://leonelmerino.github.io/spectra/.
- Retirado: la feature 002 (enlaces inferidos con IA). Se construyó y se quitó para que todo el análisis ocurra en el navegador (constitución 1.1.0).
- Pendiente de la visión: la capa **Sistema** (compilar y ejecutar el sistema analizado) y los commits como fuente de enlaces derivados.
- El README explica el propósito, el uso, los casos de uso y las preguntas que responde cada vista.
