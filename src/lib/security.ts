/**
 * Security helpers: rate limit, signature verify, sanitization.
 */
import crypto from 'node:crypto';

const buckets = new Map<string, { count: number; reset: number }>();

export function rateLimit(
  key: string,
  limit = 60,
  windowMs = 60_000,
): { ok: boolean; remaining: number; reset: number } {
  const now = Date.now();
  const b = buckets.get(key);
  if (!b || b.reset < now) {
    buckets.set(key, { count: 1, reset: now + windowMs });
    return { ok: true, remaining: limit - 1, reset: now + windowMs };
  }
  if (b.count >= limit) return { ok: false, remaining: 0, reset: b.reset };
  b.count += 1;
  return { ok: true, remaining: limit - b.count, reset: b.reset };
}

export function verifySignature(
  payload: string,
  signature: string | null,
  secret: string | undefined,
): boolean {
  if (!secret) return true; // skip if not configured
  if (!signature) return false;
  const expected = crypto.createHmac('sha256', secret).update(payload).digest('hex');
  try {
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature));
  } catch {
    return false;
  }
}

/** Strip control chars & limit length so logs/UI never break. */
export function sanitizeText(input: unknown, maxLen = 4000): string {
  if (input == null) return '';
  const s = String(input).replace(/[\u0000-\u001F\u007F]/g, ' ').trim();
  return s.length > maxLen ? s.slice(0, maxLen) : s;
}

/** Normalize Indonesian phone numbers to 62XXXXXXXX (no +, no spaces). */
export function normalizePhone(raw: string | null | undefined): string {
  if (!raw) return '';
  let p = String(raw).replace(/\D+/g, '');
  if (p.startsWith('0')) p = '62' + p.slice(1);
  if (p.startsWith('620')) p = '62' + p.slice(3);
  if (!p.startsWith('62') && p.length >= 9) p = '62' + p;
  return p;
}

/** Generate ticketId in format CABANG-XXXXXX (6 alphanumeric, no date). */
const TICKET_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // exclude 0,O,1,I
export function generateTicketId(branchCode: string): string {
  let suffix = '';
  for (let i = 0; i < 6; i++) {
    suffix += TICKET_ALPHABET[crypto.randomInt(0, TICKET_ALPHABET.length)];
  }
  return `${branchCode.toUpperCase()}-${suffix}`;
}
