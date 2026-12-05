import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import type {
  AdSpend,
  AiChatMessage,
  AuditLog,
  Business,
  BusinessMember,
  ImportJob,
  MemberRole,
  PlanTier,
  Product,
  Recommendation,
  Transaction,
  UserProfile,
  WeeklyDigest,
} from '@/types/domain';
import {
  buildDemoAdSpends,
  buildDemoBusinesses,
  buildDemoInitialChat,
  buildDemoMembers,
  buildDemoProducts,
  buildDemoRoleProfiles,
  buildDemoTransactions,
  buildDemoWeeklyDigest,
  DEMO_BUSINESS_ID,
  DEMO_FREE_BUSINESS_ID,
  DEMO_SECOND_BUSINESS_ID,
  DEMO_USER_ID,
} from '@/lib/seed/demo-data';
import { computeAnalyticsSnapshot, generateDeterministicRecommendations } from '@/lib/analytics/engine';
import { hashPassword } from '@/lib/server/auth';

export interface StoredUser extends UserProfile {
  passwordHash: string;
}

export interface LocalDatabaseState {
  users: StoredUser[];
  businesses: Business[];
  members: BusinessMember[];
  products: Product[];
  transactions: Transaction[];
  adSpends: AdSpend[];
  recommendations: Recommendation[];
  weeklyDigests: WeeklyDigest[];
  chatMessages: AiChatMessage[];
  importJobs: ImportJob[];
  auditLogs: AuditLog[];
}

const DATA_DIR = path.join(process.cwd(), '.data');
const STORE_PATH = path.join(DATA_DIR, 'store.json');

let memoryStore: LocalDatabaseState | null = null;

function createInitialSeededState(): LocalDatabaseState {
  const demoUsers: StoredUser[] = buildDemoRoleProfiles().map((profile) => ({
    ...profile,
    passwordHash: hashPassword('KopiSenja2026!'),
  }));

  const businesses = buildDemoBusinesses();
  const members = buildDemoMembers();

  const products1 = buildDemoProducts(DEMO_BUSINESS_ID);
  const products2 = buildDemoProducts(DEMO_SECOND_BUSINESS_ID);
  const products3 = buildDemoProducts(DEMO_FREE_BUSINESS_ID);

  const tx1 = buildDemoTransactions(DEMO_BUSINESS_ID, products1, new Date('2026-12-05T12:00:00+07:00'), 90);
  const tx2 = buildDemoTransactions(DEMO_SECOND_BUSINESS_ID, products2, new Date('2026-12-05T12:00:00+07:00'), 45);
  const tx3 = buildDemoTransactions(DEMO_FREE_BUSINESS_ID, products3, new Date('2026-12-05T12:00:00+07:00'), 30);

  const ads1 = buildDemoAdSpends(DEMO_BUSINESS_ID);
  const ads2 = buildDemoAdSpends(DEMO_SECOND_BUSINESS_ID);

  const snap1 = computeAnalyticsSnapshot({
    business: businesses[0]!,
    products: products1,
    transactions: tx1,
    adSpends: ads1,
  });
  const recs1 = generateDeterministicRecommendations(businesses[0]!, products1, tx1, ads1, snap1);

  const snap2 = computeAnalyticsSnapshot({
    business: businesses[1]!,
    products: products2,
    transactions: tx2,
    adSpends: ads2,
  });
  const recs2 = generateDeterministicRecommendations(businesses[1]!, products2, tx2, ads2, snap2);

  const snap3 = computeAnalyticsSnapshot({
    business: businesses[2]!,
    products: products3,
    transactions: tx3,
    adSpends: [],
  });
  const recs3 = generateDeterministicRecommendations(businesses[2]!, products3, tx3, [], snap3);

  return {
    users: demoUsers,
    businesses,
    members,
    products: [...products1, ...products2, ...products3],
    transactions: [...tx1, ...tx2, ...tx3],
    adSpends: [...ads1, ...ads2],
    recommendations: [...recs1, ...recs2, ...recs3],
    weeklyDigests: [
      buildDemoWeeklyDigest(DEMO_BUSINESS_ID),
      buildDemoWeeklyDigest(DEMO_SECOND_BUSINESS_ID),
    ],
    chatMessages: [
      ...buildDemoInitialChat(DEMO_BUSINESS_ID),
      ...buildDemoInitialChat(DEMO_SECOND_BUSINESS_ID),
    ],
    importJobs: [],
    auditLogs: [
      {
        id: crypto.randomUUID(),
        businessId: DEMO_BUSINESS_ID,
        userId: DEMO_USER_ID,
        action: 'SEED_INITIALIZED',
        details: 'Demo Kopi Kenangan Senja diinisialisasi dengan data transaksi 90 hari.',
        createdAt: new Date().toISOString(),
      },
    ],
  };
}

