/**
 * Fallback parser tanpa AI. Digunakan kalau GEMINI_API_KEY kosong / gagal.
 */
import type { ParsedAduan } from './gemini';

const KEYWORDS: Array<[RegExp, ParsedAduan['complaintType']]> = [
  [/(air\s*mati|tidak\s*mengalir|gak\s*ngalir|nyala\s*tidak|ga\s*ada\s*air)/i, 'AIR_MATI'],
  [/(tekanan|kecil|lemah)/i, 'TEKANAN_RENDAH'],
  [/(keruh|kotor|coklat|bau)/i, 'AIR_KERUH'],
  [/(bocor|pecah|patah\s*pipa|rembes)/i, 'PIPA_BOCOR'],
  [/(meter|water\s*meter|argometer)/i, 'METER_BERMASALAH'],
  [/(tagihan|rekening|pembayaran|denda)/i, 'TAGIHAN'],
  [/(sambungan\s*baru|pasang\s*baru|sr\s*baru)/i, 'SAMBUNGAN_BARU'],
];

const URGENT = /(banjir|deras|jalan\s*tergenang|seluruh\s*dusun|sudah\s*\d+\s*hari|darurat)/i;
const HIGH = /(banyak\s*rumah|warga|dusun|3\s*hari|2\s*hari)/i;
const LOW = /(kadang|sesekali|sedikit)/i;

const NO_PEL = /(?:no(?:mor)?\s*pel(?:anggan)?|no\s*sl|nopel|id\s*pelanggan)\D*([0-9]{4,12})/i;
const FREE_NUM = /\b(\d{6,12})\b/;

export function parseAduanFallback(raw: string): ParsedAduan {
  const text = raw.replace(/\s+/g, ' ').trim();
  let complaintType: ParsedAduan['complaintType'] = 'LAINNYA';
  for (const [re, t] of KEYWORDS) if (re.test(text)) { complaintType = t; break; }

  let prio: ParsedAduan['prioritySuggestion'] = 'SEDANG';
  if (URGENT.test(text)) prio = 'DARURAT';
  else if (HIGH.test(text)) prio = 'TINGGI';
  else if (LOW.test(text)) prio = 'RENDAH';

  let cust: string | null = null;
  const m = NO_PEL.exec(text) || FREE_NUM.exec(text);
  if (m) cust = m[1];

  // location after "patokan" / "alamat" / "depan" etc.
  const lokRe = /(patokan|lokasi|alamat|dekat|depan|belakang|samping|di\s+jl|di\s+jalan)\b[:\s-]*(.+)$/i;
  const lm = lokRe.exec(text);
  const locationDetail = lm ? lm[2].slice(0, 240) : null;

  return {
    customerNumber: cust,
    complaintType,
    description: text.slice(0, 600),
    locationDetail,
    prioritySuggestion: prio,
  };
}
