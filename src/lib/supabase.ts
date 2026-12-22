import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'Faltan variables de entorno de Supabase. Define VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY en tu .env'
  );
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

/**
 * Usuario por defecto para operaciones cuando no hay auth configurado.
 * En producción, este valor vendrá de supabase.auth.getUser().
 */
export const DEFAULT_USER_ID = '00000000-0000-0000-0000-000000000000';

/**
 * Obtiene el usuario autenticado actual, o el usuario por defecto si no hay sesión.
 */
export async function getCurrentUserId(): Promise<string> {
  const { data } = await supabase.auth.getUser();
  return data.user?.id ?? DEFAULT_USER_ID;
}
