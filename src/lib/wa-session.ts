/**
 * WhatsApp session helper. Tabel whatsapp_sessions menyimpan state percakapan.
 */
import { prisma } from './prisma';
import type { WaSessionData, WaState } from '@/types/whatsapp';

const TTL_MS = 30 * 60 * 1000; // 30 minutes

export async function getSession(phone: string): Promise<{ state: WaState; data: WaSessionData }> {
  const now = new Date();
  const s = await prisma.whatsAppSession.findUnique({ where: { phone } });
  if (!s || s.expiredAt < now) {
    return { state: 'IDLE', data: {} };
  }
  let data: WaSessionData = {};
  try {
    data = JSON.parse(s.dataJson);
  } catch {
    data = {};
  }
  return { state: s.state as WaState, data };
}

export async function setSession(phone: string, state: WaState, data: WaSessionData = {}) {
  const expiredAt = new Date(Date.now() + TTL_MS);
  await prisma.whatsAppSession.upsert({
    where: { phone },
    create: { phone, state, dataJson: JSON.stringify(data), expiredAt },
    update: { state, dataJson: JSON.stringify(data), expiredAt },
  });
}

export async function clearSession(phone: string) {
  await prisma.whatsAppSession.deleteMany({ where: { phone } });
}
