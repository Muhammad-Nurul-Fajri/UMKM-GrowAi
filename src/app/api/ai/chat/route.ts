import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { requireBusinessContext } from '@/lib/server/api-helpers';
import { computeAnalyticsSnapshot } from '@/lib/analytics/engine';
import { generateGroundedChatReply } from '@/lib/server/ai-advisor';
import { persistStore, refreshBusinessRecommendations } from '@/lib/server/store';
import { aiChatSchema } from '@/lib/validation/schemas';
import { checkRateLimit } from '@/lib/security/rate-limit';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const businessId = searchParams.get('businessId') ?? '';
  const ctx = await requireBusinessContext(businessId, ['owner', 'admin', 'kasir'], 'ai_chat');
  if (ctx.error || !ctx.state) return ctx.error!;

  const messages = ctx.state.chatMessages.filter((m) => m.businessId === businessId);
  return NextResponse.json({ messages });
}

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Format JSON tidak valid.' }, { status: 400 });
  }

  const parsed = aiChatSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Pertanyaan tidak valid.' },
      { status: 400 }
    );
  }

  // Strictly enforce Premium / Premium+ plan server-side
  const ctx = await requireBusinessContext(
    parsed.data.businessId,
    ['owner', 'admin', 'kasir'],
    'ai_chat'
  );
  if (ctx.error || !ctx.state || !ctx.business || !ctx.user) return ctx.error!;

  const rl = checkRateLimit(`ai-chat:${ctx.user.id}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      {
        error: `Terlalu banyak pertanyaan ke AI. Silakan tunggu ${rl.retryAfterSec} detik.`,
      },
      { status: 429 }
    );
  }

  const products = ctx.state.products.filter(
    (p) => p.businessId === parsed.data.businessId && p.active
  );
  const transactions = ctx.state.transactions.filter(
    (t) => t.businessId === parsed.data.businessId
  );
  const adSpends = ctx.state.adSpends.filter((a) => a.businessId === parsed.data.businessId);
  const snapshot = computeAnalyticsSnapshot({
    business: ctx.business,
    products,
    transactions,
    adSpends,
  });
  const recs = refreshBusinessRecommendations(ctx.state, parsed.data.businessId);

  const userMsg = {
    id: crypto.randomUUID(),
    businessId: parsed.data.businessId,
    userId: ctx.user.id,
    role: 'user' as const,
    content: parsed.data.message,
    sources: [],
    createdAt: new Date().toISOString(),
  };

  const reply = await generateGroundedChatReply(
    parsed.data.message,
    ctx.business,
    snapshot,
    recs,
    ctx.role ?? 'owner'
  );

  const assistantMsg = {
    id: crypto.randomUUID(),
    businessId: parsed.data.businessId,
    userId: ctx.user.id,
    role: 'assistant' as const,
    content: reply.answer,
    sources: reply.sources,
    createdAt: new Date().toISOString(),
  };

  ctx.state.chatMessages.push(userMsg, assistantMsg);
  persistStore(ctx.state);

  // Stream response cleanly via ReadableStream for responsive UX
  const encoder = new TextEncoder();
  const words = reply.answer.split(' ');
  const stream = new ReadableStream({
    async start(controller) {
      for (let i = 0; i < words.length; i += 4) {
        const chunk = words.slice(i, i + 4).join(' ') + (i + 4 < words.length ? ' ' : '');
        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify({ type: 'delta', text: chunk })}\n\n`)
        );
        await new Promise((r) => setTimeout(r, 12));
      }
      controller.enqueue(
        encoder.encode(
          `data: ${JSON.stringify({ type: 'done', message: assistantMsg, mode: reply.mode })}\n\n`
        )
      );
      controller.close();
    },
  });

  return new NextResponse(stream, {
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
    },
  });
}
