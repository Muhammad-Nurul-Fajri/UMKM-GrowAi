import { NextResponse } from 'next/server';

export async function GET() {
  const csvContent = [
    'tanggal,produk,qty,harga,metode_bayar,channel',
    '2026-12-04 08:15,Kopi Susu Gula Aren,2,22000,qris,dine_in',
    '2026-12-04 08:20,Croissant Butter,1,24000,qris,dine_in',
    '2026-12-04 16:40,Iced Americano,1,18000,tunai,takeaway',
    '2026-12-04 17:10,Matcha Latte,1,25000,ewallet,gofood',
  ].join('\n');

  return new NextResponse(csvContent, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="template-transaksi-umkm-growth-ai.csv"',
    },
  });
}
