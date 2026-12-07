import { NextRequest } from 'next/server';
import { getSupabaseAdminClient, isSupabaseConfigured } from '@/lib/supabase';

export interface VerifiedAdmin {
  id: string;
  email: string;
  role: string;
}

/**
 * Verifies the caller's Supabase Bearer token and confirms their profile has ADMIN or SUPER_ADMIN role.
 */
export async function requireAdminUser(req: NextRequest): Promise<{
  admin: VerifiedAdmin | null;
  error: string | null;
  status: number;
}> {
  if (!isSupabaseConfigured()) {
    return {
      admin: null,
      error: 'Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, and SUPABASE_SERVICE_ROLE_KEY.',
      status: 503,
    };
  }

  const authHeader = req.headers.get('authorization') || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

  if (!token) {
    return {
      admin: null,
      error: 'Unauthorized: Missing Bearer token.',
      status: 401,
    };
  }

  const adminClient = getSupabaseAdminClient();
  const { data: userData, error: authError } = await adminClient.auth.getUser(token);

  if (authError || !userData?.user) {
    return {
      admin: null,
      error: 'Unauthorized: Invalid or expired session token.',
      status: 401,
    };
  }

  const email = userData.user.email?.toLowerCase() || '';
  const { data: profile, error: profileError } = await adminClient
    .from('profiles')
    .select('id, email, role, status')
    .eq('id', userData.user.id)
    .maybeSingle();

  const resolvedProfile =
    profile ||
    (
      await adminClient
        .from('profiles')
        .select('id, email, role, status')
        .eq('email', email)
        .maybeSingle()
    ).data;

  if (profileError || !resolvedProfile) {
    return {
      admin: null,
      error: 'Access Denied: User profile not found.',
      status: 403,
    };
  }

  if (resolvedProfile.status === 'Deactivated') {
    return {
      admin: null,
      error: 'Access Denied: Account is deactivated.',
      status: 403,
    };
  }

  if (resolvedProfile.role !== 'ADMIN' && resolvedProfile.role !== 'SUPER_ADMIN') {
    return {
      admin: null,
      error: 'Access Denied: Super Admin authorization required.',
      status: 403,
    };
  }

  return {
    admin: {
      id: userData.user.id,
      email,
      role: resolvedProfile.role,
    },
    error: null,
    status: 200,
  };
}
