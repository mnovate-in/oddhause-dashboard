import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient, getSupabaseAdminClient, isSupabaseConfigured } from '@/lib/supabase';

export async function POST(req: NextRequest) {
  try {
    if (!isSupabaseConfigured()) {
      return NextResponse.json(
        { error: 'Authentication service is not configured.' },
        { status: 503 }
      );
    }

    const { email, currentPassword, newPassword } = await req.json();

    if (!email || !currentPassword) {
      return NextResponse.json(
        { error: 'Email and current password are required.' },
        { status: 400 }
      );
    }

    if (!newPassword || newPassword.length < 8) {
      return NextResponse.json(
        { error: 'New password must be at least 8 characters long.' },
        { status: 400 }
      );
    }

    const hasLetter = /[a-zA-Z]/.test(newPassword);
    const hasNumber = /[0-9]/.test(newPassword);
    if (!hasLetter || !hasNumber) {
      return NextResponse.json(
        { error: 'Password must contain both letters and numbers for enterprise security.' },
        { status: 400 }
      );
    }

    const normalizedEmail = email.trim().toLowerCase();
    const supabase = getSupabaseClient();

    const { data: authData, error: reauthError } = await supabase.auth.signInWithPassword({
      email: normalizedEmail,
      password: currentPassword,
    });

    if (reauthError || !authData.user) {
      return NextResponse.json(
        { error: 'Current password verification failed. Please check your current password.' },
        { status: 401 }
      );
    }

    const adminClient = getSupabaseAdminClient();
    const { error: updateError } = await adminClient.auth.admin.updateUserById(
      authData.user.id,
      { password: newPassword }
    );

    if (updateError) {
      return NextResponse.json({ error: updateError.message }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      message: 'Your password has been successfully updated.',
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || 'Failed to update password.' },
      { status: 500 }
    );
  }
}
