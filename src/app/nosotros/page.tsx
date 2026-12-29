"use client";

import { useState, useEffect } from "react";
import FallbackImage from "@/components/ui/FallbackImage";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { supabase, ORG_ID } from "@/lib/supabase";
import Reveal from "@/components/ui/Reveal";

interface Directivo {
  id: string;
  nombre: string;
  puesto: string;
  descripcion: string;
  periodo: string;
  imagen_url: string | null;
  orden: number;
}

interface Consejero {
  consejero_nombre: string | null;
  consejero_foto_url: string | null;
  consejero_descripcion: string | null;
}

export default function NosotrosPage() {
  const [directivos, setDirectivos] = useState<Directivo[]>([]);
  const [consejero, setConsejero] = useState<Consejero | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchNosotrosData = async () => {
      setIsLoading(true);
      const [resDirs, resOrg] = await Promise.all([
        supabase
          .from("directivos")
          .select("*")
          .eq("organizacion_id", ORG_ID)
          .eq("activo", true)
          .order("orden", { ascending: true }),
        supabase
          .from("organizaciones")
          .select("consejero_nombre, consejero_foto_url, consejero_descripcion")
          .eq("id", ORG_ID)
          .maybeSingle(),
      ]);

      if (!resDirs.error && resDirs.data) {
        setDirectivos(resDirs.data);
      }
      if (!resOrg.error && resOrg.data?.consejero_nombre) {
        setConsejero(resOrg.data);
      }
      setIsLoading(false);
    };

    fetchNosotrosData();
  }, []);

  // Lógica para separar la generación actual del histórico
  const periodosUnicos = Array.from(new Set(directivos.map((d) => d.periodo)))
    .sort()
    .reverse();
  const periodoActual = periodosUnicos.length > 0 ? periodosUnicos[0] : "";
  const mesaActual = directivos.filter((d) => d.periodo === periodoActual);
  const mesasAnteriores = periodosUnicos.slice(1).map((periodo) => ({
    periodo,
    miembros: directivos.filter((d) => d.periodo === periodo),
  }));

  return (
    <div className="flex flex-col w-full">
      {/* HEADER DE SECCIÓN */}
      <section className="bg-white pt-32 pb-16 md:pt-40 md:pb-24 border-b border-neutral-100">
        <div className="container mx-auto max-w-4xl px-4 md:px-8 text-center">
          <Reveal delay={0}>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold tracking-tight bg-gradient-to-t from-[#5f2167] to-[#98002e] bg-clip-text text-transparent mb-6">
              Conoce al capítulo estudiantil IEEE - RAS
            </h1>
          </Reveal>
          <Reveal delay={0}>
            <p className="text-lg md:text-xl text-neutral-600 leading-relaxed">
              El capítulo está formado por estudiantes de la Facultad de
              Ingeniería de la Universidad Autónoma de Yucatán y sus actividades
              están abiertas a toda la comunidad estudiantil del Campus de
              Ciencias Exactas e Ingenierías.
            </p>
          </Reveal>
        </div>
      </section>

      {/* MISIÓN Y VISIÓN */}
      <section className="bg-slate-50 py-20 border-b border-neutral-100">
        <div className="container mx-auto max-w-7xl px-4 md:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <Reveal delay={0}>
              <Card className="group card-brand ring-0 transition-all duration-300 hover:-translate-y-1 bg-white p-2">
                <CardHeader>
                  <CardTitle className="text-2xl text-fluid-gradient">
                    Misión
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="pb-8 text-neutral-600 leading-relaxed">
                    Impulsar el desarrollo académico, técnico y humano de los
                    estudiantes de la Facultad de Ingeniería de la UADY,
                    mediante actividades formativas, colaborativas y de
                    divulgación en el área de robótica y automatización,
                    fomentando el liderazgo, la innovación y la vinculación con
                    la comunidad global de IEEE - RAS.
                  </p>
                </CardContent>
              </Card>
            </Reveal>

            <Reveal delay={0}>
              <Card className="group card-brand ring-0 transition-all duration-300 hover:-translate-y-1 bg-white p-2">
                <CardHeader>
                  <CardTitle className="text-2xl text-fluid-gradient">
                    Visión
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="pb-8 text-neutral-600 leading-relaxed">
                    Ser un capítulo estudiantil referente en México y
                    Latinoamérica por su compromiso con la excelencia, la
                    formación integral de sus miembros y la promoción de la
                    tecnología como motor de cambio, conectando a estudiantes
                    con oportunidades reales de impacto en el ámbito académico,
                    profesional y social.
                  </p>
                </CardContent>
              </Card>
            </Reveal>
          </div>
        </div>
      </section>

      {/* CONSEJERO DEL CAPÍTULO */}
      {!isLoading && consejero?.consejero_nombre && (
        <section className="bg-white pt-20 pb-4">
          <div className="container mx-auto max-w-4xl px-4 md:px-8">
            <div className="mb-12 text-center">
              <Reveal delay={0}>
                <h2 className="text-3xl md:text-4xl font-bold tracking-tight bg-gradient-to-t from-[#5f2167] to-[#98002e] bg-clip-text text-transparent">
                  Consejero del Capítulo
                </h2>
              </Reveal>
              <Reveal delay={0}>
                <div className="h-1 w-20 bg-gradient-to-r from-[#5f2167] to-[#98002e] mx-auto mt-6 rounded-full"></div>
              </Reveal>
            </div>

            <Reveal delay={0}>
              <Card className="group card-brand ring-0 flex flex-col md:flex-row gap-0 pb-0 overflow-hidden transition-all duration-300 hover:shadow-md hover:shadow-neutral-900/10 hover:-translate-y-1 bg-white">
                <div className="relative w-full aspect-video md:aspect-video md:w-[384px] lg:w-[420px] shrink-0 bg-neutral-100 overflow-hidden">
                  <FallbackImage
                    src={
                      consejero.consejero_foto_url ||
                      "/IMG/MesaDirectiva/Default.jpg"
                    }
                    alt={`Fotografía de ${consejero.consejero_nombre}`}
                    fill
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="flex flex-1 flex-col justify-center p-6 md:p-8">
                  <CardHeader className="p-0 pb-3">
                    <CardTitle className="text-2xl text-fluid-gradient">
                      {consejero.consejero_nombre}
                    </CardTitle>
                    <p className="text-sm text-neutral-400 tracking-widest mt-1">
                      Consejero
                    </p>
                  </CardHeader>
                  <CardContent className="p-0">
                    <CardDescription className="text-sm md:text-base text-neutral-600 leading-relaxed">
                      {consejero.consejero_descripcion ||
                        "Guía académico y respaldo institucional del capítulo ante la Facultad de Ingeniería y la red global de IEEE."}
                    </CardDescription>
                  </CardContent>
                </div>
              </Card>
            </Reveal>
          </div>
        </section>
      )}

      {/* MESA DIRECTIVA ACTUAL */}
      <section className="bg-white py-20">
        <div className="container mx-auto max-w-7xl px-4 md:px-8">
          <div className="mb-16 text-center">
            <Reveal delay={0}>
              <h2 className="text-3xl md:text-4xl font-bold tracking-tight bg-gradient-to-t from-[#5f2167] to-[#98002e] bg-clip-text text-transparent">
                Mesa Directiva {periodoActual ? `(${periodoActual})` : ""}
              </h2>
            </Reveal>
            <Reveal delay={0}>
              <div className="h-1 w-20 bg-gradient-to-r from-[#5f2167] to-[#98002e] mx-auto mt-6 rounded-full"></div>
            </Reveal>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {isLoading ? (
              <div className="col-span-full py-20 text-center text-neutral-500 font-medium">
                Cargando mesa directiva...
              </div>
            ) : mesaActual.length === 0 ? (
              <div className="col-span-full py-20 text-center text-neutral-500">
                Aún no hay directivos registrados en el sistema.
              </div>
            ) : (
              mesaActual.map((dir) => (
                <Reveal key={dir.id} delay={0}>
                  <Card className="group card-brand ring-0 flex flex-col h-full transition-all duration-300 hover:shadow-md hover:shadow-neutral-900/10 hover:-translate-y-1 cursor-default">
                    <div className="relative h-72 w-full bg-neutral-100 rounded-t-xl overflow-hidden">
                      <FallbackImage
                        src={dir.imagen_url || "/IMG/MesaDirectiva/Default.jpg"}
                        alt={`Fotografía de ${dir.nombre}`}
                        fill
                        className="object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    </div>
                    <CardHeader>
                      <CardTitle className="text-xl text-fluid-gradient">
                        {dir.nombre}
                      </CardTitle>
                      <p className="text-s text-neutral-400 tracking-widest mt-1">
                        {dir.puesto}
                      </p>
                    </CardHeader>
                    <CardContent className="flex-1">
                      <CardDescription className="text-sm text-neutral-600 leading-relaxed">
                        {dir.descripcion ||
                          "Miembro activo de la mesa directiva del capítulo técnico."}
                      </CardDescription>
                    </CardContent>
                  </Card>
                </Reveal>
              ))
            )}
          </div>
        </div>
      </section>

      {/* HISTÓRICO DE GENERACIONES */}
      {!isLoading && mesasAnteriores.length > 0 && (
        <section className="bg-slate-50 py-20 border-t border-neutral-100">
          <div className="container mx-auto max-w-7xl px-4 md:px-8">
            <div className="mb-12 text-center">
              <Reveal delay={0}>
                <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-neutral-800">
                  Histórico de Generaciones
                </h2>
              </Reveal>
              <Reveal delay={0}>
                <p className="text-neutral-500 mt-2">
                  El legado de quienes construyeron nuestro capítulo.
                </p>
              </Reveal>
            </div>

            <div className="space-y-12">
              {mesasAnteriores.map((generacion) => (
                <div
                  key={generacion.periodo}
                  className="bg-white border border-neutral-200 rounded-2xl p-8 shadow-sm"
                >
                  <Reveal delay={0}>
                    <h3 className="text-xl font-bold text-[#98002e] mb-6 border-b border-neutral-100 pb-4">
                      Generación {generacion.periodo}
                    </h3>
                  </Reveal>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                    {generacion.miembros.map((miembro) => (
                      <Reveal key={miembro.id} delay={0}>
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 rounded-full bg-neutral-100 overflow-hidden flex-shrink-0 relative border border-neutral-200">
                            <FallbackImage
                              src={
                                miembro.imagen_url ||
                                "/IMG/MesaDirectiva/Default.jpg"
                              }
                              alt={miembro.nombre}
                              fill
                              className="object-cover"
                            />
                          </div>
                          <div>
                            <p className="font-bold text-neutral-900 text-sm leading-tight">
                              {miembro.nombre}
                            </p>
                            <p className="text-xs text-neutral-500 mt-0.5">
                              {miembro.puesto}
                            </p>
                          </div>
                        </div>
                      </Reveal>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
