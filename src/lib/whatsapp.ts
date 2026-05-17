/**
 * WhatsApp provider abstraction. Default: KIRIMIN_ID.
 * Provider butuh payload:
 *   { phone_number, channel: "whatsapp", message_type: "text"|"media", message?, media_url?, caption? }
 */
import { logger } from './logger';
import { prisma } from './prisma';

const ENDPOINT = process.env.WHATSAPP_API_ENDPOINT ?? '';
const TOKEN = process.env.WHATSAPP_API_TOKEN ?? '';

export type WaSendResult = {
  ok: boolean;
  status: string;
  messageId?: string;
  error?: string;
};

async function rawSend(body: Record<string, unknown>): Promise<WaSendResult> {
  if (!ENDPOINT || !TOKEN) {
    logger.warn('WhatsApp endpoint/token belum dikonfigurasi.');
    return { ok: false, status: 'NOT_CONFIGURED', error: 'Provider tidak dikonfigurasi' };
  }
  try {
    const res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${TOKEN}`,
      },
      body: JSON.stringify(body),
    });
    const text = await res.text();
    let parsed: any;
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = { raw: text };
    }
    if (!res.ok) {
      return { ok: false, status: `HTTP_${res.status}`, error: text.slice(0, 500) };
    }
    return {
      ok: true,
      status: 'SENT',
      messageId: parsed?.data?.message_id ?? parsed?.message_id ?? undefined,
    };
  } catch (e) {
    return { ok: false, status: 'NETWORK_ERROR', error: String(e).slice(0, 500) };
  }
}

export async function sendText(phone: string, message: string): Promise<WaSendResult> {
  const result = await rawSend({
    phone_number: phone,
    channel: 'whatsapp',
    message_type: 'text',
    message,
  });
  await prisma.whatsAppLog
    .create({
      data: {
        phone,
        type: 'OUT',
        replyMessage: message,
        sendStatus: result.status,
        rawPayload: result.error ?? null,
      },
    })
    .catch(() => {});
  return result;
}

export async function sendMedia(
  phone: string,
  mediaUrl: string,
  caption?: string,
): Promise<WaSendResult> {
  const result = await rawSend({
    phone_number: phone,
    channel: 'whatsapp',
    message_type: 'media',
    media_url: mediaUrl,
    caption: caption ?? '',
  });
  await prisma.whatsAppLog
    .create({
      data: {
        phone,
        type: 'OUT',
        replyMessage: caption ?? '[media]',
        sendStatus: result.status,
        rawPayload: result.error ?? mediaUrl,
      },
    })
    .catch(() => {});
  return result;
}

/**
 * 24-hour customer service window. We tolerate the simple rule:
 * a customer is reachable if they have any inbound WA log within last 24 hours.
 */
export async function isWithin24hWindow(phone: string): Promise<boolean> {
  const since = new Date(Date.now() - 24 * 3_600_000);
  const last = await prisma.whatsAppLog.findFirst({
    where: { phone, type: 'IN', timestamp: { gte: since } },
    orderBy: { timestamp: 'desc' },
  });
  return Boolean(last);
}

/** Try media first, fallback to text+link if media fails. */
export async function sendMediaWithFallback(
  phone: string,
  mediaUrl: string,
  caption: string,
  fallbackLinkLabel = 'Lihat Foto',
): Promise<WaSendResult> {
  const r = await sendMedia(phone, mediaUrl, caption);
  if (r.ok) return r;
  const text =
    `${caption}\n\n${fallbackLinkLabel}: ${mediaUrl}\n\n` +
    `Jika foto tidak terbuka, salin link di atas ke browser Anda.`;
  return sendText(phone, text);
}
