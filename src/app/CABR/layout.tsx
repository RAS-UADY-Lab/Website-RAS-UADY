//src/app/CABR/layout.tsx
import type { Metadata } from "next";
import {
  CIERRE_INSCRIPCIONES,
  APERTURA_INSCRIPCIONES,
  EDICION,
  EVENT_END,
  EVENT_START,
  FASE_OVERRIDE,
  resolverFase,
  type Fase,
} from "./fase";

const ORIGEN = "https://rasuady.com";
const URL_CANONICA = `${ORIGEN}/CABR`;
const URL_REGISTRO = "https://forms.cloud.microsoft/r/GUZwxg3fAv";
const IMG_OG = `${ORIGEN}/IMG/EVENTS/OGCABR.jpg`;
const IMG_EVENTO = `${ORIGEN}/IMG/EVENTS/heroCABRMinisumo.jpg`;
const NOMBRE_EVENTO = `${EDICION.concursoRealizado} Concurso Anual de Batalla de Robots RAS - UADY`;

const FORMATO_FECHA = new Intl.DateTimeFormat("es-MX", {
  dateStyle: "long",
  timeZone: "America/Merida",
});

interface ContextoSeo {
  fase: Fase;
  inscripcionesAbiertas: boolean;
}

interface ContenidoSeo {
  titulo: string;
  descripcion: string;
  keywords: string[];
}

const KEYWORDS_BASE = [
  "batalla de robots UADY",
  "concurso de robótica Mérida",
  "minisumo UADY",
  "carrera de caminantes",
  "Capítulo Estudiantil IEEE RAS UADY",
  "concurso de robots Yucatán",
];

/**
 * Deriva el estado de la página en el momento de generación.
 * Con `revalidate` la salida se regenera periódicamente, por lo que el
 * resultado converge al estado real sin intervención manual.
 */
function obtenerContexto(): ContextoSeo {
  const ahora = Date.now();
  const fase = FASE_OVERRIDE ?? resolverFase(ahora);
  return {
    fase,
    inscripcionesAbiertas:
      fase === "CONVOCATORIA_ABIERTA" && ahora < CIERRE_INSCRIPCIONES,
  };
}

/** Selecciona título, descripción y palabras clave según el estado. */
function obtenerContenido({
  fase,
  inscripcionesAbiertas,
}: ContextoSeo): ContenidoSeo {
  const fechaEvento = FORMATO_FECHA.format(EVENT_START);

  if (fase === "POST_EVENTO") {
    return {
      titulo:
        "Concurso Anual de Batalla de Robots RAS - UADY | Podios y próxima edición",
      descripcion: `Revive las ediciones pasadas del Concurso Anual de Batalla de Robots RAS - UADY, conoce a los últimos campeones y sigue la ${EDICION.proxima} edición.`,
      keywords: [
        ...KEYWORDS_BASE,
        "talleres MIFI",
        "staff batalla de robots",
        `${EDICION.proxima} edición batalla de robots`,
      ],
    };
  }

  if (inscripcionesAbiertas) {
    return {
      titulo: `Inscripciones abiertas: ${NOMBRE_EVENTO}`,
      descripcion: `Inscribe tu robot en el ${NOMBRE_EVENTO}: Minisumo autónomo y Carrera de Caminantes. ${fechaEvento}, Facultad de Ingeniería UADY, Mérida.`,
      keywords: [...KEYWORDS_BASE, "inscripciones concurso de robots"],
    };
  }

  return {
    titulo: `${NOMBRE_EVENTO} | RAS UADY`,
    descripcion: `Sigue el ${NOMBRE_EVENTO}: Minisumo autónomo y Carrera de Caminantes. ${fechaEvento}, Facultad de Ingeniería UADY, Mérida.`,
    keywords: KEYWORDS_BASE,
  };
}