function ensureDemoRolesBackfilled(state: LocalDatabaseState): boolean {
  let changed = false;
  const demoProfiles = buildDemoRoleProfiles();
  for (const profile of demoProfiles) {
    if (!state.users.some((u) => u.email === profile.email)) {
      state.users.push({
        ...profile,
        passwordHash: hashPassword('KopiSenja2026!'),
      });
      changed = true;
    }
  }
  const demoBizList = buildDemoBusinesses();
  for (const biz of demoBizList) {
    if (!state.businesses.some((b) => b.id === biz.id)) {
      state.businesses.push(biz);
      seedBusinessWithDemoData(state, biz);
      changed = true;
    }
  }
  const demoMembers = buildDemoMembers();
  for (const mem of demoMembers) {
    const existing = state.members.find(
      (m) => m.businessId === mem.businessId && m.email === mem.email
    );
    if (!existing) {
      state.members.push(mem);
      changed = true;
    } else if (!existing.userId && mem.userId) {
      existing.userId = mem.userId;
      changed = true;
    }
  }
  return changed;
}

export function readStore(): LocalDatabaseState {
  if (memoryStore) return memoryStore;
  try {
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, 'utf8');
      memoryStore = JSON.parse(raw) as LocalDatabaseState;
      if (ensureDemoRolesBackfilled(memoryStore)) {
        persistStore(memoryStore);
      }
      return memoryStore;
    }
  } catch {
    // Re-seed if file is corrupted
  }
  memoryStore = createInitialSeededState();
  persistStore(memoryStore);
  return memoryStore;
}

export function persistStore(state: LocalDatabaseState): void {
  memoryStore = state;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(STORE_PATH, JSON.stringify(state), 'utf8');
  } catch {
    // Keep memory store functional even on read-only FS
  }
}

export function resetStoreForTests(): LocalDatabaseState {
  memoryStore = createInitialSeededState();
  persistStore(memoryStore);
  return memoryStore;
}

/**
 * Multi-tenant authorization check (mirrors Supabase RLS policies).
 */
export function getUserBusinessRole(
  state: LocalDatabaseState,
  userId: string,
  businessId: string
): MemberRole | null {
  const biz = state.businesses.find((b) => b.id === businessId);
  if (!biz) return null;
  if (biz.ownerId === userId) return 'owner';
  const member = state.members.find(
    (m) => m.businessId === businessId && m.userId === userId && m.status === 'aktif'
  );
  return member?.role ?? null;
}

export function listUserBusinesses(state: LocalDatabaseState, userId: string): Business[] {
  return state.businesses.filter((b) => getUserBusinessRole(state, userId, b.id) !== null);
}

export function appendAuditLog(
  state: LocalDatabaseState,
  userId: string,
  action: string,
  details: string,
  businessId?: string
) {
  state.auditLogs.unshift({
    id: crypto.randomUUID(),
    businessId,
    userId,
    action,
    details,
    createdAt: new Date().toISOString(),
  });
  if (state.auditLogs.length > 500) {
    state.auditLogs.length = 500;
  }
}

export function seedBusinessWithDemoData(
  state: LocalDatabaseState,
  business: Business
): void {
  const demoProducts = buildDemoProducts(business.id);
  const demoTxs = buildDemoTransactions(business.id, demoProducts, new Date(), 60);
  const demoAds = buildDemoAdSpends(business.id);
  const snap = computeAnalyticsSnapshot({
    business,
    products: demoProducts,
    transactions: demoTxs,
    adSpends: demoAds,
  });
  const recs = generateDeterministicRecommendations(business, demoProducts, demoTxs, demoAds, snap);

  state.products.push(...demoProducts);
  state.transactions.push(...demoTxs);
  state.adSpends.push(...demoAds);
  state.recommendations.push(...recs);
  state.weeklyDigests.push(buildDemoWeeklyDigest(business.id));
  state.chatMessages.push(...buildDemoInitialChat(business.id));
}

export function refreshBusinessRecommendations(
  state: LocalDatabaseState,
  businessId: string
): Recommendation[] {
  const biz = state.businesses.find((b) => b.id === businessId);
  if (!biz) return [];
  const products = state.products.filter((p) => p.businessId === businessId && p.active);
  const transactions = state.transactions.filter((t) => t.businessId === businessId);
  const adSpends = state.adSpends.filter((a) => a.businessId === businessId);

  const snapshot = computeAnalyticsSnapshot({
    business: biz,
    products,
    transactions,
    adSpends,
  });
  const generated = generateDeterministicRecommendations(biz, products, transactions, adSpends, snapshot);
  const existing = state.recommendations.filter((r) => r.businessId === businessId);
  const existingMap = new Map(existing.map((r) => [r.id, r]));

  for (const gen of generated) {
    if (!existingMap.has(gen.id)) {
      state.recommendations.push(gen);
    }
  }
  return state.recommendations
    .filter((r) => r.businessId === businessId)
    .sort((a, b) => b.priorityScore - a.priorityScore);
}

export function updateBusinessPlan(
  state: LocalDatabaseState,
  businessId: string,
  plan: PlanTier
): Business | null {
  const biz = state.businesses.find((b) => b.id === businessId);
  if (!biz) return null;
  biz.plan = plan;
  biz.updatedAt = new Date().toISOString();
  return biz;
}
