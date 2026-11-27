import { createClient, SupabaseClient, User } from "npm:@supabase/supabase-js@2";

export interface AuthContext {
  supabase: SupabaseClient;
  user: User;
}

export async function requireAuthenticatedUser(req: Request): Promise<AuthContext> {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader) {
    throw new AuthError("Cabeçalho Authorization ausente. Faça login novamente.");
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY");

  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error("Variáveis SUPABASE_URL ou SUPABASE_ANON_KEY não configuradas no ambiente.");
  }

  const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: authHeader } },
  });

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    throw new AuthError("Sessão inválida ou expirada. Faça login novamente.");
  }

  return { supabase, user };
}

export class AuthError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AuthError";
  }
}