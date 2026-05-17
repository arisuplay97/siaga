/**
 * Tiara AI - Gemini wrapper (REST, no SDK to avoid heavy deps).
 * Models:
 *  - GEMINI_MODEL_DIREKSI (default gemini-2.5-flash)
 *  - GEMINI_MODEL_PARSER  (default gemini-2.5-flash-lite)
 */
import { logger } from './logger';

const KEY = process.env.GEMINI_API_KEY ?? '';
const MODEL_DIREKSI = process.env.GEMINI_MODEL_DIREKSI ?? 'gemini-2.5-flash';
const MODEL_PARSER = process.env.GEMINI_MODEL_PARSER ?? 'gemini-2.5-flash-lite';

const BASE = 'https://generativelanguage.googleapis.com/v1beta/models';

export const geminiAvailable = (): boolean => Boolean(KEY);

type GeminiPart = { text?: string };
type GeminiContent = { role?: 'user' | 'model'; parts: GeminiPart[] };

async function callGemini(
  model: string,
  contents: GeminiContent[],
  systemInstruction?: string,
  temperature = 0.4,
): Promise<{ ok: boolean; text: string; error?: string }> {
  if (!KEY) return { ok: false, text: '', error: 'GEMINI_NOT_CONFIGURED' };
  try {
    const url = `${BASE}/${model}:generateContent?key=${encodeURIComponent(KEY)}`;
    const body: any = {
      contents,
      generationConfig: { temperature, maxOutputTokens: 1200 },
    };
    if (systemInstruction) body.systemInstruction = { parts: [{ text: systemInstruction }] };
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data: any = await res.json();
    if (!res.ok) {
      return { ok: false, text: '', error: JSON.stringify(data).slice(0, 800) };
    }
    const text =
      data?.candidates?.[0]?.content?.parts?.map((p: any) => p?.text ?? '').join('') ?? '';
    return { ok: true, text };
  } catch (e) {
    logger.error('gemini.call failed', { err: String(e) });
    return { ok: false, text: '', error: String(e) };
  }
}

/** Sanitize markdown that doesn't render on WhatsApp. */
export function toWhatsAppText(s: string): string {
  return s
    // turn **bold** into *bold*
    .replace(/\*\*(.+?)\*\*/g, '*$1*')
    // strip ``` fences
    .replace(/```[\s\S]*?```/g, (m) => m.replace(/```/g, ''))
    // collapse 3+ newlines
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** ===== DIREKSI / Tiara AI conversational ===== */
export async function askTiaraDireksi(
  question: string,
  ringkasan: Record<string, unknown>,
  history: { role: 'user' | 'model'; text: string }[] = [],
): Promise<{ ok: boolean; text: string; model: string; error?: string }> {
  const system = `
Kamu adalah Tiara AI, asisten direksi PERUMDAM Tirta Ardhia Rinjani Lombok Tengah.
Aturan:
- Jawab hanya berdasarkan ringkasan data SIAGA yang diberikan.
- Jangan mengarang angka.
- Jangan menampilkan field JSON mentah, ringkas dengan bahasa profesional.
- Jangan memutuskan pecat, copot, mutasi, atau pergantian jabatan secara final.
- Jika pertanyaan menyangkut kepala cabang, jawab sebagai indikator evaluasi manajemen.
- Jangan samakan selesai 100% dengan SLA 100%. Jelaskan keduanya bila relevan.
- Bahasa profesional natural, ringkas, cocok untuk WhatsApp.
- JANGAN gunakan markdown **double-star**. Gunakan WhatsApp *bold* bila perlu.
- Jika jawaban panjang, beri ringkasan dulu lalu tawarkan "ketik lanjut".
`;
  const ringkasanStr = JSON.stringify(ringkasan).slice(0, 12_000);
  const contents: GeminiContent[] = [
    {
      role: 'user',
      parts: [
        {
          text:
            `Ringkasan data SIAGA (gunakan ini sebagai sumber tunggal):\n` +
            ringkasanStr +
            `\n\nPertanyaan direksi: ${question}`,
        },
      ],
    },
    ...history.map((h) => ({ role: h.role, parts: [{ text: h.text }] })),
  ];
  const r = await callGemini(MODEL_DIREKSI, contents, system, 0.3);
  return { ok: r.ok, text: toWhatsAppText(r.text), model: MODEL_DIREKSI, error: r.error };
}

/** ===== ADUAN CEPAT parser - gunakan flash-lite, fallback regex di parser.ts ===== */
export async function parseAduanCepat(
  rawMessage: string,
): Promise<{ ok: boolean; data?: ParsedAduan; error?: string }> {
  if (!KEY) return { ok: false, error: 'GEMINI_NOT_CONFIGURED' };
  const system = `
Kamu adalah parser teks aduan PDAM. Keluarkan JSON saja, TANPA penjelasan.
Skema:
{
 "customerNumber": "string|null",
 "complaintType": "AIR_MATI|TEKANAN_RENDAH|AIR_KERUH|PIPA_BOCOR|METER_BERMASALAH|TAGIHAN|SAMBUNGAN_BARU|LAINNYA",
 "description": "string",
 "locationDetail": "string|null",
 "prioritySuggestion": "RENDAH|SEDANG|TINGGI|DARURAT"
}
Aturan:
- Jika tidak ada nomor pelanggan, customerNumber = null.
- Pipa bocor besar/genangan deras = TINGGI atau DARURAT.
- Air mati seluruh dusun = TINGGI.
- Tagihan = TAGIHAN.
- Default prioritas SEDANG.
`;
  const r = await callGemini(
    MODEL_PARSER,
    [{ role: 'user', parts: [{ text: rawMessage }] }],
    system,
    0.1,
  );
  if (!r.ok) return { ok: false, error: r.error };
  try {
    const cleaned = r.text.replace(/```json|```/g, '').trim();
    const obj = JSON.parse(cleaned);
    return { ok: true, data: obj };
  } catch (e) {
    return { ok: false, error: 'PARSE_FAIL' };
  }
}

export type ParsedAduan = {
  customerNumber: string | null;
  complaintType:
    | 'AIR_MATI'
    | 'TEKANAN_RENDAH'
    | 'AIR_KERUH'
    | 'PIPA_BOCOR'
    | 'METER_BERMASALAH'
    | 'TAGIHAN'
    | 'SAMBUNGAN_BARU'
    | 'LAINNYA';
  description: string;
  locationDetail: string | null;
  prioritySuggestion: 'RENDAH' | 'SEDANG' | 'TINGGI' | 'DARURAT';
};
