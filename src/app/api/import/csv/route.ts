import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { requireBusinessContext } from '@/lib/server/api-helpers';
import { appendAuditLog, persistStore, refreshBusinessRecommendations } from '@/lib/server/store';
import {
  isAllowedImportFilename,
  MAX_IMPORT_FILE_BYTES,
  validateMappedImportRows,
} from '@/lib/security/csv';
import { checkRateLimit } from '@/lib/security/rate-limit';
import type { Transaction } from '@/types/domain';

export async function POST(req: Request) {
  let body: {
    businessId?: string;
    fileName?: string;
    fileSizeBytes?: number;
    rows?: Array<Record<string, unknown>>;
  };

  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Payload impor tidak valid.' }, { status: 400 });
  }

  const businessId = String(body.businessId ?? '');
  const ctx = await requireBusinessContext(businessId, ['owner', 'admin']);
  if (ctx.error || !ctx.state || !ctx.user) return ctx.error!;

  const rl = checkRateLimit(`import:${ctx.user.id}`, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Batas unggah tercapai. Tunggu ${rl.retryAfterSec} detik.` },
      { status: 429 }
    );
  }

  const fileName = String(body.fileName ?? 'transaksi.csv');
  const fileSizeBytes = Number(body.fileSizeBytes ?? 0);

  if (!isAllowedImportFilename(fileName)) {
    return NextResponse.json(
      { error: 'Tipe berkas tidak didukung. Gunakan berkas .csv atau .xlsx.' },
      { status: 400 }
    );
  }
  if (fileSizeBytes > MAX_IMPORT_FILE_BYTES) {
    return NextResponse.json(
      { error: 'Ukuran berkas melebihi batas maksimal 5MB.' },
      { status: 400 }
    );
  }
  if (!Array.isArray(body.rows) || body.rows.length === 0) {
    return NextResponse.json(
      { error: 'Berkas kosong atau kolom belum dipetakan.' },
      { status: 400 }
    );
  }

  const existingTxs = ctx.state.transactions.filter((t) => t.businessId === businessId);
  const existingKeys = new Set<string>();
  for (const tx of existingTxs) {
    for (const item of tx.items) {
      existingKeys.add(
        `${tx.occurredAt.slice(0, 16)}|${item.productName.toLowerCase()}|${item.qty}|${item.unitPrice}|${tx.channel}`
      );
    }
  }

  const result = validateMappedImportRows(body.rows, existingKeys);
  if (result.validRows.length === 0 && result.errors.length > 0) {
    return NextResponse.json(
      {
        error: 'Semua baris gagal validasi keamanan atau format.',
        errors: result.errors.slice(0, 20),
        duplicateCount: result.duplicateCount,
      },
      { status: 400 }
    );
  }

  const products = ctx.state.products.filter((p) => p.businessId === businessId);
  const prodByName = new Map(products.map((p) => [p.name.toLowerCase(), p]));
  const now = new Date().toISOString();

  const newTxs: Transaction[] = [];
  for (const row of result.validRows) {
    let prod = prodByName.get(row.productName.toLowerCase());
    if (!prod) {
      // Auto-register missing menu item with safe default 40% HPP estimate so analytics remain complete
      prod = {
        id: crypto.randomUUID(),
        businessId,
        name: row.productName,
        category: 'Menu Impor',
        price: row.unitPrice,
        hpp: Math.round(row.unitPrice * 0.4),
        previousHpp: Math.round(row.unitPrice * 0.4),
        hppUpdatedAt: now,
        stockQty: 50,
        unit: 'porsi',
        active: true,
        createdAt: now,
        updatedAt: now,
      };
      ctx.state.products.push(prod);
      prodByName.set(prod.name.toLowerCase(), prod);
    }

    const txId = crypto.randomUUID();
    const subtotal = row.unitPrice * row.qty;
    const totalHpp = prod.hpp * row.qty;

    newTxs.push({
      id: txId,
      businessId,
      occurredAt: row.occurredAt,
      channel: row.channel,
      paymentMethod: row.paymentMethod,
      total: subtotal,
      totalHpp,
      customerKey: `imp-${row.rowIndex}`,
      isNewCustomer: false,
      source: 'csv_import',
      items: [
        {
          id: crypto.randomUUID(),
          transactionId: txId,
          productId: prod.id,
          productName: prod.name,
          qty: row.qty,
          unitPrice: row.unitPrice,
          unitHpp: prod.hpp,
          subtotal,
        },
      ],
      createdAt: now,
    });
  }

  ctx.state.transactions.unshift(...newTxs);
  const job = {
    id: crypto.randomUUID(),
    businessId,
    fileName,
    totalRows: body.rows.length,
    importedRows: newTxs.length,
    skippedDuplicates: result.duplicateCount,
    errorCount: result.errors.length,
    status: 'selesai' as const,
    createdAt: now,
  };
  ctx.state.importJobs.unshift(job);
  refreshBusinessRecommendations(ctx.state, businessId);
  appendAuditLog(
    ctx.state,
    ctx.user.id,
    'CSV_IMPORT',
    `Impor ${newTxs.length} transaksi dari ${fileName} (duplikat: ${result.duplicateCount}, error: ${result.errors.length})`,
    businessId
  );
  persistStore(ctx.state);

  return NextResponse.json({
    job,
    importedCount: newTxs.length,
    duplicateCount: result.duplicateCount,
    errors: result.errors.slice(0, 20),
  });
}
