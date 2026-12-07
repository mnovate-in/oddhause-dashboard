import { createClient, SupabaseClient } from '@supabase/supabase-js';

// Environment variables for Supabase
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

export const isSupabaseConfigured = (): boolean => {
  return Boolean(
    supabaseUrl && 
    supabaseAnonKey && 
    !supabaseUrl.includes('your-project') &&
    !supabaseAnonKey.includes('your-anon-key')
  );
};

let browserClient: SupabaseClient | null = null;

/**
 * Returns a singleton instance of the Supabase client for browser/client-side operations
 */
export const getSupabaseClient = (): SupabaseClient => {
  if (browserClient) return browserClient;

  if (!isSupabaseConfigured()) {
    // Return a dummy/safe client to prevent runtime crashes if env vars are missing during setup
    browserClient = createClient(
      supabaseUrl || 'https://placeholder.supabase.co',
      supabaseAnonKey || 'placeholder-anon-key',
      {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true,
        },
      }
    );
    return browserClient;
  }

  browserClient = createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  });

  return browserClient;
};

/**
 * Returns an admin Supabase client with service_role privileges for secure backend operations
 * (User management, system backups, elevated role assignment)
 */
export const getSupabaseAdminClient = (): SupabaseClient => {
  const keyToUse = supabaseServiceRoleKey || supabaseAnonKey;
  const urlToUse = supabaseUrl || 'https://placeholder.supabase.co';

  return createClient(urlToUse, keyToUse || 'placeholder-key', {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
};

export const supabase = getSupabaseClient();

