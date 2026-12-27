//src/app/CABR/CABRClient.tsx
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import Reveal from "@/components/ui/Reveal";
import FallbackImage from "@/components/ui/FallbackImage";
import ConvocatoriaView from "./ConvocatoriaView";
import {
  EDICION,
  EVENT_START,
  FASE_OVERRIDE,
  resolverFase,
  type Fase,
} from "./fase";

/* -------------------------------------------------------------------------- */
/*  Configuración de edición: único bloque a editar al iniciar un nuevo ciclo  */
/* -------------------------------------------------------------------------- */

const INSTAGRAM_URL = "https://www.instagram.com/ras.uady";
const INSTAGRAM_CATEGORIAS_URL =
  "https://www.instagram.com/s/aGlnaGxpZ2h0OjE4MTI4NjE0ODQzOTA0Mjk1?story_media_id=4043552095509980799_50187137060&cnvx=ZmliN3F2dGY0ZTVh";
const WHATSAPP_URL = "https://wa.me/529932522062";
const STAFF_URL = "https://rasuady.com/#Unirme";
const PDF_MINISUMO =
  "https://drive.google.com/file/d/1ENh325vA2ocjAtOjT5u1xbCzbgplOxFn/view?usp=sharing";
const PDF_CAMINANTES =
  "https://drive.google.com/file/d/1IFtPmQad7gEvNmHzYxmOzs5vTgD3ty1Y/view?usp=drive_link";

/** Fotografía del gafete de Staff: colocar en /public/IMG/CABR/staff-gafete.jpg (relación 3:4). */
const STAFF_IMG = "/IMG/CABR/staff.webp";

interface FotoGaleria {
  edicion: 1 | 2;
  src: string;
  alt: string;
  caption: string;
  formato: "horizontal" | "vertical" | "cuadrado";
}

/**
 * Galería multi-edición. Colocar los archivos en /public/IMG/CABR/ed1/ y /public/IMG/CABR/ed2/.
 * Para añadir fotos basta con agregar objetos a este arreglo.
 */
const GALERIA: FotoGaleria[] = [
  {
    edicion: 1,
    src: "/IMG/CABR/ed1/1ed_enfrentamiento.webp",
    alt: "Equipos enfrentándose en la 1.ª edición del concurso",
    caption: "Enfrentamiento de minisumos",
    formato: "vertical",
  },
  {
    edicion: 1,
    src: "/IMG/CABR/ed1/1ed_enfrentamientoclose.webp",
    alt: "Robot minisumo en el dojo durante la 1.ª edición",
    caption: "Combate en el dojo",
    formato: "vertical",
  },
  {
    edicion: 1,
    src: "/IMG/CABR/ed1/1ed_enfrentamientoclose2.webp",
    alt: "Equipos preparando sus robots para competir en la 1.ª edición",
    caption: "Equipos preparándose para competir",
    formato: "cuadrado",
  },
  {
    edicion: 1,
    src: "/IMG/CABR/ed1/1ed_ganadores.webp",
    alt: "Ganadores de la 1.ª edición",
    caption: "Los primeros campeones",
    formato: "horizontal",
  },
  {
    edicion: 1,
    src: "/IMG/CABR/ed1/1ed_participantes.webp",
    alt: "Participantes de la 1.ª edición",
    caption: "Primera generación de competidores",
    formato: "horizontal",
  },
  {
    edicion: 2,
    src: "/IMG/CABR/ed2/2ed_caminanteclose.webp",
    alt: "Robots caminante compitiendo en la 2.ª edición",
    caption: "Caminante llegando a la línea de meta",
    formato: "vertical",
  },
  {
    edicion: 2,
    src: "/IMG/CABR/ed2/2ed_caminanteclose2.webp",
    alt: "Robot caminante en la pista de la 2.ª edición",
    caption: "Caminante cruzando la línea de meta",
    formato: "horizontal",
  },
  {
    edicion: 2,
    src: "/IMG/CABR/ed2/2ed_caminanteclose3.webp",
    alt: "Robot caminante compitiendo en la 2.ª edición",
    caption: "Caminante compitiendo en la pista",
    formato: "cuadrado",
  },
  {
    edicion: 2,
    src: "/IMG/CABR/ed2/2ed_caminanteenfrentamiento.webp",
    alt: "Robots caminantes compitiendo en la 2.ª edición",
    caption: "Competidores en la categoría de caminantes",
    formato: "horizontal",
  },
  {
    edicion: 2,
    src: "/IMG/CABR/ed2/2ed_minisumoenfrentamiento.webp",
    alt: "Robots minisumo compitiendo en la 2.ª edición",
    caption: "Equipos de minisumo compitiendo",
    formato: "horizontal",
  },
  {
    edicion: 2,
    src: "/IMG/CABR/ed2/2ed_minisumoenfrentamiento2.webp",
    alt: "Robots minisumo en el dojo de la 2.ª edición",
    caption: "Competidores de minisumo",
    formato: "horizontal",
  },
  {
    edicion: 2,
    src: "/IMG/CABR/ed2/2ed_minisumoenfrentamiento3.webp",
    alt: "Robots minisumo preparándose en la 2.ª edición",
    caption: "Equipos de minisumo preparándose",
    formato: "horizontal",
  },
  {
    edicion: 2,
    src: "/IMG/CABR/ed2/2ed_participantes.webp",
    alt: "Participantes de la 2.ª edición",
    caption: "Segunda generación de competidores",
    formato: "horizontal",
  },
];

