import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdminClient, isSupabaseConfigured } from '@/lib/supabase';

export async function PATCH(req: NextRequest) {
  try {
    if (!isSupabaseConfigured()) {
      return NextResponse.json(
        { error: 'Authentication service is not configured.' },
        { status: 503 }
      );
    }

    const authHeader = req.headers.get('authorization') || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

    if (!token) {
      return NextResponse.json({ error: 'Unauthorized: Missing session token.' }, { status: 401 });
    }

    const adminClient = getSupabaseAdminClient();
    const { data: userData, error: authError } = await adminClient.auth.getUser(token);

    if (authError || !userData?.user) {
      return NextResponse.json({ error: 'Unauthorized: Invalid session token.' }, { status: 401 });
    }

    const { fullName, title } = await req.json();
    const trimmedName = typeof fullName === 'string' ? fullName.trim() : '';
    const trimmedTitle = typeof title === 'string' ? title.trim() : '';

    if (!trimmedName) {
      return NextResponse.json({ error: 'Full name is required.' }, { status: 400 });
    }

    const updates: Record<string, string> = {
      full_name: trimmedName,
      updated_at: new Date().toISOString(),
    };
    if (trimmedTitle) {
      updates.title = trimmedTitle;
    }

    const { data: updatedProfile, error: profileError } = await adminClient
      .from('profiles')
      .update(updates)
      .eq('id', userData.user.id)
      .select('*')
      .single();

    if (profileError) {
      return NextResponse.json({ error: profileError.message }, { status: 400 });
    }

    await adminClient.auth.admin.updateUserById(userData.user.id, {
      user_metadata: {
        ...userData.user.user_metadata,
        full_name: trimmedName,
      },
    });

    return NextResponse.json({
      success: true,
      user: updatedProfile,
      message: 'Profile details updated successfully.',
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || 'Failed to update profile.' },
      { status: 500 }
    );
  }
}
