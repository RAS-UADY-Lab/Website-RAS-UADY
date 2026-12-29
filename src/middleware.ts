//src/middleware.ts
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { ORG_ID } from "@/lib/supabase";

export async function middleware(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const correoActual = user?.email?.toLowerCase() ?? "";
  let esAdministrador = false;

  if (correoActual !== "") {
    const { data: adminRows } = await supabase
      .from("admins")
      .select("organizacion_id, es_super_admin")
      .eq("email", correoActual);

    esAdministrador = Boolean(
      adminRows?.some(
        (row) => row.es_super_admin === true || row.organizacion_id === ORG_ID,
      ),
    );
  }

  /**
   * Las redirecciones conservan las cookies de sesión refrescadas durante
   * esta solicitud para evitar invalidar el token vigente.
   */
  const redirigir = (ruta: string) => {
    const respuesta = NextResponse.redirect(new URL(ruta, request.url));
    supabaseResponse.cookies
      .getAll()
      .forEach((cookie) => respuesta.cookies.set(cookie));
    return respuesta;
  };

  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/admin")) {
    if (!user) return redirigir("/login");
    if (!esAdministrador) return redirigir("/login?error=unauthorized");
  }

  if (pathname.startsWith("/login") && user && esAdministrador) {
    return redirigir("/admin");
  }

  return supabaseResponse;
}

export const config = {
  matcher: ["/admin/:path*", "/login"],
};
