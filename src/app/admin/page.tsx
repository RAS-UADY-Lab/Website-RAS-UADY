//src/app/admin/page.tsx
"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { Card, CardContent } from "@/components/ui/card";
import { createBrowserClient } from "@supabase/ssr";
import { ORG_ID } from "@/lib/supabase";
import toast, { Toaster } from "react-hot-toast";

// --- INTERFACES ---
interface OrganizacionAdmin {
  id: string;
  nombre: string;
  whatsapp_presidente: string | null;
  consejero_nombre: string | null;
  consejero_foto_url: string | null;
  consejero_descripcion: string | null;
}

interface ActividadAdmin {
  id: string;
  titulo: string;
  descripcion: string;
  enlace: string;
  fecha_inicio: string;
  imagen_url: string | null;
  origen: "vtools" | "manual";
  es_interna: boolean;
  oculto: boolean;
  protegido: boolean;
  destacada: boolean;
  orgs_vinculadas: string[];
}

interface DirectivoAdmin {
  id: string;
  nombre: string;
  puesto: string;
  descripcion: string;
  periodo: string;
  imagen_url: string | null;
  orden: number;
  activo: boolean;
}

interface ProyectoAdmin {
  id: string;
  titulo: string;
  descripcion: string;
  tecnologias: string;
  enlace: string;
  imagen_url: string | null;
  oculto: boolean;
}

interface PatrocinadorAdmin {
  id: string;
  nombre: string;
  nivel: string;
  enlace: string;
  logo_url: string | null;
  activo: boolean;
}

type ModuloPrincipal =
  | "actividades"
  | "directivos"
  | "proyectos"
  | "patrocinadores";
type ModuloFormulario = "act" | "dir" | "proy" | "pat";

// --- CONSTANTES ---
const BUCKET_IMAGENES = "imagenes";
const TAMANO_MAXIMO_IMAGEN = 2 * 1024 * 1024;
const ZONA_HORARIA = "America/Mexico_City";
const EXTENSIONES_POR_MIME: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

/** Cliente de navegador que persiste la sesión en cookies. */
const supabase = createBrowserClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
);

// --- UTILIDADES ---

/**
 * Convierte un instante ISO al formato local que exige <input type="datetime-local">.
 * Evita el desfase de zona horaria que produce recortar la cadena UTC.
 */
const aInputLocal = (iso: string) => {
  const fecha = new Date(iso);
  const dos = (n: number) => String(n).padStart(2, "0");
  return `${fecha.getFullYear()}-${dos(fecha.getMonth() + 1)}-${dos(fecha.getDate())}T${dos(fecha.getHours())}:${dos(fecha.getMinutes())}`;
};

/** Obtiene la ruta interna del bucket a partir de una URL pública; devuelve null si la URL es externa. */
const extraerRutaStorage = (url?: string | null) => {
  if (!url) return null;
  const marcador = `/storage/v1/object/public/${BUCKET_IMAGENES}/`;
  const indice = url.indexOf(marcador);
  if (indice === -1) return null;
  return decodeURIComponent(url.slice(indice + marcador.length).split("?")[0]);
};

const mensajeDeError = (error: unknown, porDefecto: string) => {
  if (
    error &&
    typeof error === "object" &&
    "message" in error &&
    typeof error.message === "string"
  ) {
    return error.message;
  }
  return porDefecto;
};

const subirImagen = async (file: File) => {
  const ruta = `${ORG_ID}/${crypto.randomUUID()}.${EXTENSIONES_POR_MIME[file.type]}`;
  const { error } = await supabase.storage
    .from(BUCKET_IMAGENES)
    .upload(ruta, file, {
      contentType: file.type,
      cacheControl: "31536000",
      upsert: false,
    });
  if (error) throw error;
  return supabase.storage.from(BUCKET_IMAGENES).getPublicUrl(ruta).data
    .publicUrl;
};

/** Eliminación best-effort: un fallo de limpieza no debe revertir la operación principal. */
const eliminarImagen = async (url?: string | null) => {
  const ruta = extraerRutaStorage(url);
  if (!ruta) return;
  const { error } = await supabase.storage.from(BUCKET_IMAGENES).remove([ruta]);
  if (error) console.error("No se pudo eliminar la imagen:", error.message);
};

