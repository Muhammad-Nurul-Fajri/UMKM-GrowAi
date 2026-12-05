export interface QueuedTransactionPayload {
  id: string;
  businessId: string;
  payload: Record<string, unknown>;
  createdAt: string;
}

const STORAGE_KEY = 'ugai_offline_tx_queue_v1';

export function getOfflineQueue(): QueuedTransactionPayload[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as QueuedTransactionPayload[]) : [];
  } catch {
    return [];
  }
}

export function enqueueOfflineTransaction(
  businessId: string,
  payload: Record<string, unknown>
): QueuedTransactionPayload[] {
  const queue = getOfflineQueue();
  const next = [
    ...queue,
    {
      id: `q-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      businessId,
      payload,
      createdAt: new Date().toISOString(),
    },
  ];
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore quota errors
  }
  return next;
}

export async function flushOfflineQueue(): Promise<{ synced: number; remaining: number }> {
  const queue = getOfflineQueue();
  if (queue.length === 0) return { synced: 0, remaining: 0 };

  const failed: QueuedTransactionPayload[] = [];
  let synced = 0;

  for (const item of queue) {
    try {
      const res = await fetch('/api/transactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(item.payload),
      });
      if (res.ok || res.status === 400) {
        // 400 shouldn't retry endlessly; drop malformed item safely
        if (res.ok) synced += 1;
      } else {
        failed.push(item);
      }
    } catch {
      failed.push(item);
    }
  }

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(failed));
  } catch {
    // Ignore
  }

  return { synced, remaining: failed.length };
}
