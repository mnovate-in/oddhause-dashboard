import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient, getSupabaseAdminClient, isSupabaseConfigured } from '@/lib/supabase';

export async function POST(req: NextRequest) {
  try {
    if (!isSupabaseConfigured()) {
      return NextResponse.json(
        { error: 'Authentication service is not configured. Please set Supabase environment variables.' },
        { status: 503 }
      );
    }

    const body = await req.json();
    const { email, password } = body;

    if (!email || !password) {
      return NextResponse.json(
        { error: 'Email and password are required.' },
        { status: 400 }
      );
    }

    const normalizedEmail = email.trim().toLowerCase();
    const supabase = getSupabaseClient();
    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email: normalizedEmail,
      password,
    });

    if (authError || !authData.user || !authData.session) {
      return NextResponse.json(
        { error: authError?.message || 'Invalid email or password.' },
        { status: 401 }
      );
    }

    const adminClient = getSupabaseAdminClient();
    const { data: profileById, error: byIdError } = await adminClient
      .from('profiles')
      .select('*')
      .eq('id', authData.user.id)
      .maybeSingle();

    const { data: profileByEmail, error: byEmailError } = !profileById
      ? await adminClient
          .from('profiles')
          .select('*')
          .ilike('email', normalizedEmail)
          .maybeSingle()
      : { data: null, error: null };

    // Fallback to the authenticated user's own session client if adminClient key fails
    const { data: profileViaUser } =
      !profileById && !profileByEmail
        ? await supabase
            .from('profiles')
            .select('*')
            .eq('id', authData.user.id)
            .maybeSingle()
        : { data: null };

    let profile = profileById || profileByEmail || profileViaUser;

    // Auto-provision profile if user exists in Supabase Auth but has no profile row yet
    if (!profile) {
      const fallbackName =
        authData.user.user_metadata?.full_name || normalizedEmail.split('@')[0];
      const fallbackRole = authData.user.user_metadata?.role || 'EMPLOYEE';
      const newProfilePayload = {
        id: authData.user.id,
        email: normalizedEmail,
        full_name: fallbackName,
        role: fallbackRole,
        title: 'Team Member',
        status: 'Active',
      };

      const { data: createdByAdmin } = await adminClient
        .from('profiles')
        .upsert(newProfilePayload, { onConflict: 'email' })
        .select('*')
        .maybeSingle();

      if (createdByAdmin) {
        profile = createdByAdmin;
      } else {
        const { data: createdByUser, error: userCreateErr } = await supabase
          .from('profiles')
          .upsert(newProfilePayload, { onConflict: 'email' })
          .select('*')
          .maybeSingle();

        if (createdByUser) {
          profile = createdByUser;
        } else {
          const dbErr = userCreateErr?.message || byIdError?.message || byEmailError?.message;
          return NextResponse.json(
            {
              error: dbErr
                ? `Profile lookup failed: ${dbErr}`
                : 'Account profile not found. Please contact your Super Admin.',
            },
            { status: 403 }
          );
        }
      }
    }

    if (profile.status === 'Deactivated') {
      return NextResponse.json(
        { error: 'Your account has been deactivated. Please contact Super Admin.' },
        { status: 403 }
      );
    }

    const userName = profile.full_name || authData.user.user_metadata?.full_name || normalizedEmail.split('@')[0];

    return NextResponse.json({
      success: true,
      session: authData.session,
      user: {
        id: authData.user.id,
        email: normalizedEmail,
        name: userName,
        role: profile.role,
        title: profile.title || 'Team Member',
        status: profile.status,
        avatar: userName.substring(0, 1).toUpperCase(),
      },
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || 'An unexpected error occurred during authentication.' },
      { status: 500 }
    );
  }
}
