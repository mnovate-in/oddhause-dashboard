import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdminClient } from '@/lib/supabase';
import { requireAdminUser } from '@/lib/auth-server';

export async function POST(req: NextRequest) {
  const auth = await requireAdminUser(req);
  if (auth.error) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const { email, temporaryPassword, sendResetEmail } = await req.json();

    if (!email || typeof email !== 'string') {
      return NextResponse.json({ error: 'Target user email is required.' }, { status: 400 });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const adminClient = getSupabaseAdminClient();

    if (temporaryPassword) {
      if (typeof temporaryPassword !== 'string' || temporaryPassword.length < 8) {
        return NextResponse.json(
          { error: 'Temporary password must be at least 8 characters long.' },
          { status: 400 }
        );
      }

      const { data: users, error: listError } = await adminClient.auth.admin.listUsers();
      if (listError) {
        return NextResponse.json({ error: listError.message }, { status: 500 });
      }

      const targetUser = users.users.find((u) => u.email?.toLowerCase() === normalizedEmail);
      if (!targetUser) {
        return NextResponse.json({ error: 'User not found in authentication registry.' }, { status: 404 });
      }

      const { error: updateError } = await adminClient.auth.admin.updateUserById(targetUser.id, {
        password: temporaryPassword,
        user_metadata: { requiresPasswordChange: true },
      });

      if (updateError) {
        return NextResponse.json({ error: updateError.message }, { status: 400 });
      }

      return NextResponse.json({
        success: true,
        message: `Temporary password assigned for ${normalizedEmail}. User must update it on next login.`,
      });
    }

    if (sendResetEmail) {
      const origin = process.env.NEXT_PUBLIC_SITE_URL || req.nextUrl.origin;
      const { error } = await adminClient.auth.resetPasswordForEmail(normalizedEmail, {
        redirectTo: `${origin}/login?reset=true`,
      });

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }

      return NextResponse.json({
        success: true,
        message: `Password reset instructions dispatched to ${normalizedEmail}.`,
      });
    }

    return NextResponse.json(
      { error: 'Specify either a temporaryPassword or sendResetEmail: true.' },
      { status: 400 }
    );
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || 'Failed to process admin password reset.' },
      { status: 500 }
    );
  }
}