interface ResultadoCategoria {
  categoria: string;
  podio: { puesto: string; equipo: string; robot: string }[];
}

/** Cifras de la última edición realizada. */
const ESTADISTICAS = [
  { valor: "15", etiqueta: "Equipos inscritos" },
  { valor: "59", etiqueta: "Estudiantes participantes" },
  { valor: "9", etiqueta: "Equipos de Minisumo" },
  { valor: "6", etiqueta: "Equipos de Carrera de Caminantes" },
];

/** Podio de la última edición. Si queda vacío, la sección no se renderiza. */
const RESULTADOS: ResultadoCategoria[] = [
  {
    categoria: "Minisumo",
    podio: [
      { puesto: "1", equipo: "Hijos de Iron Man", robot: "Chirvis" },
      { puesto: "2", equipo: "Capybaritas", robot: "Lunito" },
      { puesto: "3", equipo: "Los Proyectados", robot: "Ciclops" },
    ],
  },
  {
    categoria: "Carrera de Caminantes",
    podio: [
      { puesto: "1", equipo: "Tacos de Birria", robot: "Chevy Pop" },
      { puesto: "2", equipo: "Los Clankers", robot: "Clanky" },
      { puesto: "3", equipo: "Sin prisa", robot: "La FLDSMDFR" },
    ],
  },
];

const CATEGORIAS_POST = [
  {
    id: "minisumo",
    titulo: "Minisumo",
    modo: "Autónomo",
    texto:
      "Robots autónomos que se enfrentan uno contra uno para sacar al oponente del dojo. Ganan la estrategia, los sensores y el código.",
    pdf: PDF_MINISUMO,
  },
  {
    id: "caminantes",
    titulo: "Carrera de Caminantes",
    modo: "Control remoto",
    texto:
      "Robots con patas articuladas que corren cara a cara en una pista. El mecanismo de locomoción es el protagonista.",
    pdf: PDF_CAMINANTES,
  },
];

const PILARES = [
  {
    icono: "bolt" as IconoPost,
    titulo: "Combates reales",
    texto:
      "Enfrentamientos directos con jueces en pista. Un error de diseño se paga en segundos.",
  },
  {
    icono: "wrench" as IconoPost,
    titulo: "Aprendes construyendo",
    texto:
      "Mecanismos, sensores, control y estrategia en un prototipo que compite de verdad.",
  },
  {
    icono: "users" as IconoPost,
    titulo: "Equipos mixtos",
    texto:
      "Ingeniería, Matemáticas e Ingeniería Química compiten juntas en el mismo campus.",
  },
];

const RUTA_MIFI = [
  {
    titulo: "Aprende lo básico",
    texto:
      "Mecánica, electrónica y programación explicadas desde cero, sin requisitos previos.",
  },
  {
    titulo: "Construye con acompañamiento",
    texto:
      "Armas tu robot paso a paso con integrantes del capítulo que tienen experiencia.",
  },
  {
    titulo: "Llega listo a competir",
    texto:
      "Pruebas, ajustas y llegas a la siguiente edición con un robot que sí puede ganar.",
  },
];

