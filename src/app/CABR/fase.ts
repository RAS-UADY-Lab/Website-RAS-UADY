//src/app/CABR/fase.ts

/** Fase del ciclo de vida del concurso. */
export type Fase = "CONVOCATORIA_ABIERTA" | "POST_EVENTO";

/** Inicio del evento: miércoles 2 de diciembre de 2026, 9:00 (UTC-6). */
export const EVENT_START = new Date("2026-12-02T09:00:00-06:00").getTime();
/** Apertura de inscripciones: 28 de octubre de 2026, 10:00 (UTC-6). */
export const APERTURA_INSCRIPCIONES = new Date(
  "2026-10-28T10:00:00-06:00",
).getTime();
/** Cierre de inscripciones: 1 de diciembre de 2026, 23:59 (UTC-6). */
export const CIERRE_INSCRIPCIONES = new Date(
  "2026-12-01T23:59:00-06:00",
).getTime();
/** Fin del programa (premiación y cierre): 2 de diciembre de 2026, 15:00 (UTC-6). */
export const EVENT_END = new Date("2026-12-02T15:00:00-06:00").getTime();
/** Margen tras EVENT_END antes de conmutar a la vista post-evento. */
export const POST_EVENT_OFFSET_MS = 2 * 60 * 60 * 1000;
/** Fuerza una fase concreta (pruebas o mantenimiento). `null` delega en las fechas. */
export const FASE_OVERRIDE: Fase | null = null;

/** Ordinales de edición: ".ª" para "edición", ".º" para "concurso". */
export const EDICION = {
  realizada: "2.ª",
  proxima: "3.ª",
  concursoRealizado: "2.º",
} as const;

/** Determina la fase a partir de una marca de tiempo. */
export function resolverFase(ahora: number): Fase {
  return ahora >= EVENT_END + POST_EVENT_OFFSET_MS
    ? "POST_EVENTO"
    : "CONVOCATORIA_ABIERTA";
}