import { z } from 'zod';
import type { PaymentMethod, SalesChannel } from '@/types/domain';

export const MAX_IMPORT_FILE_BYTES = 5 * 1024 * 1024; // 5MB
export const MAX_IMPORT_ROWS = 2000;

const FORMULA_INJECTION_REGEX = /^[=+\-@\t\r]/;
const HTML_TAG_REGEX = /<[^>]*>/g;

/**
 * Neutralizes CSV formula payloads and strips potential HTML/script injection.
 */
export function sanitizeImportedText(value: unknown): string {
  const str = String(value ?? '').trim().replace(HTML_TAG_REGEX, '');
  if (!str) return '';
  if (FORMULA_INJECTION_REGEX.test(str)) {
    throw new Error(`Teks mengandung awalan formula berbahaya (${str.slice(0, 12)})`);
  }
  return str;
}

export function isAllowedImportFilename(fileName: string): boolean {
  const lower = fileName.toLowerCase();
  return lower.endsWith('.csv') || lower.endsWith('.xlsx');
}

export const importedTransactionRowSchema = z.object({
  tanggal: z.string().min(8, 'Kolom tanggal tidak valid'),
  produk: z.string().min(1, 'Nama produk wajib diisi').max(120),
  qty: z.coerce.number().int().min(1, 'Qty minimal 1').max(500),
  harga: z.coerce.number().min(0, 'Harga tidak boleh negatif').max(100_000_000),
  metode_bayar: z.string().optional().default('qris'),
  channel: z.string().optional().default('dine_in'),
});

export function normalizePaymentMethod(raw: string): PaymentMethod {
  const lower = raw.trim().toLowerCase();
  if (lower.includes('tunai') || lower === 'cash') return 'tunai';
  if (lower.includes('transfer') || lower === 'bca' || lower === 'bank') return 'transfer';
  if (lower.includes('wallet') || lower === 'gopay' || lower === 'ovo' || lower === 'dana') {
    return 'ewallet';
  }
  return 'qris';
}

export function normalizeSalesChannel(raw: string): SalesChannel {
  const lower = raw.trim().toLowerCase().replace(/[\s-]/g, '_');
  if (lower.includes('gofood')) return 'gofood';
  if (lower.includes('grab')) return 'grabfood';
  if (lower.includes('shopee')) return 'shopeefood';
  if (lower.includes('whatsapp') || lower === 'wa') return 'whatsapp';
  if (lower.includes('take')) return 'takeaway';
  return 'dine_in';
}

export interface ValidatedImportRow {
  rowIndex: number;
  occurredAt: string;
  productName: string;
  qty: number;
  unitPrice: number;
  paymentMethod: PaymentMethod;
  channel: SalesChannel;
  dedupeKey: string;
}

export interface ImportValidationResult {
  validRows: ValidatedImportRow[];
  errors: Array<{ row: number; message: string }>;
  duplicateCount: number;
}

export function validateMappedImportRows(
  rows: Array<Record<string, unknown>>,
  existingDedupeKeys: Set<string>
): ImportValidationResult {
  if (rows.length > MAX_IMPORT_ROWS) {
    return {
      validRows: [],
      errors: [{ row: 0, message: `Maksimal ${MAX_IMPORT_ROWS} baris per unggahan.` }],
      duplicateCount: 0,
    };
  }

  const validRows: ValidatedImportRow[] = [];
  const errors: Array<{ row: number; message: string }> = [];
  const seenInFile = new Set<string>();
  let duplicateCount = 0;

  rows.forEach((rawRow, idx) => {
    const rowNumber = idx + 2; // 1-based + header row
    try {
      const sanitized = {
        tanggal: sanitizeImportedText(rawRow.tanggal),
        produk: sanitizeImportedText(rawRow.produk),
        qty: rawRow.qty,
        harga: rawRow.harga,
        metode_bayar: rawRow.metode_bayar ? sanitizeImportedText(rawRow.metode_bayar) : 'qris',
        channel: rawRow.channel ? sanitizeImportedText(rawRow.channel) : 'dine_in',
      };

      const parsed = importedTransactionRowSchema.safeParse(sanitized);
      if (!parsed.success) {
        const msg = parsed.error.issues[0]?.message ?? 'Format baris tidak valid';
        errors.push({ row: rowNumber, message: msg });
        return;
      }

      const parsedDate = new Date(parsed.data.tanggal);
      if (Number.isNaN(parsedDate.getTime())) {
        errors.push({
          row: rowNumber,
          message: `Tanggal "${parsed.data.tanggal}" tidak dikenali (gunakan YYYY-MM-DD HH:mm).`,
        });
        return;
      }

      const paymentMethod = normalizePaymentMethod(parsed.data.metode_bayar);
      const channel = normalizeSalesChannel(parsed.data.channel);
      const occurredIso = parsedDate.toISOString();
      const dedupeKey = `${occurredIso.slice(0, 16)}|${parsed.data.produk.toLowerCase()}|${parsed.data.qty}|${parsed.data.harga}|${channel}`;

      if (existingDedupeKeys.has(dedupeKey) || seenInFile.has(dedupeKey)) {
        duplicateCount += 1;
        return;
      }

      seenInFile.add(dedupeKey);
      validRows.push({
        rowIndex: rowNumber,
        occurredAt: occurredIso,
        productName: parsed.data.produk,
        qty: parsed.data.qty,
        unitPrice: parsed.data.harga,
        paymentMethod,
        channel,
        dedupeKey,
      });
    } catch (err) {
      errors.push({ row: rowNumber, message: (err as Error).message });
    }
  });

  return { validRows, errors, duplicateCount };
}
