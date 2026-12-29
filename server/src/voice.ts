/**
 * Ovoz (LiveKit) uchun kirish tokenlari. Token - HS256 JWT, LiveKit'ning API key/secret bilan imzolanadi.
 * Sozlama .env faylidan yoki muhit o'zgaruvchilaridan: LIVEKIT_URL, LIVEKIT_API_KEY, LIVEKIT_API_SECRET.
 * Ular bo'lmasa ovoz o'chiq - qolgan hammasi ishlayveradi.
 */
import { createHmac } from 'node:crypto';

const URL = process.env.LIVEKIT_URL ?? '';
const KEY = process.env.LIVEKIT_API_KEY ?? '';
const SECRET = process.env.LIVEKIT_API_SECRET ?? '';
/** Token amal qilish muddati. Ulangan client'ga LiveKit o'zi yangilab turadi; qayta ulanishda yangisi so'raladi. */
const TTL_S = 10 * 60;

export const voiceEnabled = !!(URL && KEY && SECRET);
export const voiceUrl = URL;

const b64url = (b: Buffer | string) => Buffer.from(b).toString('base64url');

function sign(claims: object) {
  const header = b64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload = b64url(JSON.stringify({ iss: KEY, ...claims }));
  const sig = createHmac('sha256', SECRET).update(`${header}.${payload}`).digest('base64url');
  return `${header}.${payload}.${sig}`;
}

export interface VoiceRights {
  /** Ekran ulashishi mumkin */
  share: boolean;
  /** Xona egasi mikrofonini o'chirgan */
  muted: boolean;
}

function permission({ share, muted }: VoiceRights) {
  const sources = [...(muted ? [] : ['microphone']), ...(share ? ['screen_share', 'screen_share_audio'] : [])];
  // Diqqat: LiveKit'da bo'sh ro'yxat "hamma manbaga ruxsat" degani, shuning uchun canPublish ham o'chiriladi
  return { canPublish: sources.length > 0, sources };
}

/** Xonaga kirish tokeni: huquqlarga mos yuborish va boshqalarni eshitish/ko'rish. */
export function voiceToken(voiceRoom: string, identity: string, name: string, rights: VoiceRights) {
  const now = Math.floor(Date.now() / 1000);
  const { canPublish, sources } = permission(rights);
  return sign({
    sub: identity,
    jti: identity,
    name,
    nbf: now - 10,
    exp: now + TTL_S,
    video: {
      room: voiceRoom,
      roomJoin: true,
      canPublish,
      canSubscribe: true,
      canPublishData: false,
      canPublishSources: sources,
    },
  });
}

/** LiveKit'ning TrackSource enum qiymatlari (Twirp JSON) */
const SOURCE_ENUM: Record<string, number> = { camera: 1, microphone: 2, screen_share: 3, screen_share_audio: 4 };

/**
 * LiveKit RoomService chaqiruvi. Ishtirokchi ovoz serveriga ulanmagan bo'lsa "not_found" qaytadi -
 * bu xato emas (keyingi tokeni baribir to'g'ri bo'ladi).
 */
async function roomService(method: string, voiceRoom: string, body: object) {
  if (!voiceEnabled) return;
  const now = Math.floor(Date.now() / 1000);
  const admin = sign({ sub: 'kino-server', nbf: now - 10, exp: now + 60, video: { room: voiceRoom, roomAdmin: true } });
  const base = URL.replace(/^ws/, 'http').replace(/\/$/, '');
  try {
    const res = await fetch(`${base}/twirp/livekit.RoomService/${method}`, {
      method: 'POST',
      headers: { authorization: `Bearer ${admin}`, 'content-type': 'application/json' },
      body: JSON.stringify({ room: voiceRoom, ...body }),
    });
    if (!res.ok && res.status !== 404) console.warn(`[voice] ${method}: ${res.status} ${await res.text()}`);
  } catch (e) {
    console.warn('[voice] LiveKit API:', e);
  }
}

/** Ulangan ishtirokchining huquqlarini qayta ulanishsiz o'zgartirish. */
export function setVoiceRights(voiceRoom: string, identity: string, rights: VoiceRights) {
  const { canPublish, sources } = permission(rights);
  return roomService('UpdateParticipant', voiceRoom, {
    identity,
    permission: {
      canSubscribe: true,
      canPublish,
      canPublishData: false,
      canPublishSources: sources.map((s) => SOURCE_ENUM[s]),
    },
  });
}

/** Ishtirokchini ovoz xonasidan chiqarib yuborish. */
export function removeFromVoice(voiceRoom: string, identity: string) {
  return roomService('RemoveParticipant', voiceRoom, { identity });
}
