import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as
  | string
  | undefined;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

if (!isSupabaseConfigured) {
  console.error(
    "VITE_SUPABASE_URL ou VITE_SUPABASE_ANON_KEY não configurados em .env.local"
  );
}

export const supabase = createClient(
  supabaseUrl || "https://placeholder-nao-configurado.supabase.co",
  supabaseAnonKey || "chave-nao-configurada",
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
    },
  }
);