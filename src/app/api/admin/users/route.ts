import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdminClient } from '@/lib/supabase';
import { requireAdminUser } from '@/lib/auth-server';

export async function GET(req: NextRequest) {
  const auth = await requireAdminUser(req);
  if (auth.error) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const adminClient = getSupabaseAdminClient();
    const { data: profiles, error } = await adminClient
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ users: profiles || [] });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to list users.' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const auth = await requireAdminUser(req);
  if (auth.error) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const { email, fullName, role, title, temporaryPassword } = await req.json();

    if (!email || !fullName) {
      return NextResponse.json({ error: 'Email and Full Name are required.' }, { status: 400 });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const adminClient = getSupabaseAdminClient();

    let authUserId: string | undefined;
    if (temporaryPassword) {
      if (typeof temporaryPassword !== 'string' || temporaryPassword.length < 8) {
        return NextResponse.json(
          { error: 'Temporary password must be at least 8 characters long.' },
          { status: 400 }
        );
      }

      const { data: newUser, error: authError } = await adminClient.auth.admin.createUser({
        email: normalizedEmail,
        password: temporaryPassword,
        email_confirm: true,
        user_metadata: { full_name: fullName, role: role || 'EMPLOYEE', requiresPasswordChange: true },
      });

      if (authError) {
        return NextResponse.json({ error: authError.message }, { status: 400 });
      }
      authUserId = newUser.user?.id;
    } else {
      const { data: invited, error: inviteError } = await adminClient.auth.admin.inviteUserByEmail(
        normalizedEmail,
        { data: { full_name: fullName, role: role || 'EMPLOYEE' } }
      );
      if (inviteError) {
        return NextResponse.json({ error: inviteError.message }, { status: 400 });
      }
      authUserId = invited.user?.id;
    }

    const { data: profile, error: profileError } = await adminClient
      .from('profiles')
      .upsert({
        id: authUserId,
        email: normalizedEmail,
        full_name: fullName,
        role: role || 'EMPLOYEE',
        title: title || 'Staff Member',
        status: temporaryPassword ? 'Active' : 'Invited',
      })
      .select()
      .single();

    if (profileError) {
      return NextResponse.json({ error: profileError.message }, { status: 400 });
    }

    return NextResponse.json({ success: true, user: profile });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to provision user.' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const auth = await requireAdminUser(req);
  if (auth.error) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const { userId, email, role, status, title } = await req.json();

    if (!userId && !email) {
      return NextResponse.json({ error: 'User identifier required.' }, { status: 400 });
    }

    const adminClient = getSupabaseAdminClient();
    const updates: Record<string, string> = {};
    if (role) updates.role = role;
    if (status) updates.status = status;
    if (title) updates.title = title;

    const query = adminClient.from('profiles').update(updates);
    if (userId) query.eq('id', userId);
    else if (email) query.eq('email', email.trim().toLowerCase());

    const { error } = await query;
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ success: true, message: 'User updated successfully.' });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to update user.' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const auth = await requireAdminUser(req);
  if (auth.error) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const userId = req.nextUrl.searchParams.get('userId');
    if (!userId) {
      return NextResponse.json({ error: 'userId is required.' }, { status: 400 });
    }

    if (userId === auth.admin?.id) {
      return NextResponse.json({ error: 'You cannot delete your own active Super Admin account.' }, { status: 400 });
    }

    const adminClient = getSupabaseAdminClient();
    await adminClient.from('profiles').delete().eq('id', userId);
    const { error: authDeleteErr } = await adminClient.auth.admin.deleteUser(userId);
    if (authDeleteErr && !authDeleteErr.message.toLowerCase().includes('not found')) {
      return NextResponse.json({ error: authDeleteErr.message }, { status: 400 });
    }

    return NextResponse.json({ success: true, message: 'User deleted successfully.' });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to delete user.' }, { status: 500 });
  }
}
