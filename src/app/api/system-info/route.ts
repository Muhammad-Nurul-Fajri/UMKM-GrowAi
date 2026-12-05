import { NextResponse } from 'next/server';
import { PLAN_CATALOG } from '@/lib/security/plans';
import { MAX_IMPORT_FILE_BYTES, MAX_IMPORT_ROWS } from '@/lib/security/csv';
import { isSupabaseServerConfigured } from '@/lib/supabase/server';

export async function GET() {
  const supabaseMode = isSupabaseServerConfigured();
  const llmConfigured = Boolean(process.env.GEMINI_API_KEY || process.env.OPENAI_API_KEY);

  return NextResponse.json({
    appName: 'UMKM Growth AI',
    tagline: 'Dari data transaksi menjadi keputusan bisnis.',
    version: '1.0.0',
    status: 'operational',
    checkedAt: new Date().toISOString(),
    runtime: {
      storageBackend: supabaseMode ? 'Supabase PostgreSQL (RLS)' : 'Local Persistent Store',
      aiAdvisorMode: llmConfigured ? 'LLM Terverifikasi + Fallback Aturan' : 'Mesin Aturan Deterministik (Bahasa Indonesia)',
      pwaOfflineSync: true,
      supportedLocales: ['id', 'en (scaffold)'],
    },
    limits: {
      maxImportFileMb: MAX_IMPORT_FILE_BYTES / (1024 * 1024),
      maxImportRows: MAX_IMPORT_ROWS,
      minTransactionsForAi: 10,
      defaultLowMarginThresholdPct: 30,
      hppAlertThresholdPct: 10,
    },
    security: {
      rowLevelSecurityTables: 13,
      passwordHashing: 'scrypt + 16-byte random salt',
      sessionCookies: 'HttpOnly, SameSite=Lax, HMAC-SHA256',
      csvSanitization: 'Anti formula-injection (=, +, -, @) & validasi Zod',
      compliance: 'UU PDP Indonesia No. 27 Tahun 2022',
    },
    plans: Object.values(PLAN_CATALOG).map((p) => ({
      id: p.id,
      name: p.name,
      priceLabel: p.priceLabel,
      tagline: p.tagline,
      bullets: p.bullets,
    })),
  });
}
