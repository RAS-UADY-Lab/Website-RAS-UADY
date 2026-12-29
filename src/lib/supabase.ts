import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

/** Identificador estable de esta organización en `public.organizaciones`. */
export const ORG_ID = process.env.NEXT_PUBLIC_ORG_ID || "ras";

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
