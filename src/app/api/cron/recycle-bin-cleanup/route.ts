import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdminClient, isSupabaseConfigured } from '@/lib/supabase';

export async function GET(req: NextRequest) {
  return handleCleanup(req);
}

export async function POST(req: NextRequest) {
  return handleCleanup(req);
}

async function handleCleanup(req: NextRequest) {
  try {
    const cronSecret = process.env.CRON_SECRET;
    if (cronSecret) {
      const authHeader = req.headers.get('authorization');
      if (authHeader !== `Bearer ${cronSecret}`) {
        return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
      }
    }

    let purgedCount = 0;
    if (isSupabaseConfigured()) {
      const adminClient = getSupabaseAdminClient();
      const { data, error } = await adminClient.rpc('purge_expired_recycle_bin');
      if (error) {
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
      }
      purgedCount = typeof data === 'number' ? data : 0;
    }

    return NextResponse.json({
      success: true,
      message: 'ODDHAUSE OS Recycle Bin scheduled purge routine completed.',
      purgedCount,
      checkedAt: new Date().toISOString(),
      retentionPeriodDays: 10,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