const FAQS_POST = [
  {
    q: `¿Cuándo es la ${EDICION.proxima} edición?`,
    a: "Aún no hay fecha. La anunciamos primero en nuestras redes, junto con la convocatoria y las categorías.",
  },
  {
    q: "¿Necesito experiencia o un robot para participar?",
    a: "No. Los Talleres MIFI están pensados para quien empieza desde cero y quiere construir su primer robot competitivo.",
  },
  {
    q: "¿Quién puede participar?",
    a: "Hasta la 2.ª edición, estudiantes con matrícula activa de la Facultad de Ingeniería, la Facultad de Matemáticas o la Facultad de Ingeniería Química del Campus de Ciencias Exactas e Ingenierías, con equipos mixtos. Planeamos abrir la 3.ª edición a la comunidad competitiva de Mérida; está por confirmar y se anunciará en Instagram.",
  },
  {
    q: "¿Cómo me entero del inicio de los talleres?",
    a: "Síguenos en Instagram o escríbenos por WhatsApp. Publicamos ahí fechas, cupos y requisitos.",
  },
  {
    q: "¿Puedo ayudar a organizar el evento?",
    a: "Sí. Únete al capítulo y muestra tu interés en el equipo de Staff; avisamos las oportunidades de reclutamiento por WhatsApp.",
  },
];

/* -------------------------------------------------------------------------- */
/*  Selector de fase                                                           */
/* -------------------------------------------------------------------------- */

/** Lee `?fase=post|abierta` únicamente fuera de producción, para pruebas visuales. */
function leerOverrideDeConsulta(): Fase | null {
  if (process.env.NODE_ENV === "production") return null;
  const valor = new URLSearchParams(window.location.search).get("fase");
  if (valor === "post") return "POST_EVENTO";
  if (valor === "abierta") return "CONVOCATORIA_ABIERTA";
  return null;
}

/**
 * Resuelve la fase vigente partiendo de la fase calculada en servidor.
 * Servidor y cliente comparten el estado inicial, lo que evita desajustes
 * de hidratación. Reevalúa cada 30 s para conmutar sin recargar al cruzar
 * EVENT_END.
 */
function useFase(faseInicial: Fase): Fase {
  const [fase, setFase] = useState<Fase>(faseInicial);

  useEffect(() => {
    const evaluar = () =>
      setFase(
        FASE_OVERRIDE ?? leerOverrideDeConsulta() ?? resolverFase(Date.now()),
      );
    evaluar();
    const id = setInterval(evaluar, 30_000);
    return () => clearInterval(id);
  }, []);

  return fase;
}

/* -------------------------------------------------------------------------- */
/*  Utilidades de presentación                                                 */
/* -------------------------------------------------------------------------- */

type IconoPost = "bolt" | "wrench" | "users";

const ICONO_PATHS: Record<IconoPost, string> = {
  bolt: "M13 2L4 14h7l-1 8 9-12h-7l1-8z",
  wrench:
    "M14.7 6.3a4 4 0 0 0-5.4 5.1L3 17.7V21h3.3l6.3-6.3a4 4 0 0 0 5.1-5.4l-2.6 2.6-2.4-.6-.6-2.4 2.6-2.6z",
  users:
    "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8",
};

function IconoSvg({ name }: { name: IconoPost }) {
  return (
    <svg
      className="h-6 w-6"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path d={ICONO_PATHS[name]} />
    </svg>
  );
}

const H2_CLASS =
  "mb-4 bg-gradient-to-t from-[#5f2167] to-[#98002e] bg-clip-text text-3xl font-bold tracking-tight text-transparent md:text-4xl";
const BTN_BLANCO =
  "inline-flex h-12 w-full cursor-pointer items-center justify-center rounded-md bg-white px-8 text-sm font-bold text-[#5f2167] shadow-sm transition-all duration-300 hover:scale-105 hover:bg-neutral-100 sm:w-auto";
const BTN_GHOST =
  "inline-flex h-12 w-full cursor-pointer items-center justify-center rounded-md border border-white/30 bg-black/20 px-8 text-sm font-medium text-white shadow-sm backdrop-blur-sm transition-all duration-300 hover:border-white/50 hover:bg-white/20 sm:w-auto";
