import crypto from 'node:crypto';

const BLOCKED_TERMS = [
  'fuck',
  'fucking',
  'shit',
  'bitch',
  'asshole',
  'bastard',
  'cunt',
  'dick',
  'pussy',
  'whore',
  'slut',
  'nigger',
  'nigga',
  'faggot',
  'retard',
  'kuma',
  'kumanina',
  'mboro',
  'mkundu',
  'malaya',
  'msenge',
  'matako',
  'fala',
  'takataka',
  'nyoko',
  'umbwa',
];

function normalizeForModeration(input: string): string {
  return input
    .toLowerCase()
    .replace(/[@4]/g, 'a')
    .replace(/[3]/g, 'e')
    .replace(/[1!|]/g, 'i')
    .replace(/[0]/g, 'o')
    .replace(/[$5]/g, 's')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function containsProfanity(...fields: Array<string | undefined>): boolean {
  const combined = fields.map((f) => normalizeForModeration(f ?? '')).join(' ');
  if (!combined) return false;
  const words = combined.split(' ');
  for (const term of BLOCKED_TERMS) {
    if (words.includes(term)) return true;
    // Catch concatenated bypass attempts for stronger slurs/profanity
    if (term.length >= 4 && combined.replace(/\s+/g, '').includes(term)) {
      return true;
    }
  }
  return false;
}

/**
 * The first blocked word in a host's own questions, or null. Whole words only: unlike
 * containsProfanity, it must not object to "Nakumatt" or "falafel" in a real question.
 */
export function findBlockedWord(...fields: string[]): string | null {
  for (const word of normalizeForModeration(fields.join(' ')).split(' ')) {
    if (BLOCKED_TERMS.includes(word)) return word;
  }
  return null;
}

export class DailyDeviceRateLimiter {
  private deviceCounts = new Map<string, number>();
  private ipCounts = new Map<string, number>();
  private maxPerDevicePerDay: number;
  private maxPerIpPerDay: number;

  constructor(maxPerDevicePerDay = 3, maxPerIpPerDay = 15) {
    this.maxPerDevicePerDay = maxPerDevicePerDay;
    this.maxPerIpPerDay = maxPerIpPerDay;
  }

  private getTodayKey(): string {
    return new Date().toISOString().slice(0, 10);
  }

  private pruneOldDays(today: string) {
    for (const k of this.deviceCounts.keys()) {
      if (!k.startsWith(today)) this.deviceCounts.delete(k);
    }
    for (const k of this.ipCounts.keys()) {
      if (!k.startsWith(today)) this.ipCounts.delete(k);
    }
  }

  public checkAndRecord(deviceId: string | undefined, clientIp: string): {
    allowed: boolean;
    remaining: number;
  } {
    const today = this.getTodayKey();
    this.pruneOldDays(today);

    const cleanIp = (clientIp || 'unknown').slice(0, 64);
    const cleanDevice =
      typeof deviceId === 'string' && /^[a-zA-Z0-9_-]{8,64}$/.test(deviceId.trim())
        ? deviceId.trim()
        : `ip-${crypto.createHash('sha256').update(cleanIp).digest('hex').slice(0, 16)}`;

    const deviceKey = `${today}:${cleanDevice}`;
    const ipKey = `${today}:${cleanIp}`;

    const devCount = this.deviceCounts.get(deviceKey) ?? 0;
    const ipCount = this.ipCounts.get(ipKey) ?? 0;

    if (devCount >= this.maxPerDevicePerDay || ipCount >= this.maxPerIpPerDay) {
      return { allowed: false, remaining: 0 };
    }

    this.deviceCounts.set(deviceKey, devCount + 1);
    this.ipCounts.set(ipKey, ipCount + 1);
    return {
      allowed: true,
      remaining: Math.max(0, this.maxPerDevicePerDay - (devCount + 1)),
    };
  }
}
