'use client';

import * as React from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { Lock, Send, Sparkles } from 'lucide-react';
import { AppShell } from '@/components/layout/app-shell';
import { useApp } from '@/components/providers/app-provider';
import { Button } from '@/components/ui/button';
import { Badge, Card, CardContent, Input } from '@/components/ui/primitives';
import type { AiChatMessage } from '@/types/domain';

export default function TanyaAiPage() {
  const { activeBusiness, activeRole, showToast } = useApp();
  const suggestedQuestions =
    activeRole === 'kasir'
      ? [
          'Kapan jam paling ramai?',
          'Menu apa yang paling laris?',
          'Promo apa yang sedang aktif?',
        ]
      : [
          'Menu apa yang paling untung?',
          'Kapan jam paling sepi?',
          'Bagaimana performa iklan?',
          'Apa prioritas aksi minggu ini?',
        ];
  const [input, setInput] = React.useState('');
  const [messages, setMessages] = React.useState<AiChatMessage[]>([]);
  const [streamingText, setStreamingText] = React.useState('');
  const [sending, setSending] = React.useState(false);
  const [planLocked, setPlanLocked] = React.useState(false);

  const historyQuery = useQuery({
    queryKey: ['ai-chat', activeBusiness?.id],
    enabled: Boolean(activeBusiness?.id),
    queryFn: async () => {
      const res = await fetch(`/api/ai/chat?businessId=${activeBusiness!.id}`);
      const data = (await res.json()) as {
        messages?: AiChatMessage[];
        code?: string;
        error?: string;
      };
      if (res.status === 403 && data.code === 'PLAN_UPGRADE_REQUIRED') {
        setPlanLocked(true);
        return [];
      }
      if (!res.ok) throw new Error(data.error ?? 'Gagal memuat percakapan');
      setPlanLocked(false);
      return data.messages ?? [];
    },
  });

  React.useEffect(() => {
    if (historyQuery.data) {
      setMessages(historyQuery.data);
    }
  }, [historyQuery.data]);

  async function sendQuestion(questionText: string) {
    const trimmed = questionText.trim();
    if (!trimmed || !activeBusiness || sending) return;

    const tempUserMsg: AiChatMessage = {
      id: `temp-${Date.now()}`,
      businessId: activeBusiness.id,
      userId: 'me',
      role: 'user',
      content: trimmed,
      sources: [],
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, tempUserMsg]);
    setInput('');
    setSending(true);
    setStreamingText('');

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ businessId: activeBusiness.id, message: trimmed }),
      });

      if (!res.ok) {
        const errData = (await res.json()) as { error?: string; code?: string };
        if (errData.code === 'PLAN_UPGRADE_REQUIRED') {
          setPlanLocked(true);
        }
        showToast(errData.error ?? 'Gagal mengirim pertanyaan', 'error');
        return;
      }

      const reader = res.body?.getReader();
      if (!reader) return;
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split('\n\n');
        buffer = events.pop() ?? '';

        for (const ev of events) {
          if (!ev.startsWith('data: ')) continue;
          const payload = JSON.parse(ev.slice(6)) as {
            type: 'delta' | 'done';
            text?: string;
            message?: AiChatMessage;
          };
          if (payload.type === 'delta' && payload.text) {
            setStreamingText((prev) => prev + payload.text);
          } else if (payload.type === 'done' && payload.message) {
            setMessages((prev) => [...prev, payload.message!]);
            setStreamingText('');
          }
        }
      }
    } catch {
      showToast('Koneksi terputus saat menghubungi AI.', 'error');
    } finally {
      setSending(false);
    }
  }

  return (
    <AppShell>
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-extrabold text-foreground">Tanya AI</h1>
            <p className="text-xs text-muted-foreground">
              Jawaban hanya berdasarkan data penjualan & HPP {activeBusiness?.name}.
            </p>
          </div>
          <Badge variant="success">
            <Sparkles className="h-3 w-3" />
            Terverifikasi Data
          </Badge>
        </div>

        {planLocked ? (
          <Card>
            <CardContent className="space-y-3 p-6 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 text-amber-600">
                <Lock className="h-6 w-6" />
              </div>
              <h2 className="text-base font-extrabold">Fitur Chat Tanya AI untuk Paket Premium</h2>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Upgrade ke paket Premium (Rp 49.000/bln) untuk bertanya langsung seputar margin
                menu, jam ramai, dan efisiensi iklan berdasarkan data toko Anda.
              </p>
              <Link href="/profil?tab=paket" className="inline-block">
                <Button>Lihat Pilihan Paket</Button>
              </Link>
            </CardContent>
          </Card>
        ) : (
          <>
            {/* Suggested question chips */}
            <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
              {suggestedQuestions.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => sendQuestion(q)}
                  disabled={sending}
                  className="min-h-[38px] shrink-0 rounded-full border border-emerald-200 bg-emerald-50/70 px-3.5 text-xs font-semibold text-[#0B6B4F] hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
                >
                  {q}
                </button>
              ))}
            </div>

            {/* Chat Message Thread */}
            <div className="space-y-3">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[88%] rounded-[20px] px-4 py-3 text-sm leading-relaxed ${
                      msg.role === 'user'
                        ? 'bg-[#0B6B4F] text-white'
                        : 'border border-border bg-card text-foreground shadow-card'
                    }`}
                  >
                    <p className="whitespace-pre-line">{msg.content}</p>
                    {msg.role === 'assistant' && msg.sources.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1 border-t border-border/60 pt-2">
                        {msg.sources.map((src, i) => (
                          <span
                            key={i}
                            className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-semibold text-muted-foreground"
                          >
                            Sumber: {src}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}

              {streamingText && (
                <div className="flex justify-start">
                  <div className="max-w-[88%] rounded-[20px] border border-border bg-card px-4 py-3 text-sm leading-relaxed shadow-card">
                    <p className="whitespace-pre-line">{streamingText}</p>
                  </div>
                </div>
              )}
            </div>

            {/* Prompt Input */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendQuestion(input);
              }}
              className="sticky bottom-20 z-20 flex gap-2 rounded-2xl border border-border bg-card p-2 shadow-lg lg:bottom-4"
            >
              <Input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Tanya tentang menu, jam ramai, atau profit..."
                maxLength={500}
                disabled={sending}
              />
              <Button type="submit" size="icon" aria-label="Kirim pertanyaan" disabled={sending || !input.trim()}>
                <Send className="h-4 w-4" />
              </Button>
            </form>
          </>
        )}
      </div>
    </AppShell>
  );
}