const BTN_MARCA =
  "inline-flex h-11 w-full cursor-pointer items-center justify-center rounded-md bg-gradient-to-r from-[#5f2167] to-[#98002e] px-6 text-sm font-medium text-white shadow-md transition-all duration-300 hover:-translate-y-[2px] hover:opacity-90 hover:shadow-lg sm:w-auto";
const BTN_SECUNDARIO =
  "inline-flex h-11 w-full cursor-pointer items-center justify-center rounded-md border border-neutral-300 bg-white px-6 text-sm font-medium text-neutral-900 shadow-sm transition-all duration-300 hover:border-[#98002e] hover:text-[#98002e] sm:w-auto";

const ASPECTO: Record<FotoGaleria["formato"], string> = {
  horizontal: "aspect-[4/3]",
  vertical: "aspect-[3/4]",
  cuadrado: "aspect-square",
};

/* -------------------------------------------------------------------------- */
/*  Secciones de la vista post-evento                                          */
/* -------------------------------------------------------------------------- */

/** Carrusel automático con las fotografías de la galería; solo imágenes. */
function CarruselHero() {
  const [indice, setIndice] = useState(0);

  useEffect(() => {
    if (GALERIA.length < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(
      () => setIndice((actual) => (actual + 1) % GALERIA.length),
      4500,
    );
    return () => clearInterval(id);
  }, []);

  return (
    <div className="relative aspect-square w-full overflow-hidden rounded-3xl border border-white/20 shadow-2xl shadow-black/30 ring-1 ring-white/10">
      {GALERIA.map((f, i) => (
        <div
          key={f.src}
          aria-hidden={i !== indice}
          className={`absolute inset-0 transition-opacity duration-1000 ${
            i === indice ? "opacity-100" : "opacity-0"
          }`}
        >
          <FallbackImage
            src={f.src}
            alt={f.alt}
            fill
            priority={i === 0}
            sizes="(min-width: 1024px) 40vw, 0px"
            className="object-cover"
          />
        </div>
      ))}
    </div>
  );
}

function HeroPost() {
  return (
    <section className="relative w-full overflow-hidden bg-gradient-to-br from-[#98002e] to-[#5f2167] pb-20 pt-32 shadow-sm shadow-neutral-900/20 md:pb-28 md:pt-44">
      <div className="absolute inset-0 z-0 bg-black/10 mix-blend-overlay"></div>
      <div className="pointer-events-none absolute inset-0 z-0 bg-white/5 backdrop-blur-[4px]"></div>

      <div className="container relative z-10 mx-auto flex max-w-7xl flex-col items-center gap-12 px-4 text-white md:px-8 lg:flex-row">
        <div className="flex w-full flex-col items-center text-center lg:w-3/5 lg:items-start lg:text-left">
          <Reveal delay={0}>
            <h1 className="mb-6 text-4xl font-extrabold leading-[1.1] tracking-tight drop-shadow-md lg:text-5xl">
              Dos ediciones en el dojo. La {EDICION.proxima} se construye desde
              hoy.
            </h1>
          </Reveal>
          <Reveal delay={0}>
            <p className="mb-8 max-w-xl text-base font-light leading-relaxed text-white/90 drop-shadow-sm md:text-xl">
              El Concurso Anual de Batalla de Robots RAS - UADY reúne cada año a
              equipos del campus para medir su diseño, su código y su sangre
              fría. La {EDICION.realizada} edición ya terminó. Fecha, categorías
              y convocatoria de la {EDICION.proxima} edición se anunciarán
              primero en nuestro Instagram, @ras.uady.
            </p>
          </Reveal>
          <Reveal delay={0}>
            <div className="flex w-full flex-col gap-4 sm:w-auto sm:flex-row">
              <Link
                href={INSTAGRAM_URL}
                target="_blank"
                rel="noopener noreferrer"
                className={BTN_BLANCO}
              >
                Seguir en Instagram
              </Link>
              <Link href="#galeria" className={BTN_GHOST}>
                Ver las ediciones anteriores
              </Link>
            </div>
          </Reveal>
        </div>

        <div className="hidden w-full max-w-md lg:block lg:w-2/5">
          <Reveal delay={0}>
            <CarruselHero />
          </Reveal>
        </div>
      </div>
    </section>
  );
}

function PresentacionPost() {
  return (
    <section className="border-b border-neutral-100 bg-white py-16 md:py-24">
      <div className="container mx-auto max-w-7xl px-4 md:px-8">
        <div className="mx-auto mb-12 max-w-3xl text-center">
          <Reveal delay={0}>
            <h2 className={H2_CLASS}>Así se compite en la Batalla de Robots</h2>
          </Reveal>
          <Reveal delay={0}>
            <p className="text-base font-medium leading-relaxed text-neutral-600 md:text-lg">
              Es la competencia anual de robótica de la Rama Estudiantil IEEE -
              UADY y la Sociedad de Robótica y Automatización - UADY. Un día
              completo de enfrentamientos directos para estudiantes de todo el
              Campus de Ciencias Exactas e Ingenierías.
            </p>
          </Reveal>
        </div>

        <div className="mb-10 grid grid-cols-1 gap-5 md:grid-cols-3 md:gap-8">
          {PILARES.map((p) => (
            <Reveal key={p.titulo} delay={0}>
              <Card className="group card-brand flex h-full flex-col bg-white ring-0 transition-all duration-300 hover:-translate-y-1">
                <CardHeader className="pb-4">
                  <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg border border-neutral-200 bg-neutral-100 text-neutral-400 transition-colors duration-300 group-hover:text-[#98002e]">
                    <IconoSvg name={p.icono} />
                  </div>
                  <CardTitle className="text-fluid-gradient text-xl font-bold">
                    {p.titulo}
                  </CardTitle>
                </CardHeader>
                <CardContent className="flex-1">
                  <p className="text-sm font-medium leading-relaxed text-neutral-600">
                    {p.texto}
                  </p>
                </CardContent>
              </Card>
            </Reveal>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
          {CATEGORIAS_POST.map((cat) => (
            <Reveal key={cat.id} delay={0}>
              <Card className="card-brand flex h-full flex-col bg-white ring-0">
                <CardHeader className="pb-4">
                  <span className="mb-3 inline-flex w-fit rounded-full bg-gradient-to-r from-[#5f2167] to-[#98002e] px-3 py-1 text-[11px] font-bold tracking-widest text-white">
                    {cat.modo}
                  </span>
                  <CardTitle className="text-fluid-gradient text-3xl font-extrabold">
                    {cat.titulo}
                  </CardTitle>
                </CardHeader>
                <CardContent className="flex flex-1 flex-col gap-6">
                  <p className="text-sm font-medium leading-relaxed text-neutral-600">
                    {cat.texto}
                  </p>
                  <a
                    href={cat.pdf}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`${BTN_SECUNDARIO} mt-auto`}
                  >
                    Reglamento de la {EDICION.realizada} edición (PDF)
                  </a>
                </CardContent>
              </Card>
            </Reveal>
          ))}
        </div>
        <Reveal delay={0}>
          <div className="mt-8 grid grid-cols-1 gap-6 rounded-2xl border border-neutral-200 bg-slate-50 p-6 md:grid-cols-2 md:p-8">
            <div>
              <h3 className="mb-2 text-lg font-bold text-neutral-900">
                Próximamente, toda Mérida
              </h3>
              <p className="text-sm leading-relaxed text-neutral-600">
                Hasta ahora el concurso ha sido para estudiantes del campus.
                Para la {EDICION.proxima} edición planeamos abrirlo también a la
                comunidad competitiva de Mérida, Yucatán. Es un plan por
                confirmar; lo anunciaremos en la convocatoria.
              </p>
            </div>
            <div>
              <h3 className="mb-2 text-lg font-bold text-neutral-900">
                Las categorías pueden cambiar
              </h3>
              <p className="mb-4 text-sm leading-relaxed text-neutral-600">
                La {EDICION.proxima} edición podría incluir categorías nuevas o
                distintas a las de la {EDICION.realizada}. El reglamento actual
                sirve como referencia, no como garantía. ¡Escuchamos tus
                sugerencias!
              </p>
              <a
                href={INSTAGRAM_CATEGORIAS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className={BTN_MARCA}
              >
                Sugerir una categoría
              </a>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

function PodioPost() {
  if (RESULTADOS.length === 0) return null;
  return (
    <section className="border-b border-neutral-100 bg-slate-50 py-16 md:py-24">
      <div className="container mx-auto max-w-5xl px-4 md:px-8">
        <div className="mb-10 text-center">
          <Reveal delay={0}>
            <h2 className={H2_CLASS}>
              Así quedó la {EDICION.realizada} edición
            </h2>
          </Reveal>
        </div>

        <div className="mb-10 grid grid-cols-2 gap-4 md:grid-cols-4">
          {ESTADISTICAS.map((e) => (
            <Reveal key={e.etiqueta} delay={0}>
              <div className="flex h-full flex-col items-center rounded-xl border border-neutral-200 bg-white p-4 text-center shadow-sm">
                <span className="text-fluid-gradient text-3xl font-extrabold tabular-nums">
                  {e.valor}
                </span>
                <span className="mt-1 text-xs font-medium text-neutral-600 md:text-sm">
                  {e.etiqueta}
                </span>
              </div>
            </Reveal>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {RESULTADOS.map((r) => (
            <Reveal key={r.categoria} delay={0}>
              <Card className="card-brand h-full bg-white ring-0">
                <CardHeader>
                  <CardTitle className="text-fluid-gradient text-xl font-bold">
                    {r.categoria}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ol className="space-y-4">
                    {r.podio.map((p) => (
                      <li key={p.puesto} className="flex items-center gap-4">
                        <span className="w-14 shrink-0 text-2xl font-extrabold text-neutral-300">
                          {p.puesto}
                        </span>
                        <span className="flex flex-col text-sm">
                          <span className="font-bold text-neutral-800">
                            {p.equipo}
                          </span>
                          <span className="text-neutral-500">
                            Robot: {p.robot}
                          </span>
                        </span>
                      </li>
                    ))}
                  </ol>
                </CardContent>
              </Card>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function GaleriaPost() {
  const [filtro, setFiltro] = useState<0 | 1 | 2>(0);
  const fotos = GALERIA.filter((f) => filtro === 0 || f.edicion === filtro);
  const opciones: { valor: 0 | 1 | 2; etiqueta: string }[] = [
    { valor: 0, etiqueta: "Todas" },
    { valor: 1, etiqueta: "1.ª edición" },
    { valor: 2, etiqueta: "2.ª edición" },
  ];

  return (
    <section
      id="galeria"
      className="border-b border-neutral-100 bg-white py-16 md:py-24"
    >
      <div className="container mx-auto max-w-7xl px-4 md:px-8">
        <div className="mx-auto mb-10 max-w-3xl text-center">
          <Reveal delay={0}>
            <h2 className={H2_CLASS}>Lo que ya pasó en la arena</h2>
          </Reveal>
          <Reveal delay={0}>
            <p className="text-base font-medium leading-relaxed text-neutral-600 md:text-lg">
              Equipos, robots y combates de las dos primeras ediciones. La
              siguiente galería puede incluir tu equipo.
            </p>
          </Reveal>
        </div>

        <div
          role="group"
          aria-label="Filtrar fotografías por edición"
          className="mb-8 flex flex-wrap justify-center gap-2"
        >
          {opciones.map((o) => (
            <button
              key={o.valor}
              type="button"
              aria-pressed={filtro === o.valor}
              onClick={() => setFiltro(o.valor)}
              className={`h-10 cursor-pointer rounded-full border px-5 text-sm font-semibold transition-colors duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#98002e] ${
                filtro === o.valor
                  ? "border-transparent bg-gradient-to-r from-[#5f2167] to-[#98002e] text-white"
                  : "border-neutral-300 bg-white text-neutral-700 hover:border-[#98002e] hover:text-[#98002e]"
              }`}
            >
              {o.etiqueta}
            </button>
          ))}
        </div>

        <div className="columns-1 gap-4 sm:columns-2 lg:columns-3">
          {fotos.map((f) => (
            <div key={f.src} className="mb-4 break-inside-avoid">
              <Reveal delay={0}>
                <figure className="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm">
                  <div className={`relative w-full ${ASPECTO[f.formato]}`}>
                    <FallbackImage
                      src={f.src}
                      alt={f.alt}
                      fill
                      sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                      className="object-cover"
                    />
                  </div>
                  <figcaption className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                    <span className="font-medium text-neutral-800">
                      {f.caption}
                    </span>
                    <span className="shrink-0 text-xs font-semibold text-[#98002e]">
                      {f.edicion === 1 ? "1.ª edición" : "2.ª edición"}
                    </span>
                  </figcaption>
                </figure>
              </Reveal>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function TalleresMifiPost() {
  return (
    <section
      id="talleres"
      className="border-b border-neutral-100 bg-slate-50 py-16 md:py-24"
    >
      <div className="container mx-auto max-w-6xl px-4 md:px-8">
        <div className="mx-auto mb-12 max-w-3xl text-center">
          <Reveal delay={0}>
            <h2 className={H2_CLASS}>
              ¿Quieres competir sin haber construido un robot antes?
            </h2>
          </Reveal>
          <Reveal delay={0}>
            <p className="text-base font-medium leading-relaxed text-neutral-600 md:text-lg">
              En los Talleres MIFI, IEEE RAS UADY te acompaña paso a paso desde
              la primera pieza hasta un robot listo para la {EDICION.proxima}{" "}
              edición. Los talleres se imparten en la Facultad de Ingeniería y
              están abiertos a estudiantes UADY de todo el Campus de Ciencias
              Exactas e Ingenierías.
            </p>
          </Reveal>
        </div>

        <div className="mb-10 grid grid-cols-1 gap-5 md:grid-cols-3 md:gap-8">
          {RUTA_MIFI.map((paso, idx) => (
            <Reveal key={paso.titulo} delay={0}>
              <Card className="group card-brand flex h-full flex-col bg-white ring-0 transition-all duration-300 hover:-translate-y-1">
                <CardHeader className="pb-4">
                  <span className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br from-[#5f2167] to-[#98002e] text-lg font-extrabold text-white">
                    {idx + 1}
                  </span>
                  <CardTitle className="text-fluid-gradient text-lg font-bold">
                    {paso.titulo}
                  </CardTitle>
                </CardHeader>
                <CardContent className="flex-1">
                  <p className="text-sm font-medium leading-relaxed text-neutral-600">
                    {paso.texto}
                  </p>
                </CardContent>
              </Card>
            </Reveal>
          ))}
        </div>

        <Reveal delay={0}>
          <div className="flex flex-col items-center gap-4 rounded-2xl border border-neutral-200 bg-slate-50 p-6 text-center md:p-8">
            <p className="max-w-xl text-sm font-medium leading-relaxed text-neutral-700 md:text-base">
              Los talleres se anuncian primero en redes. Sigue el Instagram del
              capítulo o escríbenos por WhatsApp para saber cuándo abre el
              próximo registro.
            </p>
            <div className="flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row">
              <a
                href={INSTAGRAM_URL}
                target="_blank"
                rel="noopener noreferrer"
                className={BTN_MARCA}
              >
                Seguir en Instagram
              </a>
              <a
                href={WHATSAPP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className={BTN_SECUNDARIO}
              >
                Escribir por WhatsApp
              </a>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/** Marco fotográfico para la imagen real del gafete de Staff. */
function FotoStaff() {
  return (
    <div className="relative mx-auto w-full max-w-sm py-4">
      <div
        aria-hidden="true"
        className="absolute inset-0 -rotate-3 rounded-3xl bg-gradient-to-br from-[#98002e] to-[#5f2167] shadow-xl"
      ></div>
      <div className="relative rotate-2 overflow-hidden rounded-3xl border-4 border-white shadow-2xl shadow-black/20">
        <div className="relative aspect-[3/4] w-full bg-neutral-100">
          <FallbackImage
            src={STAFF_IMG}
            alt="Gafete de Staff del Concurso Anual de Batalla de Robots RAS - UADY"
            fill
            sizes="(min-width: 1024px) 24rem, 80vw"
            className="object-cover"
          />
        </div>
      </div>
    </div>
  );
}

function StaffPost() {
  return (
    <section
      id="staff"
      className="border-b border-neutral-100 bg-white py-16 md:py-24"
    >
      <div className="container mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 px-4 md:px-8 lg:grid-cols-2">
        <Reveal delay={0}>
          <div className="text-center lg:text-left">
            <h2 className={H2_CLASS}>Vive el concurso desde adentro</h2>
            <p className="mx-auto mb-4 max-w-xl text-base font-medium leading-relaxed text-neutral-600 md:text-lg lg:mx-0">
              Cada combate que viste tuvo detrás a un equipo que armó la arena,
              llevó los tiempos, revisó los robots y atendió a los competidores.
              Ese equipo es el Staff.
            </p>
            <p className="mx-auto mb-8 max-w-xl text-sm font-medium leading-relaxed text-neutral-600 lg:mx-0">
              Si quieres formar parte de la próxima edición, únete al capítulo y
              marca tu interés en Staff. Los avisos de reclutamiento se publican
              en nuestra comunidad de WhatsApp.
            </p>
            <div className="flex w-full flex-col justify-center gap-3 sm:flex-row lg:justify-start">
              <a href={STAFF_URL} className={BTN_MARCA}>
                Quiero ser parte del Staff
              </a>
              <a
                href={INSTAGRAM_URL}
                target="_blank"
                rel="noopener noreferrer"
                className={BTN_SECUNDARIO}
              >
                Seguir en Instagram
              </a>
            </div>
          </div>
        </Reveal>
        <Reveal delay={0}>
          <FotoStaff />
        </Reveal>
      </div>
    </section>
  );
}

function FaqPost() {
  return (
    <section className="border-b border-neutral-100 bg-slate-50 py-16 md:py-24">
      <div className="container mx-auto max-w-3xl px-4 md:px-8">
        <Reveal delay={0}>
          <h2 className="mb-8 text-center text-2xl font-bold tracking-tight text-neutral-900">
            Preguntas frecuentes
          </h2>
        </Reveal>
        <div className="space-y-4 text-left">
          {FAQS_POST.map((faq) => (
            <Reveal key={faq.q} delay={0}>
              <details className="group overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-sm [&_summary::-webkit-details-marker]:hidden">
                <summary className="flex cursor-pointer items-center justify-between p-5 font-bold text-neutral-800 transition-colors hover:bg-slate-50">
                  <span>{faq.q}</span>
                  <span className="text-[#98002e] transition duration-300 group-open:-rotate-180">
                    <svg
                      fill="none"
                      height="24"
                      stroke="currentColor"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="1.5"
                      viewBox="0 0 24 24"
                      width="24"
                      aria-hidden="true"
                    >
                      <path d="M6 9l6 6 6-6"></path>
                    </svg>
                  </span>
                </summary>
                <div className="mt-2 border-t border-neutral-100 bg-slate-50/50 p-5 pt-4 text-sm leading-relaxed text-neutral-600">
                  {faq.a}
                </div>
              </details>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function CtaFinalPost() {
  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-[#98002e] to-[#5f2167] py-20 md:py-28">
      <div className="absolute inset-0 z-0 bg-black/10 mix-blend-overlay"></div>
      <div className="pointer-events-none absolute inset-0 z-0 bg-white/5 backdrop-blur-[4px]"></div>
      <div className="container relative z-10 mx-auto max-w-4xl px-4 text-center text-white md:px-8">
        <Reveal delay={0}>
          <h2 className="mb-5 text-3xl font-extrabold leading-tight tracking-tight drop-shadow-md md:text-5xl">
            La {EDICION.proxima} edición se anuncia primero en redes
          </h2>
        </Reveal>
        <Reveal delay={0}>
          <p className="mx-auto mb-8 max-w-2xl text-base font-light leading-relaxed text-white/90 md:text-xl">
            Fechas, talleres, reclutamiento de Staff y convocatoria: todo sale
            por Instagram antes que en cualquier otro lado.
          </p>
        </Reveal>
        <Reveal delay={0}>
          <div className="flex flex-col items-center justify-center gap-4 sm:flex-row">
            <a
              href={INSTAGRAM_URL}
              target="_blank"
              rel="noopener noreferrer"
              className={BTN_BLANCO}
            >
              Seguir en Instagram
            </a>
            <a href={STAFF_URL} className={BTN_GHOST}>
              Unirme al capítulo
            </a>
            <a
              href={WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className={BTN_GHOST}
            >
              Escribir por WhatsApp
            </a>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

function PostEventoView() {
  return (
    <div className="flex min-h-screen w-full flex-col overflow-x-hidden bg-slate-50 text-neutral-900">
      <HeroPost />
      <PresentacionPost />
      <PodioPost />
      <GaleriaPost />
      <TalleresMifiPost />
      <StaffPost />
      <FaqPost />
      <CtaFinalPost />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Página                                                                     */
/* -------------------------------------------------------------------------- */

export default function CABRClient({ faseInicial }: { faseInicial: Fase }) {
  const fase = useFase(faseInicial);

  return fase === "POST_EVENTO" ? (
    <PostEventoView />
  ) : (
    <ConvocatoriaView eventStart={EVENT_START} />
  );
}
