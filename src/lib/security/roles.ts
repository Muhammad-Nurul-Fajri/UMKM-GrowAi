import type { MemberRole } from '@/types/domain';

export interface RoleCapabilities {
  roleKey: MemberRole | 'platform_admin';
  label: string;
  shortLabel: string;
  badgeVariant: 'success' | 'info' | 'warning' | 'muted';
  summary: string;
  canViewFinancialMargins: boolean;
  canManageProductsHpp: boolean;
  canImportCsv: boolean;
  canApplyRecommendations: boolean;
  canSimulateImpact: boolean;
  canManageTeam: boolean;
  canInviteAdmin: boolean;
  canEditStoreIdentity: boolean;
  canManageOperationalHours: boolean;
  canManageBilling: boolean;
  canCreateOutlet: boolean;
  canExportDeleteBusiness: boolean;
  canViewPlatformAdmin: boolean;
}

export function getRoleCapabilities(
  businessRole: MemberRole | null,
  appRole?: 'user' | 'platform_admin'
): RoleCapabilities {
  if (businessRole === 'kasir') {
    return {
      roleKey: 'kasir',
      label: 'Kasir Gerai',
      shortLabel: 'KASIR',
      badgeVariant: 'warning',
      summary:
        'Fokus operasional kasir: catat penjualan cepat, rekonsiliasi laci shift, tutup hari, promo counter, & Tanya AI shift.',
      canViewFinancialMargins: false,
      canManageProductsHpp: false,
      canImportCsv: false,
      canApplyRecommendations: false,
      canSimulateImpact: false,
      canManageTeam: false,
      canInviteAdmin: false,
      canEditStoreIdentity: false,
      canManageOperationalHours: false,
      canManageBilling: false,
      canCreateOutlet: false,
      canExportDeleteBusiness: false,
      canViewPlatformAdmin: false,
    };
  }

  if (businessRole === 'admin') {
    return {
      roleKey: 'admin',
      label: 'Admin Gerai',
      shortLabel: 'ADMIN GERAI',
      badgeVariant: 'info',
      summary:
        'Kelola operasional gerai: atur menu & HPP, jam buka-tutup, impor CSV, rekrut kasir, analisis margin, & terapkan rekomendasi AI.',
      canViewFinancialMargins: true,
      canManageProductsHpp: true,
      canImportCsv: true,
      canApplyRecommendations: true,
      canSimulateImpact: true,
      canManageTeam: true,
      canInviteAdmin: false,
      canEditStoreIdentity: false,
      canManageOperationalHours: true,
      canManageBilling: false,
      canCreateOutlet: false,
      canExportDeleteBusiness: false,
      canViewPlatformAdmin: false,
    };
  }

  const isPlatformAdmin = appRole === 'platform_admin';
  return {
    roleKey: isPlatformAdmin ? 'platform_admin' : 'owner',
    label: isPlatformAdmin ? 'Pemilik & Admin Platform' : 'Pemilik Usaha (Owner)',
    shortLabel: isPlatformAdmin ? 'OWNER • ADMIN' : 'PEMILIK',
    badgeVariant: 'success',
    summary: isPlatformAdmin
      ? 'Akses penuh pemilik usaha, multi-outlet, billing, tim admin/kasir, plus panel pengawasan metrik platform global.'
      : 'Kontrol penuh usaha: keuangan, strategi AI, manajemen tim admin & kasir, multi-outlet, paket, & privasi UU PDP.',
    canViewFinancialMargins: true,
    canManageProductsHpp: true,
    canImportCsv: true,
    canApplyRecommendations: true,
    canSimulateImpact: true,
    canManageTeam: true,
    canInviteAdmin: true,
    canEditStoreIdentity: true,
    canManageOperationalHours: true,
    canManageBilling: true,
    canCreateOutlet: true,
    canExportDeleteBusiness: true,
    canViewPlatformAdmin: isPlatformAdmin,
  };
}