export function generateMetadata(): Metadata {
  const contenido = obtenerContenido(obtenerContexto());

  return {
    title: { absolute: contenido.titulo },
    description: contenido.descripcion,
    keywords: contenido.keywords,
    alternates: { canonical: URL_CANONICA },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-image-preview": "large",
        "max-snippet": -1,
      },
    },
    openGraph: {
      type: "website",
      url: URL_CANONICA,
      title: contenido.titulo,
      description: contenido.descripcion,
      siteName: "Capítulo Estudiantil IEEE RAS UADY",
      locale: "es_MX",
      images: [
        {
          url: IMG_OG,
          width: 1200,
          height: 630,
          alt: "Concurso Anual de Batalla de Robots RAS - UADY",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: contenido.titulo,
      description: contenido.descripcion,
      images: [IMG_OG],
    },
  };
}

/** Construye el grafo JSON-LD (Event, WebPage y BreadcrumbList) según el estado. */
function construirJsonLd(contexto: ContextoSeo) {
  const contenido = obtenerContenido(contexto);

  const evento: Record<string, unknown> = {
    "@type": "Event",
    "@id": `${URL_CANONICA}#evento`,
    name: NOMBRE_EVENTO,
    description:
      "Competencia anual de robótica de la Rama Estudiantil IEEE UADY y la Sociedad de Robótica y Automatización UADY, con las categorías Minisumo autónomo y Carrera de Caminantes.",
    startDate: new Date(EVENT_START).toISOString(),
    endDate: new Date(EVENT_END).toISOString(),
    eventStatus: "https://schema.org/EventScheduled",
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    inLanguage: "es-MX",
    url: URL_CANONICA,
    image: [IMG_EVENTO],
    location: {
      "@type": "Place",
      name: "Sala de posgrado Dr. Oscar M. González Cuevas, Facultad de Ingeniería UADY",
      address: {
        "@type": "PostalAddress",
        addressLocality: "Mérida",
        addressRegion: "Yucatán",
        addressCountry: "MX",
      },
    },
    organizer: {
      "@type": "Organization",
      name: "Capítulo Estudiantil IEEE RAS UADY",
      url: ORIGEN,
    },
    performer: [
      {
        "@type": "Organization",
        name: "Capítulo Estudiantil IEEE RAS UADY",
        url: ORIGEN,
      },
      {
        "@type": "Organization",
        name: "Rama Estudiantil IEEE UADY",
      },
    ],
  };

  if (contexto.inscripcionesAbiertas) {
    evento.offers = {
      "@type": "Offer",
      url: URL_REGISTRO,
      price: "200",
      priceCurrency: "MXN",
      availability: "https://schema.org/InStock",
      validFrom: new Date(APERTURA_INSCRIPCIONES).toISOString(),
      validThrough: new Date(CIERRE_INSCRIPCIONES).toISOString(),
    };
  }

  return {
    "@context": "https://schema.org",
    "@graph": [
      evento,
      {
        "@type": "WebPage",
        "@id": `${URL_CANONICA}#pagina`,
        url: URL_CANONICA,
        name: contenido.titulo,
        description: contenido.descripcion,
        inLanguage: "es-MX",
        isPartOf: {
          "@type": "WebSite",
          name: "Capítulo Estudiantil IEEE RAS UADY",
          url: ORIGEN,
        },
        mainEntity: { "@id": `${URL_CANONICA}#evento` },
        breadcrumb: { "@id": `${URL_CANONICA}#migas` },
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${URL_CANONICA}#migas`,
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Inicio", item: ORIGEN },
          {
            "@type": "ListItem",
            position: 2,
            name: "Concurso Anual de Batalla de Robots",
            item: URL_CANONICA,
          },
        ],
      },
    ],
  };
}

export default function CABRLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const jsonLd = JSON.stringify(construirJsonLd(obtenerContexto())).replace(
    /</g,
    "\\u003c",
  );

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd }}
      />
      {children}
    </>
  );
}
