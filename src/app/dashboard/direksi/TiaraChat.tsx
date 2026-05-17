'use client';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';

type Msg = { role: 'user' | 'model'; text: string };

export function TiaraChat() {
  const [input, setInput] = useState('');
  const [history, setHistory] = useState<Msg[]>([]);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function send() {
    const q = input.trim();
    if (!q) return;
    setInput('');
    setErr(null);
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
      setErr(e.message ?? 'Tiara AI gagal merespons.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-3">
      <div className="max-h-96 space-y-2 overflow-auto rounded-md border bg-muted/30 p-3">
        {history.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Mulai bertanya, contoh: <em>“Cabang mana yang perlu perhatian minggu ini?”</em>
          </p>
        ) : (
          history.map((m, i) => (
            <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[85%] whitespace-pre-wrap rounded-md px-3 py-2 text-sm ${m.role === 'user' ? 'bg-primary text-primary-foreground' : 'bg-white border'}`}>
                {m.role === 'model' && <Badge variant="muted" className="mb-1">Tiara AI</Badge>}
                <div>{m.text}</div>
              </div>
            </div>
          ))
        )}
      </div>
      {err && <p className="text-sm text-destructive">{err}</p>}
      <div className="flex gap-2">
        <Textarea
          rows={2}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Tulis pertanyaan untuk Tiara AI..."
        />
        <Button onClick={send} disabled={loading || input.trim() === ''}>
          {loading ? 'Memproses...' : 'Kirim'}
        </Button>
      </div>
    </div>
  );
}
