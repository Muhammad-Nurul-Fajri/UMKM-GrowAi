'use client';

import * as React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { Business, MemberRole, UserProfile } from '@/types/domain';
import { getRoleCapabilities, type RoleCapabilities } from '@/lib/security/roles';
import { flushOfflineQueue, getOfflineQueue } from '@/lib/pwa/offline-queue';
import { CheckCircle2, AlertTriangle, X } from 'lucide-react';

interface ToastItem {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}

interface AppContextValue {
  user: UserProfile | null;
  businesses: Business[];
  activeBusiness: Business | null;
  activeRole: MemberRole | null;
  roleCaps: RoleCapabilities;
  setActiveBusinessId: (id: string) => void;
  refreshSession: () => Promise<void>;
  isLoadingSession: boolean;
  isOffline: boolean;
  queuedCount: number;
  refreshQueueCount: () => void;
  darkMode: boolean;
  toggleDarkMode: () => void;
  showToast: (message: string, type?: ToastItem['type']) => void;
}

const AppContext = React.createContext<AppContextValue | null>(null);

export function useApp() {
  const ctx = React.useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [queryClient] = React.useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            retry: 1,
          },
        },
      })
  );

  const [user, setUser] = React.useState<UserProfile | null>(null);
  const [businesses, setBusinesses] = React.useState<Business[]>([]);
  const [businessRoles, setBusinessRoles] = React.useState<Record<string, MemberRole>>({});
  const [activeBusinessId, setActiveBusinessIdState] = React.useState<string>('');
  const [isLoadingSession, setIsLoadingSession] = React.useState(true);
  const [isOffline, setIsOffline] = React.useState(false);
  const [queuedCount, setQueuedCount] = React.useState(0);
  const [darkMode, setDarkMode] = React.useState(false);
  const [toasts, setToasts] = React.useState<ToastItem[]>([]);

  const showToast = React.useCallback((message: string, type: ToastItem['type'] = 'success') => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev.slice(-2), { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const refreshQueueCount = React.useCallback(() => {
    setQueuedCount(getOfflineQueue().length);
  }, []);

  const refreshSession = React.useCallback(async () => {
    setIsLoadingSession(true);
    try {
      const res = await fetch('/api/auth/session', { cache: 'no-store' });
      if (res.ok) {
        const data = (await res.json()) as {
          user: UserProfile | null;
          businesses: Business[];
          businessRoles?: Record<string, MemberRole>;
        };
        setUser(data.user);
        setBusinesses(data.businesses ?? []);
        setBusinessRoles(data.businessRoles ?? {});
        const savedId =
          typeof window !== 'undefined' ? window.localStorage.getItem('ugai_active_biz') : null;
        const firstId = data.businesses?.[0]?.id ?? '';
        if (savedId && data.businesses?.some((b) => b.id === savedId)) {
          setActiveBusinessIdState(savedId);
        } else {
          setActiveBusinessIdState(firstId);
        }
      }
    } catch {
      // Preserve offline state gracefully
    } finally {
      setIsLoadingSession(false);
    }
  }, []);

  const setActiveBusinessId = React.useCallback((id: string) => {
    setActiveBusinessIdState(id);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('ugai_active_biz', id);
    }
  }, []);

  const toggleDarkMode = React.useCallback(() => {
    setDarkMode((prev) => {
      const next = !prev;
      if (typeof document !== 'undefined') {
        document.documentElement.classList.toggle('dark', next);
        window.localStorage.setItem('ugai_theme', next ? 'dark' : 'light');
      }
      return next;
    });
  }, []);

  React.useEffect(() => {
    refreshSession();
    refreshQueueCount();

    if (typeof window !== 'undefined') {
      const savedTheme = window.localStorage.getItem('ugai_theme');
      if (savedTheme === 'dark') {
        setDarkMode(true);
        document.documentElement.classList.add('dark');
      }

      if ('serviceWorker' in navigator && process.env.NODE_ENV === 'production') {
        navigator.serviceWorker.register('/sw.js').catch(() => undefined);
      }

      const updateOnlineStatus = async () => {
        const offline = !navigator.onLine;
        setIsOffline(offline);
        if (!offline) {
          const result = await flushOfflineQueue();
          refreshQueueCount();
          if (result.synced > 0) {
            showToast(`${result.synced} transaksi offline berhasil disinkronkan.`, 'success');
            queryClient.invalidateQueries();
          }
        }
      };

      setIsOffline(!navigator.onLine);
      window.addEventListener('online', updateOnlineStatus);
      window.addEventListener('offline', updateOnlineStatus);
      return () => {
        window.removeEventListener('online', updateOnlineStatus);
        window.removeEventListener('offline', updateOnlineStatus);
      };
    }
  }, [queryClient, refreshQueueCount, refreshSession, showToast]);

  const activeBusiness = React.useMemo(
    () => businesses.find((b) => b.id === activeBusinessId) ?? businesses[0] ?? null,
    [businesses, activeBusinessId]
  );

  const activeRole = activeBusiness ? (businessRoles[activeBusiness.id] ?? null) : null;
  const roleCaps = React.useMemo(
    () => getRoleCapabilities(activeRole, user?.role),
    [activeRole, user?.role]
  );

  return (
    <QueryClientProvider client={queryClient}>
      <AppContext.Provider
        value={{
          user,
          businesses,
          activeBusiness,
          activeRole,
          roleCaps,
          setActiveBusinessId,
          refreshSession,
          isLoadingSession,
          isOffline,
          queuedCount,
          refreshQueueCount,
          darkMode,
          toggleDarkMode,
          showToast,
        }}
      >
        {children}

        {/* Accessible live toast stack */}
        <div
          aria-live="polite"
          className="pointer-events-none fixed inset-x-4 top-16 z-50 mx-auto flex max-w-md flex-col gap-2"
        >
          {toasts.map((t) => (
            <div
              key={t.id}
              className={`pointer-events-auto flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-sm font-medium shadow-lg ${
                t.type === 'error'
                  ? 'border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-800 dark:bg-rose-950 dark:text-rose-100'
                  : 'border-emerald-200 bg-card text-foreground dark:border-emerald-800'
              }`}
            >
              <span className="flex items-center gap-2">
                {t.type === 'error' ? (
                  <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" />
                ) : (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                )}
                <span>{t.message}</span>
              </span>
              <button
                type="button"
                aria-label="Tutup notifikasi"
                onClick={() => setToasts((prev) => prev.filter((x) => x.id !== t.id))}
                className="rounded-full p-1 hover:bg-muted"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      </AppContext.Provider>
    </QueryClientProvider>
  );
}
