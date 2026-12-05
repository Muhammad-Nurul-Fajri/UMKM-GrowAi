import { expect, test } from '@playwright/test';

test.describe('UMKM Growth AI End-to-End Flow', () => {
  test('signup -> onboarding -> import CSV -> dashboard -> apply recommendation & server plan check', async ({
    page,
    request,
  }) => {
    const uniqueEmail = `pemilik-${Date.now()}@kopites.id`;

    // 1. Register new user
    await page.goto('/auth?mode=register');
    await page.fill('input[name="fullName"]', 'Mbak Sari');
    await page.fill('input[name="email"]', uniqueEmail);
    await page.fill('input[name="password"]', 'SariKopi2026');
    await page.click('button[type="submit"]');

    // 2. Complete 3-step onboarding wizard with demo data
    await page.waitForURL('**/onboarding');
    await page.fill('#bizName', 'Warung Kopi Sari');
    await page.getByRole('button', { name: /Lanjut/i }).click();

    await page.fill('#bizCity', 'Yogyakarta');
    await page.getByRole('button', { name: /Lanjut/i }).click();

    await page.getByRole('button', { name: /Buka Dashboard/i }).click();
    await page.waitForURL('**/ringkasan');

    // 3. Verify populated dashboard & no horizontal overflow at 390px
    await expect(page.getByRole('heading', { name: 'Warung Kopi Sari' })).toBeVisible();
    await expect(page.locator('text=Kesehatan Bisnis Minggu Ini')).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    );
    expect(overflow).toBe(false);

    // 4. Verify Free plan server-side gating (cannot bypass via direct API call)
    const sessionRes = await page.evaluate(async () => {
      const s = await fetch('/api/auth/session');
      return s.json();
    });
    const bizId = sessionRes.businesses[0].id as string;

    const simBlocked = await page.evaluate(async (id) => {
      const res = await fetch('/api/recommendations/simulate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          businessId: id,
          recommendationId: 'any',
          priceChangePct: 5,
          discountPct: 10,
          durationDays: 14,
          expectedDailyUnits: 10,
        }),
      });
      return res.status;
    }, bizId);
    expect(simBlocked).toBe(403);

    // 5a. Attempt malicious CSV formula-injection upload -> must fail safely with clear message
    await page.goto('/input?tab=csv');
    const maliciousCsv = Buffer.from(
      'tanggal,produk,qty,harga,metode_bayar,channel\n2026-12-05 08:30,=CMD("calc"),1,15000,qris,dine_in\n'
    );
    await page.setInputFiles('input[type="file"]', {
      name: 'berbahaya.csv',
      mimeType: 'text/csv',
      buffer: maliciousCsv,
    });
    await page.click('button:has-text("Impor 1 Baris Sekarang")');
    await expect(page.locator('text=formula berbahaya')).toBeVisible();

    // 5b. Import valid CSV via Input page
    const csvBuffer = Buffer.from(
      'tanggal,produk,qty,harga,metode_bayar,channel\n2026-12-05 08:30,Kopi Tubruk Spesial,3,15000,qris,dine_in\n'
    );
    await page.setInputFiles('input[type="file"]', {
      name: 'penjualan-harian.csv',
      mimeType: 'text/csv',
      buffer: csvBuffer,
    });
    await page.click('button:has-text("Impor 1 Baris Sekarang")');
    await expect(page.locator('text=Berhasil: 1')).toBeVisible();

    // 6. Navigate back to dashboard and apply recommendation
    await page.goto('/ringkasan');
    const applyBtn = page.locator('button:has-text("Terapkan Rekomendasi Hari Ini")');
    await expect(applyBtn).toBeVisible();
    await applyBtn.click();
    await expect(page.locator('text=Sudah Diterapkan')).toBeVisible();

    // Also verify unauthenticated request is rejected
    const unauth = await request.get(`/api/analytics?businessId=${bizId}`);
    expect(unauth.status()).toBe(401);
  });

  test('responsive check across 360px and 1440px on public page and demo dashboard', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1, name: /keputusan bisnis/i })).toBeVisible();
    // Verify high-contrast brand logo & title in public header
    const logoImg = page.locator('header img[alt="Logo UMKM Grow AI"]');
    await expect(logoImg).toBeVisible();
    await expect(page.locator('header').locator('text=UMKM Grow AI')).toBeVisible();

    // Verify Hero carousel controls work
    await page.click('button[aria-label="Foto UMKM berikutnya"]');
    await expect(page.locator('text=Pencatatan Margin & Pengemasan Harian')).toBeVisible();

    // Verify 2 cards per row on mobile (390px) in #galeri-umkm
    const galleryBoxes = await page.locator('#galeri-umkm .grid > div').evaluateAll((els) =>
      els.slice(0, 2).map((el) => el.getBoundingClientRect().top)
    );
    expect(galleryBoxes.length).toBe(2);
    expect(Math.abs((galleryBoxes[0] ?? 0) - (galleryBoxes[1] ?? 999))).toBeLessThan(8);

    // Scroll through gallery & sections to trigger scroll animations and verify MSME images load
    await page.locator('#galeri-umkm').scrollIntoViewIfNeeded();
    await expect(page.locator('text=Mendampingi Pelaku Usaha Kuliner Naik Kelas')).toBeVisible();
    for (const img of await page.locator('#galeri-umkm img').all()) {
      await img.scrollIntoViewIfNeeded();
      await expect
        .poll(async () =>
          img.evaluate((el) => (el as HTMLImageElement).complete && (el as HTMLImageElement).naturalWidth > 0)
        )
        .toBe(true);
    }

    await page.locator('#cara-kerja').scrollIntoViewIfNeeded();
    await expect(page.locator('text=Bagaimana UMKM Growth AI Bekerja?')).toBeVisible();
    await page.locator('#spesifikasi').scrollIntoViewIfNeeded();
    await page.click('button:has-text("Rumus Analitik")');
    await expect(page.locator('text=(Harga - HPP) / Harga')).toBeVisible();
    await page.click('button:has-text("Keamanan & UU PDP")');
    await expect(page.locator('text=Kontrol Keamanan')).toBeVisible();

    await page.locator('#faq').scrollIntoViewIfNeeded();
    await page.click('button:has-text("Bagaimana jika internet di warung sedang lambat atau mati?")');
    await expect(page.locator('text=otomatis disinkronkan saat koneksi kembali')).toBeVisible();

    // Verify all 4 demo role cards on /auth
    await page.goto('/auth');
    await expect(page.locator('text=Akun Demo Semua Peran')).toBeVisible();
    await expect(page.locator('text=Owner + Admin Platform')).toBeVisible();
    await expect(page.locator('text=Admin Gerai')).toBeVisible();
    await expect(page.locator('text=Rina Barista')).toBeVisible();
    await expect(page.locator('text=Owner Paket Free')).toBeVisible();
    const authOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    );
    expect(authOverflow).toBe(false);

    // Test Kasir role login -> tailored shift view (no HPP tab, no billing, financial margins masked)
    await page.click('button:has-text("Masuk: Kasir")');
    await page.waitForURL('**/ringkasan');
    await expect(page.locator('text=MODE OPERASIONAL KASIR')).toBeVisible();
    await expect(page.locator('text=Transaksi Shift Terakhir')).toBeVisible();
    await page.goto('/input');
    await expect(page.locator('button:has-text("HPP & Iklan")')).toHaveCount(0);
    await page.goto('/analisis');
    await expect(page.locator('text=Analisis Keuangan Khusus Admin Gerai')).toBeVisible();
    await page.evaluate(() => fetch('/api/auth/logout', { method: 'POST' }));

    // Test Admin Gerai role -> sees HPP & Analisis, but no Paket Harga billing tab
    await page.goto('/auth');
    await page.click('button:has-text("Masuk: Admin")');
    await page.waitForURL('**/ringkasan');
    await expect(page.locator('header').locator('text=ADMIN GERAI')).toBeVisible();
    await page.goto('/profil');
    await expect(page.locator('button:has-text("Paket Harga")')).toHaveCount(0);
    await page.evaluate(() => fetch('/api/auth/logout', { method: 'POST' }));
    await page.goto('/');

    for (const width of [360, 430, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 800 });
      const hasOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth
      );
      expect(hasOverflow).toBe(false);
    }

    await page.setViewportSize({ width: 390, height: 844 });
    await page.click('button:has-text("Coba Demo: Kopi Kenangan Senja")');
    await page.waitForURL('**/ringkasan');
    await expect(page.getByRole('heading', { name: 'Kopi Kenangan Senja' })).toBeVisible();

    for (const width of [360, 430, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 800 });
      const hasOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth
      );
      expect(hasOverflow).toBe(false);
    }
  });
});