export default function AdminDashboard() {
  // --- ESTADOS GLOBALES ---
  const [mainTab, setMainTab] = useState<ModuloPrincipal>("actividades");
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // --- ESTADOS DE DATOS ---
  const [actividades, setActividades] = useState<ActividadAdmin[]>([]);
  const [directivos, setDirectivos] = useState<DirectivoAdmin[]>([]);
  const [proyectos, setProyectos] = useState<ProyectoAdmin[]>([]);
  const [patrocinadores, setPatrocinadores] = useState<PatrocinadorAdmin[]>([]);
  const [organizaciones, setOrganizaciones] = useState<OrganizacionAdmin[]>([]);
  const [esSuperAdmin, setEsSuperAdmin] = useState(false);
  const [configFormData, setConfigFormData] = useState({
    whatsapp_presidente: "",
    consejero_nombre: "",
    consejero_descripcion: "",
    consejero_foto_url: "" as string | null,
  });
  const [consejeroFile, setConsejeroFile] = useState<File | null>(null);

  const [isSyncing, setIsSyncing] = useState(false);
  const [actTabInfo, setActTabInfo] = useState<"activas" | "papelera">(
    "activas",
  );
  const [proyTabInfo, setProyTabInfo] = useState<"activos" | "papelera">(
    "activos",
  );

  // --- ESTADOS DE MODALES ---
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<string>("crear_act");
  const [selectedItem, setSelectedItem] = useState<any>(null);

  // Formularios
  const [actFormData, setActFormData] = useState({
    titulo: "",
    fecha: "",
    enlace: "",
    descripcion: "",
    orgs: [ORG_ID] as string[],
  });
  const [dirFormData, setDirFormData] = useState({
    nombre: "",
    puesto: "",
    descripcion: "",
    periodo: "2025-2026",
    orden: 0,
    activo: true,
  });
  const [proyFormData, setProyFormData] = useState({
    titulo: "",
    descripcion: "",
    tecnologias: "",
    enlace: "",
  });
  const [patFormData, setPatFormData] = useState({
    nombre: "",
    nivel: "Aliado",
    enlace: "",
    activo: true,
  });
  const [imageFile, setImageFile] = useState<File | null>(null);

  // --- CARGA DE DATOS ---
  const fetchData = useCallback(async (silencioso = false) => {
    if (!silencioso) setIsLoading(true);
    const [
      { data: authData },
      resOrgs,
      resActs,
      resAllLinks,
      resDirs,
      resProys,
      resPats,
    ] = await Promise.all([
      supabase.auth.getUser(),
      supabase
        .from("organizaciones")
        .select(
          "id, nombre, whatsapp_presidente, consejero_nombre, consejero_foto_url, consejero_descripcion",
        )
        .order("id", { ascending: true }),
      supabase
        .from("actividad_organizaciones")
        .select(
          "oculto, destacada, actividades!inner(id, titulo, descripcion, enlace, fecha_inicio, imagen_url, origen, es_interna, protegido)",
        )
        .eq("organizacion_id", ORG_ID),
      supabase
        .from("actividad_organizaciones")
        .select("actividad_id, organizacion_id"),
      supabase
        .from("directivos")
        .select("*")
        .eq("organizacion_id", ORG_ID)
        .order("orden", { ascending: true }),
      supabase
        .from("proyectos")
        .select("*")
        .eq("organizacion_id", ORG_ID)
        .order("creado_en", { ascending: false }),
      supabase
        .from("patrocinadores")
        .select("*")
        .eq("organizacion_id", ORG_ID)
        .order("creado_en", { ascending: false }),
    ]);

    const correo = authData.user?.email?.toLowerCase() ?? "";
    if (correo) {
      const { data: adminRows } = await supabase
        .from("admins")
        .select("es_super_admin")
        .eq("email", correo);
      setEsSuperAdmin(Boolean(adminRows?.some((r) => r.es_super_admin)));
    }

    if (!resOrgs.error && resOrgs.data) {
      setOrganizaciones(resOrgs.data);
      const actual = resOrgs.data.find((o) => o.id === ORG_ID);
      if (actual) {
        setConfigFormData({
          whatsapp_presidente: actual.whatsapp_presidente ?? "",
          consejero_nombre: actual.consejero_nombre ?? "",
          consejero_descripcion: actual.consejero_descripcion ?? "",
          consejero_foto_url: actual.consejero_foto_url ?? null,
        });
      }
    }

    const linksPorActividad = new Map<string, string[]>();
    if (!resAllLinks.error && resAllLinks.data) {
      for (const link of resAllLinks.data) {
        const lista = linksPorActividad.get(link.actividad_id) ?? [];
        lista.push(link.organizacion_id);
        linksPorActividad.set(link.actividad_id, lista);
      }
    }

    if (resActs.error) toast.error("Error al cargar actividades.");
    else {
      const mapeadas: ActividadAdmin[] = (resActs.data || [])
        .map((row) => {
          const act = row.actividades as unknown as Omit<
            ActividadAdmin,
            "oculto" | "destacada" | "orgs_vinculadas"
          >;
          return {
            ...act,
            oculto: Boolean(row.oculto),
            destacada: Boolean(row.destacada),
            orgs_vinculadas: linksPorActividad.get(act.id) ?? [ORG_ID],
          };
        })
        .sort(
          (a, b) =>
            new Date(b.fecha_inicio).getTime() -
            new Date(a.fecha_inicio).getTime(),
        );
      setActividades(mapeadas);
    }

    if (resDirs.error) toast.error("Error al cargar directivos.");
    else setDirectivos(resDirs.data || []);
    if (resProys.error) toast.error("Error al cargar proyectos.");
    else setProyectos(resProys.data || []);
    if (resPats.error) toast.error("Error al cargar patrocinadores.");
    else setPatrocinadores(resPats.data || []);

    setIsLoading(false);
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    window.location.href = "/login";
  };

  // --- LÓGICA DE UTILIDAD (Imágenes y Sincronización) ---
  const handleImageSelection = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return setImageFile(null);
    if (!(file.type in EXTENSIONES_POR_MIME)) {
      toast.error("Formato inválido. Selecciona una imagen (JPG, PNG, WebP).");
      e.target.value = "";
      return setImageFile(null);
    }
    if (file.size > TAMANO_MAXIMO_IMAGEN) {
      toast.error("La imagen es muy pesada. El límite es 2MB.");
      e.target.value = "";
      return setImageFile(null);
    }
    setImageFile(file);
  };

  const handleSyncVTools = async () => {
    setIsSyncing(true);
    const syncPromise = fetch("/api/sync", { method: "POST" }).then(
      async (res) => {
        const data = await res.json().catch(() => null);
        if (!res.ok || !data?.exito)
          throw new Error(data?.mensaje || "Error en el servidor");
        return data;
      },
    );
    toast.promise(syncPromise, {
      loading: "Descargando eventos...",
      success: (data) => data.mensaje,
      error: (err) => `Error: ${err.message}`,
    });

    try {
      await syncPromise;
      await fetchData(true);
    } catch {
      // El detalle del error ya se notifica mediante toast.promise.
    } finally {
      setIsSyncing(false);
    }
  };

  // --- ACCIONES DIRECTAS EN TABLAS ---
  const toggleVisibility = async (
    tabla: string,
    id: string,
    ocultar: boolean,
  ) => {
    const { data, error } =
      tabla === "actividades"
        ? await supabase
            .from("actividad_organizaciones")
            .update({ oculto: ocultar })
            .eq("actividad_id", id)
            .eq("organizacion_id", ORG_ID)
            .select("actividad_id")
        : await supabase
            .from(tabla)
            .update({ oculto: ocultar })
            .eq("id", id)
            .eq("organizacion_id", ORG_ID)
            .select("id");

    if (error || !data?.length) {
      toast.error(`No se pudo actualizar ${tabla}.`);
      return;
    }
    toast.success(ocultar ? "Movido a la papelera" : "Restaurado con éxito");
    setIsModalOpen(false);
    fetchData(true);
  };

  const toggleDestacada = async (id: string, estadoActual: boolean) => {
    const { data, error } = await supabase
      .from("actividad_organizaciones")
      .update({ destacada: !estadoActual })
      .eq("actividad_id", id)
      .eq("organizacion_id", ORG_ID)
      .select("actividad_id");

    if (error || !data?.length) {
      toast.error("Error al destacar evento.");
      return;
    }
    toast.success(
      !estadoActual
        ? "Actividad marcada como destacada"
        : "Actividad ya no es destacada",
    );
    fetchData(true);
  };

  /** Revierte el bloqueo aplicado al editar para que vTools vuelva a gobernar los datos del evento. */
  const quitarProteccion = async (id: string) => {
    const { data, error } = await supabase
      .from("actividades")
      .update({ protegido: false })
      .eq("id", id)
      .select("id");

    if (error || !data?.length) {
      toast.error("No se pudo retirar la protección.");
      return;
    }
    toast.success(
      "Protección retirada. Los datos se restaurarán en la próxima sincronización.",
    );
    fetchData(true);
  };

  const deleteRecord = async (
    tabla: string,
    id: string,
    imagenUrl?: string | null,
  ) => {
    setIsSubmitting(true);

    if (tabla === "actividades") {
      // En actividades colaborativas solo se desvincula esta organización.
      // Solo se borra el registro base (y la imagen) si ya no quedan orgs vinculadas.
      const { error: errorUnlink } = await supabase
        .from("actividad_organizaciones")
        .delete()
        .eq("actividad_id", id)
        .eq("organizacion_id", ORG_ID);

      if (errorUnlink) {
        setIsSubmitting(false);
        toast.error("No se pudo desvincular la actividad.");
        return;
      }

      const { count } = await supabase
        .from("actividad_organizaciones")
        .select("actividad_id", { count: "exact", head: true })
        .eq("actividad_id", id);

      if ((count ?? 0) === 0) {
        await supabase.from("actividades").delete().eq("id", id);
        await eliminarImagen(imagenUrl);
      }

      setIsSubmitting(false);
      toast.success(
        (count ?? 0) === 0
          ? "Actividad eliminada permanentemente"
          : "Actividad removida de esta organización (sigue visible en las demás)",
      );
      setIsModalOpen(false);
      fetchData(true);
      return;
    }

    const { data, error } = await supabase
      .from(tabla)
      .delete()
      .eq("id", id)
      .eq("organizacion_id", ORG_ID)
      .select("id");
    setIsSubmitting(false);

    if (error || !data?.length) {
      toast.error("No se pudo eliminar el registro.");
      return;
    }
    await eliminarImagen(imagenUrl);
    toast.success("Registro eliminado permanentemente");
    setIsModalOpen(false);
    fetchData(true);
  };

  const formatearWhatsappAdmin = (raw: string) => {
    const digitos = raw.replace(/\D/g, "");
    if (digitos.length === 10) {
      return `${digitos.slice(0, 3)} ${digitos.slice(3, 6)} ${digitos.slice(6)}`;
    }
    return raw || "Sin configurar";
  };

  const handleSaveConfig = async (
    e: React.FormEvent,
    seccion: "consejero" | "whatsapp",
  ) => {
    e.preventDefault();
    setIsSubmitting(true);
    let fotoNueva: string | undefined;

    try {
      const payload: Record<string, unknown> = {
        actualizado_en: new Date().toISOString(),
      };

      if (seccion === "whatsapp") {
        payload.whatsapp_presidente =
          configFormData.whatsapp_presidente.trim() || null;
      } else {
        if (consejeroFile) fotoNueva = await subirImagen(consejeroFile);
        payload.consejero_nombre =
          configFormData.consejero_nombre.trim() || null;
        payload.consejero_descripcion =
          configFormData.consejero_descripcion.trim() || null;
        if (fotoNueva) payload.consejero_foto_url = fotoNueva;
      }

      const { data, error } = await supabase
        .from("organizaciones")
        .update(payload)
        .eq("id", ORG_ID)
        .select("id");

      if (error) throw error;
      if (!data?.length)
        throw new Error("No se aplicó ningún cambio. Verifica tus permisos.");

      if (fotoNueva && configFormData.consejero_foto_url) {
        await eliminarImagen(configFormData.consejero_foto_url);
      }

      setConsejeroFile(null);
      setIsModalOpen(false);
      toast.success(
        seccion === "whatsapp"
          ? "WhatsApp actualizado"
          : "Consejero actualizado",
      );
      fetchData(true);
    } catch (error) {
      if (fotoNueva) await eliminarImagen(fotoNueva);
      toast.error(mensajeDeError(error, "Error al guardar los cambios."));
    } finally {
      setIsSubmitting(false);
    }
  };

  // --- MANEJO DE MODALES Y FORMULARIOS ---
  const openModal = (mode: string, item: any = null) => {
    setModalMode(mode);
    setSelectedItem(item);
    setImageFile(null);

    const modulo = mode.split("_")[1];
    if (modulo === "act")
      setActFormData({
        titulo: item?.titulo || "",
        fecha: item ? aInputLocal(item.fecha_inicio) : "",
        enlace: item?.enlace || "",
        descripcion: item?.descripcion || "",
        orgs: item?.orgs_vinculadas?.length ? item.orgs_vinculadas : [ORG_ID],
      });
    if (modulo === "dir")
      setDirFormData({
        nombre: item?.nombre || "",
        puesto: item?.puesto || "",
        descripcion: item?.descripcion || "",
        periodo: item?.periodo || "2025-2026",
        orden: item?.orden || 0,
        activo: item?.activo !== false,
      });
    if (modulo === "proy")
      setProyFormData({
        titulo: item?.titulo || "",
        descripcion: item?.descripcion || "",
        tecnologias: item?.tecnologias || "",
        enlace: item?.enlace || "",
      });
    if (modulo === "pat")
      setPatFormData({
        nombre: item?.nombre || "",
        nivel: item?.nivel || "Aliado",
        enlace: item?.enlace || "",
        activo: item?.activo !== false,
      });
    setIsModalOpen(true);
  };

  const handleDynamicSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    let imagenNueva: string | undefined;

    try {
      const esEdicion = modalMode.startsWith("editar_");
      const modulo = modalMode.split("_")[1] as ModuloFormulario;
      if (imageFile) imagenNueva = await subirImagen(imageFile);

      let tabla: string;
      let campoImagen = "imagen_url";
      let payload: Record<string, unknown>;
      let mensaje: string;

      switch (modulo) {
        case "act":
          tabla = "actividades";
          payload = {
            titulo: actFormData.titulo,
            descripcion: actFormData.descripcion,
            fecha_inicio: new Date(actFormData.fecha).toISOString(),
            enlace: actFormData.enlace,
            ...(esEdicion
              ? { protegido: true }
              : { origen: "manual", es_interna: false }),
          };
          mensaje = esEdicion ? "Actividad actualizada" : "Actividad creada";
          break;
        case "dir":
          tabla = "directivos";
          payload = {
            organizacion_id: ORG_ID,
            nombre: dirFormData.nombre,
            puesto: dirFormData.puesto,
            descripcion: dirFormData.descripcion,
            periodo: dirFormData.periodo,
            orden: dirFormData.orden,
            activo: dirFormData.activo,
          };
          mensaje = esEdicion ? "Miembro actualizado" : "Miembro añadido";
          break;
        case "proy":
          tabla = "proyectos";
          payload = {
            organizacion_id: ORG_ID,
            titulo: proyFormData.titulo,
            descripcion: proyFormData.descripcion,
            tecnologias: proyFormData.tecnologias,
            enlace: proyFormData.enlace,
          };
          mensaje = esEdicion ? "Proyecto actualizado" : "Proyecto añadido";
          break;
        case "pat":
          tabla = "patrocinadores";
          campoImagen = "logo_url";
          payload = {
            organizacion_id: ORG_ID,
            nombre: patFormData.nombre,
            nivel: patFormData.nivel,
            enlace: patFormData.enlace,
            activo: patFormData.activo,
          };
          mensaje = esEdicion
            ? "Patrocinador actualizado"
            : "Patrocinador añadido";
          break;
        default:
          throw new Error("Operación no reconocida.");
      }

      if (imagenNueva) payload[campoImagen] = imagenNueva;

      const { data, error } = esEdicion
        ? await supabase
            .from(tabla)
            .update(payload)
            .eq("id", selectedItem.id)
            .select("id")
        : await supabase.from(tabla).insert([payload]).select("id");

      if (error) throw error;
      if (!data?.length)
        throw new Error("No se aplicó ningún cambio. Verifica tus permisos.");

      if (modulo === "act") {
        const actividadId = data[0].id as string;
        if (!esEdicion) {
          const orgsCrear = esSuperAdmin
            ? Array.from(new Set([ORG_ID, ...actFormData.orgs]))
            : [ORG_ID];
          const { error: errorLinks } = await supabase
            .from("actividad_organizaciones")
            .insert(
              orgsCrear.map((orgId) => ({
                actividad_id: actividadId,
                organizacion_id: orgId,
                oculto: false,
                destacada: false,
              })),
            );
          if (errorLinks) throw errorLinks;
        } else if (esSuperAdmin) {
          const previas = new Set<string>(
            selectedItem?.orgs_vinculadas ?? [ORG_ID],
          );
          const deseadas = new Set<string>(
            actFormData.orgs.length ? actFormData.orgs : [ORG_ID],
          );
          const agregar = Array.from(deseadas).filter((id) => !previas.has(id));
          const quitar = Array.from(previas).filter((id) => !deseadas.has(id));

          if (agregar.length) {
            const { error: errAdd } = await supabase
              .from("actividad_organizaciones")
              .insert(
                agregar.map((orgId) => ({
                  actividad_id: actividadId,
                  organizacion_id: orgId,
                  oculto: false,
                  destacada: false,
                })),
              );
            if (errAdd) throw errAdd;
          }
          if (quitar.length) {
            const { error: errDel } = await supabase
              .from("actividad_organizaciones")
              .delete()
              .eq("actividad_id", actividadId)
              .in("organizacion_id", quitar);
            if (errDel) throw errDel;
          }
        }
      }

      if (esEdicion && imagenNueva)
        await eliminarImagen(selectedItem?.[campoImagen]);

      toast.success(mensaje);
      setIsModalOpen(false);
      fetchData(true);
    } catch (error) {
      if (imagenNueva) await eliminarImagen(imagenNueva);
      toast.error(mensajeDeError(error, "Error al guardar los cambios."));
    } finally {
      setIsSubmitting(false);
    }
  };

  // --- DATOS DERIVADOS ---
  const actividadesFiltradas = actividades.filter((a) =>
    actTabInfo === "activas" ? !a.oculto : a.oculto,
  );
  const proyectosFiltrados = proyectos.filter((p) =>
    proyTabInfo === "activos" ? !p.oculto : p.oculto,
  );
  const moduloModal = modalMode.split("_")[1];
  const esFormulario =
    modalMode.startsWith("crear_") ||
    (modalMode.startsWith("editar_") &&
      modalMode !== "editar_consejero" &&
      modalMode !== "editar_whatsapp");

  return (
    <div className="flex flex-col w-full min-h-screen bg-slate-50">
      <Toaster position="bottom-right" />

      {/* HEADER DE ADMINISTRADOR */}
      <section className="bg-white pt-24 pb-6 md:pt-40 md:pb-6 border-b border-neutral-100">
        <div className="container mx-auto max-w-7xl px-4 md:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-6 md:mb-8">
            <div className="flex items-center gap-4 md:gap-5">
              <div className="flex-shrink-0 bg-slate-50 p-2 rounded-xl border border-neutral-200 shadow-sm">
                <Image
                  src="/favicon.svg"
                  alt="Favicon RAS"
                  width={40}
                  height={40}
                  className="md:w-12 md:h-12"
                />
              </div>
              <div>
                <h1 className="text-2xl md:text-4xl font-extrabold tracking-tight bg-gradient-to-t from-[#5f2167] to-[#98002e] bg-clip-text text-transparent">
                  Panel de Control
                </h1>
                <p className="text-neutral-500 text-xs md:text-sm mt-1 font-medium">
                  Sistema de Gestión de Contenidos
                </p>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="text-sm font-bold text-red-600 hover:text-red-700 transition-colors flex items-center gap-2 cursor-pointer w-fit"
            >
              Cerrar Sesión
            </button>
          </div>

          {/* Navegación de Módulos (Scrollable en Móvil) */}
          <div className="flex overflow-x-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] gap-2 border-b border-neutral-200 w-full">
            {[
              { id: "actividades", label: "Actividades" },
              { id: "directivos", label: "Directivos" },
              { id: "proyectos", label: "Proyectos" },
              { id: "patrocinadores", label: "Patrocinadores" },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setMainTab(tab.id as ModuloPrincipal)}
                className={`whitespace-nowrap px-4 py-3 md:px-5 md:py-2.5 text-sm font-bold transition-colors cursor-pointer border-b-2 ${
                  mainTab === tab.id
                    ? "border-[#98002e] text-[#98002e]"
                    : "border-transparent text-neutral-500 hover:text-neutral-700 hover:bg-neutral-50"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* CONTENIDO PRINCIPAL */}
      <main className="flex-1 py-6 md:py-8 container mx-auto max-w-7xl px-4 md:px-8">
        {/* --- MÓDULO: ACTIVIDADES --- */}
        {mainTab === "actividades" && (
          <div className="animate-in fade-in duration-300">
            <div className="flex flex-col lg:flex-row justify-between gap-4 mb-6">
              {/* Sub-tabs móviles responsivas */}
              <div className="flex overflow-x-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] w-full lg:w-auto bg-white rounded-lg border border-neutral-200 p-1">
                <button
                  onClick={() => setActTabInfo("activas")}
                  className={`flex-1 min-w-max px-4 py-2 text-sm font-bold rounded-md transition-all cursor-pointer ${
                    actTabInfo === "activas"
                      ? "bg-slate-100 text-[#98002e] shadow-sm"
                      : "text-neutral-500 hover:text-neutral-700"
                  }`}
                >
                  Eventos Activos
                </button>
                <button
                  onClick={() => setActTabInfo("papelera")}
                  className={`flex-1 min-w-max px-4 py-2 text-sm font-bold rounded-md transition-all cursor-pointer ${
                    actTabInfo === "papelera"
                      ? "bg-slate-100 text-[#98002e] shadow-sm"
                      : "text-neutral-500 hover:text-neutral-700"
                  }`}
                >
                  Papelera
                </button>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto">
                <button
                  onClick={() => openModal("crear_act")}
                  className="flex-1 sm:flex-none h-10 px-4 text-sm font-medium border rounded-md hover:shadow-md transition-all cursor-pointer bg-white"
                >
                  + Añadir Manual
                </button>
                <button
                  onClick={handleSyncVTools}
                  disabled={isSyncing}
                  className={`flex-1 sm:flex-none h-10 px-4 text-sm font-medium text-white shadow-md rounded-md transition-all cursor-pointer ${
                    isSyncing
                      ? "bg-neutral-400"
                      : "bg-gradient-to-r from-[#5f2167] to-[#98002e] hover:opacity-90"
                  }`}
                >
                  {isSyncing ? "Sincronizando..." : "Sincronizar vTools"}
                </button>
              </div>
            </div>

            <Card className="card-brand ring-0 border border-neutral-200 bg-white min-h-[400px]">
              <CardContent className="p-0">
                <div className="overflow-x-auto w-full">
                  <table className="w-full text-sm text-left text-neutral-600">
                    <thead className="text-xs text-neutral-500 bg-slate-50 border-b border-neutral-200">
                      <tr>
                        <th className="px-4 md:px-6 py-3 md:py-4 whitespace-nowrap">
                          Actividad
                        </th>
                        <th className="px-4 md:px-6 py-3 md:py-4 whitespace-nowrap">
                          Fecha
                        </th>
                        <th className="px-4 md:px-6 py-3 md:py-4 whitespace-nowrap">
                          Origen
                        </th>
                        <th className="px-4 md:px-6 py-3 md:py-4 whitespace-nowrap text-right">
                          Acciones
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-100">
                      {isLoading ? (
                        <tr>
                          <td
                            colSpan={4}
                            className="px-6 py-12 text-center text-neutral-400"
                          >
                            Cargando...
                          </td>
                        </tr>
                      ) : actividadesFiltradas.length === 0 ? (
                        <tr>
                          <td
                            colSpan={4}
                            className="px-6 py-12 text-center text-neutral-400"
                          >
                            No hay eventos en esta sección.
                          </td>
                        </tr>
                      ) : (
                        actividadesFiltradas.map((act) => (
                          <tr key={act.id} className="hover:bg-slate-50">
                            <td className="px-4 md:px-6 py-3 md:py-4 font-medium text-neutral-900 whitespace-nowrap">
                              {act.titulo.length > 35
                                ? act.titulo.substring(0, 35) + "..."
                                : act.titulo}
                              {act.destacada && (
                                <span className="ml-2 text-[10px] bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full font-bold">
                                  ★ Destacada
                                </span>
                              )}
                              {act.protegido && (
                                <span className="ml-2 text-[10px] bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">
                                  Protegido
                                </span>
                              )}
                              {act.orgs_vinculadas.length > 1 && (
                                <span className="ml-2 text-[10px] bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full font-bold">
                                  Colab:{" "}
                                  {act.orgs_vinculadas
                                    .map((o) => o.toUpperCase())
                                    .join(", ")}
                                </span>
                              )}
                            </td>
                            <td className="px-4 md:px-6 py-3 md:py-4 whitespace-nowrap">
                              {new Date(act.fecha_inicio).toLocaleDateString(
                                "es-MX",
                                { timeZone: ZONA_HORARIA },
                              )}
                            </td>
                            <td className="px-4 md:px-6 py-3 md:py-4 text-[11px] font-bold whitespace-nowrap">
                              {act.origen === "vtools" ? "vTools" : "Manual"}
                            </td>
                            <td className="px-4 md:px-6 py-3 md:py-4 text-right space-x-3 whitespace-nowrap">
                              {actTabInfo === "activas" ? (
                                <>
                                  <button
                                    onClick={() =>
                                      toggleDestacada(act.id, act.destacada)
                                    }
                                    className={`text-[11px] font-bold px-2 py-1 rounded cursor-pointer transition-colors ${
                                      act.destacada
                                        ? "bg-amber-100 text-amber-700"
                                        : "bg-neutral-100 text-neutral-500 hover:bg-neutral-200"
                                    }`}
                                  >
                                    {act.destacada
                                      ? "Quitar Destacada"
                                      : "Destacar"}
                                  </button>
                                  <button
                                    onClick={() => openModal("editar_act", act)}
                                    className="text-neutral-400 hover:text-[#98002e] font-medium cursor-pointer"
                                  >
                                    Editar
                                  </button>
                                  {act.protegido && act.origen === "vtools" && (
                                    <button
                                      onClick={() => quitarProteccion(act.id)}
                                      className="text-neutral-400 hover:text-blue-700 font-medium cursor-pointer"
                                    >
                                      Desproteger
                                    </button>
                                  )}
                                  <button
                                    onClick={() =>
                                      openModal("eliminar_soft", {
                                        ...act,
                                        tabla: "actividades",
                                      })
                                    }
                                    className="text-neutral-400 hover:text-red-600 font-medium cursor-pointer"
                                  >
                                    Ocultar
                                  </button>
                                </>
                              ) : (
                                <>
                                  <button
                                    onClick={() =>
                                      toggleVisibility(
                                        "actividades",
                                        act.id,
                                        false,
                                      )
                                    }
                                    className="text-emerald-600 hover:text-emerald-700 font-medium cursor-pointer"
                                  >
                                    Restaurar
                                  </button>
                                  <button
                                    onClick={() =>
                                      openModal("eliminar_hard", {
                                        ...act,
                                        tabla: "actividades",
                                      })
                                    }
                                    className="text-neutral-400 hover:text-red-600 font-medium cursor-pointer"
                                  >
                                    Eliminar
                                  </button>
                                </>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* --- MÓDULO: MESA DIRECTIVA --- */}
        {mainTab === "directivos" && (
          <div className="animate-in fade-in duration-300">
            {/* Tarjetas compactas: Consejero y WhatsApp de Presidencia */}
            <div className="mb-6">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <Card className="lg:col-span-2 card-brand ring-0 border border-neutral-200 bg-white pb-0">
                  <CardContent className="p-4 md:px-6 md:py-4 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-4 min-w-0">
                      <div className="w-16 aspect-video rounded-md bg-neutral-200 overflow-hidden flex-shrink-0 border border-neutral-100">
                        {configFormData.consejero_foto_url ? (
                          <img
                            src={configFormData.consejero_foto_url}
                            alt={configFormData.consejero_nombre || "Consejero"}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-neutral-400 text-xs font-bold">
                            {configFormData.consejero_nombre
                              ? configFormData.consejero_nombre.charAt(0)
                              : "C"}
                          </div>
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-sm text-neutral-900 truncate">
                            {configFormData.consejero_nombre ||
                              "Sin consejero asignado"}
                          </span>
                        </div>
                        <p className="text-xs text-neutral-500 mt-0.5 truncate">
                          Consejero/a
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        setConsejeroFile(null);
                        openModal("editar_consejero");
                      }}
                      className="text-sm text-neutral-400 hover:text-[#98002e] font-medium cursor-pointer whitespace-nowrap"
                    >
                      Editar
                    </button>
                  </CardContent>
                </Card>

                <Card className="card-brand ring-0 border border-neutral-200 bg-white pb-0">
                  <CardContent className="p-4 md:px-6 md:py-4 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-full bg-slate-100 border border-neutral-200 flex items-center justify-center flex-shrink-0 text-neutral-500">
                        <i className="icon-whatsapp-brands-solid-full text-lg"></i>
                      </div>
                      <div className="min-w-0">
                        <div className="font-bold text-sm text-neutral-900 truncate">
                          {formatearWhatsappAdmin(
                            configFormData.whatsapp_presidente,
                          )}
                        </div>
                        <p className="text-xs text-neutral-500 mt-0.5 truncate">
                          WhatsApp del presidente
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => openModal("editar_whatsapp")}
                      className="text-sm text-neutral-400 hover:text-[#98002e] font-medium cursor-pointer whitespace-nowrap"
                    >
                      Editar
                    </button>
                  </CardContent>
                </Card>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 mb-6">
              <h2 className="text-xl font-bold text-neutral-800">
                Miembros Registrados
              </h2>
              <button
                onClick={() => openModal("crear_dir")}
                className="w-full sm:w-auto h-10 px-4 bg-gradient-to-r from-[#5f2167] to-[#98002e] text-white text-sm font-medium rounded-md shadow-md hover:opacity-90 cursor-pointer"
              >
                + Añadir Miembro
              </button>
            </div>
            <Card className="card-brand ring-0 border border-neutral-200 bg-white min-h-[400px]">
              <CardContent className="p-0">
                <div className="overflow-x-auto w-full">
                  <table className="w-full text-sm text-left text-neutral-600">
                    <thead className="text-xs text-neutral-500 bg-slate-50 border-b border-neutral-200">
                      <tr>
                        <th className="px-4 md:px-6 py-3 md:py-4 whitespace-nowrap">
                          Orden
                        </th>
                        <th className="px-4 md:px-6 py-3 md:py-4 whitespace-nowrap min-w-[250px]">
                          Nombre y Puesto
                        </th>
                        <th className="px-4 md:px-6 py-3 md:py-4 whitespace-nowrap">
                          Periodo
                        </th>
                        <th className="px-4 md:px-6 py-3 md:py-4 whitespace-nowrap">
                          Estado
                        </th>
                        <th className="px-4 md:px-6 py-3 md:py-4 whitespace-nowrap text-right">
                          Acciones
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-100">
                      {isLoading ? (
                        <tr>
                          <td colSpan={5} className="px-6 py-12 text-center">
                            Cargando directivos...
                          </td>
                        </tr>
                      ) : directivos.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="px-6 py-12 text-center">
                            No hay directivos.
                          </td>
                        </tr>
                      ) : (
                        directivos.map((dir) => (
                          <tr key={dir.id} className="hover:bg-slate-50">
                            <td className="px-4 md:px-6 py-3 md:py-4 font-bold text-neutral-400 whitespace-nowrap">
                              {dir.orden}
                            </td>
                            <td className="px-4 md:px-6 py-3 md:py-4 whitespace-nowrap">
                              <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-full bg-neutral-200 overflow-hidden flex-shrink-0">
                                  {dir.imagen_url ? (
                                    <img
                                      src={dir.imagen_url}
                                      alt={dir.nombre}
                                      className="w-full h-full object-cover"
                                    />
                                  ) : (
                                    <div className="w-full h-full flex items-center justify-center text-neutral-400 font-bold">
                                      {dir.nombre.charAt(0)}
                                    </div>
                                  )}
                                </div>
                                <div>
                                  <div className="font-bold text-neutral-900">
                                    {dir.nombre}
                                  </div>
                                  <div className="text-xs text-neutral-500">
                                    {dir.puesto}
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td className="px-4 md:px-6 py-3 md:py-4 font-medium whitespace-nowrap">
                              {dir.periodo}
                            </td>
                            <td className="px-4 md:px-6 py-3 md:py-4 whitespace-nowrap">
                              <span
                                className={`inline-flex px-2 py-1 rounded-md text-[10px] font-bold ${
                                  dir.activo
                                    ? "bg-emerald-50 text-emerald-700"
                                    : "bg-neutral-100 text-neutral-500"
                                }`}
                              >
                                {dir.activo ? "Activo" : "Inactivo"}
                              </span>
                            </td>
                            <td className="px-4 md:px-6 py-3 md:py-4 text-right space-x-3 whitespace-nowrap">
                              <button
                                onClick={() => openModal("editar_dir", dir)}
                                className="text-neutral-400 hover:text-[#98002e] font-medium cursor-pointer"
                              >
                                Editar
                              </button>
                              <button
                                onClick={() =>
                                  openModal("eliminar_hard", {
                                    ...dir,
                                    tabla: "directivos",
                                  })
                                }
                                className="text-neutral-400 hover:text-red-600 font-medium cursor-pointer"
                              >
                                Eliminar
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* --- MÓDULO: PROYECTOS --- */}
        {mainTab === "proyectos" && (
          <div className="animate-in fade-in duration-300">
            <div className="flex flex-col lg:flex-row justify-between gap-4 mb-6">
              <div className="flex overflow-x-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] w-full lg:w-auto bg-white rounded-lg border border-neutral-200 p-1">
                <button
                  onClick={() => setProyTabInfo("activos")}
                  className={`flex-1 min-w-max px-4 py-2 text-sm font-bold rounded-md transition-all cursor-pointer ${
                    proyTabInfo === "activos"
                      ? "bg-slate-100 text-[#98002e] shadow-sm"
                      : "text-neutral-500 hover:text-neutral-700"
                  }`}
                >
                  Proyectos Activos
                </button>
                <button
                  onClick={() => setProyTabInfo("papelera")}
                  className={`flex-1 min-w-max px-4 py-2 text-sm font-bold rounded-md transition-all cursor-pointer ${
                    proyTabInfo === "papelera"
                      ? "bg-slate-100 text-[#98002e] shadow-sm"
                      : "text-neutral-500 hover:text-neutral-700"
                  }`}
                >
                  Papelera
                </button>
              </div>
              <button
                onClick={() => openModal("crear_proy")}
                className="w-full lg:w-auto h-10 px-4 bg-gradient-to-r from-[#5f2167] to-[#98002e] text-white text-sm font-medium rounded-md shadow-md cursor-pointer"
              >
                + Añadir Proyecto
              </button>
            </div>
            <Card className="card-brand ring-0 border border-neutral-200 bg-white min-h-[400px]">
              <CardContent className="p-0">
                <div className="overflow-x-auto w-full">
                  <table className="w-full text-sm text-left text-neutral-600">
                    <thead className="text-xs text-neutral-500 bg-slate-50 border-b border-neutral-200">
                      <tr>
                        <th className="px-4 md:px-6 py-3 md:py-4 whitespace-nowrap min-w-[200px]">
                          Título del Proyecto
                        </th>
                        <th className="px-4 md:px-6 py-3 md:py-4 whitespace-nowrap min-w-[200px]">
                          Tecnologías
                        </th>
                        <th className="px-4 md:px-6 py-3 md:py-4 text-right whitespace-nowrap">
                          Acciones
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-100">
                      {isLoading ? (
                        <tr>
                          <td colSpan={3} className="px-6 py-12 text-center">
                            Cargando proyectos...
                          </td>
                        </tr>
                      ) : proyectosFiltrados.length === 0 ? (
                        <tr>
                          <td colSpan={3} className="px-6 py-12 text-center">
                            No hay proyectos.
                          </td>
                        </tr>
                      ) : (
                        proyectosFiltrados.map((proy) => (
                          <tr key={proy.id} className="hover:bg-slate-50">
                            <td className="px-4 md:px-6 py-3 md:py-4 font-medium text-neutral-900 whitespace-nowrap">
                              {proy.titulo}
                            </td>
                            <td className="px-4 md:px-6 py-3 md:py-4 text-xs text-neutral-500 whitespace-nowrap">
                              {proy.tecnologias}
                            </td>
                            <td className="px-4 md:px-6 py-3 md:py-4 text-right space-x-3 whitespace-nowrap">
                              {proyTabInfo === "activos" ? (
                                <>
                                  <button
                                    onClick={() =>
                                      openModal("editar_proy", proy)
                                    }
                                    className="text-neutral-400 hover:text-[#98002e] font-medium cursor-pointer"
                                  >
                                    Editar
                                  </button>
                                  <button
                                    onClick={() =>
                                      openModal("eliminar_soft", {
                                        ...proy,
                                        tabla: "proyectos",
                                      })
                                    }
                                    className="text-neutral-400 hover:text-red-600 font-medium cursor-pointer"
                                  >
                                    Ocultar
                                  </button>
                                </>
                              ) : (
                                <>
                                  <button
                                    onClick={() =>
                                      toggleVisibility(
                                        "proyectos",
                                        proy.id,
                                        false,
                                      )
                                    }
                                    className="text-emerald-600 hover:text-emerald-700 font-medium cursor-pointer"
                                  >
                                    Restaurar
                                  </button>
                                  <button
                                    onClick={() =>
                                      openModal("eliminar_hard", {
                                        ...proy,
                                        tabla: "proyectos",
                                      })
                                    }
                                    className="text-neutral-400 hover:text-red-600 font-medium cursor-pointer"
                                  >
                                    Eliminar
                                  </button>
                                </>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* --- MÓDULO: PATROCINADORES --- */}
        {mainTab === "patrocinadores" && (
          <div className="animate-in fade-in duration-300">
            <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 mb-6">
              <h2 className="text-xl font-bold text-neutral-800">
                Aliados y Patrocinadores
              </h2>
              <button
                onClick={() => openModal("crear_pat")}
                className="w-full sm:w-auto h-10 px-4 bg-gradient-to-r from-[#5f2167] to-[#98002e] text-white text-sm font-medium rounded-md shadow-md cursor-pointer"
              >
                + Añadir Patrocinador
              </button>
            </div>
            <Card className="card-brand ring-0 border border-neutral-200 bg-white min-h-[400px]">
              <CardContent className="p-0">
                <div className="overflow-x-auto w-full">
                  <table className="w-full text-sm text-left text-neutral-600">
                    <thead className="text-xs text-neutral-500 bg-slate-50 border-b border-neutral-200">
                      <tr>
                        <th className="px-4 md:px-6 py-3 md:py-4 whitespace-nowrap min-w-[250px]">
                          Patrocinador
                        </th>
                        <th className="px-4 md:px-6 py-3 md:py-4 whitespace-nowrap">
                          Nivel
                        </th>
                        <th className="px-4 md:px-6 py-3 md:py-4 whitespace-nowrap">
                          Estado
                        </th>
                        <th className="px-4 md:px-6 py-3 md:py-4 whitespace-nowrap text-right">
                          Acciones
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-100">
                      {isLoading ? (
                        <tr>
                          <td colSpan={4} className="px-6 py-12 text-center">
                            Cargando aliados...
                          </td>
                        </tr>
                      ) : patrocinadores.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="px-6 py-12 text-center">
                            No hay patrocinadores registrados.
                          </td>
                        </tr>
                      ) : (
                        patrocinadores.map((pat) => (
                          <tr key={pat.id} className="hover:bg-slate-50">
                            <td className="px-4 md:px-6 py-3 md:py-4 whitespace-nowrap">
                              <div className="flex items-center gap-3 font-bold text-neutral-900">
                                {pat.logo_url && (
                                  <img
                                    src={pat.logo_url}
                                    alt={`Logo de ${pat.nombre}`}
                                    className="h-8 w-auto rounded object-contain bg-white border p-1"
                                  />
                                )}
                                {pat.nombre}
                              </div>
                            </td>
                            <td className="px-4 md:px-6 py-3 md:py-4 font-medium whitespace-nowrap">
                              {pat.nivel}
                            </td>
                            <td className="px-4 md:px-6 py-3 md:py-4 whitespace-nowrap">
                              <span
                                className={`inline-flex px-2 py-1 rounded-md text-[10px] font-bold ${
                                  pat.activo
                                    ? "bg-emerald-50 text-emerald-700"
                                    : "bg-neutral-100 text-neutral-500"
                                }`}
                              >
                                {pat.activo ? "Activo" : "Inactivo"}
                              </span>
                            </td>
                            <td className="px-4 md:px-6 py-3 md:py-4 text-right space-x-3 whitespace-nowrap">
                              <button
                                onClick={() => openModal("editar_pat", pat)}
                                className="text-neutral-400 hover:text-[#98002e] font-medium cursor-pointer"
                              >
                                Editar
                              </button>
                              <button
                                onClick={() =>
                                  openModal("eliminar_hard", {
                                    ...pat,
                                    tabla: "patrocinadores",
                                  })
                                }
                                className="text-neutral-400 hover:text-red-600 font-medium cursor-pointer"
                              >
                                Eliminar
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </main>

      {/* --- SUPER MODAL DE GESTIÓN --- */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl w-full max-w-md p-5 sm:p-6 shadow-2xl animate-in fade-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
            {/* Editar Consejero */}
            {modalMode === "editar_consejero" && (
              <form
                onSubmit={(e) => handleSaveConfig(e, "consejero")}
                className="space-y-4"
              >
                <h3 className="text-xl font-bold bg-gradient-to-t from-[#5f2167] to-[#98002e] bg-clip-text text-transparent">
                  Editar Consejero
                </h3>
                <div>
                  <label className="block text-xs font-bold text-neutral-700 mb-1">
                    Nombre Completo
                  </label>
                  <input
                    required
                    type="text"
                    value={configFormData.consejero_nombre}
                    onChange={(e) =>
                      setConfigFormData({
                        ...configFormData,
                        consejero_nombre: e.target.value,
                      })
                    }
                    className="w-full h-10 px-3 border rounded-md text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-neutral-700 mb-1">
                    Descripción / Biografía
                  </label>
                  <textarea
                    required
                    value={configFormData.consejero_descripcion}
                    onChange={(e) =>
                      setConfigFormData({
                        ...configFormData,
                        consejero_descripcion: e.target.value,
                      })
                    }
                    className="w-full p-3 border rounded-md h-24 resize-none text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-neutral-700 mb-1">
                    Imagen 16:9 (Opcional)
                  </label>
                  {configFormData.consejero_foto_url && (
                    <div className="mb-2 w-40 aspect-video rounded-md overflow-hidden border border-neutral-200 bg-neutral-100">
                      <img
                        src={configFormData.consejero_foto_url}
                        alt="Foto actual del consejero"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return setConsejeroFile(null);
                      if (!(file.type in EXTENSIONES_POR_MIME)) {
                        toast.error(
                          "Formato inválido. Selecciona una imagen (JPG, PNG, WebP).",
                        );
                        e.target.value = "";
                        return setConsejeroFile(null);
                      }
                      if (file.size > TAMANO_MAXIMO_IMAGEN) {
                        toast.error(
                          "La imagen es muy pesada. El límite es 2MB.",
                        );
                        e.target.value = "";
                        return setConsejeroFile(null);
                      }
                      setConsejeroFile(file);
                    }}
                    className="w-full text-xs"
                  />
                </div>
                <div className="flex justify-end gap-3 mt-6">
                  <button
                    type="button"
                    onClick={() => {
                      setConsejeroFile(null);
                      setIsModalOpen(false);
                    }}
                    className="px-4 py-2 text-sm font-medium text-neutral-600 bg-neutral-100 rounded-md cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-4 py-2 text-sm font-medium text-white bg-gradient-to-r from-[#5f2167] to-[#98002e] rounded-md cursor-pointer"
                  >
                    {isSubmitting ? "Guardando..." : "Guardar"}
                  </button>
                </div>
              </form>
            )}

            {/* Editar WhatsApp de Presidencia */}
            {modalMode === "editar_whatsapp" && (
              <form
                onSubmit={(e) => handleSaveConfig(e, "whatsapp")}
                className="space-y-4"
              >
                <h3 className="text-xl font-bold bg-gradient-to-t from-[#5f2167] to-[#98002e] bg-clip-text text-transparent">
                  Editar WhatsApp
                </h3>
                <div>
                  <label className="block text-xs font-bold text-neutral-700 mb-1">
                    Número de WhatsApp del Presidente Vigente
                  </label>
                  <input
                    required
                    type="text"
                    placeholder="Ej. 9991810904"
                    value={configFormData.whatsapp_presidente}
                    onChange={(e) =>
                      setConfigFormData({
                        ...configFormData,
                        whatsapp_presidente: e.target.value,
                      })
                    }
                    className="w-full h-10 px-3 border rounded-md text-sm"
                  />
                  <p className="text-xs text-neutral-500 mt-1.5">
                    Vista previa en /contacto:{" "}
                    <span className="font-medium text-neutral-800">
                      {formatearWhatsappAdmin(
                        configFormData.whatsapp_presidente,
                      )}
                    </span>
                  </p>
                </div>
                <div className="flex justify-end gap-3 mt-6">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-4 py-2 text-sm font-medium text-neutral-600 bg-neutral-100 rounded-md cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-4 py-2 text-sm font-medium text-white bg-gradient-to-r from-[#5f2167] to-[#98002e] rounded-md cursor-pointer"
                  >
                    {isSubmitting ? "Guardando..." : "Guardar"}
                  </button>
                </div>
              </form>
            )}
            {/* Soft Delete (Ocultar) - Reutilizado para Actividades y Proyectos */}
            {modalMode === "eliminar_soft" && (
              <div className="text-center">
                <h3 className="text-xl font-bold text-neutral-900 mb-2">
                  ¿Ocultar elemento?
                </h3>
                <p className="text-sm text-neutral-500 mb-6">
                  Desaparecerá del sitio público, pero podrás restaurarlo desde
                  la papelera.
                </p>
                <div className="flex justify-end gap-3">
                  <button
                    onClick={() => setIsModalOpen(false)}
                    className="px-4 py-2 text-sm font-medium text-neutral-600 bg-neutral-100 rounded-md cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    onClick={() =>
                      selectedItem &&
                      toggleVisibility(
                        selectedItem.tabla,
                        selectedItem.id,
                        true,
                      )
                    }
                    className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-md cursor-pointer"
                  >
                    Ocultar
                  </button>
                </div>
              </div>
            )}

            {/* Hard Delete (Eliminar) - Reutilizado para todos los módulos */}
            {modalMode === "eliminar_hard" && (
              <div className="text-center">
                <h3 className="text-xl font-bold text-neutral-900 mb-2">
                  ¿Eliminar permanentemente?
                </h3>
                <p className="text-sm text-neutral-500 mb-6">
                  Esta acción no se puede deshacer.
                  {selectedItem?.origen === "vtools"
                    ? " Si el evento sigue publicado en vTools, reaparecerá en la próxima sincronización."
                    : " Considera ocultarlo o marcarlo como inactivo en su lugar."}
                </p>
                <div className="flex justify-end gap-3">
                  <button
                    onClick={() => setIsModalOpen(false)}
                    disabled={isSubmitting}
                    className="px-4 py-2 text-sm font-medium text-neutral-600 bg-neutral-100 rounded-md cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    onClick={() =>
                      selectedItem &&
                      deleteRecord(
                        selectedItem.tabla,
                        selectedItem.id,
                        selectedItem.imagen_url ?? selectedItem.logo_url,
                      )
                    }
                    disabled={isSubmitting}
                    className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-md cursor-pointer"
                  >
                    {isSubmitting ? "Eliminando..." : "Eliminar"}
                  </button>
                </div>
              </div>
            )}

            {/* Formulario Maestro */}
            {esFormulario && (
              <form onSubmit={handleDynamicSubmit} className="space-y-4">
                <h3 className="text-xl font-bold bg-gradient-to-t from-[#5f2167] to-[#98002e] bg-clip-text text-transparent">
                  {modalMode.startsWith("crear_")
                    ? "Añadir Nuevo"
                    : "Editar Registro"}
                </h3>

                {/* Campos Actividades */}
                {moduloModal === "act" && (
                  <>
                    <div>
                      <label className="block text-xs font-bold text-neutral-700 mb-1">
                        Título
                      </label>
                      <input
                        required
                        type="text"
                        value={actFormData.titulo}
                        onChange={(e) =>
                          setActFormData({
                            ...actFormData,
                            titulo: e.target.value,
                          })
                        }
                        className="w-full h-10 px-3 border rounded-md text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-neutral-700 mb-1">
                        Fecha y Hora
                      </label>
                      <input
                        required
                        type="datetime-local"
                        value={actFormData.fecha}
                        onChange={(e) =>
                          setActFormData({
                            ...actFormData,
                            fecha: e.target.value,
                          })
                        }
                        className="w-full h-10 px-3 border rounded-md text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-neutral-700 mb-1">
                        Enlace
                      </label>
                      <input
                        required
                        type="url"
                        value={actFormData.enlace}
                        onChange={(e) =>
                          setActFormData({
                            ...actFormData,
                            enlace: e.target.value,
                          })
                        }
                        className="w-full h-10 px-3 border rounded-md text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-neutral-700 mb-1">
                        Descripción Breve
                      </label>
                      <textarea
                        required
                        value={actFormData.descripcion}
                        onChange={(e) =>
                          setActFormData({
                            ...actFormData,
                            descripcion: e.target.value,
                          })
                        }
                        className="w-full p-3 border rounded-md h-20 resize-none text-sm"
                      />
                    </div>
                    {organizaciones.length > 1 && (
                      <div>
                        <label className="block text-xs font-bold text-neutral-700 mb-1">
                          Organizaciones participantes
                        </label>
                        {esSuperAdmin ? (
                          <div className="flex flex-wrap gap-2">
                            {organizaciones.map((org) => {
                              const activo = actFormData.orgs.includes(org.id);
                              return (
                                <label
                                  key={org.id}
                                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border text-xs font-bold cursor-pointer ${
                                    activo
                                      ? "border-[#98002e] bg-[#98002e]/10 text-[#98002e]"
                                      : "border-neutral-200 text-neutral-500"
                                  }`}
                                >
                                  <input
                                    type="checkbox"
                                    checked={activo}
                                    onChange={(e) => {
                                      const siguiente = e.target.checked
                                        ? [...actFormData.orgs, org.id]
                                        : actFormData.orgs.filter(
                                            (id) => id !== org.id,
                                          );
                                      setActFormData({
                                        ...actFormData,
                                        orgs: siguiente.length
                                          ? siguiente
                                          : [ORG_ID],
                                      });
                                    }}
                                  />
                                  {org.id.toUpperCase()}
                                </label>
                              );
                            })}
                          </div>
                        ) : (
                          <div className="flex flex-wrap gap-1.5">
                            {actFormData.orgs.map((orgId) => (
                              <span
                                key={orgId}
                                className="inline-flex px-2.5 py-1 rounded-md bg-neutral-100 border border-neutral-200 text-[11px] font-bold text-neutral-600"
                              >
                                {orgId.toUpperCase()}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </>
                )}

                {/* Campos Directivos */}
                {moduloModal === "dir" && (
                  <>
                    <div>
                      <label className="block text-xs font-bold text-neutral-700 mb-1">
                        Nombre Completo
                      </label>
                      <input
                        required
                        type="text"
                        value={dirFormData.nombre}
                        onChange={(e) =>
                          setDirFormData({
                            ...dirFormData,
                            nombre: e.target.value,
                          })
                        }
                        className="w-full h-10 px-3 border rounded-md text-sm"
                      />
                    </div>
                    <div className="flex gap-4">
                      <div className="flex-1">
                        <label className="block text-xs font-bold text-neutral-700 mb-1">
                          Puesto
                        </label>
                        <input
                          required
                          type="text"
                          value={dirFormData.puesto}
                          onChange={(e) =>
                            setDirFormData({
                              ...dirFormData,
                              puesto: e.target.value,
                            })
                          }
                          className="w-full h-10 px-3 border rounded-md text-sm"
                        />
                      </div>
                      <div className="flex-1">
                        <label className="block text-xs font-bold text-neutral-700 mb-1">
                          Generación / Periodo
                        </label>
                        <input
                          required
                          type="text"
                          placeholder="Ej. 2025-2026"
                          value={dirFormData.periodo}
                          onChange={(e) =>
                            setDirFormData({
                              ...dirFormData,
                              periodo: e.target.value,
                            })
                          }
                          className="w-full h-10 px-3 border rounded-md text-sm"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-neutral-700 mb-1">
                        Descripción / Biografía
                      </label>
                      <textarea
                        required
                        value={dirFormData.descripcion}
                        onChange={(e) =>
                          setDirFormData({
                            ...dirFormData,
                            descripcion: e.target.value,
                          })
                        }
                        className="w-full p-3 border rounded-md h-20 resize-none text-sm"
                      />
                    </div>
                    <div className="flex gap-4">
                      <div className="flex-1">
                        <label className="block text-xs font-bold text-neutral-700 mb-1">
                          Orden (1, 2, 3...)
                        </label>
                        <input
                          required
                          type="number"
                          value={dirFormData.orden}
                          onChange={(e) =>
                            setDirFormData({
                              ...dirFormData,
                              orden: Number.isNaN(e.target.valueAsNumber)
                                ? 0
                                : e.target.valueAsNumber,
                            })
                          }
                          className="w-full h-10 px-3 border rounded-md text-sm"
                        />
                      </div>
                      <div className="flex-1">
                        <label className="block text-xs font-bold text-neutral-700 mb-1">
                          Estado
                        </label>
                        <select
                          value={dirFormData.activo ? "true" : "false"}
                          onChange={(e) =>
                            setDirFormData({
                              ...dirFormData,
                              activo: e.target.value === "true",
                            })
                          }
                          className="w-full h-10 px-3 border rounded-md text-sm"
                        >
                          <option value="true">Activo</option>
                          <option value="false">Inactivo</option>
                        </select>
                      </div>
                    </div>
                  </>
                )}

                {/* Campos Proyectos */}
                {moduloModal === "proy" && (
                  <>
                    <div>
                      <label className="block text-xs font-bold text-neutral-700 mb-1">
                        Título del Proyecto
                      </label>
                      <input
                        required
                        type="text"
                        value={proyFormData.titulo}
                        onChange={(e) =>
                          setProyFormData({
                            ...proyFormData,
                            titulo: e.target.value,
                          })
                        }
                        className="w-full h-10 px-3 border rounded-md text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-neutral-700 mb-1">
                        Tecnologías (Ej: React, ESP32, Python)
                      </label>
                      <input
                        type="text"
                        value={proyFormData.tecnologias}
                        onChange={(e) =>
                          setProyFormData({
                            ...proyFormData,
                            tecnologias: e.target.value,
                          })
                        }
                        className="w-full h-10 px-3 border rounded-md text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-neutral-700 mb-1">
                        Enlace (GitHub, Web o Drive)
                      </label>
                      <input
                        type="url"
                        value={proyFormData.enlace}
                        onChange={(e) =>
                          setProyFormData({
                            ...proyFormData,
                            enlace: e.target.value,
                          })
                        }
                        className="w-full h-10 px-3 border rounded-md text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-neutral-700 mb-1">
                        Descripción Técnica
                      </label>
                      <textarea
                        required
                        value={proyFormData.descripcion}
                        onChange={(e) =>
                          setProyFormData({
                            ...proyFormData,
                            descripcion: e.target.value,
                          })
                        }
                        className="w-full p-3 border rounded-md h-20 resize-none text-sm"
                      />
                    </div>
                  </>
                )}

                {/* Campos Patrocinadores */}
                {moduloModal === "pat" && (
                  <>
                    <div>
                      <label className="block text-xs font-bold text-neutral-700 mb-1">
                        Nombre de la Entidad / Patrocinador
                      </label>
                      <input
                        required
                        type="text"
                        value={patFormData.nombre}
                        onChange={(e) =>
                          setPatFormData({
                            ...patFormData,
                            nombre: e.target.value,
                          })
                        }
                        className="w-full h-10 px-3 border rounded-md text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-neutral-700 mb-1">
                        Enlace a su sitio web
                      </label>
                      <input
                        type="url"
                        value={patFormData.enlace}
                        onChange={(e) =>
                          setPatFormData({
                            ...patFormData,
                            enlace: e.target.value,
                          })
                        }
                        className="w-full h-10 px-3 border rounded-md text-sm"
                      />
                    </div>
                    <div className="flex gap-4">
                      <div className="flex-1">
                        <label className="block text-xs font-bold text-neutral-700 mb-1">
                          Nivel de Alianza
                        </label>
                        <select
                          value={patFormData.nivel}
                          onChange={(e) =>
                            setPatFormData({
                              ...patFormData,
                              nivel: e.target.value,
                            })
                          }
                          className="w-full h-10 px-3 border rounded-md text-sm"
                        >
                          <option value="Oro">Patrocinador Oro</option>
                          <option value="Plata">Patrocinador Plata</option>
                          <option value="Bronce">Patrocinador Bronce</option>
                          <option value="Aliado">
                            Aliado Académico / Institucional
                          </option>
                        </select>
                      </div>
                      <div className="flex-1">
                        <label className="block text-xs font-bold text-neutral-700 mb-1">
                          Visibilidad
                        </label>
                        <select
                          value={patFormData.activo ? "true" : "false"}
                          onChange={(e) =>
                            setPatFormData({
                              ...patFormData,
                              activo: e.target.value === "true",
                            })
                          }
                          className="w-full h-10 px-3 border rounded-md text-sm"
                        >
                          <option value="true">Activo</option>
                          <option value="false">Oculto</option>
                        </select>
                      </div>
                    </div>
                  </>
                )}

                {/* Upload Universal */}
                <div>
                  <label className="block text-xs font-bold text-neutral-700 mb-1">
                    {moduloModal === "pat" ? "Logo" : "Imagen"}{" "}
                    {modalMode.startsWith("editar_") && "(Opcional)"}
                  </label>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleImageSelection}
                    className="w-full text-xs"
                  />
                </div>

                <div className="flex justify-end gap-3 mt-6">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-4 py-2 text-sm font-medium text-neutral-600 bg-neutral-100 rounded-md cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-4 py-2 text-sm font-medium text-white bg-gradient-to-r from-[#5f2167] to-[#98002e] rounded-md cursor-pointer"
                  >
                    {isSubmitting ? "Guardando..." : "Guardar"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
