'use client';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Sparkles, Send, Loader2 } from 'lucide-react';
import { Avatar } from '@/components/ui/avatar';
import { useToast } from '@/components/ui/toast';

type Msg = { role: 'user' | 'model'; text: string };

const SUGGESTIONS = [
  'Cabang mana yang perlu perhatian minggu ini?',
  'Bagaimana efektivitas SLA bulan berjalan?',
  'Ringkas tren aduan 7 hari terakhir.',
  'Apa gangguan dominan dan rekomendasi mitigasinya?',
];

export function TiaraChat() {
  const [input, setInput] = useState('');
  const [history, setHistory] = useState<Msg[]>([]);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();
  const scrollerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollerRef.current?.scrollTo({ top: scrollerRef.current.scrollHeight, behavior: 'smooth' });
  }, [history, loading]);

  async function ask(q: string) {
    if (!q.trim() || loading) return;
    setInput('');
    setLoading(true);
    const next: Msg[] = [...history, { role: 'user', text: q }];
    setHistory(next);
    try {
      const r = await fetch('/api/direksi/tiara', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: q, history }),
      });
      const j = await r.json();
      if (!j.ok) throw new Error(j.error ?? 'AI gagal merespons.');
      setHistory([...next, { role: 'model', text: j.text }]);
    } catch (e: any) {
      toast({ variant: 'error', title: 'Tiara AI', description: e.message ?? 'Gagal merespons.' });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-3">
      <div ref={scrollerRef} className="max-h-[420px] space-y-3 overflow-auto rounded-xl border bg-muted/20 p-4">
        {history.length === 0 ? (
          <div className="space-y-3 py-2 text-sm">
            <div className="flex items-start gap-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-primary">
                <Sparkles className="h-4 w-4" />
              </span>
              <div className="rounded-2xl rounded-tl-sm border bg-card px-3.5 py-2.5">
                <p className="font-medium text-foreground">Halo, saya Tiara AI.</p>
                <p className="text-muted-foreground">Saya dapat membantu Anda memahami performa layanan SIAGA TIARA secara naratif.</p>
              </div>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  onClick={() => ask(s)}
                  className="rounded-lg border bg-card p-3 text-left text-xs text-muted-foreground transition hover:border-primary hover:bg-primary/5 hover:text-foreground"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : (
          history.map((m, i) => (
            <div key={i} className={`flex items-start gap-2 ${m.role === 'user' ? 'justify-end' : ''}`}>
              {m.role === 'model' ? (
                <span className="mt-0.5 flex h-7 w-7 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <Sparkles className="h-3.5 w-3.5" />
                </span>
              ) : null}
              <div
                className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-3.5 py-2 text-sm shadow-soft ${
                  m.role === 'user'
                    ? 'rounded-tr-sm bg-primary text-primary-foreground'
                    : 'rounded-tl-sm border bg-card'
                }`}
              >
                {m.text}
              </div>
              {m.role === 'user' ? <Avatar size={28} /> : null}
            </div>
          ))
        )}
        {loading && (
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Tiara sedang merangkum data…
          </div>
        )}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          ask(input);
        }}
        className="flex items-end gap-2"
      >
        <Textarea
          rows={2}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              ask(input);
            }
          }}
          placeholder="Tulis pertanyaan untuk Tiara AI… (Enter untuk kirim, Shift+Enter baris baru)"
        />
        <Button type="submit" disabled={loading || input.trim() === ''} className="h-11 px-4">
          <Send className="h-4 w-4" />
        </Button>
      </form>
      <p className="text-[11px] text-muted-foreground">
        Tiara AI hanya membaca ringkasan agregat; tidak ada data mentah pelanggan yang dikirim ke model.
      </p>
    </div>
  );
}
